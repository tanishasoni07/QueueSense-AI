from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Building, CheckIn, CheckInStatus, Floor, QrLocation
from app.schemas import CrowdResponse, CrowdSummaryResponse
from app.services import crowd_row, expire_stale_check_ins

router = APIRouter()


def building_rows(db: Session) -> list[CrowdResponse]:
    rows = db.execute(
        select(Building.id, Building.short_name, func.coalesce(func.sum(Floor.capacity), 0))
        .outerjoin(Floor, and_(Floor.building_id == Building.id, Floor.is_active.is_(True)))
        .where(Building.is_active.is_(True))
        .group_by(Building.id, Building.short_name)
    ).all()
    counts = dict(
        db.execute(
            select(Building.id, func.count(CheckIn.id))
            .join(Floor, Floor.building_id == Building.id)
            .join(QrLocation, QrLocation.floor_id == Floor.id)
            .join(CheckIn, CheckIn.location_id == QrLocation.id)
            .where(
                CheckIn.status == CheckInStatus.ACTIVE,
                Floor.is_active.is_(True),
                QrLocation.is_enabled.is_(True),
            )
            .group_by(Building.id)
        ).all()
    )
    return [crowd_row(building_id, label, counts.get(building_id, 0), int(capacity)) for building_id, label, capacity in rows]


def floor_rows(db: Session) -> list[CrowdResponse]:
    rows = db.execute(select(Floor.id, Floor.name, Floor.capacity).where(Floor.is_active.is_(True))).all()
    counts = dict(
        db.execute(
            select(Floor.id, func.count(CheckIn.id))
            .join(QrLocation, QrLocation.floor_id == Floor.id)
            .join(CheckIn, CheckIn.location_id == QrLocation.id)
            .where(CheckIn.status == CheckInStatus.ACTIVE, QrLocation.is_enabled.is_(True))
            .group_by(Floor.id)
        ).all()
    )
    return [crowd_row(floor_id, label, counts.get(floor_id, 0), capacity) for floor_id, label, capacity in rows]


@router.get("/summary", response_model=CrowdSummaryResponse)
def crowd_summary(db: Session = Depends(get_db)) -> CrowdSummaryResponse:
    expire_stale_check_ins(db)
    return CrowdSummaryResponse(generated_at=datetime.utcnow(), buildings=building_rows(db), floors=floor_rows(db))


@router.get("/buildings", response_model=list[CrowdResponse])
def building_crowd(db: Session = Depends(get_db)) -> list[CrowdResponse]:
    expire_stale_check_ins(db)
    return building_rows(db)


@router.get("/floors", response_model=list[CrowdResponse])
def floor_crowd(db: Session = Depends(get_db)) -> list[CrowdResponse]:
    expire_stale_check_ins(db)
    return floor_rows(db)
