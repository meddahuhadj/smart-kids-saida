# Vercel + Neon Deployment - SMART KIDS SAÏDA

## Vue d'ensemble
Déploiement gratuit utilisant :
- **Vercel** : Hébergement frontend statique + Functions (gratuit)
- **Neon PostgreSQL** : Base de données serverless (gratuit tier)

## Configuration requise

### 1. Préparation du frontend
```bash
# Aller dans le dossier frontend
cd frontend

# Installer les dépendances
npm install

# Générer le build de production
npm run build
```

### 2. Configuration des variables d'environnement Vercel

Ajouter ces variables dans le tableau de bord Vercel :
- `DATABASE_URL` : `postgresql://neondb_owner:npg_ejwyhq4F3CWO@ep-muddy-snow-bdqzczo3-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require`
- `VITE_API_URL` : URL de votre API backend (sera définie après déploiement backend)
- `SECRET_KEY` : Clé secrète aléatoire (générer avec `openssl rand -hex 32`)

### 3. Déploiement frontend

```bash
# Se connecter à Vercel
vercel login

# Déployer le frontend
vercel --prod
```

### 4. Déploiement backend (FastAPI sur Vercel)

Créer un fichier `api/route.py` ou utiliser les Serverless Functions de Vercel.

Exemple de structure :
```
frontend/     # Déployé sur Vercel
backend/      # Déployé sur Vercel ou Railway/Railway
```

### 5. Configuration Neon PostgreSQL

La base de données est déjà configurée avec l'URL :
```
postgresql://neondb_owner:npg_ejwyhq4F3CWO@ep-muddy-snow-bdqzczo3-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

**Étapes Neon :**
1. Créer un compte Neon (gratuit)
2. Créer un nouveau projet
3. Obtenir la connexion URL
4. Exécuter les migrations :
```bash
# Installer la CLI Neon
npm install -g neon

# Lier le projet
neon link

# Appliquer les migrations
nepg migrate up
```

### 6. Variables d'environnement essentielles

Créer un fichier `.env.local` dans `frontend/` :
```
VITE_API_URL=https://votre-api.vercel.app
VITE_APP_NAME=SMART KIDS SAÏDA
VITE_DEFAULT_LANGUAGE=ar
```

### 7. Points d'attention

✅ **PWA** : Déjà configuré avec vite-plugin-pwa
✅ **RTL** : Mode arabe supporté (dir: "rtl")
✅ **Icons** : icônes 192x192 et 512x512 configurées
⚠️ **SSL** : Neon nécessite `sslmode=require&channel_binding=require`
⚠️ **CORS** : Autoriser l'origine Vercel sur le backend

### 8. Rollback

En cas de problème :
```bash
# Rollback Vercel
vercel rollback

# Ou restaurer .env.example
cp .env.example .env