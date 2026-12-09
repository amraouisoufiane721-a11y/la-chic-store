# La Chic Store — Configuration de l'administration

## Architecture
- Site statique Vite/React + fonctions Vercel dans `/api`.
- Catalogue : un document JSON dans Vercel Blob (store public), photos dans le même store.
- Compte admin et sauvegardes : store Vercel Blob privé.
- Authentification : mot de passe haché (scrypt), session signée HMAC dans un cookie HttpOnly / Secure / SameSite=Strict, protection CSRF par en-tête `X-LCS-Request`.

## Mise en place (Vercel, plan gratuit)
1. Créer deux stores Blob : un **public**, un **privé**.
2. Ajouter les variables de `.env.example` dans Vercel (les deux jetons Blob, `SESSION_SECRET`, `SETUP_SECRET`).
3. Déployer, puis ouvrir `/admin/setup`, saisir le `SETUP_SECRET`, créer le compte (mot de passe ≥ 12 caractères, lettres et chiffres).
4. Supprimer `SETUP_SECRET` dans Vercel après la création. La page de configuration se ferme définitivement dès qu'un compte existe.
5. Se connecter sur `/admin/login`.

## Migration depuis l'ancien JSON
Réglages > Importer : choisir le fichier de sauvegarde. Les photos intégrées sont envoyées vers le stockage en ligne ; en cas d'échec d'une photo, l'import est annulé. Un même fichier ne peut pas être importé deux fois.

## Limites et coûts
- Plan Hobby : 1 000 000 d'invocations de fonctions/mois, 1 Go de stockage Blob, 10 000 opérations Blob simples/mois. Au-delà, Blob est suspendu jusqu'au mois suivant (ou 30 jours selon les quotas).
- Le plan Hobby est prévu pour un usage non commercial : vérifier les conditions de Vercel avant un lancement commercial (plan Pro : 20 $/mois par membre).
- Le limiteur de tentatives de connexion est en mémoire, par instance : il est efficace contre le bruit courant mais pas garanti à l'échelle. Recommandation : ajouter une règle de limitation de débit Vercel (WAF) sur `/api/auth/login`.

## Commandes
- `npm run typecheck` · `npm run lint` · `npm run build`
- Tests API et navigateur : voir le harnais de test (hors dépôt).
