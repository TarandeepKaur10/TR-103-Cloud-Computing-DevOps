
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from src.database import get_db
from src.models.event import Event
from src.models.registration import Registration
from src.models.user import User
from src.schemas.registration import (
    RegistrationResponse,
    StudentRegistrationResponse
)
from src.services.auth import require_role

from fastapi.responses import StreamingResponse
from src.services.qr_service import generate_qr_code
from uuid import UUID


router = APIRouter(
    prefix="/registrations",
    tags=["Registrations"]
)


@router.get(
    "/my",
    response_model=list[StudentRegistrationResponse]
)
def get_my_registrations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student"))
):
    registrations = (
        db.query(Registration, Event)
        .join(Event, Registration.event_id == Event.id)
        .filter(Registration.user_id == current_user.id)
        .order_by(Registration.registered_at.desc())
        .all()
    )

    return [
        {
            "id": registration.id,
            "event_id": registration.event_id,
            "registered_at": registration.registered_at,
            "status": registration.status,
            "event": event
        }
        for registration, event in registrations
    ]


@router.post(
    "/events/{event_id}",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED
)
def register_for_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student"))
):

    # Lock the event row to safely manage capacity
    event = (
        db.query(Event)
        .filter(Event.id == event_id)
        .with_for_update()
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    if event.status != "published":
        raise HTTPException(
            status_code=400,
            detail="This event is not open for registration."
        )

    # Check registration deadline
    if event.registration_deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Registration deadline has passed."
        )

    # Check whether student has already registered
    existing_registration = db.query(Registration).filter(
        Registration.event_id == event_id,
        Registration.user_id == current_user.id
    ).first()

    if existing_registration:
        if existing_registration.status == "registered":
            raise HTTPException(
                status_code=409,
                detail="You are already registered for this event."
            )

        # Check capacity before allowing re-registration
        registered_count = db.query(func.count(Registration.id)).filter(
            Registration.event_id == event_id,
            Registration.status == "registered"
        ).scalar()

        if registered_count >= event.capacity:
            raise HTTPException(
                status_code=400,
                detail="Sorry, this event is fully booked."
            )

        # Allow a student to register again after cancellation
        existing_registration.status = "registered"

        try:
            db.commit()
            db.refresh(existing_registration)

        except SQLAlchemyError as error:
            db.rollback()
            print("REGISTRATION ERROR:", repr(error))

            raise HTTPException(
                status_code=500,
                detail="Unable to complete registration."
            )

        return existing_registration

    # Count active registrations
    registered_count = db.query(func.count(Registration.id)).filter(
        Registration.event_id == event_id,
        Registration.status == "registered"
    ).scalar()

    if registered_count >= event.capacity:
        raise HTTPException(
            status_code=400,
            detail="Sorry, this event is fully booked."
        )

    # Create registration
    new_registration = Registration(
        event_id=event_id,
        user_id=current_user.id
    )

    try:
        db.add(new_registration)
        db.commit()
        db.refresh(new_registration)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="You are already registered for this event."
        )

    except SQLAlchemyError as error:
        db.rollback()
        print("REGISTRATION ERROR:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to complete registration."
        )

    return new_registration

@router.get("/{registration_id}/qr")
def download_registration_qr(
    registration_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("student"))
):

    registration = db.query(Registration).filter(
        Registration.id == registration_id,
        Registration.user_id == current_user.id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=404,
            detail="Registration not found."
        )

    if registration.status != "registered":
        raise HTTPException(
            status_code=400,
            detail="This registration is cancelled."
        )

    qr_image = generate_qr_code(str(registration.qr_token))

    return StreamingResponse(
        qr_image,
        media_type="image/png",
        headers={
            "Content-Disposition": (
                f"attachment; filename=CAMPORA_QR_{registration.id}.png"
            )
        }
    )