"""Seed the database with initial roles, permissions, the super administrator,
and the five pilot municipalities."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.database import SessionLocal, engine
from app.core.security import get_password_hash
from app.models.user import Role, Permission, User, UserRole, RolePermission
from app.models.organization import Municipality, Library, Device
from app.models.champions import AgeCategory, Subject


# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------

ROLES = [
    {
        "code": "super_admin",
        "name_ar": "Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„ÙØ§Ø¦Ù‚",
        "name_fr": "Super administrateur",
        "name_en": "Super Administrator",
        "description": "Full access to the entire platform",
    },
    {
        "code": "central_admin",
        "name_ar": "Ù…Ø¯ÙŠØ± Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø§Ù„Ù…Ø±ÙƒØ²ÙŠØ©",
        "name_fr": "Administrateur central",
        "name_en": "Central Administrator",
        "description": "Manages all participating libraries",
    },
    {
        "code": "library_admin",
        "name_ar": "Ù…Ø¯ÙŠØ± Ø§Ù„Ù…ÙƒØªØ¨Ø©",
        "name_fr": "Administrateur de bibliothÃ¨que",
        "name_en": "Library Administrator",
        "description": "Manages a single library",
    },
    {
        "code": "content_manager",
        "name_ar": "Ù…Ø¯ÙŠØ± Ø§Ù„Ù…Ø­ØªÙˆÙ‰",
        "name_fr": "Responsable de contenu",
        "name_en": "Content Manager",
        "description": "Creates and manages educational content",
    },
    {
        "code": "municipal_supervisor",
        "name_ar": "Ù…Ø´Ø±Ù Ø¨Ù„Ø¯ÙŠØ©",
        "name_fr": "Superviseur municipal",
        "name_en": "Municipal Supervisor",
        "description": "Supervises a single municipality",
    },
    {
        "code": "educator",
        "name_ar": "Ù…Ø±Ø¨ÙŠ",
        "name_fr": "Ã‰ducateur",
        "name_en": "Educator",
        "description": "Creates and manages learning content",
    },
    {
        "code": "team_manager",
        "name_ar": "Ù…Ø¯ÙŠØ± ÙØ±ÙŠÙ‚",
        "name_fr": "Responsable d'Ã©quipe",
        "name_en": "Team Manager",
        "description": "Manages a competition team",
    },
    {
        "code": "child_participant",
        "name_ar": "Ø·ÙÙ„ Ù…Ø´Ø§Ø±Ùƒ",
        "name_fr": "Enfant participant",
        "name_en": "Child Participant",
        "description": "Participates in learning and competitions",
    },
    {
        "code": "public_visitor",
        "name_ar": "Ø²Ø§Ø¦Ø± Ø¹Ø§Ù…",
        "name_fr": "Visiteur public",
        "name_en": "Public Visitor",
        "description": "Read-only access to published information",
    },
]

PERMISSIONS = [
    # Users
    ("users:read", "users", "read", "Read users"),
    ("users:write", "users", "write", "Create/update users"),
    ("users:delete", "users", "delete", "Delete users"),
    # Roles
    ("roles:read", "roles", "read", "Read roles"),
    ("roles:write", "roles", "write", "Manage roles"),
    # Municipalities
    ("municipalities:read", "municipalities", "read", "Read municipalities"),
    ("municipalities:write", "municipalities", "write", "Manage municipalities"),
    # Libraries
    ("libraries:read", "libraries", "read", "Read libraries"),
    ("libraries:write", "libraries", "write", "Manage libraries"),
    # Devices
    ("devices:read", "devices", "read", "Read devices"),
    ("devices:write", "devices", "write", "Manage devices"),
    # Children
    ("children:read", "children", "read", "Read children"),
    ("children:write", "children", "write", "Manage children"),
    # Champions
    ("champions:read", "champions", "read", "Read competition data"),
    ("champions:write", "champions", "write", "Manage competitions"),
    # Reports
    ("reports:read", "reports", "read", "Read reports"),
    # System
    ("system:configure", "system", "configure", "Configure system"),
]



MUNICIPALITIES = [
    {
        "code": "COM-01",
        "name_ar": "Ø¨Ù„Ø¯ÙŠØ© Ø³Ø¹ÙŠØ¯Ø© (Ø§Ù„Ù…Ø±ÙƒØ²ÙŠØ©)",
        "name_fr": "SaÃ¯da (centrale)",
        "name_en": "SaÃ¯da (central)",
        "governorate": "SaÃ¯da",
    },
    {
        "code": "COM-02",
        "name_ar": "Ø§Ù„Ø¨Ù„Ø¯ÙŠØ© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ø«Ø§Ù†ÙŠØ©",
        "name_fr": "MunicipalitÃ© pilote 2",
        "name_en": "Pilot municipality 2",
        "governorate": "SaÃ¯da",
    },
    {
        "code": "COM-03",
        "name_ar": "Ø§Ù„Ø¨Ù„Ø¯ÙŠØ© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ø«Ø§Ù„Ø«Ø©",
        "name_fr": "MunicipalitÃ© pilote 3",
        "name_en": "Pilot municipality 3",
        "governorate": "SaÃ¯da",
    },
    {
        "code": "COM-04",
        "name_ar": "Ø§Ù„Ø¨Ù„Ø¯ÙŠØ© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ø±Ø§Ø¨Ø¹Ø©",
        "name_fr": "MunicipalitÃ© pilote 4",
        "name_en": "Pilot municipality 4",
        "governorate": "SaÃ¯da",
    },
    {
        "code": "COM-05",
        "name_ar": "Ø§Ù„Ø¨Ù„Ø¯ÙŠØ© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ø®Ø§Ù…Ø³Ø©",
        "name_fr": "MunicipalitÃ© pilote 5",
        "name_en": "Pilot municipality 5",
        "governorate": "SaÃ¯da",
    },
]

AGE_CATEGORIES = [
    {
        "code": "CAT-7-9",
        "name_ar": "الفئة العمرية 7-9 سنوات",
        "name_fr": "Catégorie 7-9 ans",
        "name_en": "7-9 years",
        "min_age": 7,
        "max_age": 9,
    },
    {
        "code": "CAT-10-12",
        "name_ar": "الفئة العمرية 10-12 سنة",
        "name_fr": "Catégorie 10-12 ans",
        "name_en": "10-12 years",
        "min_age": 10,
        "max_age": 12,
    },
    {
        "code": "CAT-13-15",
        "name_ar": "الفئة العمرية 13-15 سنة",
        "name_fr": "Catégorie 13-15 ans",
        "name_en": "13-15 years",
        "min_age": 13,
        "max_age": 15,
    },
]

SUBJECTS = [
    {
        "code": "KNOWLEDGE-GENIUS",
        "name_ar": "عباقرة المعرفة",
        "name_fr": "Génie des connaissances",
        "name_en": "Knowledge Genius",
    },
    {
        "code": "YOUNG-READERS",
        "name_ar": "تحدي القراء الصغار",
        "name_fr": "Défi des jeunes lecteurs",
        "name_en": "Young Readers Challenge",
    },
    {
        "code": "SAIDA-HERITAGE",
        "name_ar": "ذاكرة وتراث سعيدة",
        "name_fr": "Mémoire et patrimoine de Saïda",
        "name_en": "Saïda Memory and Heritage",
    },
    {
        "code": "SCIENCE-CHALLENGE",
        "name_ar": "التحدي العلمي",
        "name_fr": "Défi scientifique",
        "name_en": "Scientific Challenge",
    },
    {
        "code": "DIGITAL-CREATIVITY",
        "name_ar": "الإبداع الرقمي",
        "name_fr": "Créativité numérique",
        "name_en": "Digital Creativity",
    },
    {
        "code": "LANGUAGE-CHALLENGE",
        "name_ar": "تحدي اللغات",
        "name_fr": "Défi des langues",
        "name_en": "Language Challenge",
    },
    {
        "code": "GEN-KNOWLEDGE",
        "name_ar": "الثقافة العامة",
        "name_fr": "Culture générale",
        "name_en": "General knowledge",
    },
    {
        "code": "MATH",
        "name_ar": "الرياضيات",
        "name_fr": "Mathématiques",
        "name_en": "Mathematics",
    },
    {
        "code": "ARABIC",
        "name_ar": "اللغة العربية",
        "name_fr": "Arabe",
        "name_en": "Arabic",
    },
    {
        "code": "FRENCH",
        "name_ar": "اللغة الفرنسية",
        "name_fr": "Français",
        "name_en": "French",
    },
    {
        "code": "ENGLISH",
        "name_ar": "اللغة الإنجليزية",
        "name_fr": "Anglais",
        "name_en": "English",
    },
    {
        "code": "SCIENCE",
        "name_ar": "العلوم",
        "name_fr": "Sciences",
        "name_en": "Science",
    },
    {
        "code": "HISTORY",
        "name_ar": "التاريخ",
        "name_fr": "Histoire",
        "name_en": "History",
    },
    {
        "code": "GEOGRAPHY",
        "name_ar": "الجغرافيا",
        "name_fr": "Géographie",
        "name_en": "Geography",
    },
    {
        "code": "TECHNOLOGY",
        "name_ar": "التكنولوجيا",
        "name_fr": "Technologie",
        "name_en": "Technology",
    },
    {
        "code": "DIGITAL_LITERACY",
        "name_ar": "الثقافة الرقمية",
        "name_fr": "Culture numérique",
        "name_en": "Digital literacy",
    },
    {
        "code": "ENVIRONMENT",
        "name_ar": "البيئة",
        "name_fr": "Environnement",
        "name_en": "Environment",
    },
    {
        "code": "LOGIC",
        "name_ar": "المنطق والاستدلال",
        "name_fr": "Logique et raisonnement",
        "name_en": "Logic and reasoning",
    },
]




def seed() -> None:
    db: Session = SessionLocal()
    try:
        # --- Roles ---
        role_objs = {}
        for r in ROLES:
            role = db.query(Role).filter(Role.code == r["code"]).first()
            if not role:
                role = Role(
                    code=r["code"],
                    name=r.get("name_ar", r["code"]),
                    description=r.get("description"),
                )
                db.add(role)
                db.flush()
            role_objs[r["code"]] = role

        # --- Permissions ---
        perm_objs = {}
        for code, resource, action, description in PERMISSIONS:
            perm = db.query(Permission).filter(Permission.code == code).first()
            if not perm:
                perm = Permission(
                    code=code,
                    name=description,
                    resource=resource,
                    action=action,
                    description=description,
                )
                db.add(perm)
                db.flush()
            perm_objs[code] = perm

        # Grant all permissions to super_admin
        super_admin_role = role_objs["super_admin"]
        for perm in perm_objs.values():
            exists = (
                db.query(RolePermission)
                .filter_by(role_id=super_admin_role.id, permission_id=perm.id)
                .first()
            )
            if not exists:
                db.add(RolePermission(role_id=super_admin_role.id, permission_id=perm.id))

        db.commit()

        # --- Super administrator ---
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin = User(
                username="admin",
                email="admin@saida.dz",
                password_hash=get_password_hash("Admin1234!"),
                full_name="System Administrator",
                language_preference="ar",
                is_active=True,
                is_superuser=True,
            )
            db.add(admin)
            db.flush()
        # Assign super_admin role
        already = (
            db.query(UserRole)
            .filter_by(user_id=admin.id, role_id=super_admin_role.id)
            .first()
        )
        if not already:
            db.add(UserRole(user_id=admin.id, role_id=super_admin_role.id, assigned_by=admin.id))
        db.commit()

        # --- Pilot municipalities ---
        for m in MUNICIPALITIES:
            exists = db.query(Municipality).filter(Municipality.code == m["code"]).first()
            if not exists:
                db.add(Municipality(**m))
        db.commit()
        # --- Pilot municipalities ---
        for m in MUNICIPALITIES:
            exists = db.query(Municipality).filter(Municipality.code == m["code"]).first()
            if not exists:
                db.add(Municipality(**m))
        db.commit()

        # --- Age categories ---
        for ac in AGE_CATEGORIES:
            exists = db.query(AgeCategory).filter(AgeCategory.code == ac["code"]).first()
            if not exists:
                db.add(AgeCategory(**ac))
        db.commit()

        # --- Subjects ---
        for s in SUBJECTS:
            exists = db.query(Subject).filter(Subject.code == s["code"]).first()
            if not exists:
                db.add(Subject(**s))
        db.commit()


        # --- Central library (SaÃ¯da) ---
        central_mun = db.query(Municipality).filter(Municipality.code == "COM-01").first()
        if central_mun:
            central_lib = (
                db.query(Library).filter(Library.code == "BC-SAIDA-L01").first()
            )
            if not central_lib:
                db.add(
                    Library(
                        code="BC-SAIDA-L01",
                        name_ar="Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø§Ù„Ø¹Ù…ÙˆÙ…ÙŠØ© Ø§Ù„Ù…Ø±ÙƒØ²ÙŠØ© Ù„Ø³Ø¹ÙŠØ¯Ø©",
                        name_fr="BibliothÃ¨que publique centrale de SaÃ¯da",
                        name_en="Central Public Library of SaÃ¯da",
                        municipality_id=central_mun.id,
                        address="Ø³Ø¹ÙŠØ¯Ø©ØŒ ÙˆÙ„Ø§ÙŠØ© Ø³Ø¹ÙŠØ¯Ø©ØŒ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±",
                        library_type="central",
                        supervisor_id=admin.id,
                        is_active=True,
                    )
                )
            db.commit()

        print("Seed data loaded successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
