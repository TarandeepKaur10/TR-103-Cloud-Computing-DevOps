
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.database import get_db
from src.models.department import Department
from src.schemas.department import (
    DepartmentCreate,
    DepartmentResponse
)
from src.services.auth import require_role


router = APIRouter(
    prefix="/departments",
    tags=["Departments"]
)


# Create a department (Admin only)
@router.post(
    "/",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_department(
    department_data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("admin"))
):
    name = department_data.name.strip()
    code = department_data.code.strip().upper()

    # Check for duplicate department name or code
    existing_department = db.query(Department).filter(
        (Department.name.ilike(name)) |
        (Department.code.ilike(code))
    ).first()

    if existing_department:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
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

    except Exception as error:
        db.rollback()
        print("DEPARTMENT CREATION ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create department."
        )

    return new_department


# View all departments (Public)
@router.get(
    "/",
    response_model=list[DepartmentResponse]
)
def get_departments(
    db: Session = Depends(get_db)
):
    departments = db.query(Department).order_by(
        Department.name
    ).all()

    return departments
