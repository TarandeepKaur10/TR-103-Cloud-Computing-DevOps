
import logging
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from src.database import get_db
from src.models.certificate import Certificate
from src.models.attendance import Attendance
from src.models.registration import Registration
from src.models.event import Event
from src.models.user import User
from src.schemas.certificate import CertificateResponse
from src.services.auth import require_role
from src.services.certificate_service import generate_certificate_pdf


router = APIRouter(prefix="/certificates", tags=["Certificates"])

logger = logging.getLogger(__name__)


# --------------------------------------------------
# GENERATE CERTIFICATES FOR EVENT ATTENDEES
# --------------------------------------------------

@router.post(
    "/events/{event_id}/generate",
    response_model=list[CertificateResponse]
)
def generate_event_certificates(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )

    if current_user.role == "faculty" and event.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only generate certificates for your own events."
        )

    try:
        attendees = (
            db.query(Registration, User)
            .join(Attendance, Attendance.registration_id == Registration.id)
            .join(User, User.id == Registration.user_id)
            .filter(
                Registration.event_id == event_id,
                Registration.status == "registered"
            )
            .all()
        )

        if not attendees:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No eligible attendees found for this event."
            )

        certificates = []

        for registration, student in attendees:

            existing_certificate = (
                db.query(Certificate)
                .filter(
                    Certificate.registration_id == registration.id
                )
                .first()
            )

            if existing_certificate:
                certificates.append(existing_certificate)
                continue

            certificate_number = (
                f"CP-{event.event_date.year}-{registration.id:06d}"
            )

            certificate = Certificate(
                registration_id=registration.id,
                certificate_number=certificate_number,
                file_url="/pending"
            )

            db.add(certificate)

            # Obtain the generated certificate ID.
            db.flush()

            certificate.file_url = (
                f"/api/certificates/{certificate.id}/download"
            )

            certificates.append(certificate)

        db.commit()

        for certificate in certificates:
            db.refresh(certificate)

        return certificates

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        # Another simultaneous request may have created the certificates.
        existing_certificates = (
            db.query(Certificate)
            .join(Registration)
            .filter(Registration.event_id == event_id)
            .all()
        )

        if existing_certificates:
            return existing_certificates

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Certificate generation conflict. Please try again."
        )

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Certificate generation failed for event %s", event_id)

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not generate certificates."
        )


# --------------------------------------------------
# GET ALL CERTIFICATES FOR AN EVENT
# --------------------------------------------------

@router.get(
    "/events/{event_id}",
    response_model=list[dict]
)
def get_event_certificates(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):

    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )

    if current_user.role == "faculty" and event.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view certificates for your own events."
        )

    results = (
        db.query(Certificate, Registration, User)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .join(User, User.id == Registration.user_id)
        .filter(Registration.event_id == event_id)
        .order_by(Certificate.issued_at.desc())
        .all()
    )

    return [
        {
            "id": certificate.id,
            "registration_id": registration.id,
            "certificate_number": certificate.certificate_number,
            "file_url": certificate.file_url,
            "issued_at": certificate.issued_at,
            "student_name": student.name,
            "student_email": student.email,
            "event_name": event.title
        }
        for certificate, registration, student in results
    ]


# --------------------------------------------------
# GET LOGGED-IN STUDENT CERTIFICATES
# --------------------------------------------------

@router.get(
    "/my",
    response_model=list[CertificateResponse]
)
def get_my_certificates(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student"))
):

    certificates = (
        db.query(Certificate)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .filter(Registration.user_id == current_user.id)
        .order_by(Certificate.issued_at.desc())
        .all()
    )

    return certificates


# --------------------------------------------------
# DOWNLOAD CERTIFICATE PDF
# --------------------------------------------------

@router.get("/{certificate_id}/download")
def download_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty", "student")
    )
):

    result = (
        db.query(Certificate, Registration, Event, User)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .join(Event, Event.id == Registration.event_id)
        .join(User, User.id == Registration.user_id)
        .filter(Certificate.id == certificate_id)
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found."
        )

    certificate, registration, event, student = result

    if (
        current_user.role == "student"
        and registration.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only download your own certificates."
        )

    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only download certificates for your own events."
        )

    try:
        pdf_buffer = generate_certificate_pdf(
            student_name=student.name,
            event_name=event.title,
            certificate_number=certificate.certificate_number,
            event_date=event.event_date,
            issued_date=certificate.issued_at
        )

        if isinstance(pdf_buffer, bytes):
            pdf_buffer = BytesIO(pdf_buffer)

        pdf_buffer.seek(0)

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{certificate.certificate_number}.pdf"'
                )
            }
        )

    except Exception:
        logger.exception(
            "Certificate PDF generation failed for certificate %s",
            certificate_id
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not generate certificate PDF."
        )


# --------------------------------------------------
# DELETE CERTIFICATE
# --------------------------------------------------

@router.delete("/{certificate_id}")
def delete_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):

    result = (
        db.query(Certificate, Registration, Event)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .join(Event, Event.id == Registration.event_id)
        .filter(Certificate.id == certificate_id)
        .first()
    )

    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found."
        )

    certificate, registration, event = result

    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete certificates for your own events."
        )

    try:
        db.delete(certificate)
        db.commit()

        return {
            "message": "Certificate deleted successfully."
        }

    except SQLAlchemyError:
        db.rollback()
        logger.exception(
            "Certificate deletion failed for certificate %s",
            certificate_id
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not delete certificate."
        )
