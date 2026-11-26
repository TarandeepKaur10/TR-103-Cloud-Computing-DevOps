
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from src.database import get_db
from src.models.user import User
from src.schemas.auth import UserRegister, UserResponse, UserLogin
from src.services.security import hash_password, verify_password, create_access_token
from src.services.auth import get_current_user, require_role
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    # Normalise email
    email = str(user_data.email).lower()

    # Check whether email already exists
    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists."
        )

    # Hash the password
    hashed_password = hash_password(user_data.password)

    # Create a new student account
    new_user = User(
        name=user_data.name.strip(),
        email=email,
        password_hash=hashed_password,
        role="student",
        department_id=user_data.department_id
    )

    
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except Exception as error:
        db.rollback()

        print("REGISTRATION DATABASE ERROR:", repr(error))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create account. Please try again."
        )


    return new_user

@router.post("/login")
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    # Find the registered user by email
    email = str(user_data.email).lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    # Check whether the user exists and password is correct
    if not user or not verify_password(
        user_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Generate JWT access token
    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role
    })

    return {
        "success": True,
        "message": "Login successful!",
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": 30 * 60,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

