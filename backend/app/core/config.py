from functools import lru_cache
from typing import List, Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "SMART KIDS SAÏDA"
    APP_ENV: str = "development"
    DEFAULT_LANGUAGE: str = "ar"
    SUPPORTED_LANGUAGES: str = "ar,fr,en"

    # Security
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DATABASE_URL: str = "postgresql+psycopg2://saida_admin:saida_dev_password@localhost:5432/smart_kids_saida"

    # CORS
    CORS_ORIGINS: str = "*"

    # Zoom integration (kept on backend only)
    ZOOM_API_KEY: Optional[str] = None
    ZOOM_API_SECRET: Optional[str] = None
    ZOOM_ACCOUNT_ID: Optional[str] = None
    ZOOM_CLIENT_ID: Optional[str] = None
    ZOOM_REDIRECT_URI: Optional[str] = None

    # Offline synchronization
    SYNC_MAX_RETRIES: int = 5
    SYNC_RETRY_BACKOFF_SECONDS: int = 2

    # File storage
    MAX_UPLOAD_SIZE_MB: int = 50
    UPLOAD_DIR: str = "/app/uploads"

    # Backups
    BACKUP_RETENTION_DAYS: int = 30

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
