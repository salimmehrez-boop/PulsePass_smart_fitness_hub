# PulsePass — Plan de Développement

**Version** : 1.0 | **Date** : 2026-06-22

---

## Table des Matières

1. [Résumé Exécutif](#1-résumé-exécutif)
2. [Équipe & Rôles](#2-équipe--rôles)
3. [Phases de Développement](#3-phases-de-développement)
4. [Roadmap Détaillée](#4-roadmap-détaillée)
5. [Stack & Environnements](#5-stack--environnements)
6. [Stratégie de Tests](#6-stratégie-de-tests)
7. [Déploiement & CI/CD](#7-déploiement--cicd)
8. [Risques & Mitigations](#8-risques--mitigations)
9. [Critères de Succès par Phase](#9-critères-de-succès-par-phase)

---

## 1. Résumé Exécutif

|                         |                                           |
| ----------------------- | ----------------------------------------- |
| **Durée totale MVP**    | 16 semaines (4 mois)                      |
| **Durée V1.0 complète** | 28 semaines (7 mois)                      |
| **Équipe minimale MVP** | 5 personnes                               |
| **Plateforme cible**    | iOS 16+ et Android 13+                    |
| **Architecture**        | React Native (Expo) + API Node.js/Fastify |

**Approche :** Mobile-first, livraisons itératives en sprints de 2 semaines. Le MVP couvre le flux critique complet : s'inscrire → trouver une salle → réserver → accéder physiquement. Tout le reste est V1.0 ou V1.5.

---

## 2. Équipe & Rôles

### Équipe Minimale MVP (5 personnes)

| Rôle                           | Responsabilités                                      | Temps |
| ------------------------------ | ---------------------------------------------------- | ----- |
| **Lead Mobile (React Native)** | Architecture app, modules critiques, QR/NFC          | 100%  |
| **Mobile Dev**                 | Écrans UI, navigation, intégrations SDK              | 100%  |
| **Backend Dev (Node.js)**      | API REST, WebSocket, BDD, intégrations paiement      | 100%  |
| **UI/UX Designer**             | Implémentation Design System, review intégration     | 50%   |
| **Product Owner / QA**         | Specs, tests, coordination, gestion partenaires beta | 50%   |

### Ajouts recommandés V1.0

| Rôle              | Quand  | Pourquoi                            |
| ----------------- | ------ | ----------------------------------- |
| DevOps / SRE      | Mois 3 | Infra prod, CI/CD, monitoring       |
| Dev Backend #2    | Mois 4 | Accélération module IA + Partenaire |
| Community Manager | Mois 5 | Modération buddy system             |

---

## 3. Phases de Développement

### Vue d'Ensemble

```
Phase 0 : Setup & Infrastructure          Semaines  1-2
Phase 1 : MVP Core (Flux Utilisateur)     Semaines  3-10
Phase 2 : Espace Partenaire               Semaines  9-14
Phase 3 : Social & Gamification           Semaines 13-20
Phase 4 : IA & Wearables                  Semaines 17-24
Phase 5 : Optimisations & Store           Semaines 23-28
```

Les phases se chevauchent : le backend Partenaire (Phase 2) démarre pendant que les derniers écrans MVP (Phase 1) sont finalisés.

---

## 4. Roadmap Détaillée

### PHASE 0 — Setup & Infrastructure (S1-S2)

**Objectif :** Environnement de dev prêt, Design System implémenté, CI en place.

**Semaine 1 :**

- [ ] Initialisation repo (monorepo : `apps/mobile`, `apps/api`, `packages/ui`)
- [ ] Expo SDK 52 setup, TypeScript strict, ESLint + Prettier
- [ ] Expo Router v4 : structure des routes (tabs, stacks, modals)
- [ ] Fastify v5 + Prisma 6 : scaffold API, migrations initiales
- [ ] Docker Compose local : PostgreSQL + Redis
- [ ] GitHub Actions CI : lint, typecheck, tests unitaires

**Semaine 2 :**

- [ ] Design System : tokens couleurs (Kinetic High-Performance) → variables React Native StyleSheet
- [ ] Composants de base : Button, Card, Input, Typography, Icon
- [ ] Thème sombre par défaut, support RTL configuré
- [ ] Storybook (ou équivalent) pour visualiser les composants
- [ ] Environnements : `dev` / `staging` / `prod` (variables .env)
- [ ] Figma → composants React Native (correspondance 1:1 avec maquettes)

**Livrables Phase 0 :**

- App Expo qui boot sur iOS Simulator et émulateur Android
- API qui répond sur `/health`
- CI vert

---

### PHASE 1 — MVP Core (S3-S10)

**Objectif :** Un utilisateur peut s'inscrire, trouver une salle, réserver et accéder physiquement.

#### Sprint 1 (S3-S4) — Auth & Onboarding

**Backend :**

- [ ] Modèles Prisma : `User`, `FitnessProfile`, `Device`
- [ ] Endpoints : `/auth/register`, `/auth/login`, `/auth/social`, `/auth/refresh`
- [ ] JWT RS256, refresh token avec rotation
- [ ] Intégration Apple Sign-In (backend validation)
- [ ] Intégration Google OAuth2
- [ ] Email de vérification (SendGrid ou Resend)

**Mobile :**

- [ ] Écran `pulsepass_bienvenue` (splash + CTA)
- [ ] Écran `onboarding_login` (email + socials)
- [ ] Flow `inscription_terminee`
- [ ] 4 écrans profil fitness (`objectifs`, `activit_s`, `niveau`, `fr_quence`)
- [ ] Keychain (iOS) / Keystore (Android) pour tokens
- [ ] Navigation protégée (redirect si non authentifié)

**Critère de sortie :** Un utilisateur peut créer un compte et compléter son profil fitness.

---

#### Sprint 2 (S5-S6) — Wallet & Paiements

**Backend :**

- [ ] Modèles : `Wallet`, `Transaction`, `CreditPackage`
- [ ] Intégration Stripe : Payment Intents, webhook (vérification signature)
- [ ] Endpoints : `/wallet`, `/wallet/purchase`, `/wallet/webhook`
- [ ] Logique de débit automatique à la réservation

**Mobile :**

- [ ] Écran `s_lection_de_forfaits_cr_dits`
- [ ] Écran `validation_du_paiement` (Apple Pay / Google Pay / Carte)
- [ ] Écran `confirmation_d_achat_r_ussie`
- [ ] Affichage solde en temps réel dans header
- [ ] Stripe SDK natif (react-native-stripe-sdk)

**Critère de sortie :** Un utilisateur peut acheter des crédits avec Apple Pay.

---

#### Sprint 3 (S7-S8) — Exploration & Réservation

**Backend :**

- [ ] Modèles : `Facility`, `TimeSlot`, `Booking`
- [ ] Endpoint `/facilities` avec filtres géospatiaux (PostGIS ou calcul Haversine)
- [ ] Endpoint `/facilities/:id/slots`
- [ ] Endpoint `POST /bookings` (débit crédits, vérif capacité, transaction atomique)
- [ ] Endpoint `DELETE /bookings/:id` (annulation + remboursement selon règles)
- [ ] Seeding : 20 salles fictives pour les tests

**Mobile :**

- [ ] Écran `explore_discovery` (liste + carte)
- [ ] Intégration MapKit (iOS) / Google Maps SDK (Android)
- [ ] Écran `gym_details_booking` (galerie, créneaux, popup réservation)
- [ ] Système de favoris (local + backend)
- [ ] Gestion état créneau (open / almost_full / full)

**Critère de sortie :** Un utilisateur peut trouver et réserver un créneau avec débit de crédits.

---

#### Sprint 4 (S9-S10) — Accès Physique (QR + Geofencing)

**Backend :**

- [ ] Génération et validation token QR (HMAC-SHA256, expiry 15s)
- [ ] WebSocket room par booking pour push QR refresh
- [ ] Endpoint `POST /bookings/:id/checkin` (validation scanner côté salle)
- [ ] Détection double check-in (idempotence)

**Mobile :**

- [ ] Écran `access_pass` (QR dynamique, countdown 15s, animation)
- [ ] Écran `geofencing_notification_check_in_prompt`
- [ ] Module Geofencing (expo-location, background task)
- [ ] Notification interactive "Afficher mon Pass" (action sans unlock)
- [ ] Stockage offline QR (SQLCipher / WatermelonDB)
- [ ] NFC (expo-nfc ou module natif) — fallback gracieux si absent

**Critère de sortie :** Un utilisateur peut accéder physiquement à une salle via QR code, y compris en mode dégradé (offline).

**→ FIN MVP : Flux complet fonctionnel. Bêta fermée possible dès S10.**

---

### PHASE 2 — Espace Partenaire (S9-S14)

_Commence en parallèle avec la fin de la Phase 1._

#### Sprint 5 (S9-S10) — Dashboard Partenaire Core

**Backend :**

- [ ] Scope `PARTNER` sur middleware d'auth
- [ ] Endpoints `/partner/dashboard` (métriques agrégées)
- [ ] Endpoints `/partner/slots` (CRUD créneaux)
- [ ] Job queue : notification automatique aux membres si créneau annulé

**Mobile / Web (Kinetic Command design) :**

- [ ] Écran `gym_partner_dashboard`
- [ ] Composants Kinetic Command : DataCard, SparkLine, StatusDot
- [ ] Navigation partenaire (tabs séparés de l'app utilisateur)

---

#### Sprint 6 (S11-S12) — Gestion & Opérations

**Backend :**

- [ ] Endpoint `/partner/checkins` (liste temps réel)
- [ ] Endpoint `/partner/payouts`
- [ ] Calcul des reversements (crédits × taux défini contractuellement)
- [ ] Export CSV des versements

**Mobile :**

- [ ] Écran `calendrier_de_r_servation_manager`
- [ ] Écran `member_check_in_detail`
- [ ] Écran `payouts_billing_history`
- [ ] Écran `facility_settings`
- [ ] Écran `dashboard_de_fr_quentation_manager`

---

#### Sprint 7 (S13-S14) — Analytics Partenaire

**Mobile :**

- [ ] Écran `outreach_performance_analytics` (graphiques)
- [ ] Écran `member_re_engagement_tool`
- [ ] Intégration graphiques (Victory Native ou Recharts RN)
- [ ] Envoi notification push aux membres depuis l'app partenaire

---

### PHASE 3 — Social & Gamification (S13-S20)

#### Sprint 8 (S13-S14) — Profil & Historique

**Backend :**

- [ ] Endpoints profil complet : `/users/me`, `PATCH /users/me`
- [ ] Endpoint `/users/me/bookings` (historique)
- [ ] Endpoint paramètres notifications (granularité)

**Mobile :**

- [ ] Écran `d_tails_du_profil_utilisateur`
- [ ] Écran `informations_personnelles`
- [ ] Écran `modification_du_profil_utilisateur`
- [ ] Écran `param_tres_du_profil`
- [ ] Écran `subscription_overview`
- [ ] Écran `historique_des_transactions`

---

#### Sprint 9 (S15-S16) — Buddy System

**Backend :**

- [ ] Modèles : `BuddySession`, `Message`, `Conversation`
- [ ] Endpoint `POST /bookings/:id/public`
- [ ] Endpoint `GET /sessions/public` (avec filtres)
- [ ] Endpoint `POST /sessions/:id/join`
- [ ] WebSocket : chat temps réel (Socket.io rooms par conversation)
- [ ] Système de signalement / blocage

**Mobile :**

- [ ] Écran `community_buddy_system`
- [ ] Écran `community_buddy_system_filtered`
- [ ] Écran `community_filtered_by_distance`
- [ ] Écran `messagerie_buddy_liste`
- [ ] Écran `messagerie_buddy_chat_actif`

---

#### Sprint 10 (S17-S18) — Gamification

**Backend :**

- [ ] Moteur de badges : job BullMQ qui évalue les critères après chaque check-in
- [ ] Endpoints `/badges`, `/users/me/badges`
- [ ] Attribution crédits bonus lors du gain d'un badge

**Mobile :**

- [ ] Écran `profile_badges`
- [ ] Écran `profile_badge_details_popup`
- [ ] Génération carte de partage (`badge_sharing_card`) — react-native-view-shot
- [ ] Animation gain de badge (Lottie)
- [ ] In-app toast notification badge

---

### PHASE 4 — IA & Wearables (S17-S24)

#### Sprint 11 (S17-S18) — Wearables

**Mobile :**

- [ ] Intégration Apple HealthKit (react-native-health)
- [ ] Intégration Google Health Connect (react-native-health-connect)
- [ ] Écran `sant_objets_connect_s`
- [ ] Sync en background (BackgroundFetch)
- [ ] Calcul score de forme local (fallback si no API)

**Backend :**

- [ ] Endpoint `POST /users/me/health-data` (réception données anonymisées)
- [ ] Endpoint `GET /users/me/health-score`

---

#### Sprint 12 (S19-S20) — Moteur IA

**Backend :**

- [ ] Intégration Claude API (claude-haiku-4-5)
- [ ] Prompt engineering : système de recommandation contextualisé
- [ ] Cache Redis : résultat IA valide 4h par utilisateur
- [ ] Fallback statique : règles heuristiques si Claude API timeout (3s)
- [ ] Rate limiting : max 6 appels Claude/utilisateur/24h

**Mobile :**

- [ ] Écran `ai_dashboard` (dashboard IA complet)
- [ ] Section "Recommandé pour toi" dans la home
- [ ] Indicateur "Mis à jour il y a X minutes"

---

### PHASE 5 — Finalisation & Publication (S23-S28)

#### Sprint 13-14 (S23-S26) — Polish & Performance

- [ ] Audit performance (React Native Profiler, Flipper)
- [ ] Optimisation bundle (tree-shaking, lazy loading des routes)
- [ ] Animations fluides (reanimated 3 pour toutes les transitions)
- [ ] Tests E2E complets (Detox)
- [ ] Audit sécurité (OWASP Mobile Top 10)
- [ ] Tests de charge API (k6 — simulation 1000 users concurrents)
- [ ] Accessibilité : audit VoiceOver + TalkBack

#### Sprint 15-16 (S27-S28) — Stores & Lancement

- [ ] Screenshots App Store (6.7" + 6.1" iPhone, 12.9" iPad)
- [ ] Screenshots Google Play (Phone + 7" Tablet)
- [ ] Vidéo de preview (30s, format paysage)
- [ ] Textes store (FR + EN + AR)
- [ ] Politique de confidentialité URL publique
- [ ] Soumission App Store Review (délai estimé 2-5 jours)
- [ ] Soumission Google Play (délai estimé 1-2 jours)
- [ ] Monitoring Sentry production activé
- [ ] Dashboard Datadog production activé
- [ ] Plan de communication lancement

---

## 5. Stack & Environnements

### Environnements

| Env       | URL                   | Branche Git | Déploiement          |
| --------- | --------------------- | ----------- | -------------------- |
| `dev`     | localhost             | `develop`   | Manuel               |
| `staging` | staging.pulsepass.app | `staging`   | Auto (merge PR)      |
| `prod`    | api.pulsepass.app     | `main`      | Manuel (tag release) |

**Builds Mobile :**

- `dev` → Expo Go (simulateur) ou dev build
- `staging` → TestFlight + Play Internal Track (EAS Build)
- `prod` → App Store + Google Play (EAS Submit)

### Dépendances Clés

```json
{
  "expo": "~52.0.0",
  "expo-router": "~4.0.0",
  "react-native-reanimated": "~3.16.0",
  "react-native-gesture-handler": "~2.20.0",
  "expo-location": "~18.0.0",
  "expo-notifications": "~0.29.0",
  "expo-camera": "~15.0.0",
  "@stripe/stripe-react-native": "~0.40.0",
  "react-native-health": "~1.14.0",
  "@tanstack/react-query": "^5.0.0",
  "zustand": "^5.0.0",
  "socket.io-client": "^4.8.0"
}
```

---

## 6. Stratégie de Tests

### Pyramide de Tests

```
        /\
       /E2E\          5% — Detox, scénarios smoke critiques
      /------\
     /  Intég  \      25% — Supertest (API), BDD réelle
    /------------\
   /   Unitaires  \   70% — Jest, logique métier isolée
  /________________\
```

### Scénarios E2E Prioritaires (Detox)

1. Inscription → profil fitness → achat crédits → réservation → QR code
2. Login → exploration carte → réservation → annulation → vérification remboursement
3. Partenaire : login → création créneau → validation check-in membre
4. Achat crédits avec Apple Pay (test sandbox Stripe)

### Tests de Régression Automatisés

- Déclenchés à chaque PR vers `staging`
- Bloquants : tests unitaires + intégration
- Non-bloquants (info) : E2E (flakiness possible)

---

## 7. Déploiement & CI/CD

### Pipeline GitHub Actions

```yaml
PR → develop: 1. lint + typecheck (TypeScript)
  2. tests unitaires (Jest)
  3. tests intégration (API + BDD test)
  4. build check (Expo export)

Merge → staging: 1. build EAS (iOS + Android)
  2. déploiement API staging (Docker → Railway/Render)
  3. tests E2E (Detox, Cloud)
  4. notification Slack "Staging prêt"

Tag release → main: 1. build EAS production
  2. déploiement API production
  3. EAS Submit → TestFlight + Play Internal Track
  4. tag GitHub + changelog auto
```

### Infrastructure Production

```
API : Railway ou Render (Docker)
      → 2 instances minimum (HA)
      → Auto-scale sur charge CPU > 70%

BDD : Supabase (PostgreSQL managé) ou Neon
      → Backups quotidiens automatiques
      → Read replica pour requêtes heavy (search)

Redis : Upstash (serverless Redis)
        → Cluster mode pour HA

CDN / Storage : Cloudflare R2 (images salles)
                → Cloudflare Cache règles agressives

Monitoring :
  → Sentry (erreurs mobile + API)
  → Datadog APM (performance API)
  → Uptime Robot (alertes disponibilité)
```

---

## 8. Risques & Mitigations

| Risque                               | Probabilité | Impact | Mitigation                                                                            |
| ------------------------------------ | ----------- | ------ | ------------------------------------------------------------------------------------- |
| **Validation App Store trop longue** | Moyenne     | Haut   | Soumettre en bêta (TestFlight) dès S20; soumission finale S27 pour marge              |
| **Refus App Store (NFC ou Health)**  | Faible      | Haut   | Documenter les use cases NFC + Health selon guidelines Apple; avoir fallback sans NFC |
| **Latence Claude API > 3s**          | Moyenne     | Moyen  | Fallback heuristique immédiat; cache Redis 4h; haiku est rapide                       |
| **Stripe non disponible pour CMI**   | Élevée      | Moyen  | Intégrer CMI en Phase 2 (S11); Stripe suffit pour MVP Europe                          |
| **Abandon partenaires bêta**         | Faible      | Haut   | Onboarder 5 salles pilotes dès Phase 0; feedback loop hebdomadaire                    |
| **Performance géoloc en background** | Moyenne     | Moyen  | expo-location geofencing natif (pas de polling); tests device réels                   |
| **RGPD audit pré-lancement**         | Élevée      | Haut   | Mandater DPO consultant dès mois 4; politique de confidentialité validée légalement   |
| **Score de forme peu fiable**        | Moyenne     | Faible | Afficher la source des données; permettre le recalcul manuel                          |
| **Double check-in frauduleux**       | Faible      | Moyen  | Token 15s + validation serveur idempotente + log check-in                             |

---

## 9. Critères de Succès par Phase

### Phase 0 (S2) — Done si :

- [ ] `npx expo start` boot en < 30s sur iOS + Android
- [ ] `curl /health` retourne 200 en < 100ms
- [ ] CI passe (lint + typecheck + tests)
- [ ] Tous les composants de base visibles dans Storybook

### MVP (S10) — Done si :

- [ ] Flux complet inscription → réservation → check-in validé par 3 utilisateurs réels
- [ ] QR Code s'affiche en < 500ms après ouverture de l'écran access_pass
- [ ] Geofencing déclenche notification en < 10s à 30m de la salle test
- [ ] Paiement Stripe sandbox 100% fonctionnel (succès + échec + remboursement)
- [ ] App fonctionne en mode avion pour afficher le QR d'une réservation existante

### V1.0 (S20) — Done si :

- [ ] Espace partenaire : un manager peut créer un créneau et voir les check-ins en temps réel
- [ ] Buddy system : 2 utilisateurs peuvent rejoindre la même session et se messager
- [ ] Gamification : 5 badges fonctionnels avec attribution de crédits
- [ ] Performance : API p95 < 300ms sur staging avec 100 users simulés
- [ ] Couverture de tests : ≥ 75% sur la logique métier

### Lancement Store (S28) — Done si :

- [ ] App Store Review approuvée
- [ ] Google Play Review approuvée
- [ ] 0 crash P0 sur Sentry en 48h après lancement
- [ ] NPS bêta > 35
- [ ] 20 salles partenaires actives

---

## Annexe : Estimation des Coûts Mensuels Production (à 1000 users actifs)

| Service                      | Plan          | Coût/mois       |
| ---------------------------- | ------------- | --------------- |
| Railway / Render (API)       | Starter Pro   | ~25$            |
| Supabase / Neon (PostgreSQL) | Pro           | ~25$            |
| Upstash Redis                | Pay-as-you-go | ~10$            |
| Cloudflare R2 (Storage)      | Pay-as-you-go | ~5$             |
| Expo EAS                     | Production    | ~99$            |
| Sentry                       | Team          | ~26$            |
| Stripe                       | Pay-as-you-go | 1.4% + 0.25€/tx |
| Claude API (IA)              | Pay-as-you-go | ~30$            |
| Google Maps Platform         | Pay-as-you-go | ~20$            |
| **Total estimé**             |               | **~240$/mois**  |

_Coûts hors salaires. Stripe variable selon volume de transactions._
