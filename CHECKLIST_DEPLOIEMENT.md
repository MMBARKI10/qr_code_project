# Checklist déploiement — ordre exact, pièges, vérifications, test téléphone

Gardez ce fichier ouvert pendant le déploiement. Complément narratif : `DEPLOYMENT.md`.

---

## Ordre exact des étapes (ne pas inverser)

| # | Étape | Pourquoi cet ordre |
|---|--------|---------------------|
| 1 | Code poussé sur **GitHub** (`main` à jour) | Vercel et Railway lisent le repo. |
| 2 | **MySQL** créée (Railway plugin ou autre) | Le backend ne peut pas démarrer sans `DB_*`. |
| 3 | Service **backend** déployé (Root = `backend`) + domaine HTTPS Railway | Vous obtenez l’URL **`BACKEND_URL`**. |
| 4 | Variables **backend** renseignées (DB, JWT, `BACKEND_URL`, Cloudinary/S3 optionnel) | Sans ça : crash ou mauvaises URLs dans les QR serveur. |
| 5 | **`npm run seed`** exécuté **une fois** contre cette base prod (Railway Shell ou local avec tunnel, selon votre setup) | Produits + `qrCodeId` présents pour `/scan/...`. |
| 6 | Test **direct navigateur** : `https://VOTRE_API/scan/<qrCodeId>` | Valide scan + redirect avant le front. |
| 7 | Service **frontend** sur **Vercel** (Root = `frontend`) + `NEXT_PUBLIC_API_URL` | QR générés dans l’admin = URL publique. |
| 8 | Variable **`FRONTEND_URL`** sur le backend = URL HTTPS Vercel (sans `/` final) | Sinon redirection après scan vers localhost ou mauvais domaine. |
| 9 | **`CORS_ORIGINS`** si vous utilisez une URL Vercel différente ou des previews | Sinon appels API depuis le navigateur peuvent être bloqués. |
| 10 | Redéploiement backend après mise à jour `FRONTEND_URL` | Les vars ne s’appliquent qu’au runtime. |
| 11 | Tests **navigateur** complets (voir § Vérifications finales). | |
| 12 | Test **téléphone en 4G** (voir § Test téléphone). | |

**Ne faites pas** : déployer le front avant d’avoir une URL API HTTPS stable et un seed sur la bonne base.

---

## Erreurs fréquentes à éviter

1. **Slash final** dans `BACKEND_URL`, `FRONTEND_URL`, `NEXT_PUBLIC_API_URL` → risque de double `//` ou redirects bizarres. Toujours **sans** `/` à la fin : `https://api.example.com` ✅  
2. **`FRONTEND_URL` encore en `http://localhost:3000`** après déploiement → le téléphone arrive sur une page inaccessible.  
3. **`NEXT_PUBLIC_API_URL` absent ou localhost sur Vercel** → les QR générés dans l’admin encodent encore `localhost` après build. Il faut la variable **sur Vercel** puis **redéployer** le front.  
4. **Oublier le seed en prod** → `/scan/qr-gommage-001` répond 404.  
5. **Backend qui crash au démarrage** (MySQL inaccessible, mauvais `DB_HOST`) → scans en erreur 502/503. Consulter les logs Railway.  
6. **Pas de Cloudinary/S3** → images OK jusqu’au prochain redémarrage du conteneur si vous comptez sur `uploads/` local.  
7. **Tester uniquement en Wi‑Fi sur le même LAN que le PC** → ça masque les problèmes `localhost`. Le test de vérité est **4G**.  
8. **Confondre `qrCodeId` et `id` UUID** dans l’URL du QR : le chemin scan est **`/scan/<qrCodeId>`** (ex. `qr-gommage-001`), pas l’UUID produit.

---

## Vérifications après chaque étape

### Après étape 1 — GitHub

- [ ] Le dépôt contient bien les dossiers `frontend/` et `backend/`.
- [ ] Branche utilisée par Vercel/Railway (souvent `main`) est à jour.

### Après étape 2–3 — MySQL + backend déployé

- [ ] Logs Railway du backend : démarrage sans erreur Sequelize répétée (une erreur connexion = revoir `DB_*`).
- [ ] `GET https://VOTRE_API/` affiche un message type « API is running ».

### Après étape 4–5 — Variables + seed

- [ ] `GET https://VOTRE_API/api/products` renvoie une liste JSON (ou au moins pas 503).
- [ ] Les logs ne montrent pas d’erreur au seed.

### Après étape 6 — Test scan brut

- [ ] Dans le navigateur (PC) : `https://VOTRE_API/scan/qr-gommage-001` (ou un `qrCodeId` réellement seedé) → **redirection 302** vers `https://VOTRE_FRONT/product/<uuid>`.

### Après étape 7–8 — Vercel + `FRONTEND_URL`

- [ ] Le site Vercel charge la page d’accueil / admin.
- [ ] Rouvrir le test scan : la redirection doit pointer vers **le domaine Vercel** (ou votre domaine custom), **pas** localhost.

### Après étape 11 — Navigateur

- [ ] Page produit : `https://VOTRE_FRONT/product/<uuid>` s’affiche, pas d’erreur « Backend unreachable ».
- [ ] Images produit visibles (URLs `https://res.cloudinary.com/...` ou S3, ou `/uploads` si vous gardez le disque).

---

## Comment vérifier que les QR ne pointent PAS vers localhost

1. **Depuis l’admin prod** (connecté au site **Vercel**, pas `localhost:3000`) : page Bibliothèque QR ou produit — le texte sous le QR doit afficher une URL du type  
   `https://votre-api…/scan/qr-…`  
   Si vous voyez `http://localhost` → **`NEXT_PUBLIC_API_URL`** (ou `NEXT_PUBLIC_SCAN_API_BASE_URL`) manque ou est faux sur **Vercel**, ou vous consultez encore le site en local.

2. **Sans ouvrir l’admin** : générez un QR de test, ou scannez avec un lecteur qui **affiche l’URL avant d’ouvrir** — l’hôte doit être votre domaine API public.

3. **Après changement d’une variable `NEXT_PUBLIC_*`** : déclencher un **nouveau déploiement** Vercel (les valeurs sont figées au build).

---

## Accompagnement — test final téléphone (4G)

Faites ces sous-étapes **dans l’ordre** :

1. Coupez le **Wi‑Fi** du téléphone ; activez **données mobiles (4G/5G)**.
2. Ouvrez le navigateur du téléphone ; chargez `https://VOTRE_FRONT` pour vérifier que le site répond.
3. Scannez le QR (appareil photo, Google Lens, ou app QR).
4. Contrôlez que le lien proposé commence par **`https://`** et par **votre API publique**, pas `localhost`.
5. Validez l’ouverture : vous devez arriver sur **la page produit** en une redirection courte.
6. Vérifiez que **l’image produit** s’affiche (pas d’icône cassée).
7. Si échec : noter le message exact (DNS, certificat, timeout, 404) → voir `DEPLOYMENT.md` + logs Railway / Vercel.

**Critères de succès** : pas d’erreur réseau, pas de dépendance au PC ; comportement identique entre Wi‑Fi PC et 4G téléphone pour les URLs publiques.

---

## Après déploiement : remplacer les anciens QR « localhost »

1. **Sur les supports déjà imprimés** : les anciens QR encodant `localhost` **ne peuvent pas** être « migrés » magiquement — il faut **réimprimer** ou **recoller** une étiquette avec un **nouveau QR** généré depuis l’admin **production**.
2. **Dans le système** :
   - Définissez et gardez **`NEXT_PUBLIC_API_URL`** = URL API prod sur Vercel.
   - Regénérez / retéléchargez les PNG depuis **Bibliothèque QR** en prod.
3. **Communication interne** : détruisez ou archivez les fichiers PNG anciens pour éviter qu’on réimprime par erreur les versions localhost.
4. Si vous adoptez plus tard un **domaine custom** pour l’API : tous les QR imprimés avec l’ancienne URL Railway/Vercel deviennent obsolètes — à prévoir une campagne de réimpression ou garder l’ancien sous-domaine actif en redirection permanente (configuration DNS / proxy hors scope du code).

---

## Rappel chemins utiles dans le projet

| Fichier | Contenu |
|---------|---------|
| `DEPLOYMENT.md` | Guide détaillé plateformes et variables |
| `backend/.env.example` | Modèle variables backend + Cloudinary/S3 |
| `frontend/.env.example` | Modèle variables frontend |
