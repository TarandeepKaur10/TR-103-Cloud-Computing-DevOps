
from datetime import datetime, date, time, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.database import get_db
from src.models.event import Event
from src.models.club import Club
from src.models.user import User
from src.schemas.event import EventCreate,  EventUpdate, EventResponse
from src.services.auth import require_role


router = APIRouter(
    prefix="/events",
    tags=["Events"]
)


@router.post(
    "/",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED
)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    # Validate event date
    if event_data.event_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date cannot be in the past."
        )

    # Validate event timing
    if event_data.end_time <= event_data.start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event end time must be later than start time."
        )

    # Validate registration deadline
    deadline = event_data.registration_deadline

    if deadline.tzinfo is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline must include a timezone."
        )

    if deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline must be in the future."
        )

    # Validate that the deadline is not after the event begins
    event_start = datetime.combine(
        event_data.event_date,
        event_data.start_time,
        tzinfo=timezone.utc
    )

    if deadline > event_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline cannot be after the event starts."
        )

    # Validate club if provided
    if event_data.club_id is not None:
        club = db.query(Club).filter(
            Club.id == event_data.club_id
        ).first()

        if not club:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Club not found."
            )

        if current_user.role == "faculty":
            if club.faculty_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only create events for your own clubs."
                )

    new_event = Event(
        title=event_data.title.strip(),
        description=event_data.description,
        club_id=event_data.club_id,
        created_by=current_user.id,
        venue=event_data.venue.strip(),
        event_date=event_data.event_date,
        start_time=event_data.start_time,
        end_time=event_data.end_time,
        capacity=event_data.capacity,
        registration_deadline=deadline,
        status="draft"
    )

    try:
        db.add(new_event)
        db.commit()
        db.refresh(new_event)

    except Exception as error:
        db.rollback()
        print("EVENT CREATION ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create event."
        )

    return new_event


@router.get(
    "/manage",
    response_model=list[EventResponse]
)
def get_managed_events(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    query = db.query(Event)

    # Faculty can only view events created by them.
    # Admins can view all events.
    if current_user.role == "faculty":
        query = query.filter(
            Event.created_by == current_user.id
        )

    events = query.order_by(
        Event.event_date
    ).all()

    return events


@router.get(
    "/",
    response_model=list[EventResponse]
)
def get_events(
    db: Session = Depends(get_db)
):
    events = db.query(Event).filter(
        Event.status == "published"
    ).order_by(
        Event.event_date
    ).all()

    return events

@router.post("/{event_id}/publish")
def publish_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )

    if current_user.role == "faculty":
        if event.created_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only publish events created by you."
            )

    if event.status != "draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only draft events can be published."
        )

    event.status = "published"

    try:
        db.commit()
        db.refresh(event)

    except Exception as error:
        db.rollback()
        print("EVENT PUBLISH ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to publish event."
        )

    return {
        "success": True,
        "message": "Event published successfully!",
        "event_id": event.id,
        "status": event.status
    }


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    event_data: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found."
        )

    # Faculty can update only their own events.
    if current_user.role == "faculty" and event.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update events created by you."
        )

    # Validate event date.
    if event_data.event_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date cannot be in the past."
        )

    # Validate event timing.
    if event_data.end_time <= event_data.start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event end time must be later than start time."
        )

    # Validate registration deadline.
    deadline = event_data.registration_deadline

    if deadline.tzinfo is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline must include a timezone."
        )

    if deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline must be in the future."
        )

    event_start = datetime.combine(
        event_data.event_date,
        event_data.start_time,
        tzinfo=timezone.utc
    )

    if deadline > event_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration deadline cannot be after the event starts."
        )

    # Validate club if provided.
    if event_data.club_id is not None:
        club = db.query(Club).filter(
            Club.id == event_data.club_id
        ).first()

        if not club:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Club not found."
            )

        if current_user.role == "faculty" and club.faculty_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only assign events to your own clubs."
            )

    # Update the existing event without changing its ID.
    event.title = event_data.title.strip()
    event.description = event_data.description
    event.club_id = event_data.club_id
    event.venue = event_data.venue.strip()
    event.event_date = event_data.event_date
    event.start_time = event_data.start_time
    event.end_time = event_data.end_time
    event.capacity = event_data.capacity
    event.registration_deadline = deadline

    try:
        db.commit()
        db.refresh(event)

    except Exception as error:
        db.rollback()
        print("EVENT UPDATE ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update event."
        )

    return event
