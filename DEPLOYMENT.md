# Déploiement Frontend - SMART KIDS SAÏDA

## Déploiement Vercel (Gratuit)

### Prérequis
- Compte Vercel (gratuit)
- Le projet est déjà configuré pour le PWA

### Étapes de déploiement

1. **Connecter le dépôt**
   ```bash
   # Installer Vercel CLI
   npm install -g vercel
   
   # Se connecter
   vercel login
   
   # Déployer
   vercel
   ```

2. **Configuration requise**
   - Framework: Vite
   - Output Directory: `dist`
   - Build Command: `npm run build`
   - Install Command: `npm install`

3. **Variables d'environnement**
   Ajouter dans Vercel Dashboard > Project > Settings > Environment Variables:
   - `VITE_API_URL` - URL de votre backend API (ex: https://api.votreprojet.vercel.app)
   - `VITE_APP_NAME` - Nom de l'application
   - `VITE_DEFAULT_LANGUAGE` - langue par défaut (ar)

### PWA Configuration

Le projet est déjà configuré avec `vite-plugin-pwa`:
- Manifest généré automatiquement
- Service Worker avec Workbox
- Icons en 192x192 et 512x512 pixels
- Support offline avec cache stratégique

### Points importants

1. **RTL (Arabic)** - Le projet est configuré en mode RTL (`dir: "rtl"` dans vite.config.ts)
2. **Icons** - Placer les icônes dans `/frontend/public/icons/`
3. **CORS** - Configurer les origines autorisées pour l'API backend

### Structure des fichiers PWA

```
public/
├── manifest.json     # Généré automatiquement
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── robots.txt
```

### Déploiement backend séparé

Le backend FastAPI nécessitera un déploiement séparé:
- Option 1: Vercel Functions (si < 100 req/s)
- Option 2: Railway, Render, ou Fly.io
- Option 3: Hébergement classique avec Neon PostgreSQL