# Schéma du spreadsheet

Un onglet par table, en-têtes en ligne 1. L'ordre des colonnes compte.

## Users

| Colonne | Contenu |
| --- | --- |
| `id` | identifiant interne |
| `username` | nom affiché |
| `role` | `ADMIN` ou `USER` |
| `discordId` | identifiant Discord, en texte |
| `suspended` | `TRUE` si le vendeur est suspendu |

## Listings

| Colonne | Contenu |
| --- | --- |
| `id` | identifiant |
| `category` | `Livre`, `Meuble`, `Technologie` |
| `title` | objet |
| `description` | texte libre |
| `price` | nombre, en euros |
| `condition` | `Neuf`, `Très bon`, `Bon état`, `Satisfaisant`, `Reconditionné`, `Pour pièces` |
| `status` | `Disponible`, `Vendu`, `En pause`, `Retiré` |
| `sellerId` | `Users.id` du vendeur |
| `updatedAt` | date ISO 8601 de dernière mise à jour |

## Sessions

| Colonne | Contenu |
| --- | --- |
| `token` | empreinte SHA-256 du token de session (le token lui-même n'est que dans le cookie) |
| `userId` | `Users.id` |
| `expiresAt` | date ISO 8601 d'expiration |

Aucune ligne n'est supprimée : une annonce retirée passe au statut `Retiré`, une session révoquée reçoit une date d'expiration passée.
