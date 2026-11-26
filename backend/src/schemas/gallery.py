
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class GalleryResponse(BaseModel):
    id: int
    event_id: int
    image_url: str
    caption: str | None = None
    uploaded_by: int
    uploaded_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
