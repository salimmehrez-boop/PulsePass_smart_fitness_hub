# AGENTS.md — Instructions pour les agents de codage PulsePass

Ce fichier complète le `README.md` avec les conventions et le workflow à suivre pour intervenir sur le projet PulsePass.

---

## Contexte

PulsePass est un monorepo **pnpm workspaces + Turbo** avec :

- `apps/api` : backend Fastify + Prisma + PostgreSQL + Redis
- `apps/mobile` : application Expo (React Native) avec Expo Router v4
- `packages/ui` : design system interne partagé

Le projet est en mode **développement actif**. Le socle technique est sain (tests API verts, lint/typecheck verts, build web mobile corrigé).

---

## Avant chaque intervention

1. Vérifier que les services Docker tournent :

   ```bash
   docker compose ps
   # si besoin :
   docker compose up -d
   ```

2. Vérifier l'état de la base :

   ```bash
   pnpm --filter @pulsepass/api db:migrate status
   ```

3. Lancer les vérifications globales à la fin de chaque modification :
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm --filter @pulsepass/api test
   pnpm --filter @pulsepass/mobile build:check
   ```

---

## Conventions de code

### Général

- **TypeScript strict** partout.
- **Prettier** est configuré à la racine : utilisez `pnpm format` avant de valider.
- **ESLint** : suivez les règles existantes (`@eslint/js` + `typescript-eslint`).
- Faites des **changements minimaux** et ciblés.
- Ne modifiez jamais la logique des tests existants sans en créer de nouveaux.

### Backend (`apps/api`)

- Architecture en **plugins Fastify** + **services** + **routes**.
- Un plugin enregistre un service sur l'instance `app` (ex: `app.bookingService`).
- Les routes sont dans `src/routes/`, les services dans `src/services/`.
- La validation des inputs se fait avec **Zod**.
- Les erreurs métier utilisent des classes d'erreur dédiées (`BookingError`, `BuddyError`, etc.).
- Toute nouvelle route sensible doit être protégée par `app.authenticate` et/ou `app.authorize(['PARTNER', 'ADMIN'])`.
- Les modèles Prisma sont la source de vérité. Après toute modification de `schema.prisma`, générez et migrez :
  ```bash
  pnpm --filter @pulsepass/api db:generate
  pnpm --filter @pulsepass/api db:migrate
  ```

### Mobile (`apps/mobile`)

- Navigation **file-based** avec Expo Router : `src/app/(tabs)/`, `src/app/(auth)/`, etc.
- Les appels API passent par `src/lib/api.ts` et `src/lib/auth.ts`.
- Le state global utilise **Zustand** (`src/stores/`).
- Les composants UI utilisent **`@pulsepass/ui`** (`Button`, `Card`, `Typography`, `kineticTokens`).
- Les imports natifs incompatibles web (ex: `react-native-maps`) doivent être wrappés en composants cross-platform :
  - `src/components/MapView.tsx` (natif)
  - `src/components/MapView.web.tsx` (web)
- Le build web est exécuté par la CI : **toute modification doit passer `pnpm --filter @pulsepass/mobile build:check`**.

---

## Comment ajouter une fonctionnalité

### Ajouter une route API

1. Créer le service dans `apps/api/src/services/<feature>.ts`.
2. Créer le plugin dans `apps/api/src/plugins/<feature>.ts` pour l'enregistrer sur `app`.
3. Créer le router dans `apps/api/src/routes/<feature>.ts`.
4. Enregistrer le plugin et les routes dans `apps/api/src/app.ts`.
5. Ajouter des tests dans `apps/api/tests/<feature>.test.ts`.
6. Lancer `pnpm --filter @pulsepass/api test`.

### Ajouter un écran mobile

1. Créer le fichier route dans `apps/mobile/src/app/<chemin>.tsx`.
2. Utiliser `useRouter` pour la navigation et `@pulsepass/ui` pour l'UI.
3. Ajouter les appels API dans `src/lib/auth.ts` si nécessaire.
4. Enregistrer l'écran dans `src/app/_layout.tsx` si ce n'est pas une route automatique.
5. Vérifier `pnpm typecheck` et `pnpm --filter @pulsepass/mobile build:check`.

---

## Tests

- **API** : Vitest + base de données de test créée automatiquement (`DATABASE_URL` pointe sur la même DB, chaque test nettoie ses données).
- **Mobile** : Jest est configuré mais aucun test n'existe encore (`jest --passWithNoTests`).
- Toujours exécuter les tests API avant de valider une modification backend.

---

## Points d'attention spécifiques

### `react-native-maps` et le build web

- Le plugin Expo `react-native-maps` a été retiré de `app.config.js` car incompatible avec `expo export --platform web`.
- La clé Google Maps est configurée via `ios.config.googleMapsApiKey` et `android.config.googleMapsApiKey`.
- Tout usage de la carte doit passer par `src/components/MapView.tsx` (et sa version `.web.tsx`).

### Paiements Stripe

- En mode `development`, `POST /wallet/simulate` permet de créditer le wallet sans vrai paiement.
- Pour un vrai test Stripe, configurez `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET`, puis exposez l'API locale via `ngrok` ou similaire pour recevoir le webhook.

### Social login

- Endpoint backend : `POST /auth/oauth` avec `{ provider: 'GOOGLE' | 'APPLE', idToken: string }`.
- Variables requises : `GOOGLE_CLIENT_ID` (web + mobile Expo), `APPLE_CLIENT_ID`.
- Mobile : `expo-auth-session` pour Google, `expo-apple-authentication` pour Apple. Voir `SocialLoginButtons.tsx`.

### Mode offline

- Cache des réservations et des salles via Zustand + `SecureStore` (`src/stores/offline.ts`).
- `syncBookings()` / `syncFacilities()` retournent les données du cache en cas d'erreur réseau.
- La bannière `OfflineBanner` est intégrée dans le layout global (`_layout.tsx`).

### Geofencing et notifications interactives

- Tâche de fond `pulsepass-geofencing` déclenchée par `expo-location` / `expo-task-manager`.
- Une notification locale est affichée à proximité d'une salle avec une action "Afficher mon Pass" ouvrant `/access-pass/:bookingId`.

### Wearables

- Écran mobile : `src/app/wearables.tsx`.
- Hook cross-platform : `src/hooks/useHealthProvider.ts` (natif) / `useHealthProvider.web.ts` (web noop).
- iOS : `react-native-health` (Apple HealthKit) ; Android : `react-native-health-connect`.
- Backend : modèle `WearableConnection` + routes `/wearables` pour lister/connecter/déconnecter/récupérer les stats.
- Garmin / Fitbit : backend prêt, l'OAuth frontend reste à implémenter avec les clés partenaires.

### QR Code / check-in

- Le pass d'accès est un QR dynamique signé en HMAC-SHA256 (`QR_SECRET`), avec un TTL de 15 secondes.
- Routes : `GET /bookings/:id/pass` génère le payload signé ; `POST /bookings/check-in` attend `{ payload, signature }`.
- Le token `qrToken` statique reste stocké en base mais n'est plus exposé ni utilisé pour le check-in.
- Ne pas modifier la logique de `bookingService.checkIn` sans préserver la détection de double check-in et l'idempotence.

### Sécurité

- Le JWT est signé en **RS256** avec une paire de clés chargée depuis `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`. En développement, une paire est générée automatiquement si les variables ne sont pas fournies.
- Le rate limiting est implémenté via `@fastify/rate-limit` + Redis : 100 req/min global, 10 req/min sur les routes d'authentification. Il est désactivé en `NODE_ENV=test`.

---

## Communication

- Travailler en **français** avec l'utilisateur.
- Valider explicitement quand une tâche est terminée.
- Ne jamais exécuter `git commit`, `git push`, `git reset`, `git rebase` sans demande explicite de l'utilisateur.
- Ne jamais modifier de fichiers en dehors du working directory sans autorisation.

---

## Checklist avant de dire "terminé"

- [ ] `pnpm lint` passe
- [ ] `pnpm typecheck` passe
- [ ] `pnpm --filter @pulsepass/api test` passe
- [ ] `pnpm --filter @pulsepass/mobile build:check` passe
- [ ] Les fichiers modifiés sont cohérents avec les conventions du projet
- [ ] Les commandes de démarrage du README fonctionnent toujours
