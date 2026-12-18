
import logging

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import engine, Base
from . import models
from .routes import router, verify_api_key

logger = logging.getLogger(__name__)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Meena Ledger API",
    description="AI-powered invoice and payment management system",
    version="1.0.0"
)

# Development CORS origins. Restrict to specific origins in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception on %s %s", request.method, request.url)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )

app.include_router(
    router,
    dependencies=[Depends(verify_api_key)]
)


@app.get("/")
def home():
    return {
        "message": "Welcome to Meena Ledger API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Meena Ledger"
    }


@app.get("/database-status")
def database_status():
    return {
        "database": "SQLite",
        "tables": [
            "customers",
            "invoices",
            "payments",
            "reminders",
            "errors"
        ],
        "status": "configured"
    }
