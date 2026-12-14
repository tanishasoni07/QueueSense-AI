from fastapi import APIRouter

from app.api.routers import check_ins, crowd, qr_locations

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(qr_locations.router, prefix="/qr-locations", tags=["QR locations"])
api_router.include_router(check_ins.router, prefix="/check-ins", tags=["Check-ins"])
api_router.include_router(crowd.router, prefix="/crowd", tags=["Crowd"])
