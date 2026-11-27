from typing import Annotated, Any, List

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_superuser
from app.core.security import get_password_hash
from app.models.user import User, Role, UserRole, Permission
from app.schemas.user import UserCreate, UserUpdate, UserOut, RoleOut, UserRoleAssign
from app.schemas.token import Message

router = APIRouter()


def _user_roles_and_permissions(db: Session, user: User) -> tuple[List[str], List[str]]:
    user_roles = (
        db.query(UserRole)
        .options(joinedload(UserRole.role))
        .filter(UserRole.user_id == user.id)
        .all()
    )
    roles: List[str] = []
    permissions: List[str] = []
    for ur in user_roles:
        role = ur.role
        if role and role.is_active:
            roles.append(role.code)
            for rp in role.permissions:
                if rp.permission and rp.permission.is_active:
                    permissions.append(rp.permission.code)
    return roles, sorted(set(permissions))


@router.post("/", response_model=UserOut, status_code=status.HTTP_201_CREATED, tags=["Users"])
def create_user(
    user_in: UserCreate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    if db.query(User).filter(User.username == user_in.username).first():
        raise HTTPException(status_code=400, detail="Username already registered")
    if user_in.email and db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        username=user_in.username,
        email=user_in.email,
        password_hash=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        phone=user_in.phone,
        language_preference=user_in.language_preference,
        is_active=user_in.is_active,
        is_superuser=user_in.is_superuser,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/", response_model=List[UserOut], tags=["Users"])
def list_users(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
):
    return db.query(User).offset(skip).limit(limit).all()


@router.get("/{user_id}", response_model=UserOut, tags=["Users"])
def get_user(
    user_id: str,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=UserOut, tags=["Users"])
def update_user(
    user_id: str,
    user_in: UserUpdate,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    data = user_in.model_dump(exclude_unset=True)
    if "password" in data:
        data["password_hash"] = get_password_hash(data.pop("password"))
    for field, value in data.items():
        setattr(user, field, value)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/{user_id}/roles", response_model=Message, tags=["Users"])
def assign_role(
    user_id: str,
    assignment: UserRoleAssign,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_superuser)],
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    role = db.query(Role).filter(Role.code == assignment.role_code).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    existing = (
        db.query(UserRole)
        .filter(UserRole.user_id == user.id, UserRole.role_id == role.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Role already assigned")

    db.add(UserRole(user_id=user.id, role_id=role.id, assigned_by=current_user.id))
    db.commit()
    return Message(detail="Role assigned")


@router.get("/roles", response_model=List[RoleOut], tags=["Users"])
def list_roles(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
):
    return db.query(Role).all()
