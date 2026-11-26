
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# Data received when a student registers
class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    department_id: int | None = None


# Data received when a user logs in
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# Data returned after successful registration or login
class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    department_id: int | None
    created_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
