import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Integer, Text, DateTime, Float, Boolean, ForeignKey

from .database import Base


def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=new_id)
    username = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="public")  # "admin" | "public"
    created_at = Column(String, default=now_iso)


class Report(Base):
    __tablename__ = "reports"

    id = Column(String, primary_key=True, default=new_id)
    owner_id = Column(String, ForeignKey("users.id"), nullable=True)

    # Raw citizen-submitted fields
    raw_report = Column(Text, nullable=False)
    image_description = Column(Text, default="")
    image_url = Column(String, default="")
    transcribed_audio = Column(Text, default="")
    duplicate_count = Column(Integer, default=0)
    affected_population = Column(String, default="unknown")
    reporter_location = Column(String, default="")
    available_resources = Column(Text, default="")
    reporter_info = Column(String, default="anonymous")

    # Pipeline bookkeeping
    status = Column(String, default="queued")  # queued | running | completed | failed | timed_out
    kickoff_id = Column(String, nullable=True)
    error_message = Column(Text, nullable=True)
    result_json = Column(Text, nullable=True)  # raw JSON string of the final action plan

    # Map coordinates, mirrored out of result_json for fast map queries
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)

    # Admin prioritization override
    priority_override = Column(Integer, nullable=True)  # 1=Critical .. 4=Low, set by an admin
    prioritized_by = Column(String, nullable=True)  # admin username
    prioritized_note = Column(Text, nullable=True)

    created_at = Column(String, default=now_iso)
    updated_at = Column(String, default=now_iso, onupdate=now_iso)
