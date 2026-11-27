from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class TokenPayload(BaseModel):
    sub: str | None = None
    type: str | None = None
    exp: int | None = None


class TokenRefresh(BaseModel):
    refresh_token: str


class Message(BaseModel):
    detail: str


class UserInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    email: str | None = None
    full_name: str
    language_preference: str
    is_superuser: bool
    is_active: bool
    roles: list[str] = []
    permissions: list[str] = []
