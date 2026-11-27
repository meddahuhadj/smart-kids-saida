from fastapi import APIRouter

router = APIRouter(prefix="/v1", tags=["v1"])

@router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "smart-kids-api"}

@router.get("/status")
async def status():
    import os
    return {
        "service": "smart-kids-saida",
        "version": "1.0.0",
        "environment": os.getenv("APP_ENV", "development")
    }