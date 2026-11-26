
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.database import get_db
from src.models.club import Club
from src.models.department import Department
from src.models.user import User
from src.schemas.club import ClubCreate, ClubResponse
from src.services.auth import require_role


router = APIRouter(
    prefix="/clubs",
    tags=["Clubs"]
)


@router.post(
    "/",
    response_model=ClubResponse,
    status_code=status.HTTP_201_CREATED
)
def create_club(
    club_data: ClubCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin", "faculty"))
):
    name = club_data.name.strip()

    if len(name) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Club name must contain at least 2 characters."
        )

    department = db.query(Department).filter(
        Department.id == club_data.department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )

    faculty = db.query(User).filter(
        User.id == club_data.faculty_id
    ).first()

    if not faculty or faculty.role != "faculty":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid faculty account is required."
        )

    if current_user.role == "faculty":
        if current_user.id != faculty.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Faculty members can only assign themselves."
            )

    existing_club = db.query(Club).filter(
        Club.name.ilike(name)
    ).first()

    if existing_club:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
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

    except Exception as error:
        db.rollback()
        print("CLUB CREATION ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create club."
        )

    return new_club


@router.get(
    "/",
    response_model=list[ClubResponse]
)
def get_clubs(
    db: Session = Depends(get_db)
):
    clubs = db.query(Club).order_by(
        Club.name
    ).all()

    return clubs
