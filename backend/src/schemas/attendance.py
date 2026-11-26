from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AttendanceResponse(BaseModel):
    id: int
    registration_id: int
    scanned_by: int
    scanned_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class AttendanceReportResponse(BaseModel):
    attendance_id: int
    registration_id: int
    student_id: int
    student_name: str
    student_email: str
    scanned_by: int
    scanned_at: datetime | None = None