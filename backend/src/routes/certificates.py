
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from fastapi.responses import StreamingResponse

from src.database import get_db
from src.models.certificate import Certificate
from src.models.attendance import Attendance
from src.models.registration import Registration
from src.models.event import Event
from src.models.user import User
from src.schemas.certificate import CertificateResponse
from src.services.auth import require_role
from src.services.certificate_service import generate_certificate_pdf


router = APIRouter(
    prefix="/certificates",
    tags=["Certificates"]
)


# GENERATE CERTIFICATES FOR AN EVENT
@router.post(
    "/events/{event_id}/generate",
    response_model=list[CertificateResponse]
)
def generate_event_certificates(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only generate certificates for your own events."
        )

    try:
        attendees = (
            db.query(Registration, User)
            .join(
                Attendance,
                Attendance.registration_id == Registration.id
            )
            .join(
                User,
                User.id == Registration.user_id
            )
            .filter(
                Registration.event_id == event_id,
                Registration.status == "registered"
            )
            .all()
        )

        if not attendees:
            raise HTTPException(
                status_code=400,
                detail="No attendance records found for this event."
            )

        generated_certificates = []

        for registration, student in attendees:

            existing_certificate = db.query(Certificate).filter(
                Certificate.registration_id == registration.id
            ).first()

            if existing_certificate:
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
            db.flush()

            certificate.file_url = (
                f"/api/certificates/{certificate.id}/download"
            )

            generated_certificates.append(certificate)

        db.commit()

        for certificate in generated_certificates:
            db.refresh(certificate)

        return generated_certificates

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Certificate generation failed due to a database error."
        )


# GET ALL CERTIFICATES FOR A PARTICULAR EVENT
@router.get("/events/{event_id}")
def get_event_certificates(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only view certificates for your own events."
        )

    results = (
        db.query(Certificate, Registration, User)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .join(
            User,
            Registration.user_id == User.id
        )
        .filter(
            Registration.event_id == event_id
        )
        .order_by(Certificate.issued_at.desc())
        .all()
    )

    return [
        {
            "id": certificate.id,
            "certificate_number": certificate.certificate_number,
            "student_name": student.name,
            "student_email": student.email,
            "event_id": event.id,
            "event_title": event.title,
            "issued_at": (
                certificate.issued_at.isoformat()
                if certificate.issued_at
                else None
            )
        }
        for certificate, registration, student in results
    ]


# GET CERTIFICATES OF LOGGED-IN STUDENT
@router.get(
    "/my",
    response_model=list[CertificateResponse]
)
def get_my_certificates(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("student")
    )
):
    certificates = (
        db.query(Certificate)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .filter(
            Registration.user_id == current_user.id
        )
        .order_by(Certificate.issued_at.desc())
        .all()
    )

    return certificates


# DOWNLOAD CERTIFICATE PDF
@router.get("/{certificate_id}/download")
def download_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("student", "faculty", "admin")
    )
):
    result = (
        db.query(Certificate, Registration, Event, User)
        .join(
            Registration,
            Certificate.registration_id == Registration.id
        )
        .join(
            Event,
            Registration.event_id == Event.id
        )
        .join(
            User,
            Registration.user_id == User.id
        )
        .filter(Certificate.id == certificate_id)
        .first()
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found."
        )

    certificate, registration, event, student = result

    if (
        current_user.role == "student"
        and registration.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only download your own certificates."
        )

    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only download certificates for your own events."
        )

    event_date = event.event_date.strftime("%d %B %Y")

    issued_date = (
        certificate.issued_at.strftime("%d %B %Y")
        if certificate.issued_at
        else "Not available"
    )

    pdf_buffer = generate_certificate_pdf(
        student_name=student.name,
        event_name=event.title,
        certificate_number=certificate.certificate_number,
        event_date=event_date,
        issued_date=issued_date
    )

    filename = f"{certificate.certificate_number}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


# DELETE CERTIFICATE (ADMIN ONLY)
@router.delete("/{certificate_id}")
def delete_certificate(
    certificate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin")
    )
):
    certificate = db.query(Certificate).filter(
        Certificate.id == certificate_id
    ).first()

    if certificate is None:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found."
        )

    try:
        db.delete(certificate)
        db.commit()

        return {
            "success": True,
            "message": "Certificate deleted successfully."
        }

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete certificate."
        )
