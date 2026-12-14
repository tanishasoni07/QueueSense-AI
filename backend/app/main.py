from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.api.router import api_router
from app.api.routers.read_only import router as read_only_router
from app.core.config import get_settings
from app.db.session import get_db


settings = get_settings()
app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Voluntary QR check-in and crowd-estimate API for QueueSense AI.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(read_only_router, prefix="/api", tags=["Read-only campus data"])
app.include_router(api_router)


@app.exception_handler(SQLAlchemyError)
async def database_error_handler(_: Request, exc: SQLAlchemyError) -> Response:
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "Database unavailable", "error": str(exc.__class__.__name__)},
    )


@app.get("/health", tags=["System"])
def health(db: Session = Depends(get_db)) -> dict[str, str]:
    if not settings.database_configured:
        raise HTTPException(status_code=503, detail="Database environment variables are incomplete")
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok", "database": "connected", "environment": settings.environment}
