# Après-Rideau + MUNDAFLOW

Plateforme pour les musées : gestion des matériaux et déchets à la fermeture d’une exposition temporaire (marché d’échange entre musées, recyclage, bilan carbone), avec un module ERP facultatif, **MUNDAFLOW**, imaginé pour le Mundaneum (stocks, achats, fournisseurs, événements, budget).

- **Front** : React 18 + Vite (`client/`)
- **API** : ASP.NET Core 8 (C#), Entity Framework Core + SQLite (`server/`)
- **Base de données** : un fichier `server/apres-rideau.db`, créé et rempli de données de démo au premier lancement

> Projet scolaire / prototype. Les musées (sauf le nom du Mundaneum), fournisseurs, montants, facteurs d’émission et filières de recyclage sont **fictifs** et à vérifier avant tout usage réel.

## Fonctionnalités

| Partie | Ce qu’elle fait |
|---|---|
| Comptes | Un compte privé par musée (nom, ville, e-mail, mot de passe haché PBKDF2), notifications et ERP activables |
| Expositions | Liste des matériaux à l’avance : type, poids, **état**, traitements (peinture, colle…) et spécificités |
| Clôture | Parcours en 4 étapes, classement par destination (réemploi, don, recyclage, incinération, à jeter), notification des musées abonnés |
| Marché | Dons de tous les musées, recherche par mots-clés, filtres matériau / état / **distance**, dates de disponibilité, demande de récupération |
| Points | 1 point par kg récupéré, 1 point par kg donné : impossible de tout prendre sans rien donner |
| À jeter | Un don sans preneur à la date de fin passe en « À jeter » avec la méthode d’élimination |
| Recyclage | Recherche par matériau : filière, préparation, point de dépôt, impact des traitements |
| Bilan CO₂ | Empreinte « avant / après » selon les destinations choisies |
| MUNDAFLOW (facultatif) | Tableau de bord, stocks et alertes, cycle d’achat (offres, bon de commande, réception, contrôle de facture), fournisseurs, événements (besoins, tâches, réservations, bilan), budget, droits par fonction, envoi des matériaux d’une exposition vers Après-Rideau |

## Prérequis (Windows)

- [.NET SDK 8 ou plus récent](https://dotnet.microsoft.com/download) (le projet cible .NET 8 et tourne aussi sur .NET 9 ou 10)
- [Node.js 20 ou plus](https://nodejs.org/)

Vérifier : `dotnet --version` et `node -v`.

## Lancer en développement

Deux terminaux :

```powershell
# Terminal 1 : API C# sur http://localhost:5000
cd server
dotnet run --launch-profile lan
```

```powershell
# Terminal 2 : front React sur http://localhost:5173 (les appels /api sont relayés vers le port 5000)
cd client
npm install
npm run dev
```

Ouvrir http://localhost:5173.

### Comptes de démonstration

Mot de passe : `demo1234`

- `horizons@demo.be` : Muséum des Horizons (Bruxelles), exposition « Traversées lumineuses » à clôturer
- `mundaneum@demo.be` : Mundaneum (Mons), ERP MUNDAFLOW activé
- autres comptes : `cobalt@demo.be`, `fil@demo.be`, `escaut@demo.be`, `lys@demo.be`, `mosan@demo.be`, `borinage@demo.be`, `charleroi@demo.be`

Pour repartir de zéro : arrêter l’API et supprimer `server/apres-rideau.db`.

## Rendre le site accessible aux personnes sur le même Wi-Fi

Le plus simple est de servir le front compilé directement par l’API (un seul port, 5000).

**Première fois** (PowerShell **administrateur**, à la racine du dépôt) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-lan.ps1 -OpenFirewall
```

**Les fois suivantes** (PowerShell normal) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-lan.ps1
```

Le script compile le front, le copie dans `server/wwwroot`, affiche l’adresse à partager (par exemple `http://192.168.1.42:5000`) et démarre l’API sur toutes les interfaces réseau.

Étapes manuelles équivalentes :

```powershell
cd client; npm install; npm run build; cd ..
Remove-Item server\wwwroot -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item client\dist server\wwwroot -Recurse
cd server; dotnet run --urls "http://0.0.0.0:5000"
```

Puis trouver l’IP du PC avec `ipconfig` (ligne « Adresse IPv4 ») et partager `http://<IP>:5000`.

### Si les autres n’arrivent pas à se connecter

1. **Profil réseau** : dans Windows, le Wi-Fi doit être en réseau **privé** (Paramètres › Réseau et Internet › Wi-Fi › propriétés).
2. **Pare-feu** : le port 5000 doit être ouvert (option `-OpenFirewall` ci-dessus, ou règle manuelle).
3. **Isolation des clients** : beaucoup de Wi-Fi d’école, d’entreprise ou publics (eduroam, hotspots) empêchent les appareils de se voir entre eux. Dans ce cas, utiliser un partage de connexion depuis un téléphone ou un routeur personnel.
4. Le site n’est accessible que tant que le PC est allumé et que le serveur tourne.

> Le site tourne en `http` sur le réseau local : à réserver aux démonstrations, sans vrais mots de passe ni données sensibles.

## Structure

```
client/                 Front React + Vite
  src/App.jsx           Mise en page, navigation (menu latéral / barre du bas)
  src/pages/            Connexion, tableau de bord, expositions, marché, recyclage, bilan, notifications, paramètres
  src/erp/              Module MUNDAFLOW (données de démo + écrans)
  src/reference.js      Matériaux, filières, facteurs d’émission, états, villes
server/                 API ASP.NET Core
  Program.cs            Points d’entrée /api/...
  Data/                 Modèles EF Core, base SQLite, données de démo, hachage des mots de passe
scripts/start-lan.ps1   Compilation + lancement sur le Wi-Fi
```

## API (résumé)

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Comptes (jeton Bearer) |
| GET / PATCH | `/api/me` | Profil, notifications, activation de l’ERP |
| GET / POST | `/api/exhibitions` | Expositions du musée connecté |
| POST | `/api/exhibitions/{id}/materials` | Ajouter un matériau |
| PATCH / DELETE | `/api/materials/{id}` | Destination, état / retrait |
| POST | `/api/exhibitions/{id}/suggest`, `/close` | Suggestions, clôture |
| GET | `/api/market` | Dons disponibles |
| POST | `/api/market/requests` | Demande de récupération (points) |
| GET | `/api/points`, `/api/notifications` | Journal des points, notifications |
| GET / PUT | `/api/erp` | Données MUNDAFLOW du musée |
| POST | `/api/erp/bridge` | Envoi des matériaux d’une exposition ERP vers Après-Rideau |

## Limites connues et pistes

- Les données de MUNDAFLOW sont stockées en un document JSON par musée : à découper en vraies tables (articles, commandes, fournisseurs…) pour une version de production.
- Les rôles MUNDAFLOW (« Voir en tant que… ») sont une démonstration : en production, chaque utilisateur d’un musée aurait son propre compte et sa fonction.
- La distance est calculée à vol d’oiseau entre villes connues ; une version réelle utiliserait les adresses.
- Pas de migrations EF Core : la base est créée avec `EnsureCreated()`. Si le modèle change, supprimer le fichier `.db`.
- Hébergement public : l’API peut être publiée sur Azure App Service ou Render, et le front sur Vercel (en pointant `/api` vers l’URL de l’API).
