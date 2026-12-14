from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ActivityLevel(StrEnum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


class BuildingCreate(BaseModel):
    id: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    name: str = Field(min_length=1, max_length=160)
    short_name: str = Field(min_length=1, max_length=80)
    code: str = Field(min_length=1, max_length=64)


class BuildingResponse(BuildingCreate):
    model_config = ConfigDict(from_attributes=True)
    is_active: bool


class FloorCreate(BaseModel):
    id: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    building_id: str = Field(min_length=1, max_length=64)
    floor_number: int = Field(ge=0, le=200)
    name: str = Field(min_length=1, max_length=160)
    capacity: int = Field(gt=0, le=1_000_000)


class FloorResponse(FloorCreate):
    model_config = ConfigDict(from_attributes=True)
    is_active: bool


class QrLocationCreate(BaseModel):
    id: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    floor_id: str = Field(min_length=1, max_length=64)
    qr_code: str = Field(min_length=1, max_length=160)
    label: str | None = Field(default=None, max_length=160)

    @field_validator("qr_code")
    @classmethod
    def normalize_qr_code(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("qr_code cannot be blank")
        return normalized


class QrLocationValidate(BaseModel):
    qr_code: str = Field(min_length=1, max_length=160)

    @field_validator("qr_code")
    @classmethod
    def normalize_qr_code(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("qr_code cannot be blank")
        return normalized


class LocationDetails(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    qr_code: str
    label: str | None
    is_enabled: bool
    floor: FloorResponse
    building: BuildingResponse


class CheckInCreate(BaseModel):
    qr_code: str = Field(min_length=1, max_length=160)
    session_id: str | None = Field(default=None, min_length=8, max_length=128, pattern=r"^[A-Za-z0-9._:-]+$")

    @field_validator("qr_code")
    @classmethod
    def normalize_qr_code(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise ValueError("qr_code cannot be blank")
        return normalized


class CheckInResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    location_id: str
    session_id: str
    checked_in_at: datetime
    checked_out_at: datetime | None
    expires_at: datetime
    status: str
    location: LocationDetails


class CrowdResponse(BaseModel):
    scope_id: str
    label: str
    active_check_ins: int
    capacity: int
    estimated_crowd_percentage: float
    activity_level: ActivityLevel
    is_voluntary_checkin_estimate: bool = True


class CrowdSummaryResponse(BaseModel):
    generated_at: datetime
    buildings: list[CrowdResponse]
    floors: list[CrowdResponse]
    is_voluntary_checkin_estimate: bool = True
