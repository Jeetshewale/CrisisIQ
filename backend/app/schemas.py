from typing import Optional, Any
from pydantic import BaseModel, Field


class ReportCreate(BaseModel):
    raw_report: str = Field(..., min_length=1, description="The citizen's free-text emergency report")
    image_description: Optional[str] = ""
    image_url: Optional[str] = ""
    transcribed_audio: Optional[str] = ""
    duplicate_count: Optional[int] = 0
    affected_population: Optional[str] = "unknown"
    reporter_location: Optional[str] = ""
    available_resources: Optional[str] = ""
    reporter_info: Optional[str] = "anonymous"


class ReportOut(BaseModel):
    id: str
    owner_id: Optional[str] = None
    raw_report: str
    image_description: str
    image_url: Optional[str] = ""
    transcribed_audio: str
    duplicate_count: int
    affected_population: str
    reporter_location: str
    available_resources: str
    reporter_info: str
    status: str
    kickoff_id: Optional[str]
    error_message: Optional[str]
    result: Optional[Any] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    priority_override: Optional[int] = None
    prioritized_by: Optional[str] = None
    prioritized_note: Optional[str] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class MapPin(BaseModel):
    """Reduced-detail shape returned to public users on the map."""
    id: str
    lat: Optional[float]
    lng: Optional[float]
    severity: Optional[str] = None
    incident_type: Optional[str] = None
    status: str
    priority_override: Optional[int] = None
    created_at: str


# ---------------- Auth ----------------

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8, max_length=72)  # bcrypt only uses the first 72 bytes
    admin_code: Optional[str] = None  # matches ADMIN_SIGNUP_CODE to register as admin


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    role: str
    created_at: str

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class PrioritizeRequest(BaseModel):
    priority_override: int = Field(..., ge=1, le=4, description="1=Critical, 2=High, 3=Medium, 4=Low")
    note: Optional[str] = ""
