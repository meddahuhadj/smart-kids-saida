from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.models.user import User, UserRole, Role
from app.schemas.token import Message, Token, TokenRefresh, UserInfo

router = APIRouter()


def authenticate_user_stub(db: Session, username: str, password: str) -> User | None:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None
    return user


@router.post("/token", response_model=Token, tags=["Authentication"])
def login(
    username: str,
    password: str,
    db: Annotated[Session, Depends(get_db)],
):
    """Authenticate a user and return access + refresh tokens."""
    user = authenticate_user_stub(db, username, password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Load roles and permissions for token payload
    user_roles = (
        db.query(UserRole)
        .options(joinedload(UserRole.role))
        .filter(UserRole.user_id == user.id)
        .all()
    )
    role_codes = [ur.role.code for ur in user_roles if ur.role and ur.role.is_active]

    # Collect permissions
    permission_codes: list[str] = []
    for ur in user_roles:
        if ur.role and ur.role.is_active:
            for rp in ur.role.permissions:
                if rp.permission and rp.permission.is_active:
                    permission_codes.append(rp.permission.code)

    access_token = create_access_token(
        data={
            "sub": str(user.id),
            "username": user.username,
            "roles": role_codes,
            "permissions": permission_codes,
        }
    )
    refresh_token = create_refresh_token(data={"sub": str(user.id)})

    # Update last login
    from datetime import datetime, timezone

    user.last_login_at = datetime.now(timezone.utc)
    db.add(user)
    db.commit()

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/refresh", response_model=Token, tags=["Authentication"])
def refresh(token_data: TokenRefresh, db: Annotated[Session, Depends(get_db)]):
    """Issue a new access token from a valid refresh token."""
    try:
        payload = decode_token(token_data.refresh_token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
        )

    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    access_token = create_access_token(
        data={"sub": str(user.id), "username": user.username}
    )
    new_refresh = create_refresh_token(data={"sub": str(user.id)})
    return Token(
        access_token=access_token,
        refresh_token=new_refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/logout", response_model=Message, tags=["Authentication"])
def logout():
    """Logout (client should discard tokens)."""
    return Message(detail="Logged out successfully")


@router.get("/me", response_model=UserInfo, tags=["Authentication"])
def read_current_user(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Return the authenticated user with roles and permissions."""
    user_roles = (
        db.query(UserRole)
        .options(joinedload(UserRole.role))
        .filter(UserRole.user_id == current_user.id)
        .all()
    )
    roles = []
    permissions = []
    for ur in user_roles:
        role = ur.role
        if role and role.is_active:
            roles.append(role.code)
            for rp in role.permissions:
                if rp.permission and rp.permission.is_active:
                    permissions.append(rp.permission.code)

    return UserInfo(
        id=str(current_user.id),
        username=current_user.username,
        email=current_user.email,
        full_name=current_user.full_name,
        language_preference=current_user.language_preference,
        is_superuser=current_user.is_superuser,
        is_active=current_user.is_active,
        roles=roles,
        permissions=sorted(set(permissions)),
    )
