
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from src.database import get_db
from src.models.club import Club
from src.models.department import Department
from src.models.event import Event
from src.models.user import User
from src.schemas.club import ClubCreate, ClubUpdate, ClubResponse
from src.services.auth import require_role

router = APIRouter(prefix="/clubs", tags=["Clubs"])


def validate_club_assignments(
    db: Session,
    department_id: int,
    faculty_id: int
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found."
        )

    faculty = db.query(User).filter(
        User.id == faculty_id
    ).first()

    if not faculty or faculty.role != "faculty":
        raise HTTPException(
            status_code=400,
            detail="Invalid faculty member."
        )

    return faculty


def check_club_permission(club: Club, current_user: User):
    if (
        current_user.role == "faculty"
        and club.faculty_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only manage your own clubs."
        )


# CREATE CLUB
@router.post(
    "/",
    response_model=ClubResponse,
    status_code=status.HTTP_201_CREATED
)
def create_club(
    club_data: ClubCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    name = club_data.name.strip()

    if len(name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Club name must contain at least 2 characters."
        )

    faculty = validate_club_assignments(
        db,
        club_data.department_id,
        club_data.faculty_id
    )

    if (
        current_user.role == "faculty"
        and current_user.id != faculty.id
    ):
        raise HTTPException(
            status_code=403,
            detail="Faculty members can only assign themselves."
        )

    existing_club = db.query(Club).filter(
        Club.name.ilike(name)
    ).first()

    if existing_club:
        raise HTTPException(
            status_code=409,
            detail="A club with this name already exists."
        )

    new_club = Club(
        name=name,
        description=club_data.description,
        department_id=club_data.department_id,
        faculty_id=club_data.faculty_id
    )

    try:
        db.add(new_club)
        db.commit()
        db.refresh(new_club)

        return new_club

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A club with this name already exists."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create club."
        )


# VIEW ALL CLUBS
@router.get(
    "/",
    response_model=list[ClubResponse]
)
def get_clubs(
    db: Session = Depends(get_db)
):
    return db.query(Club).order_by(Club.name).all()


# UPDATE CLUB
@router.put(
    "/{club_id}",
    response_model=ClubResponse
)
def update_club(
    club_id: int,
    club_data: ClubUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    club = db.query(Club).filter(
        Club.id == club_id
    ).first()

    if not club:
        raise HTTPException(
            status_code=404,
            detail="Club not found."
        )

    check_club_permission(club, current_user)

    name = club_data.name.strip()

    if len(name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Club name must contain at least 2 characters."
        )

    faculty = validate_club_assignments(
        db,
        club_data.department_id,
        club_data.faculty_id
    )

    if (
        current_user.role == "faculty"
        and faculty.id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="Faculty members can only assign themselves."
        )

    duplicate = db.query(Club).filter(
        Club.name.ilike(name),
        Club.id != club_id
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="Another club with this name already exists."
        )

    club.name = name
    club.description = club_data.description
    club.department_id = club_data.department_id
    club.faculty_id = club_data.faculty_id

    try:
        db.commit()
        db.refresh(club)
        return club

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A club with this name already exists."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update club."
        )


# DELETE CLUB
@router.delete("/{club_id}")
def delete_club(
    club_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    club = db.query(Club).filter(
        Club.id == club_id
    ).first()

    if not club:
        raise HTTPException(
            status_code=404,
            detail="Club not found."
        )

    check_club_permission(club, current_user)

    linked_event = db.query(Event).filter(
        Event.club_id == club_id
    ).first()

    if linked_event:
        raise HTTPException(
            status_code=409,
            detail="This club has events linked to it. Remove or reassign those events before deleting the club."
        )

    try:
        db.delete(club)
        db.commit()

        return {
            "success": True,
            "message": "Club deleted successfully."
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete club."
        )
