# Routes de l'API

Session : cookie `session` posé à la connexion. Erreurs : `{ "error": "message" }`.

## Connexion

| Route | Effet |
| --- | --- |
| `GET /api/auth/discord` | redirige vers Discord |
| `POST /api/auth/discord/callback` | `{ code, state }` : ouvre la session, renvoie `{ id, username, role }` |
| `GET /api/auth/me` | utilisateur connecté, sinon 401 |
| `POST /api/auth/logout` | ferme la session |

## Mes annonces (connecté)

| Route | Effet |
| --- | --- |
| `GET /api/my/annonces` | mes annonces, sauf les retirées |
| `POST /api/my/annonces` | publie une annonce avec `category`, `title`, `description`, `price`, `condition` (201) |
| `DELETE /api/my/annonces/:id` | retire une annonce du vendeur connecté (204) |
| `PATCH /api/my/annonces/:id` | modifie `title`, `description`, `price`, `category`, `condition`, `status` |

## Administration (rôle `ADMIN`, sinon 403)

| Route | Effet |
| --- | --- |
| `GET /api/admin/annonces` | toutes les annonces, retirées comprises |
| `PATCH /api/admin/annonces/:id` | modifie n'importe quelle annonce |
| `DELETE /api/admin/annonces/:id` | retire l'annonce (statut `Retiré`) |
| `GET /api/admin/users` | `[{ id, username, role, suspended }]` |
| `PATCH /api/admin/users/:id/suspension` | `{ "suspended": true }` suspend la publication et la modification sur le site et le bot, `false` réactive le vendeur |
| `POST /api/admin/users/:id/logout` | invalide toutes ses sessions (site et bot) |

## Catalogue public

`GET /api/annonces` renvoie les annonces disponibles ou vendues. Les paramètres facultatifs `category`, `status`, `minPrice` et `maxPrice` se combinent. Les bornes de prix sont inclusives.

`GET /api/annonces/:id` renvoie les détails d'une annonce publique avec `sellerUsername` et `updatedAt`, ou `404` si elle est introuvable, en pause ou retirée.
