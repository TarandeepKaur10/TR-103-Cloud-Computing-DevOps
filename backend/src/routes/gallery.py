
from pathlib import Path
from uuid import uuid4
import logging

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

logger = logging.getLogger(__name__)

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "gallery"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
}


def validate_image(content_type: str, content: bytes):
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are allowed."
        )

    valid = False

    if content_type == "image/jpeg":
        valid = content.startswith(b"\xff\xd8\xff")

    elif content_type == "image/png":
        valid = content.startswith(b"\x89PNG\r\n\x1a\n")

    elif content_type == "image/webp":
        valid = (
            content.startswith(b"RIFF")
            and content[8:12] == b"WEBP"
        )

    if not valid:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file does not match its image type."
        )


def check_event_permission(event, current_user):
    if (
        current_user.role == "faculty"
        and event.created_by != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only manage photos for your own events."
        )


# --------------------------------------------------
# UPLOAD GALLERY IMAGE
# --------------------------------------------------

@router.post(
    "/events/{event_id}/upload",
    response_model=GalleryResponse
)
async def upload_gallery_image(
    event_id: int,
    image: UploadFile = File(...),
    caption: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    try:
        event = db.query(Event).filter(
            Event.id == event_id
        ).first()

        if event is None:
            raise HTTPException(404, "Event not found.")

        check_event_permission(event, current_user)

        file_content = await image.read(MAX_FILE_SIZE + 1)

        if not file_content:
            raise HTTPException(400, "The uploaded image is empty.")

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                400,
                "Image size must not exceed 5 MB."
            )

        validate_image(image.content_type, file_content)

        filename = f"{uuid4().hex}{ALLOWED_TYPES[image.content_type]}"
        file_path = UPLOAD_DIR / filename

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

    except HTTPException:
        db.rollback()
        raise

    except (OSError, SQLAlchemyError):
        db.rollback()
        logger.exception("Gallery upload failed for event %s", event_id)

        # Remove a partially uploaded file if necessary.
        if "file_path" in locals() and file_path.exists():
            file_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail="Unable to upload gallery image."
        )

    finally:
        await image.close()


# --------------------------------------------------
# VIEW EVENT GALLERY
# --------------------------------------------------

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
        raise HTTPException(404, "Event not found.")

    if event.status != "published":
        raise HTTPException(
            404,
            "Gallery is not available for this event."
        )

    return (
        db.query(Gallery)
        .filter(Gallery.event_id == event_id)
        .order_by(Gallery.uploaded_at.desc())
        .all()
    )


# --------------------------------------------------
# DELETE GALLERY IMAGE
# --------------------------------------------------

@router.delete("/{image_id}")
def delete_gallery_image(
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "faculty"))
):
    gallery_image = db.query(Gallery).filter(
        Gallery.id == image_id
    ).first()

    if gallery_image is None:
        raise HTTPException(404, "Gallery image not found.")

    event = db.query(Event).filter(
        Event.id == gallery_image.event_id
    ).first()

    if event is None:
        raise HTTPException(404, "Associated event not found.")

    check_event_permission(event, current_user)

    filename = Path(gallery_image.image_url).name
    file_path = UPLOAD_DIR / filename

    try:
        # First commit the database deletion.
        db.delete(gallery_image)
        db.commit()

        # Then remove the physical file.
        if file_path.exists():
            file_path.unlink()

        return {
            "success": True,
            "message": "Gallery image deleted successfully."
        }

    except SQLAlchemyError:
        db.rollback()
        logger.exception("Gallery database deletion failed: %s", image_id)

        raise HTTPException(
            500,
            "Unable to delete gallery image."
        )

    except OSError:
        logger.exception("Gallery file deletion failed: %s", image_id)

        raise HTTPException(
            500,
            "Database record deleted, but the image file could not be removed."
        )
