from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Floor, QrLocation
from app.schemas import LocationDetails, QrLocationCreate, QrLocationValidate
from app.services import get_location_details, location_details

router = APIRouter()


@router.post("", response_model=LocationDetails, status_code=status.HTTP_201_CREATED)
def register_qr_location(payload: QrLocationCreate, db: Session = Depends(get_db)) -> LocationDetails:
    floor = db.get(Floor, payload.floor_id)
    if not floor or not floor.is_active:
        raise HTTPException(status_code=404, detail="Floor not found or disabled")
    if db.scalar(select(QrLocation).where(QrLocation.qr_code == payload.qr_code)):
        raise HTTPException(status_code=409, detail="QR code is already registered")
    location = QrLocation(**payload.model_dump())
    db.add(location)
    db.commit()
    location = get_location_details(db, location.qr_code, require_enabled=False)
    return location_details(location)


@router.post("/validate", response_model=LocationDetails)
def validate_qr_location(payload: QrLocationValidate, db: Session = Depends(get_db)) -> LocationDetails:
    location = get_location_details(db, payload.qr_code)
    return location_details(location)


@router.get("/{qr_code}", response_model=LocationDetails)
def get_qr_location(qr_code: str, db: Session = Depends(get_db)) -> LocationDetails:
    location = get_location_details(db, qr_code.strip().upper())
    return location_details(location)
