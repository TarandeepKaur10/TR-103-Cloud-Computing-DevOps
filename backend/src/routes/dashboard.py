
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.database import get_db
from src.models.event import Event
from src.models.registration import Registration
from src.models.certificate import Certificate
from src.models.attendance import Attendance
from src.models.user import User
from src.services.auth import require_role


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    total_events = db.query(Event).count()

    published_events = db.query(Event).filter(
        Event.status == "published"
    ).count()

    draft_events = db.query(Event).filter(
        Event.status == "draft"
    ).count()

    total_registrations = db.query(Registration).filter(
        Registration.status == "registered"
    ).count()

    total_certificates = db.query(Certificate).count()

    total_attendance = db.query(Attendance).count()

    return {
        "success": True,
        "total_events": total_events,
        "published_events": published_events,
        "draft_events": draft_events,
        "total_registrations": total_registrations,
        "total_certificates": total_certificates,
        "total_attendance": total_attendance
    }
