from datetime import datetime

from sqlalchemy import Integer, DateTime, ForeignKey, text
from sqlalchemy.orm import Mapped, mapped_column

from src.database import Base


class Attendance(Base):
    __tablename__ = "attendance"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    registration_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("registrations.id", ondelete="RESTRICT"),
        unique=True,
        nullable=False
    )

    scanned_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    scanned_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        server_default=text("CURRENT_TIMESTAMP")
    )