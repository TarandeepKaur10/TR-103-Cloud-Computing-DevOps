
from datetime import date, time, datetime

from pydantic import BaseModel, Field, ConfigDict


class EventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None

    club_id: int | None = None

    venue: str = Field(min_length=2, max_length=200)

    event_date: date
    start_time: time
    end_time: time

    capacity: int = Field(gt=0)

    registration_deadline: datetime


class EventUpdate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None

    club_id: int | None = None

    venue: str = Field(min_length=2, max_length=200)

    event_date: date
    start_time: time
    end_time: time

    capacity: int = Field(gt=0)

    registration_deadline: datetime


class EventResponse(BaseModel):
    id: int
    title: str
    description: str | None

    club_id: int | None
    created_by: int

    venue: str
    event_date: date
    start_time: time
    end_time: time

    capacity: int
    registration_deadline: datetime

    status: str
    banner_url: str | None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
