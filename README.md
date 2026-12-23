# Projet AAW · Troc et vente entre étudiants

Le projet du [sujet 15](sujet-15-troc-vente.md) centralise les petites annonces de la promo dans un site React et un bot Discord. L’API Express utilise le [tableur Google Sheets du groupe](backend/SCHEMA.md).

## Démarrage local

Installer Docker et le plugin Compose, puis copier la configuration depuis la racine du dépôt.

```bash
test -f .env || cp .env.example .env
```

Configurer `GOOGLE_SHEET_ID`, partager le tableur avec le compte de service Google en tant qu’éditeur, et placer son JSON dans `backend/google_credentials.json` ou définir `GOOGLE_CREDENTIALS_FILE` avec son chemin. Ce fichier doit être lisible dans les conteneurs par l’utilisateur Node (UID 1000). Le conserver hors Git.

Renseigner les identifiants OAuth Discord et enregistrer `DISCORD_REDIRECT_URI` dans l’application Discord. Garder la valeur `http://localhost:5173/auth/callback` pour le port par défaut. Renseigner `MAX_PRICE` et `MAX_ACTIVE_LISTINGS` avec les valeurs remises en séance. Une annonce « Disponible » compte dans le maximum d’annonces actives.

```bash
docker compose up --build -d
docker compose ps
```

Le site est sur [localhost:5173](http://localhost:5173). `FRONTEND_PORT` et `BACKEND_PORT` règlent les ports locaux. [Le contrôle de vie de l’API](http://localhost:3000/api/health) vérifie que le processus répond. L’accès au tableur se vérifie séparément avec `GET /api/annonces`. Voir le [contrat des routes](backend/API.md).

## Bot Discord

Renseigner `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` et `BOT_PREFIX` dans le même `.env`. Inviter l’application Discord sur le serveur de test avec les accès `bot` et `applications.commands`, puis définir `BOT_API_TOKEN` avec une valeur aléatoire dédiée obtenue par `openssl rand -hex 32`. Lancer le profil Discord.

```bash
docker compose --profile discord up --build -d
docker compose --profile discord logs bot
```

Remplacer `abc` par le trigramme du groupe. Les commandes de modification nécessitent une session du site encore valide.

| Commande | Paramètres | Action |
| --- | --- | --- |
| `/abc-annonces` | `categorie` | Liste les annonces disponibles de la catégorie. |
| `/abc-publier` | `objet`, `categorie`, `prix`, `etat`, `description` facultative | Publie une annonce du vendeur connecté. |
| `/abc-vendu` | `annonce` | Marque une annonce du vendeur connecté comme vendue. |

## Hébergement

Sur l’hôte Docker, régler `APP_ENV=production` dans `.env` et définir `DISCORD_REDIRECT_URI` sur l’URL HTTPS publique suivie de `/auth/callback`. Ajouter la même URL dans l’application Discord. Configurer le proxy HTTPS de l’hôte pour envoyer les requêtes vers `127.0.0.1:5173` (ou `FRONTEND_PORT`). Lancer une seule instance du backend : elle applique le quota aux écritures du site et du bot avant de modifier le tableur. Le conteneur frontend sert les fichiers React et envoie les requêtes `/api/` vers Express sur le réseau interne.

```bash
docker compose --profile discord up --build -d
docker compose --profile discord ps
```

## Démonstration

Utiliser le serveur Discord de test et deux comptes, dont un administrateur. Choisir les valeurs limites du sujet pour les vérifications.

1. Un visiteur consulte le catalogue et combine catégorie, statut et bornes de prix via `GET /api/annonces`.
2. Un vendeur se connecte via Discord. Le menu affiche son compte et « Modifier ». Publier une annonce, puis dépasser successivement le prix et le nombre actif autorisés. Retirer une annonce pour libérer une place.
3. Depuis Discord, consulter la catégorie et marquer une annonce comme vendue. Après déconnexion du site, vérifier que les commandes de modification sont refusées.
4. Dans « Vendeurs », un administrateur suspend le vendeur. Le vendeur peut consulter les annonces et retirer les siennes. La publication et la modification sont refusées sur les deux canaux jusqu’à la réactivation.

Les tests du backend utilisent un faux tableur en mémoire. La CI lance ces tests, le contrôle TypeScript et la compilation du frontend.
