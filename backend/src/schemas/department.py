
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


# Data required when creating a department
class DepartmentCreate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=100
    )

    code: str = Field(
        min_length=2,
        max_length=20
    )


# Data returned by the API
class DepartmentResponse(BaseModel):
    id: int
    name: str
    code: str
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
