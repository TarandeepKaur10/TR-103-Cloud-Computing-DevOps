
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from src.database import get_db
from src.models.department import Department
from src.models.club import Club
from src.models.user import User
from src.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentResponse
)
from src.services.auth import require_role


router = APIRouter(
    prefix="/departments",
    tags=["Departments"]
)


def check_duplicate_department(
    db: Session,
    name: str,
    code: str,
    exclude_id: int | None = None
):
    query = db.query(Department).filter(
        (Department.name.ilike(name)) |
        (Department.code.ilike(code))
    )

    if exclude_id is not None:
        query = query.filter(Department.id != exclude_id)

    return query.first()


# CREATE DEPARTMENT
@router.post(
    "/",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_department(
    department_data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    name = department_data.name.strip()
    code = department_data.code.strip().upper()

    if len(name) < 2 or len(code) < 2:
        raise HTTPException(
            status_code=422,
            detail="Department name and code must contain at least 2 characters."
        )

    if check_duplicate_department(db, name, code):
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists."
        )

    new_department = Department(
        name=name,
        code=code
    )

    try:
        db.add(new_department)
        db.commit()
        db.refresh(new_department)
        return new_department

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create department."
        )


# VIEW ALL DEPARTMENTS
@router.get(
    "/",
    response_model=list[DepartmentResponse]
)
def get_departments(
    db: Session = Depends(get_db)
):
    return db.query(Department).order_by(
        Department.name
    ).all()


# UPDATE DEPARTMENT
@router.put(
    "/{department_id}",
    response_model=DepartmentResponse
)
def update_department(
    department_id: int,
    department_data: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found."
        )

    name = department_data.name.strip()
    code = department_data.code.strip().upper()

    if len(name) < 2 or len(code) < 2:
        raise HTTPException(
            status_code=422,
            detail="Department name and code must contain at least 2 characters."
        )

    if check_duplicate_department(
        db, name, code, exclude_id=department_id
    ):
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists."
        )

    department.name = name
    department.code = code

    try:
        db.commit()
        db.refresh(department)
        return department

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update department."
        )


# DELETE DEPARTMENT
@router.delete("/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found."
        )

    linked_users = db.query(User.id).filter(
        User.department_id == department_id
    ).first()

    linked_clubs = db.query(Club.id).filter(
        Club.department_id == department_id
    ).first()

    if linked_users or linked_clubs:
        raise HTTPException(
            status_code=409,
            detail="This department is assigned to users or clubs. Reassign them before deleting it."
        )

    try:
        db.delete(department)
        db.commit()

        return {
            "success": True,
            "message": "Department deleted successfully."
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete department."
        )
