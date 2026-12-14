from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Building, Floor
from app.schemas import BuildingResponse, FloorResponse, LocationDetails
from app.services import get_location_details, location_details

router = APIRouter()


@router.get("/buildings", response_model=list[BuildingResponse])
def list_buildings(db: Session = Depends(get_db)) -> list[Building]:
    return list(db.scalars(select(Building).where(Building.is_active.is_(True)).order_by(Building.name)).all())


@router.get("/buildings/{building_id}/floors", response_model=list[FloorResponse])
def list_building_floors(building_id: str, db: Session = Depends(get_db)) -> list[Floor]:
    building = db.scalar(select(Building).where(Building.id == building_id, Building.is_active.is_(True)))
    if not building:
        raise HTTPException(status_code=404, detail="Building not found")
    return list(
        db.scalars(
            select(Floor)
            .where(Floor.building_id == building_id, Floor.is_active.is_(True))
            .order_by(Floor.floor_number)
        ).all()
    )


@router.get("/qr/{qr_code}", response_model=LocationDetails)
def validate_qr_code(qr_code: str, db: Session = Depends(get_db)) -> LocationDetails:
    location = get_location_details(db, qr_code.strip().upper())
    return location_details(location)
