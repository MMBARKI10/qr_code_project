# Déploiement production complet — guide pas à pas

Objectif : **frontend et backend en HTTPS publics**, **QR lisibles depuis n’importe quel téléphone**, **page produit qui s’ouvre après scan**, configuration **stable**, images **durables** (Cloudinary ou S3).

---

## 1. Choix des plateformes (simple + HTTPS)

| Besoin | Plateforme recommandée | Pourquoi |
|--------|-------------------------|----------|
| **Frontend Next.js** | **[Vercel](https://vercel.com)** | Gratuit (Hobby), HTTPS automatique, lien GitHub en quelques clics, parfait pour Next.js. |
| **Backend Express** | **[Railway](https://railway.app)** | Déploiement Docker/Nixpacks simple, variables d’environnement claires, MySQL en plugin. Tarification souvent **usage** (souvent quelques dollars/mois après crédit d’essai — vérifier les tarifs du moment). |
| **Alternative backend gratuite mais limitée** | **[Render](https://render.com)** | Service Web gratuit possible, mais **mise en veille** après inactivité → premier scan peut être **lent ou échouer**. Peu adapté aux QR clients si vous visez le gratuit strict. |

**Base de données** : MySQL **sur Railway** (plugin « MySQL » dans le même projet) ou base managée externe (toujours avec `DB_*` Sequelize).

Sécurité : Vercel et Railway/Render fournissent **HTTPS** ; ne servez jamais l’API ni le front en HTTP nu en production.

---

## 2. QR codes « valides définitivement »

Les QR encodent une URL fixe du type `https://votre-api…/scan/qr-xxx`.

- Ils restent valides **tant que cette URL HTTPS reste la même** (même domaine, même chemin `/scan/...`).
- Pour une marque sérieuse : achetez un **nom de domaine** et configurez :
  - **Sous-domaine API** : `api.votredomaine.com` → Railway (backend),
  - **Sous-domaine site** : `www.votredomaine.com` → Vercel (frontend).
- Mettez ensuite **`BACKEND_URL`** et **`NEXT_PUBLIC_API_URL`** sur ce domaine API : les anciens QR imprimés restent bons si vous ne changez plus ce domaine.

---

## 3. Connecter le dépôt GitHub

1. Créez un dépôt GitHub (vide ou avec ce projet).
2. En local, dans la racine du monorepo :

```bash
git init
git add .
git commit -m "Initial commit: Oasis QR monorepo"
git branch -M main
git remote add origin https://github.com/VOTRE_USER/VOTRE_REPO.git
git push -u origin main
```

3. Sur **Vercel** et **Railway**, choisissez **Deploy from GitHub** et autorisez l’application à accéder au dépôt.

---

## 4. Déployer la base MySQL (Railway)

1. [Railway](https://railway.app) → **New Project** → **Provision MySQL** (ou équivalent).
2. Ouvrez la base → onglet **Variables** : notez host, user, password, database, port (souvent nommés `MYSQLHOST`, `MYSQLUSER`, etc., selon le template).

**Correspondance Sequelize** (variables à mettre sur le **service backend**, pas sur MySQL seul) :

| Variable app | Exemple Railway |
|--------------|-----------------|
| `DB_HOST` | valeur « host » MySQL |
| `DB_USER` | utilisateur |
| `DB_PASS` | mot de passe |
| `DB_NAME` | nom de la base |

Si le port MySQL n’est pas `3306`, Sequelize peut nécessiter une URL ou option `port` — ce projet utilise host/user/pass/name ; pour un port custom il faudrait étendre `backend/src/config/database.js` (non fait ici ; Railway MySQL utilise en général 3306 en interne).

---

## 5. Déployer le backend (Railway)

1. **New** → **GitHub Repo** → sélectionnez le repo.
2. **Settings** du service :
   - **Root Directory** : `backend`
   - **Build** : Dockerfile (le fichier `backend/Dockerfile` est fourni) **ou** build Nixpacks avec commande `npm install && npm start`.
3. **Networking** → **Generate Domain** → copiez l’URL HTTPS (ex. `https://oasis-api-production.up.railway.app`). C’est votre **`BACKEND_URL`** / **`PUBLIC_API_URL`**.

### Variables d’environnement — backend (valeurs exactes à renseigner)

Remplacez les exemples par **vos** URLs réelles (sans `/` à la fin).

| Variable | Obligatoire | Exemple |
|----------|-------------|---------|
| `PORT` | Souvent non (Railway injecte) | — |
| `DB_HOST` | Oui | fourni par MySQL Railway |
| `DB_USER` | Oui | idem |
| `DB_PASS` | Oui | idem |
| `DB_NAME` | Oui | idem |
| `JWT_SECRET` | Oui | longue chaîne aléatoire (32+ caractères) |
| `BACKEND_URL` | **Oui** | `https://xxxx.up.railway.app` |
| `FRONTEND_URL` | **Oui** | `https://xxxx.vercel.app` (après 1er déploiement Vercel, voir §7) |
| `CORS_ORIGINS` | Optionnel | Ex. `https://xxxx.vercel.app` ou previews si besoin |
| `TRUST_PROXY_HOPS` | Optionnel | `1` (défaut logique derrière proxy) |

**Images durables — Cloudinary** (recommandé, gratuit pour démarrer) :

| Variable | Description |
|----------|-------------|
| `CLOUDINARY_URL` | Copié depuis le dashboard Cloudinary (format `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`) |
| `CLOUDINARY_FOLDER` | Optionnel, défaut `oasis-products` |

**Ou S3** :

| Variable | Description |
|----------|-------------|
| `AWS_REGION` | ex. `eu-west-3` |
| `AWS_ACCESS_KEY_ID` | clé IAM |
| `AWS_SECRET_ACCESS_KEY` | secret IAM |
| `S3_BUCKET` | nom du bucket |
| `S3_KEY_PREFIX` | Optionnel, défaut `products` |
| `S3_PUBLIC_BASE_URL` | Optionnel si vous utilisez CloudFront ou URL custom |

Si **aucune** de ces variables Cloudinary/S3 n’est définie, l’API utilise le dossier **`uploads/`** sur le disque du conteneur (fichiers **non garantis** après redémarrage sans volume).

### Commandes utiles (backend)

En local (avec `.env` renseigné) :

```bash
cd backend
npm install
npm run dev
```

**Seed** une fois la base joignable depuis votre machine ou via shell Railway :

```bash
cd backend
npm run seed
```

Sur Railway : **Service backend** → **Shell** ou CLI :

```bash
railway login
railway link   # lier au projet
railway run --service VOTRE_SERVICE_BACKEND npm run seed
```

(Le nom exact du service dépend de votre projet.)

---

## 6. Déployer le frontend (Vercel)

1. [vercel.com](https://vercel.com) → **Add New** → **Project** → import GitHub.
2. **Root Directory** : `frontend`.
3. **Framework Preset** : Next.js (auto).
4. Ajoutez les **variables d’environnement** (Production + Preview si besoin) :

| Variable | Obligatoire | Exemple |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | **Oui** | **Exactement** la même URL HTTPS que `BACKEND_URL` (sans `/` final) |
| `BACKEND_API_URL` | Optionnel | Souvent **identique** à `NEXT_PUBLIC_API_URL` pour les routes `/api/products/*` |

5. **Deploy**. Notez l’URL du site : `https://votre-app.vercel.app`.

6. Retournez sur **Railway → backend** et mettez **`FRONTEND_URL`** = cette URL Vercel (sans `/` final). **Redéployez** le backend si nécessaire.

### Commandes utiles (frontend)

```bash
cd frontend
npm install
npm run dev
```

CLI Vercel (optionnel) :

```bash
npm i -g vercel
cd frontend
vercel login
vercel --prod
```

---

## 7. Liste consolidée des variables (copier-coller mental)

**Backend**

- `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`
- `JWT_SECRET`
- `BACKEND_URL` = URL publique API
- `FRONTEND_URL` = URL publique site Next
- Optionnel : `CORS_ORIGINS`, `TRUST_PROXY_HOPS`
- Images : `CLOUDINARY_URL` (+ `CLOUDINARY_FOLDER`) **ou** bloc `AWS_*` + `S3_BUCKET` (+ `S3_PUBLIC_BASE_URL`)

**Frontend (Vercel)**

- `NEXT_PUBLIC_API_URL` = même URL que `BACKEND_URL`
- `BACKEND_API_URL` = souvent identique

---

## 8. Cloudinary — étapes rapides

1. Créez un compte sur [cloudinary.com](https://cloudinary.com).
2. Dashboard → **API Keys** → copiez **`CLOUDINARY_URL`**.
3. Collez-la dans les variables Railway du **backend**.
4. Redéployez le backend. Les nouvelles images produit seront des URLs `https://res.cloudinary.com/...` stockées en base ; le front les affiche via `resolveMediaUrl`.

---

## 9. AWS S3 — points importants

1. Créez un bucket dans la région choisie (`AWS_REGION`).
2. IAM : utilisateur avec `s3:PutObject` sur `arn:aws:s3:::bucket/products/*`.
3. Accès lecture publique : soit **politique de bucket** autorisant `s3:GetObject` sur `products/*`, soit **CloudFront** et dans ce cas renseignez `S3_PUBLIC_BASE_URL` avec l’URL CloudFront.
4. Les ACL publiques sont souvent désactivées ; préférez la politique de bucket (voir doc AWS).

---

## 10. Tester le flux complet (ordinateur)

1. `https://VOTRE_API/scan/qr-gommage-001` (ou un `qrCodeId` présent en base après seed) → doit rediriger vers  
   `https://VOTRE_FRONT/product/<uuid>`.
2. La page produit doit charger sans erreur ; les images Cloudinary/S3 doivent s’afficher en HTTPS absolu.

---

## 11. Tester sur téléphone (scan réel)

1. Déconnectez le téléphone du Wi‑Fi du PC si vous testiez en LAN ; utilisez **4G/5G** ou un autre réseau.
2. Générez ou imprimez un QR depuis l’admin avec **`NEXT_PUBLIC_API_URL`** déjà en **production** (pas localhost).
3. Scannez avec l’appareil photo ou Google Lens :
   - ouverture du lien `https://VOTRE_API/scan/...`
   - redirection puis affichage de la fiche produit sur **`FRONTEND_URL`**.
4. Si ça échoue : vérifiez que `BACKEND_URL`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL` sont **sans slash final**, que le backend est **démarré**, et que la base contient le produit (`npm run seed`).

---

## 12. Fichiers utiles dans ce dépôt

| Fichier | Rôle |
|---------|------|
| `backend/Dockerfile` | Image Docker pour Railway / autres |
| `backend/.env.example` | Modèle variables backend (+ Cloudinary / S3) |
| `frontend/.env.example` | Modèle variables frontend |
| `frontend/vercel.json` | Optionnel (région Next.js, etc.) |
| `.github/workflows/ci.yml` | CI build frontend |

---

## 13. Pourquoi je ne « déploie pas » à votre place

Le déploiement nécessite **votre compte** GitHub, Vercel et Railway (paiement/carte selon la plateforme). Ce guide vous donne l’ordre exact des actions et les variables à copier une fois vos URLs générées.

Après la première mise en ligne, chaque `git push` sur la branche reliée redéploie automatiquement **si** vous avez activé l’intégration GitHub sur Vercel et Railway.
