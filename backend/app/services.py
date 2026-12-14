from datetime import datetime
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.models import AnonymousSession, CheckIn, CheckInStatus, Floor, QrLocation
from app.schemas import ActivityLevel, CrowdResponse, LocationDetails


def now_utc() -> datetime:
    return datetime.utcnow()


def expire_stale_check_ins(db: Session) -> int:
    current = now_utc()
    stale = db.scalars(select(CheckIn).where(CheckIn.status == CheckInStatus.ACTIVE, CheckIn.expires_at <= current)).all()
    for check_in in stale:
        check_in.status = CheckInStatus.EXPIRED
    if stale:
        db.commit()
    return len(stale)


def get_location_details(db: Session, qr_code: str, *, require_enabled: bool = True) -> QrLocation:
    location = db.scalar(
        select(QrLocation)
        .options(joinedload(QrLocation.floor).joinedload(Floor.building))
        .where(QrLocation.qr_code == qr_code)
    )
    if not location or not location.floor.is_active or not location.floor.building.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown QR location")
    if require_enabled and not location.is_enabled:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="QR location is disabled")
    return location


def location_details(location: QrLocation) -> LocationDetails:
    return LocationDetails(
        id=location.id,
        qr_code=location.qr_code,
        label=location.label,
        is_enabled=location.is_enabled,
        floor=location.floor,
        building=location.floor.building,
    )


def get_or_create_session(db: Session, session_id: str | None) -> AnonymousSession:
    key = session_id or f"anon-{uuid4().hex}"
    session = db.get(AnonymousSession, key)
    if not session:
        session = AnonymousSession(id=key)
        db.add(session)
        db.flush()
    else:
        session.last_seen_at = now_utc()
    return session


def active_check_in_for_session(db: Session, session_id: str) -> CheckIn | None:
    expire_stale_check_ins(db)
    return db.scalar(
        select(CheckIn)
        .options(joinedload(CheckIn.location).joinedload(QrLocation.floor).joinedload(Floor.building))
        .where(CheckIn.session_id == session_id, CheckIn.status == CheckInStatus.ACTIVE)
        .order_by(CheckIn.checked_in_at.desc())
    )


def check_in_response(check_in: CheckIn) -> dict:
    return {
        "id": check_in.id,
        "location_id": check_in.location_id,
        "session_id": check_in.session_id,
        "checked_in_at": check_in.checked_in_at,
        "checked_out_at": check_in.checked_out_at,
        "expires_at": check_in.expires_at,
        "status": check_in.status.value,
        "location": location_details(check_in.location),
    }


def activity_level(percentage: float) -> ActivityLevel:
    if percentage <= 33:
        return ActivityLevel.LOW
    if percentage <= 66:
        return ActivityLevel.MODERATE
    return ActivityLevel.HIGH


def crowd_row(scope_id: str, label: str, active: int, capacity: int) -> CrowdResponse:
    percentage = round(min(100.0, (active / capacity) * 100) if capacity else 0.0, 2)
    return CrowdResponse(
        scope_id=scope_id,
        label=label,
        active_check_ins=active,
        capacity=capacity,
        estimated_crowd_percentage=percentage,
        activity_level=activity_level(percentage),
    )
