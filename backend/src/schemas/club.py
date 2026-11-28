
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class ClubCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = None
    department_id: int
    faculty_id: int


class ClubUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = None
    department_id: int
    faculty_id: int


class ClubResponse(BaseModel):
    id: int
    name: str
    description: str | None
    department_id: int | None
    faculty_id: int | None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
