
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from pydantic import BaseModel

from src.database import get_db
from src.models.attendance import Attendance
from src.models.registration import Registration
from src.models.user import User
from src.models.event import Event
from src.schemas.attendance import (
    AttendanceResponse,
    AttendanceReportResponse
)
from src.services.auth import require_role


router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


class AttendanceScanRequest(BaseModel):
    qr_token: UUID


@router.post(
    "/scan",
    response_model=AttendanceResponse,
    status_code=201
)
def scan_qr_code(
    scan_data: AttendanceScanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty", "coordinator")
    )
):
    # Find and lock registration to prevent simultaneous duplicate scans
    registration = (
        db.query(Registration)
        .filter(Registration.qr_token == scan_data.qr_token)
        .with_for_update()
        .first()
    )

    if not registration:
        raise HTTPException(
            status_code=404,
            detail="Invalid QR code. Registration not found."
        )

    # Check registration status
    if registration.status != "registered":
        raise HTTPException(
            status_code=400,
            detail="This registration has been cancelled."
        )

    # Get the event associated with this registration
    event = db.query(Event).filter(
        Event.id == registration.event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    # Faculty can scan QR passes only for their own events
    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only scan attendance for your own events."
        )

    # Check whether attendance is already marked
    existing_attendance = db.query(Attendance).filter(
        Attendance.registration_id == registration.id
    ).first()

    if existing_attendance:
        raise HTTPException(
            status_code=409,
            detail="Attendance has already been marked."
        )

    # Create attendance record
    new_attendance = Attendance(
        registration_id=registration.id,
        scanned_by=current_user.id
    )

    try:
        db.add(new_attendance)
        db.commit()
        db.refresh(new_attendance)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Attendance has already been marked."
        )

    except SQLAlchemyError as error:
        db.rollback()
        print("ATTENDANCE ERROR:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to mark attendance."
        )

    return new_attendance


@router.get(
    "/events/{event_id}",
    response_model=list[AttendanceReportResponse]
)
def get_event_attendance(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty", "coordinator")
    )
):
    # Check whether the event exists
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    # Faculty can view attendance only for their own events
    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only view attendance for your own events."
        )

    # Generate attendance report
    report = (
        db.query(
            Attendance.id.label("attendance_id"),
            Registration.id.label("registration_id"),
            User.id.label("student_id"),
            User.name.label("student_name"),
            User.email.label("student_email"),
            Attendance.scanned_by,
            Attendance.scanned_at
        )
        .join(
            Registration,
            Attendance.registration_id == Registration.id
        )
        .join(
            User,
            Registration.user_id == User.id
        )
        .filter(Registration.event_id == event_id)
        .order_by(Attendance.scanned_at)
        .all()
    )

    return [
        AttendanceReportResponse.model_validate(row._mapping)
        for row in report
    ]
