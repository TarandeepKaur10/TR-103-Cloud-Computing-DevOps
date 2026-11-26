from datetime import datetime, date, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RegistrationResponse(BaseModel):
    id: int
    event_id: int
    user_id: int
    qr_token: UUID
    registered_at: datetime | None = None
    status: str

    model_config = ConfigDict(from_attributes=True)


from datetime import date, time


class RegisteredEventSummary(BaseModel):
    id: int
    title: str
    description: str | None = None
    venue: str
    event_date: date
    start_time: time
    end_time: time
    status: str

    model_config = ConfigDict(from_attributes=True)


class StudentRegistrationResponse(BaseModel):
    id: int
    event_id: int
    registered_at: datetime | None = None
    status: str
    event: RegisteredEventSummary

    model_config = ConfigDict(from_attributes=True)
