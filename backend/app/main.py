from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

app = FastAPI(
    title="SMART KIDS SAÏDA API",
    description="API pour la plateforme d'éducation numérique — Bibliothèques publiques de Saïda",
    version="1.0.0"
)

# CORS - Autoriser les origines spécifiées
allowed_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import des routes
from app.api.v1.routes import router as v1_router
app.include_router(v1_router, prefix="/api/v1")

@app.get("/", tags=["root"])
async def root():
    return {
        "message": "SMART KIDS SAÏDA API is running",
        "version": "1.0.0",
        "environment": os.getenv("APP_ENV", "development")
    }

@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok", "service": "smart-kids-api"}