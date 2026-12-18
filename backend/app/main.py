
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, Base
from . import models
from .routes import router, verify_api_key

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Meena Ledger API",
    description="AI-powered invoice and payment management system",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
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
