
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CertificateResponse(BaseModel):
    id: int
    registration_id: int
    certificate_number: str
    file_url: str
    issued_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
