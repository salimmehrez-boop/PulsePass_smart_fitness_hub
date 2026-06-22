# PulsePass — Spécifications Fonctionnelles & Techniques Détaillées

**Version** : 1.0 | **Date** : 2026-06-22 | **Statut** : Draft

---

## Table des Matières

1. [Vision Produit](#1-vision-produit)
2. [Architecture Technique](#2-architecture-technique)
3. [Systèmes de Design](#3-systèmes-de-design)
4. [Spécifications par Module](#4-spécifications-par-module)
   - 4.1 Onboarding & Authentification
   - 4.2 Tableau de Bord IA (Home)
   - 4.3 Exploration & Réservation
   - 4.4 Accès Physique & QR Code
   - 4.5 Abonnements & Paiements
   - 4.6 Profil Utilisateur
   - 4.7 Santé & Wearables
   - 4.8 Communauté & Buddy System
   - 4.9 Gamification & Badges
   - 4.10 Espace Partenaire (Manager)
   - 4.11 Notifications
5. [Spécifications Écran par Écran](#5-spécifications-écran-par-écran)
6. [API & Intégrations](#6-api--intégrations)
7. [Sécurité & Conformité](#7-sécurité--conformité)
8. [Exigences Non-Fonctionnelles](#8-exigences-non-fonctionnelles)

---

## 1. Vision Produit

### 1.1 Proposition de Valeur

PulsePass est une super-app fitness qui élimine la friction entre l'envie de faire du sport et la pratique effective. Elle agrège un réseau de salles partenaires sous un système de crédits unifiés, augmenté d'une IA de recommandation, d'un système social et d'un accès physique instantané.

### 1.2 Personas

| Persona                 | Profil                                 | Besoins Clés                           | Frustrations Actuelles                       |
| ----------------------- | -------------------------------------- | -------------------------------------- | -------------------------------------------- |
| **L'Urbain Flexible**   | 25-40 ans, nomade, varie ses activités | Accès sans engagement, découverte      | Abonnements figés, process de check-in longs |
| **Le Social Sportif**   | 22-35 ans, motivation collective       | Trouver des partenaires, défis communs | Entraînement seul, manque de communauté      |
| **Le Manager de Salle** | Gérant / Coach                         | Remplir les créneaux, fidéliser        | Outils de gestion fragmentés, no-shows       |
| **L'Admin PulsePass**   | Équipe interne                         | Vision globale, facturation            | Reporting manuel, réconciliation complexe    |

### 1.3 KPIs Produit Cibles (MVP → 12 mois)

| Indicateur                  | MVP | 6 mois | 12 mois |
| --------------------------- | --- | ------ | ------- |
| Utilisateurs actifs/mois    | 500 | 5 000  | 25 000  |
| Salles partenaires          | 20  | 100    | 500     |
| Taux de conversion check-in | —   | 65%    | 75%     |
| NPS Utilisateur             | —   | > 40   | > 55    |
| Taux de rétention J30       | —   | 40%    | 55%     |

---

## 2. Architecture Technique

### 2.1 Stack Recommandée

```
┌─────────────────────────────────────────────────────────────┐
│                     MOBILE (Client)                          │
│   React Native (Expo SDK 52+) — iOS & Android               │
│   Langage : TypeScript strict                                │
│   Navigation : Expo Router v4 (file-based)                  │
│   State : Zustand + React Query (TanStack Query v5)         │
│   UI : Custom Design System (Kinetic tokens)                 │
│   Offline : WatermelonDB + SQLite                           │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / WebSocket
┌──────────────────────────▼──────────────────────────────────┐
│                     BACKEND (API)                            │
│   Runtime : Node.js 22 LTS (Fastify v5)                     │
│   Langage : TypeScript                                       │
│   Auth : JWT (access 15min) + Refresh Token (30 jours)      │
│   ORM : Prisma 6                                            │
│   BDD principale : PostgreSQL 16                            │
│   Cache : Redis 7                                           │
│   Queue : BullMQ (Redis)                                    │
│   Temps réel : Socket.io (messagerie Buddy)                 │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                   SERVICES TIERS                             │
│   Paiements    : Stripe (Europe) + CMI (Maroc/Afrique)      │
│   Auth sociale : Apple Sign-In, Google OAuth2, Facebook SDK │
│   Push notifs  : Expo Push Notifications (APNs + FCM)       │
│   Géoloc       : Google Maps Platform / Apple MapKit        │
│   IA / ML      : Claude API (recommandations)               │
│   Wearables    : Apple HealthKit, Google Health Connect     │
│   Stockage     : AWS S3 / Cloudflare R2                     │
│   CDN          : Cloudflare                                 │
│   Monitoring   : Sentry + Datadog                           │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Architecture des Données

#### Entités Principales

```
User
├── id, email, phone, firstName, lastName
├── avatarUrl, dateOfBirth, gender
├── preferredLanguage (fr | en | ar)
├── role (USER | PARTNER | ADMIN)
├── fitnessProfile → FitnessProfile
├── wallet → Wallet
└── devices[] → Device

FitnessProfile
├── goals[] (WEIGHT_LOSS | MUSCLE_GAIN | ENDURANCE | FLEXIBILITY | WELLNESS)
├── activities[] (YOGA | PADEL | SWIMMING | CROSSFIT | RUNNING | …)
├── level (BEGINNER | INTERMEDIATE | ADVANCED | ATHLETE)
├── frequency (DAILY | 3_WEEK | 2_WEEK | WEEKLY | OCCASIONAL)
└── injuries[] (texte libre)

Facility (Salle Partenaire)
├── id, name, description
├── address, coordinates (lat/lng)
├── photos[], amenities[]
├── openingHours (JSON schedule)
├── partner → User (role PARTNER)
└── slots[] → TimeSlot

TimeSlot
├── facilityId, activityType
├── startAt, endAt
├── capacity, currentBookings
├── creditCost
└── status (OPEN | FULL | CANCELLED)

Booking
├── userId, slotId
├── status (PENDING | CONFIRMED | CHECKED_IN | NO_SHOW | CANCELLED)
├── creditsDeducted
├── qrToken (UUID v4, expire 15s)
└── checkedInAt

Wallet
├── userId
├── balance (crédits)
└── transactions[] → Transaction

Transaction
├── walletId, type (PURCHASE | DEBIT | REFUND | BONUS)
├── amount, currency
├── stripePaymentIntentId
└── bookingId (optional)

Badge
├── id, name, description, iconUrl
├── criteria (JSON rules)
└── creditReward

UserBadge
├── userId, badgeId
├── earnedAt, sharedCount
└── creditsAwarded

BuddySession
├── bookingId (session hôte)
├── participants[] → User
└── status (OPEN | CLOSED)

Message
├── senderId, receiverId
├── content, type (TEXT | IMAGE)
├── conversationId
└── readAt
```

### 2.3 Mode Hors-Ligne

**Données synchronisées localement (WatermelonDB) :**

- Profil utilisateur (lecture seule)
- QR Code du jour (token chiffré AES-256, validité 24h, régénéré à chaque session)
- Réservations confirmées des 7 prochains jours
- Solde de crédits (cache, pas de transaction offline)
- Salles favorites (info de base + adresse)

**Comportement réseau :**

```
Connexion disponible → sync bidirectionnelle toutes les 5min
Connexion perdue → bannière "Mode hors-ligne", accès QR garanti
Reconnexion → sync immédiate + invalidation des caches stales
```

---

## 3. Systèmes de Design

PulsePass dispose de **deux thèmes distincts** selon l'espace :

### 3.1 Kinetic High-Performance System (App Utilisateur)

**Philosophie :** "Active, Instant, Intelligent" — l'interface d'un athlète connecté.

| Token               | Valeur                    | Usage                             |
| ------------------- | ------------------------- | --------------------------------- |
| `background`        | `#031427` (Deep Navy)     | Fond principal                    |
| `primary`           | `#C3F400` (Electric Lime) | CTAs, états actifs, progress      |
| `tertiary`          | `#A2EEFF` (Neon Cyan)     | Métriques secondaires (BPM, pace) |
| `surface-container` | `#102034`                 | Cards, inputs                     |
| `on-surface`        | `#D3E4FE`                 | Texte principal                   |
| `error`             | `#FFB4AB`                 | Erreurs                           |
| `success`           | `#00FF88`                 | Confirmations, check-in réussi    |

**Typographie :**

- Headlines : Montserrat ExtraBold (800), tight letter-spacing
- Body : Inter Regular/Medium
- Data / Labels : JetBrains Mono (chiffres temps-réel, BPM, compteurs)

**Composants Clés :**

- **Glass Cards** : backdrop-filter blur 16-24px, border 1px gradient, 10% white tint
- **Progress Rings** : stroke 8px, Electric Lime, unfilled à 10% opacité
- **Pulse Tabs** : point Electric Lime pulsant sur l'onglet actif
- **CTAs primaires** : pill-shape, Electric Lime fond, Deep Navy texte, scale 0.98 au tap
- **Metric Chips** : petite pill sombre, JetBrains Mono

### 3.2 Kinetic Command System (Espace Manager)

**Philosophie :** "Command Center" — précision analytique, densité d'information, réactivité temps-réel.

| Token               | Valeur                    | Usage                   |
| ------------------- | ------------------------- | ----------------------- |
| `background`        | `#001428`                 | Fond nocturne           |
| `primary-container` | `#C3F400` (Electric Lime) | Actions critiques       |
| `surface-container` | `#0D233A`                 | Cards et données        |
| `surface-bright`    | `#162B45`                 | Header, éléments élevés |
| `data-blue`         | `#2D7FF9`                 | Série 1 graphiques      |
| `data-purple`       | `#BF5AF2`                 | Série 2 graphiques      |
| `warning`           | `#FFBB00`                 | Alertes / attention     |

**Typographie :**

- Headlines : Montserrat Bold (700), structured
- Labels données : JetBrains Mono ALL CAPS, letter-spacing 0.05em
- Métriques : `data-num-lg` = JetBrains Mono 24px Bold

**Composants Clés :**

- **Data Cards** : titre headline-sm + métrique data-num-lg + sparkline
- **Status Dot + Label** : cercle 8px coloré + JetBrains Mono all-caps
- **Zebra Lists** : alternance Surface Container / Surface Bright
- **Boutons Ghost** : JetBrains Mono all-caps, outlined Electric Lime

---

## 4. Spécifications par Module

### 4.1 Onboarding & Authentification

#### Écrans : `pulsepass_bienvenue`, `onboarding_login`, `inscription_terminee`

**Flux d'inscription :**

```
Bienvenue → Choix Auth → [Email/MDP] ou [Social Login] →
Vérification email → Profil Fitness (4 étapes) → Connexion Wearables → Home
```

**Méthodes d'authentification :**

| Méthode              | iOS                        | Android        | Condition           |
| -------------------- | -------------------------- | -------------- | ------------------- |
| Apple Sign-In        | Obligatoire si auth tierce | Non applicable | Requis App Store    |
| Google Sign-In       | Oui                        | Oui            | —                   |
| Facebook Login       | Oui                        | Oui            | Optionnel           |
| Email + Mot de passe | Oui                        | Oui            | Toujours disponible |

**Règles de gestion :**

- Token JWT access : durée de vie **15 minutes**
- Refresh Token : durée de vie **30 jours**, rotation à chaque usage
- Après 5 tentatives échouées : blocage 15 minutes (brute-force protection)
- Email de vérification : lien valide **24 heures**, renvoi possible après 60 secondes
- Mot de passe : minimum 8 caractères, 1 majuscule, 1 chiffre
- Sur iOS : stockage token dans **Keychain**; sur Android : **Keystore**

**Questionnaire Profil Fitness (4 écrans) :**

1. `profil_fitness_objectifs` — Objectifs (multi-sélection, 1-3 max)
2. `profil_fitness_activit_s` — Activités préférées (multi-sélection)
3. `profil_fitness_niveau` — Niveau (choix unique)
4. `profil_fitness_fr_quence` — Fréquence hebdomadaire (slider ou choix)

Chaque étape : barre de progression en haut (25% / 50% / 75% / 100%), bouton "Passer" en option pour étapes 2-4.

**Permissions demandées à l'inscription :**

- Géolocalisation : "Lors de l'utilisation seulement" (justification : trouver les salles proches)
- Notifications push : demande après le 1er check-in (pas à l'inscription)
- Santé (HealthKit/Health Connect) : demande sur l'écran dédié wearables, pas bloquante

---

### 4.2 Tableau de Bord IA (Home)

#### Écran : `ai_dashboard`, `home`

**Sections de l'écran principal :**

```
┌─ Header ──────────────────────────────────────────┐
│  Bonjour [Prénom] 👋    [Avatar]    [Notifs 🔔]   │
├─ Card État de Forme (IA) ─────────────────────────┤
│  Score : 78/100  │  BPM repos : 62  │  Sommeil 7h │
│  Recommandation IA : "Séance légère conseillée"   │
├─ Suggestions Personnalisées ──────────────────────┤
│  [Salle 1 — Yoga — 14h30] [Salle 2 — Padel — 16h]│
├─ Activité Récente ────────────────────────────────┤
│  [Historique 3 dernières séances]                 │
├─ Buddy Alert ─────────────────────────────────────┤
│  "Alex va à CrossFit demain à 7h00 → Rejoindre ?" │
└───────────────────────────────────────────────────┘
```

**Logique de recommandation IA :**

Inputs → Claude API :

- Score de forme calculé (HRV, sommeil, activité J-1)
- Historique des 30 derniers jours
- Heure actuelle et météo locale
- Objectifs utilisateur et activités préférées
- Disponibilités des salles (créneaux ouverts)

Output Claude API : JSON `{ suggestion: [], reasoning: string, intensity: "low|medium|high" }`

Fallback si pas de données wearables : recommandations basées sur historique + heure.
Rafraîchissement : au launch de l'app + toutes les 4 heures en background.

---

### 4.3 Exploration & Réservation

#### Écrans : `explore_discovery`, `gym_details_booking`

**Vue Exploration :**

```
Barre de recherche
├── Filtre Activité (Padel, Yoga, Muscu, Natation, CrossFit, Pilates, …)
├── Filtre Équipements (Piscine, Sauna, Parking, Douches, Casiers)
├── Filtre Distance (1km / 5km / 10km)
├── Filtre Note (≥ 4 étoiles)
└── Filtre Prix (fourchette de crédits)

Vue Carte (MapKit iOS / Google Maps Android)
└── Pins colorés : vert = disponible, orange = presque plein, gris = complet

Vue Liste (alternative)
└── Cards avec photo, nom, note, distance, activités, crédits/séance
```

**Règles de gestion — Distance :**

- GPS actif → distance en temps réel depuis position courante
- GPS inactif → distance depuis centroid de la ville (Paris, Casablanca, …) + mention "distance approximative"
- Tri par défaut : distance croissante

**Vue Détail Salle (`gym_details_booking`) :**

| Section               | Contenu                                          | Interactions                     |
| --------------------- | ------------------------------------------------ | -------------------------------- |
| Galerie photos        | Carousel horizontal, 3-8 photos                  | Tap → plein écran, pinch-to-zoom |
| Infos                 | Nom, note (étoiles + nb avis), adresse, distance | Tap adresse → Maps natif         |
| Équipements           | Chips icônes (piscine, sauna, wifi…)             | —                                |
| Activités disponibles | Tabs par type d'activité                         | Switch de tab                    |
| Créneaux              | Liste par date/heure, capacité restante, crédits | Tap → popup réservation          |
| Avis                  | 3 derniers avis, note moyenne                    | Tap "Voir tous" → liste complète |
| Bouton Favori         | Icône cœur, toggle                               | Sauvegarde en local + backend    |

**États d'un créneau :**

- `OPEN` (places disponibles) → bouton Bleu/Lime "Réserver — X crédits"
- `ALMOST_FULL` (≤ 20% restant) → bouton Orange "Dernières places — X crédits"
- `FULL` → bouton Gris "Complet" + "Rejoindre la liste d'attente"
- `CANCELLED` → badge rouge "Annulé"

---

### 4.4 Accès Physique & QR Code

#### Écrans : `access_pass`, `geofencing_notification_check_in_prompt`

**QR Code Dynamique :**

- Token : UUID v4 signé HMAC-SHA256 (clé secrète serveur)
- Rafraîchissement : **toutes les 15 secondes** (WebSocket ou polling)
- Contenu encodé : `{ bookingId, userId, facilityId, timestamp, signature }`
- Taille affichée : minimum 200×200px, fond blanc, pas de logo au centre (lisibilité scanner)
- Offline : dernier token valide stocké chiffré AES-256 localement (validité 24h max)

**Séquence de Check-in :**

```
1. Utilisateur arrive à la salle (GPS ~30m)
2. Notification Geofencing push (écran verrouillé)
   └── Action "Afficher mon Pass" → ouvre QR sans déverrouiller
3. Présentation QR au scanner de la salle
4. Serveur valide : signature OK + booking confirmé + pas de double check-in
5. Réponse : ✓ Accès autorisé (son + vibration) ou ✗ Refus (message d'erreur)
6. Status booking → CHECKED_IN, timestamp enregistré
```

**NFC Check-in (si compatible) :**

- iOS 13+ : Core NFC (lecture seulement, mode foreground)
- Android : NFC HCE (émulation de carte)
- Fallback automatique vers QR si NFC non supporté

**Geofencing :**

- Rayon : **30 mètres** (configurable par salle)
- Déclenchement : uniquement si booking confirmé dans les 2h
- Notification interactive : 2 actions — "Afficher Pass" + "Je suis déjà là"
- Une seule notification par réservation (éviter spam si l'utilisateur circule)

---

### 4.5 Abonnements & Paiements

#### Écrans : `s_lection_de_forfaits_cr_dits`, `subscription_overview`, `validation_du_paiement`, `confirmation_d_achat_r_ussie`, `historique_des_transactions`

**Modèles de Forfaits :**

| Type               | Crédits    | Prix     | Validité | Avantages                      |
| ------------------ | ---------- | -------- | -------- | ------------------------------ |
| Starter            | 10 crédits | 15€      | 30 jours | —                              |
| Regular            | 25 crédits | 30€      | 30 jours | +5 offerts                     |
| Premium            | 60 crédits | 60€      | 90 jours | +15 offerts, accès VIP         |
| Abonnement mensuel | Illimité   | 89€/mois | Mensuel  | Accès illimité réseau standard |
| Pass Journée       | 1 accès    | 7€       | 24h      | Sans compte de crédits         |

**Passerelles de Paiement :**

- **Stripe** : Europe, carte bancaire, Apple Pay, Google Pay
- **CMI** : Maroc, carte locale (CIB, MasterCard locale)
- Sélection automatique selon `user.country` ou `device.locale`

**Flux de paiement :**

```
Sélection forfait → Récap commande → [Apple Pay | Google Pay | Carte] →
3D Secure si requis → Confirmation (webhook Stripe → crédit wallet) →
Écran de succès → Notifications push "Vos crédits sont disponibles"
```

**Règles de Remboursement :**

- Annulation > 2h avant : remboursement total en crédits
- Annulation 1-2h avant : remboursement 50% en crédits
- Annulation < 1h ou no-show : aucun remboursement
- Défaillance technique (scanner HS) : remboursement automatique 100%

---

### 4.6 Profil Utilisateur

#### Écrans : `d_tails_du_profil_utilisateur`, `informations_personnelles`, `modification_du_profil_utilisateur`, `param_tres_du_profil`

**Structure du Profil :**

```
Avatar + Nom + Niveau fitness
├── Stats rapides : Séances totales | Crédits restants | Badges
├── Onglet Activité : Historique des séances (calendrier + liste)
├── Onglet Badges : Collection avec progression
├── Onglet Social : Buddies + Avis laissés
└── Onglet Wearables : Données santé connectées
```

**Paramètres :**

- Compte : email, téléphone, mot de passe
- Notifications : granularité par type (rappels, social, promo, géofencing)
- Confidentialité : visibilité du profil (Public / Amis seulement / Privé)
- Données de santé : autoriser/révoquer l'accès HealthKit / Health Connect
- Langue : FR / EN / AR (change la locale de l'app sans changer la langue système)
- Déconnexion / Suppression de compte (RGPD — suppression dans 30j)

---

### 4.7 Santé & Wearables

#### Écran : `sant_objets_connect_s`

**Données lues (lecture seule, jamais écrites) :**

| Donnée                       | iOS (HealthKit)                    | Android (Health Connect) | Fréquence sync    |
| ---------------------------- | ---------------------------------- | ------------------------ | ----------------- |
| Pas quotidiens               | `HKQuantityTypeStepCount`          | `Steps`                  | Toutes les heures |
| Rythme cardiaque             | `HKQuantityTypeHeartRate`          | `HeartRate`              | Après séance      |
| Fréquence cardiaque au repos | `HKQuantityTypeRestingHeartRate`   | `RestingHeartRate`       | Quotidien         |
| Sommeil                      | `HKCategoryTypeSleepAnalysis`      | `SleepSession`           | Quotidien         |
| Calories actives             | `HKQuantityTypeActiveEnergyBurned` | `ActiveCaloriesBurned`   | Quotidien         |

**Calcul du Score de Forme (0-100) :**

```
Score = (
  poids_sommeil × score_sommeil(heures, qualité) +
  poids_HRV × score_hrv(resting_bpm) +
  poids_activite × score_activite(pas, calories) +
  poids_progression × score_historique(nb_seances_7j)
) / total_poids
```

Poids par défaut : sommeil 30%, HRV 30%, activité 25%, progression 15%.

---

### 4.8 Communauté & Buddy System

#### Écrans : `community_buddy_system`, `community_buddy_system_filtered`, `community_filtered_by_distance`, `messagerie_buddy_liste`, `messagerie_buddy_chat_actif`

**Logique Buddy :**

1. Lors de la réservation : option "Rendre cette séance publique"
2. Si publique : la session apparaît dans le feed communautaire
3. Autres utilisateurs voient : activité, salle, créneau, profil public de l'hôte
4. Action "Rejoindre" → déclenche notification à l'hôte + au rejoignant
5. Limite : max **6 buddies** par session ouverte

**Filtres Communauté :**

- Par distance (voir `community_filtered_by_distance`)
- Par activité
- Par niveau (débutant, intermédiaire, avancé)
- Sessions ouvertes seulement

**Messagerie :**

- Chat 1:1 entre buddies uniquement (pas de groupes)
- Types de messages : texte, emoji, partage de salle (deep link)
- Pas de stockage d'images/vidéos côté serveur (sécurité & coût)
- Indication "Lu" + "En train d'écrire…"
- Temps réel via Socket.io
- Conservation : 90 jours (puis archivage/suppression)

**Signalement & Modération :**

- Bouton "Signaler" sur tout profil ou message
- Catégories : Spam, Contenu inapproprié, Harcèlement
- Blocage immédiat côté client, traitement modérateur sous 24h

---

### 4.9 Gamification & Badges

#### Écrans : `profile_badges`, `profile_badge_details_popup`, `badge_sharing_card`

**Catalogue de Badges (exemples) :**

| Badge            | Critère                       | Récompense                       |
| ---------------- | ----------------------------- | -------------------------------- |
| Premier Pas      | 1ère séance checkée           | 2 crédits                        |
| Régulier         | 10 séances en 1 mois          | 5 crédits                        |
| Explorateur      | 5 salles différentes visitées | 5 crédits                        |
| Padeliste        | 5 sessions Padel en 1 mois    | 3 crédits + réduction partenaire |
| Social Butterfly | 10 sessions avec un buddy     | 5 crédits                        |
| Iron Will        | 30 séances en 30 jours        | 15 crédits + badge Premium       |
| Zen Master       | 20 sessions Yoga/Pilates      | 5 crédits                        |

**Carte de Partage (`badge_sharing_card`) :**

- Format : image 1080×1920 (Story Instagram)
- Contenu : badge animé + prénom + date + slogan PulsePass
- Export : natif iOS/Android (Share Sheet)
- Filigrane PulsePass non supprimable

---

### 4.10 Espace Partenaire (Manager)

#### Écrans : `gym_partner_dashboard`, `dashboard_de_fr_quentation_manager`, `calendrier_de_r_servation_manager`, `member_check_in_detail`, `member_re_engagement_tool`, `facility_settings`, `payouts_billing_history`, `outreach_performance_analytics`

**Accès :** Application distincte (même codebase, route `/partner`) ou app séparée (à décider). Design System : **Kinetic Command**.

**Dashboard Principal (`gym_partner_dashboard`) :**

| Widget              | Donnée                      | Période              |
| ------------------- | --------------------------- | -------------------- |
| Revenus du mois     | Total crédits → € convertis | Mois en cours vs M-1 |
| Taux de remplissage | % créneaux remplis          | Cette semaine        |
| No-shows            | Nombre et %                 | Cette semaine        |
| Membres actifs      | Uniques ayant checké        | Ce mois              |
| Prochain créneau    | Dans X minutes, Y places    | Temps réel           |

**Calendrier (`calendrier_de_r_servation_manager`) :**

- Vue semaine (défaut) + vue jour + vue mois
- Chaque créneau : barre colorée (vert/orange/rouge selon remplissage)
- Actions : créer, modifier, annuler créneau
- Annulation avec notification automatique aux membres réservés

**Outil Re-engagement (`member_re_engagement_tool`) :**

- Liste des membres inactifs (pas de séance depuis X jours, configurable)
- Actions : envoyer notification push personnalisée / offrir crédits bonus
- Templates de messages pré-rédigés (FR / EN / AR)

**Paramètres Établissement (`facility_settings`) :**

- Horaires d'ouverture
- Rayon geofencing (10m à 100m)
- Photos et description
- Équipements disponibles
- Règlement intérieur (texte)
- Coordonnées bancaires (IBAN pour virements)

**Historique des Versements (`payouts_billing_history`) :**

- Détail par période : séances réalisées × tarif crédit
- Status virement (PENDING / PROCESSED / FAILED)
- Export CSV / PDF

---

### 4.11 Notifications

| Type                     | Déclencheur                         | Comportement                             | Opt-out        |
| ------------------------ | ----------------------------------- | ---------------------------------------- | -------------- |
| Rappel séance            | J à T-2h                            | Push standard, tap → détail réservation  | Oui            |
| Rappel séance (veille)   | J-1 à 20h                           | Push standard                            | Oui            |
| Geofencing               | < 30m de la salle, booking dans 2h  | Push interactif (action "Afficher Pass") | Oui            |
| Buddy rejoint            | Un user rejoint ta session          | Push standard                            | Oui            |
| Badge gagné              | Critère atteint                     | In-app toast + push                      | Non (toujours) |
| Crédits bientôt expirés  | 7j avant expiration, si > 0 crédits | Push                                     | Oui            |
| Confirmation réservation | Immédiat après booking              | Push + email                             | Non            |
| Annulation par la salle  | La salle annule un créneau          | Push urgent + email + remboursement auto | Non            |
| Message Buddy            | Nouveau message reçu                | Push avec aperçu (si autorisé)           | Oui            |
| Offre Partenaire         | Promotion ciblée                    | Push                                     | Oui            |

**Infrastructure :**

- iOS : APNs via Expo Push Notifications SDK
- Android : FCM via Expo Push Notifications SDK
- Quota : max 3 notifications marketing/semaine par utilisateur

---

## 5. Spécifications Écran par Écran

### Référentiel Complet des 38 Maquettes

| #   | Fichier                                   | Module         | Acteur      | Priorité |
| --- | ----------------------------------------- | -------------- | ----------- | -------- |
| 1   | `home`                                    | Dashboard IA   | Utilisateur | P0       |
| 2   | `pulsepass_bienvenue`                     | Onboarding     | Utilisateur | P0       |
| 3   | `onboarding_login`                        | Auth           | Utilisateur | P0       |
| 4   | `inscription_termin_e`                    | Auth           | Utilisateur | P0       |
| 5   | `profil_fitness_objectifs`                | Onboarding     | Utilisateur | P0       |
| 6   | `profil_fitness_activit_s`                | Onboarding     | Utilisateur | P0       |
| 7   | `profil_fitness_niveau`                   | Onboarding     | Utilisateur | P0       |
| 8   | `profil_fitness_fr_quence`                | Onboarding     | Utilisateur | P0       |
| 9   | `explore_discovery`                       | Exploration    | Utilisateur | P0       |
| 10  | `gym_details_booking`                     | Réservation    | Utilisateur | P0       |
| 11  | `access_pass`                             | Accès physique | Utilisateur | P0       |
| 12  | `geofencing_notification_check_in_prompt` | Accès physique | Utilisateur | P0       |
| 13  | `s_lection_de_forfaits_cr_dits`           | Paiements      | Utilisateur | P0       |
| 14  | `validation_du_paiement`                  | Paiements      | Utilisateur | P0       |
| 15  | `confirmation_d_achat_r_ussie`            | Paiements      | Utilisateur | P0       |
| 16  | `subscription_overview`                   | Paiements      | Utilisateur | P1       |
| 17  | `historique_des_transactions`             | Paiements      | Utilisateur | P1       |
| 18  | `d_tails_du_profil_utilisateur`           | Profil         | Utilisateur | P1       |
| 19  | `informations_personnelles`               | Profil         | Utilisateur | P1       |
| 20  | `modification_du_profil_utilisateur`      | Profil         | Utilisateur | P1       |
| 21  | `param_tres_du_profil`                    | Profil         | Utilisateur | P1       |
| 22  | `sant_objets_connect_s`                   | Santé          | Utilisateur | P1       |
| 23  | `ai_dashboard`                            | IA             | Utilisateur | P1       |
| 24  | `community_buddy_system`                  | Social         | Utilisateur | P1       |
| 25  | `community_buddy_system_filtered`         | Social         | Utilisateur | P1       |
| 26  | `community_filtered_by_distance`          | Social         | Utilisateur | P1       |
| 27  | `messagerie_buddy_liste`                  | Social         | Utilisateur | P1       |
| 28  | `messagerie_buddy_chat_actif`             | Social         | Utilisateur | P1       |
| 29  | `profile_badges`                          | Gamification   | Utilisateur | P2       |
| 30  | `profile_badge_details_popup`             | Gamification   | Utilisateur | P2       |
| 31  | `badge_sharing_card`                      | Gamification   | Utilisateur | P2       |
| 32  | `gym_partner_dashboard`                   | Manager        | Partenaire  | P0       |
| 33  | `dashboard_de_fr_quentation_manager`      | Manager        | Partenaire  | P1       |
| 34  | `calendrier_de_r_servation_manager`       | Manager        | Partenaire  | P0       |
| 35  | `member_check_in_detail`                  | Manager        | Partenaire  | P1       |
| 36  | `member_re_engagement_tool`               | Manager        | Partenaire  | P2       |
| 37  | `facility_settings`                       | Manager        | Partenaire  | P1       |
| 38  | `payouts_billing_history`                 | Manager        | Partenaire  | P1       |
| —   | `outreach_performance_analytics`          | Manager        | Partenaire  | P2       |

_P0 = MVP obligatoire | P1 = V1.0 | P2 = V1.5+_

---

## 6. API & Intégrations

### 6.1 Endpoints API Principaux

```
AUTH
POST   /auth/register           Inscription email
POST   /auth/login              Connexion email
POST   /auth/social             Login social (Google/Apple/Facebook)
POST   /auth/refresh            Renouvellement token
POST   /auth/logout             Révocation refresh token
POST   /auth/forgot-password    Réinitialisation MDP
DELETE /auth/account            Suppression compte (RGPD)

USERS
GET    /users/me                Profil complet
PATCH  /users/me                Mise à jour profil
GET    /users/me/health-score   Score de forme du jour
PATCH  /users/me/fitness        Mise à jour profil fitness

FACILITIES
GET    /facilities              Liste avec filtres + géoloc
GET    /facilities/:id          Détail salle
GET    /facilities/:id/slots    Créneaux disponibles
POST   /facilities/:id/favorite Ajouter aux favoris
DELETE /facilities/:id/favorite Retirer des favoris

BOOKINGS
POST   /bookings                Créer réservation (débite crédits)
GET    /bookings                Mes réservations
GET    /bookings/:id            Détail réservation + QR token
DELETE /bookings/:id            Annuler (règles de remboursement)
POST   /bookings/:id/checkin    Valider check-in (côté manager/scanner)

WALLET
GET    /wallet                  Solde + résumé
GET    /wallet/transactions     Historique transactions
POST   /wallet/purchase         Initier achat (retourne Stripe PI client_secret)
POST   /wallet/webhook          Webhook Stripe (signature vérifiée)

COMMUNITY
GET    /sessions/public         Feed sessions publiques
POST   /bookings/:id/public     Rendre une session publique
POST   /sessions/:id/join       Rejoindre une session
GET    /messages                Liste conversations
GET    /messages/:userId        Messages avec un user
POST   /messages/:userId        Envoyer message

BADGES
GET    /badges                  Catalogue complet
GET    /users/me/badges         Mes badges + progression

PARTNER (scope PARTNER requis)
GET    /partner/dashboard       Métriques dashboard
GET    /partner/slots           Gestion des créneaux
POST   /partner/slots           Créer créneau
PATCH  /partner/slots/:id       Modifier créneau
DELETE /partner/slots/:id       Annuler créneau
GET    /partner/checkins        Liste check-ins du jour
GET    /partner/payouts         Historique versements
POST   /partner/push            Envoyer notif aux membres
```

### 6.2 WebSocket Events (Socket.io)

```
CLIENT → SERVEUR
  booking:subscribe { bookingId }     → rejoindre room pour QR refresh
  chat:message { to, content }        → envoyer message

SERVEUR → CLIENT
  qr:refresh { token, expiresAt }     → nouveau QR token (toutes 15s)
  chat:message { from, content, at }  → message reçu
  chat:typing { from }                → indicateur de frappe
  booking:status { id, status }       → changement statut réservation
  badge:earned { badgeId, credits }   → nouveau badge débloqué
```

### 6.3 Intégrations Tierces

**Stripe :**

- Payment Intents pour achat de crédits
- Webhooks : `payment_intent.succeeded`, `payment_intent.payment_failed`
- Apple Pay / Google Pay via Stripe SDK natif

**Claude API (Recommandations IA) :**

- Modèle : claude-haiku-4-5 (rapidité + coût)
- Appel à chaque refresh du dashboard (max 1/4h par user)
- Prompt system : contexte fitness, données utilisateur anonymisées
- Timeout : 3 secondes (fallback vers recommandations statiques si dépassé)

**Expo Push Notifications :**

- Gestion centralisée tokens push (APNs + FCM)
- Priority : HIGH pour géofencing et annulations, NORMAL pour le reste

---

## 7. Sécurité & Conformité

### 7.1 Authentification & Tokens

- Tokens JWT signés RS256 (clé asymétrique)
- Refresh tokens en base, révocables individuellement
- Rotation obligatoire des refresh tokens à chaque usage
- Keychain (iOS) / Keystore (Android) pour stockage local

### 7.2 Chiffrement des Données

- Transport : TLS 1.3 obligatoire, HSTS activé
- Données de santé en base : chiffrées AES-256 au repos (via PostgreSQL pgcrypto)
- QR tokens : signés HMAC-SHA256, validité 15s côté serveur
- Données offline (WatermelonDB) : SQLCipher (chiffrement SQLite)

### 7.3 RGPD & Lois Locales

- Consentement explicite pour chaque type de donnée collectée
- Accès aux données personnelles : export JSON disponible dans les paramètres
- Droit à l'oubli : suppression effective sous 30 jours (sauf obligations légales)
- Données de santé : non partagées avec des tiers, non utilisées à des fins publicitaires
- Retention des messages : 90 jours
- Logs d'accès : 12 mois maximum
- DPO (Data Protection Officer) désigné avant lancement EU

### 7.4 Sécurité API

- Rate limiting : 100 req/min par IP pour endpoints publics, 1000/min par user authentifié
- Validation des inputs : Zod (TypeScript) côté API
- CORS : whitelist des domaines autorisés uniquement
- Webhook Stripe : vérification signature Stripe-Signature header
- SQL Injection : Prisma ORM (requêtes paramétrées)
- Logs de sécurité : toutes les actions sensibles (login, paiement, check-in)

---

## 8. Exigences Non-Fonctionnelles

### 8.1 Performance

| Métrique                      | Cible        | Méthode de mesure                |
| ----------------------------- | ------------ | -------------------------------- |
| Temps de chargement Home (4G) | < 2 secondes | React Native Performance Monitor |
| Affichage QR Code             | < 500ms      | Mesure côté client               |
| Réponse API (p95)             | < 300ms      | Datadog APM                      |
| Disponibilité API             | 99,9%        | Uptime Robot                     |
| Sync offline → online         | < 5 secondes | Tests de reconnexion             |
| Taille bundle JS initial      | < 5 MB       | Expo bundle analyzer             |

### 8.2 Scalabilité

- API : déploiement conteneurisé (Docker + Kubernetes), auto-scaling horizontal
- Base de données : read replicas pour les requêtes de recherche géospatiale
- CDN : images salles servies via Cloudflare, cache 7 jours
- Redis : cluster pour haute disponibilité du système de cache et queues

### 8.3 Accessibilité

- Contrastes WCAG AA minimum (ratio ≥ 4.5:1 pour texte normal)
- Labels accessibilité sur tous les éléments interactifs (VoiceOver iOS / TalkBack Android)
- Taille minimum des zones de tap : 44×44pt (iOS) / 48×48dp (Android)
- Support du mode texte large système

### 8.4 Internationalisation

- Langues supportées : Français (défaut), Anglais, Arabe (RTL)
- Détection automatique depuis la langue système
- Changement manuel dans les paramètres
- Dates et nombres formatés selon la locale
- RTL : layout mirroring natif React Native pour l'Arabe

### 8.5 Tests & Qualité

- Couverture unitaire cible : 80% (logique métier)
- Tests d'intégration : scénarios critiques (auth, booking, paiement, check-in)
- Tests E2E : Detox (React Native), scénarios smoke sur CI
- Beta testing : TestFlight (iOS) + Google Play Internal Track (Android)
