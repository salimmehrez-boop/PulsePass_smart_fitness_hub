# PulsePass — Smart Fitness Hub

PulsePass est une super-app mobile fitness qui donne accès à un réseau de salles partenaires via un système de crédits unifiés. Elle couvre l'onboarding, la découverte de salles, la réservation, le paiement, le check-in par QR code, le buddy system, la messagerie et la gamification.

---

## Stack technique

| Couche             | Technologie                                                             |
| ------------------ | ----------------------------------------------------------------------- |
| Mobile             | React Native — Expo SDK 52, Expo Router v4, TypeScript strict           |
| UI                 | Design system interne `@pulsepass/ui` (tokens Kinetic High-Performance) |
| State              | Zustand + TanStack Query v5                                             |
| Backend            | Node.js 22 — Fastify v5, Prisma 6, TypeScript                           |
| Base de données    | PostgreSQL 16                                                           |
| Cache / temps réel | Redis 7 (BullMQ et Socket.io prévus)                                    |
| Paiements          | Stripe (Payment Intents + webhooks)                                     |
| Push               | Expo Push Notifications                                                 |
| Monorepo           | pnpm workspaces + Turbo                                                 |

---

## Prérequis

- [Node.js](https://nodejs.org/) >= 22.0.0
- [pnpm](https://pnpm.io/) 11.8.0 (défini dans `package.json`)
- [Docker](https://www.docker.com/) + Docker Compose
- (Optionnel) Compte Stripe + clés API pour tester les vrais paiements
- (Optionnel) une clé Google Maps SDK restreinte à chaque application native

---

## Démarrage rapide

```bash
# 1. Installer les dépendances
pnpm install

# 2. Lancer les services locaux (PostgreSQL, Redis, Mailpit)
docker compose up -d

# 3. Appliquer les migrations Prisma et générer le client
pnpm --filter @pulsepass/api db:generate
pnpm --filter @pulsepass/api db:migrate

# 4. Seeder la base (20 salles, 7 badges, partenaire démo)
pnpm --filter @pulsepass/api db:seed

# 5. Démarrer l'API
pnpm --filter @pulsepass/api dev

# 6. Dans un autre terminal, démarrer le mobile
pnpm --filter @pulsepass/mobile dev
```

L'API est accessible sur `http://localhost:3000`.
Mailpit (pour les emails en local) est sur `http://localhost:8025`.

---

## Scripts utiles

```bash
# Lancer tout en parallèle (API + mobile)
pnpm dev

# Qualité du code
pnpm lint
pnpm typecheck
pnpm format
pnpm format:check

# Tests
pnpm --filter @pulsepass/api test

# Build mobile (web export)
pnpm --filter @pulsepass/mobile build:check

# Build complet
pnpm build

# Nettoyer
pnpm clean
```

---

## Structure du projet

```
.
├── apps/
│   ├── api/                 # Backend Fastify
│   │   ├── src/
│   │   │   ├── plugins/     # Plugins Fastify (auth, prisma, services)
│   │   │   ├── routes/      # Routeurs REST
│   │   │   ├── services/    # Logique métier
│   │   │   └── lib/         # Utilitaires (tokens, dates, mots de passe)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── tests/           # Tests d'intégration Vitest
│   └── mobile/              # Application Expo
│       ├── src/
│       │   ├── app/         # Routes Expo Router
│       │   ├── components/  # Composants partagés du mobile
│       │   ├── lib/         # API client, auth, notifications, secure storage
│       │   ├── stores/      # Zustand stores
│       │   └── hooks/       # Hooks React
│       ├── assets/
│       └── app.config.js    # Configuration Expo (cross-platform)
├── packages/
│   └── ui/                  # Design system partagé
│       └── src/
│           ├── components/  # Button, Card, Typography
│           └── theme/       # Tokens Kinetic
├── docs/                    # Spécifications et plan de développement
├── mockups/                 # Maquettes HTML/PNG
├── docker-compose.yml
└── turbo.json
```

---

## Variables d'environnement

Les variables sont définies dans `.env` à la racine et `apps/api/.env`.

| Variable                  | Description                   | Défaut local                                                |
| ------------------------- | ----------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`                | Environnement                 | `development`                                               |
| `PORT`                    | Port API                      | `3000`                                                      |
| `DATABASE_URL`            | PostgreSQL                    | `postgresql://pulsepass:pulsepass@localhost:5432/pulsepass` |
| `REDIS_URL`               | Redis                         | `redis://localhost:6379`                                    |
| `JWT_PRIVATE_KEY`         | Clé privée RSA (PEM/base64)   | — (générée automatiquement en dev)                          |
| `JWT_PUBLIC_KEY`          | Clé publique RSA (PEM/base64) | — (générée automatiquement en dev)                          |
| `EXPO_PUBLIC_API_URL`     | URL API pour le mobile        | `http://localhost:3000`                                     |
| `APP_URL`                 | URL publique API              | `http://localhost:3000`                                     |
| `EMAIL_TRANSPORT`         | `console` ou `smtp`           | `console`                                                   |
| `SMTP_HOST` / `SMTP_PORT` | Pour Mailpit                  | —                                                           |
| `STRIPE_SECRET_KEY`       | Clé secrète Stripe            | —                                                           |
| `STRIPE_WEBHOOK_SECRET`   | Secret webhook Stripe         | —                                                           |
| `GOOGLE_MAPS_API_KEY`     | Clé Google Maps iOS injectée au build | —                                                   |
| `MAPS_API_KEY`            | Propriété Gradle locale pour Google Maps Android | —                                      |

La carte du catalogue Flutter est activée avec
`--dart-define=GOOGLE_MAPS_ENABLED=true`. La clé iOS est fournie dans
l'environnement `GOOGLE_MAPS_API_KEY`; la clé Android via la propriété Gradle
locale `MAPS_API_KEY`. Ne jamais committer ces clés : utiliser des clés
distinctes, restreintes au bundle/application PulsePass et au Maps SDK concerné.

Sans clé Google, l'application utilise automatiquement la carte prototype
OpenStreetMap. Ce mode ne nécessite ni compte cloud ni facturation. Il est prévu
pour les tests interactifs du pilote : ne pas ajouter de préchargement ou de
téléchargement hors ligne des tuiles communautaires.

### Renouveler gratuitement l'application iPhone

Le profil Apple Personal Team expire après sept jours. Connecter et déverrouiller
l'iPhone, puis lancer :

```bash
./scripts/renew-ios-free.sh
```

Le script conserve le bundle `app.pulsepass.beta`, demande automatiquement un
nouveau profil gratuit à Xcode, réinstalle l'application sans la supprimer et
l'ouvre sur l'iPhone.
| `GOOGLE_CLIENT_ID`        | Client OAuth Google           | —                                                           |
| `APPLE_CLIENT_ID`         | Client OAuth Apple            | —                                                           |
| `QR_SECRET`               | Secret HMAC pour le QR        | — (requis pour le check-in)                                 |

Pour tester les emails via Mailpit, décommentez les lignes SMTP dans `.env`.

---

## Tests

```bash
# API (Vitest) — 50 tests d'intégration
pnpm --filter @pulsepass/api test

# Lint / typecheck
pnpm lint
pnpm typecheck
```

> Le mobile n'a pas encore de tests Jest (`jest --passWithNoTests`). C'est un chantier à venir.

---

## Comptes de démo

Après le seed (`pnpm --filter @pulsepass/api db:seed`), les données suivantes sont disponibles :

| Portail    | Email                    | Mot de passe  | État initial                                 |
| ---------- | ------------------------ | ------------- | -------------------------------------------- |
| Employé    | `employee@pulsepass.app` | `Employee123` | Wallet de 400 crédits, sans réservation      |
| Entreprise | `company@pulsepass.app`  | `Company123`  | Organisation pilote et adhésions conservées  |
| Salle      | `gym@pulsepass.app`      | `Gym123`      | PLAY FITNESS, sans créneau ni visite fictive |

Le seed conserve le catalogue de salles issu de l'étude de marché, mais ne crée plus de
créneaux ou de réservations fictifs. Pour retrouver ce point de départ sans reconstruire le
catalogue :

```bash
pnpm --filter @pulsepass/api db:reset-demo
```

---

## Notes importantes

- Le build mobile web (`expo export --platform web`) est utilisé par la CI. `react-native-maps` n'étant pas compatible web, il est wrappé via `apps/mobile/src/components/MapView.tsx` / `MapView.web.tsx` et la clé Google Maps est configurée via `ios.config` / `android.config` au lieu du plugin Expo.
- Les paiements Stripe en local utilisent `POST /wallet/simulate` en mode non-production pour créditer le wallet sans passer par un vrai terminal de paiement.
- Le QR code affiché après réservation est dynamique : refresh toutes les 15 secondes avec signature HMAC (`GET /bookings/:id/pass` + `POST /bookings/check-in`). Le mode offline est supporté via le cache Zustand.

### Wearables

L'écran **Appareils connectés** permet de lier des sources d'activité :

- **iOS** : Apple HealthKit (`react-native-health`) — pas, calories, distance, entraînements.
- **Android** : Google Health Connect (`react-native-health-connect`) — mêmes métriques.
- **Garmin / Fitbit** : architecture prête côté backend (`WearableConnection`), l'intégration OAuth frontend est à brancher avec les clés partenaires.

Le build web reste compatible grâce aux fichiers `.web.ts` (noop) pour les hooks natifs.

---

## Documentation

- `docs/pulsepass_prd.md` — Vision produit et fonctionnalités clés
- `docs/specifications_detaillees.md` — Spécifications fonctionnelles et techniques détaillées
- `docs/plan_developpement.md` — Roadmap, phases et critères de succès
- `docs/audit_plan_web.md` — Audit global et plan de développement web (app + marketing)
- `docs/kinetic_command_DESIGN.md` — Design System espace manager
- `docs/kinetic_high_performance_system_DESIGN.md` — Design System app utilisateur

---

## CI/CD

Le workflow `.github/workflows/ci.yml` exécute :

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm format:check`
4. `pnpm --filter @pulsepass/api test`
5. `pnpm --filter @pulsepass/mobile build:check`

---

## Licence

Propriétaire — PulsePass.
