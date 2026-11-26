
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile
)
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from src.database import get_db
from src.models.gallery import Gallery
from src.models.event import Event
from src.models.user import User
from src.schemas.gallery import GalleryResponse
from src.services.auth import require_role


router = APIRouter(
    prefix="/gallery",
    tags=["Gallery"]
)

# Image storage directory
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "gallery"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_TYPES = {
    "image/jpeg": (".jpg", b"\xff\xd8\xff"),
    "image/png": (".png", b"\x89PNG\r\n\x1a\n"),
    "image/webp": (".webp", b"RIFF")
}


def check_event_permission(event, current_user):
    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only manage photos for your own events."
        )


# Upload a photo
@router.post(
    "/events/{event_id}/upload",
    response_model=GalleryResponse
)
async def upload_gallery_image(
    event_id: int,
    image: UploadFile = File(...),
    caption: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    check_event_permission(event, current_user)

    content_type = image.content_type

    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed."
        )

    file_content = await image.read(MAX_FILE_SIZE + 1)

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty."
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image size must not exceed 5 MB."
        )

    extension, signature = ALLOWED_TYPES[content_type]

    if not file_content.startswith(signature):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file does not match its image type."
        )

    filename = f"{uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / filename

    try:
        file_path.write_bytes(file_content)

        gallery_image = Gallery(
            event_id=event_id,
            image_url=f"/uploads/gallery/{filename}",
            caption=caption.strip() if caption and caption.strip() else None,
            uploaded_by=current_user.id
        )

        db.add(gallery_image)
        db.commit()
        db.refresh(gallery_image)

        return gallery_image

    except (OSError, SQLAlchemyError):
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Unable to upload gallery image."
        )

    finally:
        await image.close()


# View photos of an event
@router.get(
    "/events/{event_id}",
    response_model=list[GalleryResponse]
)
def get_event_gallery(
    event_id: int,
    db: Session = Depends(get_db)
):
    event = db.query(Event).filter(
        Event.id == event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found."
        )

    if event.status != "published":
        raise HTTPException(
            status_code=404,
            detail="Gallery is not available for this event."
        )

    return (
        db.query(Gallery)
        .filter(Gallery.event_id == event_id)
        .order_by(Gallery.uploaded_at.desc())
        .all()
    )


# Delete a gallery photo
@router.delete("/{image_id}")
def delete_gallery_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_role("admin", "faculty")
    )
):
    gallery_image = db.query(Gallery).filter(
        Gallery.id == image_id
    ).first()

    if gallery_image is None:
        raise HTTPException(
            status_code=404,
            detail="Gallery image not found."
        )

    event = db.query(Event).filter(
        Event.id == gallery_image.event_id
    ).first()

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Associated event not found."
        )

    check_event_permission(event, current_user)

    filename = Path(gallery_image.image_url).name
    file_path = UPLOAD_DIR / filename

    try:
        db.delete(gallery_image)
        db.commit()

        if file_path.exists():
            file_path.unlink()

        return {
            "success": True,
            "message": "Gallery image deleted successfully."
        }

    except (OSError, SQLAlchemyError):
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete gallery image."
        )
