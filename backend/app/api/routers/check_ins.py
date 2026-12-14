from datetime import timedelta
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.db.session import get_db
from app.models import CheckIn, CheckInStatus, Floor, QrLocation
from app.schemas import CheckInCreate, CheckInResponse
from app.services import active_check_in_for_session, check_in_response, get_location_details, get_or_create_session, now_utc

router = APIRouter()


def load_check_in(db: Session, check_in_id: str) -> CheckIn | None:
    return db.scalar(
        select(CheckIn)
        .options(joinedload(CheckIn.location).joinedload(QrLocation.floor).joinedload(Floor.building))
        .where(CheckIn.id == check_in_id)
    )


@router.post("", response_model=CheckInResponse, status_code=status.HTTP_201_CREATED)
def create_check_in(payload: CheckInCreate, db: Session = Depends(get_db)) -> CheckInResponse:
    location = get_location_details(db, payload.qr_code)
    session = get_or_create_session(db, payload.session_id)
    active = active_check_in_for_session(db, session.id)
    if active:
        if active.location_id == location.id:
            db.rollback()
            raise HTTPException(status_code=409, detail="Session already has an active check-in at this location")
        active.status = CheckInStatus.CHECKED_OUT
        active.checked_out_at = now_utc()

    current = now_utc()
    check_in = CheckIn(
        id=f"ci-{uuid4().hex}",
        location_id=location.id,
        session_id=session.id,
        checked_in_at=current,
        expires_at=current + timedelta(minutes=get_settings().checkin_ttl_minutes),
        status=CheckInStatus.ACTIVE,
    )
    db.add(check_in)
    db.commit()
    loaded = load_check_in(db, check_in.id)
    if not loaded:
        raise HTTPException(status_code=500, detail="Check-in could not be loaded after creation")
    return check_in_response(loaded)


@router.post("/{check_in_id}/checkout", response_model=CheckInResponse)
def checkout(check_in_id: str, db: Session = Depends(get_db)) -> CheckInResponse:
    check_in = load_check_in(db, check_in_id)
    if not check_in:
        raise HTTPException(status_code=404, detail="Check-in not found")
    if check_in.status != CheckInStatus.ACTIVE:
        return check_in_response(check_in)
    check_in.status = CheckInStatus.CHECKED_OUT
    check_in.checked_out_at = now_utc()
    db.commit()
    return check_in_response(check_in)


@router.post("/expire", response_model=dict[str, int])
def expire_check_ins(db: Session = Depends(get_db)) -> dict[str, int]:
    from app.services import expire_stale_check_ins

    return {"expired": expire_stale_check_ins(db)}


@router.get("/active/{session_id}", response_model=CheckInResponse | None)
def active_check_in(session_id: str, db: Session = Depends(get_db)) -> CheckInResponse | None:
    check_in = active_check_in_for_session(db, session_id)
    return check_in_response(check_in) if check_in else None
