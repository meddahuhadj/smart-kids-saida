# Backend Deployment - FastAPI on Vercel

## Structure du backend pour Vercel

```
backend/
├── app/
│   ├── main.py          # Point d'entrée FastAPI
│   ├── api/            # Routes API
│   ├── db/             # Base de données
│   └── ...             # Autres modules
├── requirements.txt
├── api/                # Functions Vercel
│   └── routes.py
├── .env.production
└── vercel.json
```

## 1. Configuration FastAPI pour Vercel

### `backend/app/main.py`
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

app = FastAPI(
    title="SMART KIDS SAÏDA API",
    description="API pour la plateforme d'éducation numérique",
    version="1.0.0"
)

# CORS - Autoriser l'origine Vercel
allowed_origins = os.getenv("CORS_ORIGINS", "").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in allowed_origins if o],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import des routes
from app.api.v1 import routes as v1_routes
app.include_router(v1_routes.router, prefix="/api/v1")

@app.get("/")
async def root():
    {"message": "SMART KIDS SAÏDA API is running"}
```

### `backend/app/api/v1/routes.py`
```python
from fastapi import APIRouter

router = APIRouter(prefix="/v1", tags=["v1"])

@router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "smart-kids-api"}

@router.get("/status")
async def status():
    return {
        "service": "smart-kids-saida",
        "version": "1.0.0",
        "environment": os.getenv("APP_ENV", "development")
    }
```

## 2. Requirements pour Vercel

### `backend/requirements.txt`
```
fastapi
uvicorn[standard]
psycopg2-binary
sqlalchemy
alembic
python-jose-cryptography
passlib[bcrypt]
```

### `backend/vercel.json`
```json
{
  "frameworkSettings": {
    "python": {
      "runtime": "python3.11"
    }
  },
  "functions": {
    "api/**/*.py": {
      "runtime": "python3.11"
    }
  }
}
```

## 3. Variables d'environnement backend

### `.env.production` (backend)
```env
# Application
APP_NAME=SMART KIDS SAÏDA
APP_ENV=production
DEFAULT_LANGUAGE=ar
SUPPORTED_LANGUAGES=ar,fr,en

# Database - Neon PostgreSQL
DATABASE_URL=postgresql://neondb_owner:npg_ejwyhq4F3CWO@ep-muddy-snow-bdqzczo3-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require

# Security
SECRET_KEY=change-this-to-a-strong-random-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# CORS
CORS_ORIGINS=http://localhost:5173,https://votre-projet.vercel.app

# File storage
MAX_UPLOAD_SIZE_MB=50
UPLOAD_DIR=/tmp/uploads
```

## 4. Migration Neon PostgreSQL

### Installation CLI Neon
```bash
# Installer globalement
npm install -g neon

# Lier le projet Neon
neon link

# Vérifier la connexion
neon db connect
```

### Créer la base et appliquer migrations
```bash
# Créer une nouvelle migration
nepg migration create initial

# Appliquer les migrations
nepg migrate up

# Vérifier l'état
nepg migration status
```

### Structure des migrations
```
database/
├── migrations/
│   ├── versions/
│   │   ├── 20240101_001_initial.py
│   │   └── ...
│   └─── head.py
├── seed/
│   └── run.py
└── alembic.ini
```

## 5. Seed data initial

### `database/seed/run.py`
```python
from datetime import datetime
from app.db.session import SessionLocal
from app.models.user import User
from app.models.module import Module
from sqlalchemy import select

def run():
    db = SessionLocal()
    
    # Vérifier si des données existent déjà
    if db.scalar(select(User).limit(1)):
        print("Données déjà initialisées")
        db.close()
        return
    
    # Créer un super admin
    admin = User(
        email="admin@smartkids.saida",
        full_name="Super Admin",
        language="ar",
        is_superuser=True,
        is_active=True
    )
    admin.hash_password("admin123")  # À hacher avec Argon2id
    
    db.add(admin)
    db.commit()
    
    # Créer des modules initiaux
    modules = [
        Module(name="library", title="Bibliothèque", language="ar", description="Accès aux livres numériques"),
        Module(name="elearning", title="E-learning", language="ar", description="Cours en ligne"),
        Module(name="games", title="Jeux éducatifs", language="ar", description="Jeux pédagogiques"),
    ]
    
    for module in modules:
        db.add(module)
    
    db.commit()
    print "Seed data initialisé avec succès")
    
    db.close()

if __name__ == "__main__":
    run()
```

## 6. Configuration CORS cross-deployment

### Problème : Frontend Vercel → Backend Vercel Functions

Lorsqu'on déploie les deux sur Vercel, il faut configurer :

1. **Backend Vercel** : 
   - Variable `CORS_ORIGINS` doit inclure l'URL du frontend Vercel
   - Exemple : `https://smart-kids-saida.vercel.app`

2. **Frontend .env** :
   ```env
   VITE_API_URL=https://smart-kids-saida.vercel.app/api
   ```

3. **Proxy dev** (déjà dans vite.config.ts) :
   ```js
   server: {
     proxy: {
       "/api": "http://localhost:8000"
     }
   }
   ```

## 7. Guide de déploiement complet

### Étape par étape

#### Étape 1 : Préparer le frontend
```bash
cd frontend
npm install
npm run build
```

#### Étape 2 : Déployer le frontend Vercel
```bash
vercel login
vercel --prod
# Noter l'URL générée : https://smart-kids-saida.vercel.app
```

#### Étape 3 : Préparer le backend
```bash
cd backend
# Vérifier requirements.txt
# Vérifier que main.py et routes.py existent
```

#### Étape 4 : Déployer le backend Vercel
```bash
vercel login
vercel --prod --directory backend
# Noter l'URL : https://backend-smart-kids.vercel.app
```

#### Étape 5 : Configurer les variables
Sur le dashboard Vercel pour le backend :
- `DATABASE_URL` = URL Neon
- `SECRET_KEY` = clé secrète
- `CORS_ORIGINS` = `https://smart-kids-saida.vercel.app`

Sur le dashboard Vercel pour le frontend :
- `VITE_API_URL` = `https://backend-smart-kids.vercel.app/api`

#### Étape 6 : Migrations et seed
```bash
# Depuis n'importe où
nepg migrate up
python -m database.seed.run
```

#### Étape 7 : Tester
```bash
# Health check du backend
curl https://backend-smart-kids.vercel.app/api/v1/health

# Vérifier le PWA
# Ouvrir https://smart-kids-saida.vercel.app
# Vérifier icons, manifest, service worker
```

## 8. Dépannage courant

### Problème : Base de données connection refused
- Vérifier que `DATABASE_URL` est correct
- Neon nécessite `sslmode=require&channel_binding=require`
- Vérifier que le projet Neon n'est pas en pause

### Problème : CORS error
- Ajouter l'origine frontend à `CORS_ORIGINS` backend
- Vérifier que la requête vient bien de l'URL Vercel

### Problème : PWA ne se registre pas
- Vérifier que le service worker est servi en HTTPS
- Vérifier les icônes dans `/public/icons/`
- Vérifier le manifest.json accessible

### Problème : Mode offline ne fonctionne pas
- Vérifier l'IndexedDB dans le navigateur
- Vérifier la cache Workbox configuration
- Vérifier `clientsClaim` et `skipWaiting`