# Plan de Développement — Module "Events & Social"

**PulsePass Smart Fitness Hub**
Version 1.0 — Juin 2026

> Ce document planifie l'implémentation du module Events & Social décrit dans
> `docs/specifications_events_social.md`. Il s'inscrit en continuité du plan
> général (`docs/plan_developpement.md`) et suppose le MVP Core livré.

---

## Table des Matières

1. [Résumé Exécutif](#1-résumé-exécutif)
2. [Périmètre & Dépendances](#2-périmètre--dépendances)
3. [Vue d'Ensemble des Phases](#3-vue-densemble-des-phases)
4. [Roadmap Détaillée](#4-roadmap-détaillée)
5. [Modèle de Données](#5-modèle-de-données)
6. [APIs & Contrats](#6-apis--contrats)
7. [Architecture Technique](#7-architecture-technique)
8. [Stratégie de Tests](#8-stratégie-de-tests)
9. [Intégrations Tierces](#9-intégrations-tierces)
10. [Risques & Mitigations](#10-risques--mitigations)
11. [Critères de Succès par Phase](#11-critères-de-succès-par-phase)

---

## 1. Résumé Exécutif

|                          |                                      |
| ------------------------ | ------------------------------------ |
| **Durée totale**         | 14 semaines (7 sprints × 2 semaines) |
| **Équipe recommandée**   | Backend ×2, Mobile ×2, QA ×1         |
| **Début estimé**         | S1 (post-livraison MVP Core)         |
| **Livraison production** | S14                                  |

**Approche :** Livraison verticale par fonctionnalité — chaque sprint livre un parcours utilisateur complet testable de bout en bout (backend + mobile). Les 3 innovations (Ligues, Carpooling, Cross-Training IA) sont traitées en dernières phases pour ne pas bloquer le flux critique.

**Priorité absolue :** Catalogue → Fiche → Billetterie (flux critique achat de billet). Les fonctionnalités sociales (mur, carpooling) arrivent ensuite.

---

## 2. Périmètre & Dépendances

### Ce que ce plan couvre

- Module Catalogue d'Événements (découverte + filtres)
- Fiche Événement détaillée (tracé GPS, préparation IA)
- Billetterie & Inscription (flux 4 étapes, documents, Apple/Google Wallet)
- Mur Social Éphémère (feed, likes, réponses)
- Smart Carpooling
- Ligues & Tournois automatisés
- Pack Cross-Training IA
- Nouvelle Tab Bar (5 onglets)

### Dépendances entrantes (doit exister avant de commencer)

| Dépendance                          | Statut   | Fourni par           |
| ----------------------------------- | -------- | -------------------- |
| Auth JWT + rôles USER/PARTNER/ADMIN | ✅ Livré | MVP Core S3-S4       |
| Wallet & Stripe Payment Intents     | ✅ Livré | MVP Core S5-S6       |
| Facility + TimeSlot + Booking       | ✅ Livré | MVP Core S7-S8       |
| WebSocket (BullMQ jobs)             | ✅ Livré | MVP Core S9-S10      |
| Push notifications (Expo)           | ✅ Livré | MVP S9               |
| Buddy system + messagerie in-app    | ✅ Livré | Plan général Phase 3 |

### Ce qui est hors périmètre

- Fédérations sportives et homologation officielle des compétitions (V2)
- Streaming live des événements (V2)
- Application web organisateur dédiée (V2)

---

## 3. Vue d'Ensemble des Phases

```
Sprint 1 (S1-S2)   : Infrastructure Events — DB, API base, navigation
Sprint 2 (S3-S4)   : Catalogue & Découverte
Sprint 3 (S5-S6)   : Fiche Événement détaillée + Mapbox
Sprint 4 (S7-S8)   : Billetterie — Flux inscription 4 étapes
Sprint 5 (S9-S10)  : Pass numérique — Apple/Google Wallet + QR check-in
Sprint 6 (S11-S12) : Mur Social Éphémère + Carpooling
Sprint 7 (S13-S14) : Innovations — Ligues/Tournois + Pack Cross-Training IA
```

---

## 4. Roadmap Détaillée

---

### SPRINT 1 (S1-S2) — Infrastructure Events

**Objectif :** Fondations solides. Schéma DB, migrations, squelette API, nouvelle Tab Bar mobile.

#### Backend

- [ ] Nouveaux enums Prisma : `EventCategory`, `EventLevel`, `EventStatus`, `RegistrationStatus`, `ActivityType` (extension)
- [ ] Nouveaux modèles : `Event`, `EventRegistration`, `EventWallPost`, `EventWallReply`, `CarpoolOffer`
- [ ] Migration Prisma `add_events_module`
- [ ] Service `event.ts` — CRUD de base (create, findById, list avec filtres vides)
- [ ] Route `GET /events` (réponse vide mais typée) + `POST /events`
- [ ] Route `GET /events/:id`
- [ ] Middleware autorisation organisateur (`assertEventOwner`)
- [ ] Seed : 5 événements fictifs (2 officiels, 3 sociaux) avec données réalistes
- [ ] Tests d'intégration : CRUD events (création, lecture, mise à jour statut)

#### Mobile

- [ ] Mise à jour Tab Bar : 4 → 5 onglets (`Accueil`, `Explorer`, `Événements`, `Communauté`, `Profil`)
- [ ] Squelette écran `EventsTab` (liste vide + placeholder)
- [ ] Squelette écran `EventDetailScreen` (loading state)
- [ ] Navigation : routes `/events`, `/events/:id`, `/events/:id/register`
- [ ] Types TypeScript partagés : `Event`, `EventRegistration`, `EventLevel`, `EventCategory`

**Critère de sortie :** `GET /events` retourne la seed, Tab Bar affiche 5 onglets.

---

### SPRINT 2 (S3-S4) — Catalogue & Découverte

> Référence maquette : `mockups/evenements_decouverte.html`

**Objectif :** Un utilisateur peut parcourir et filtrer les événements depuis l'app.

#### Backend

- [ ] Filtres complets sur `GET /events` :
  - `category` (OFFICIAL_COMPETITION | SOCIAL_LEISURE)
  - `level` (BEGINNER | INTERMEDIATE | EXPERT)
  - `lat`, `lng`, `radiusKm` — filtre géographique (PostGIS ou formule Haversine)
  - `startFrom`, `startTo` — plage de dates
  - `maxPrice` — prix en centimes
  - `activityType` — type d'activité
  - `status` — par défaut `PUBLISHED`
- [ ] Pagination cursor-based (`cursor`, `limit`)
- [ ] Tri : `distance` (défaut) | `date` | `price` | `popularity`
- [ ] Champ calculé `placesLeft = capacity - registeredCount` dans la réponse
- [ ] WebSocket : topic `event:{id}:places` — push en temps réel quand `placesLeft` change
- [ ] Tests : filtres géographiques, pagination, tri, WebSocket places

#### Mobile

- [ ] Écran `EventsCatalogScreen` :
  - Barre de recherche (texte libre)
  - Chips de filtres horizontaux scrollables (Catégorie, Niveau, Distance)
  - Sheet "Filtres avancés" (date, prix, type d'activité)
  - FlatList de `EventCard`
- [ ] Composant `EventCard` :
  - Badge catégorie (Electric Lime pour Officiel, Bleu pour Social)
  - Badge niveau (vert/bleu/orange)
  - Titre, date, lieu, prix
  - Jauge places restantes animée
  - Bouton action primaire (Réserver / Rejoindre)
  - Icône partage
- [ ] État "Aucun résultat" avec suggestion de réinitialiser les filtres
- [ ] État "COMPLET" : overlay sur la card + bouton "Liste d'attente"
- [ ] Abonnement WebSocket places en temps réel sur les cards visibles
- [ ] Tests écran : rendering, filtres, navigation vers fiche

**Critère de sortie :** Filtrer par catégorie "Course" à moins de 10 km affiche les bons événements, la jauge se met à jour sans recharger l'écran.

---

### SPRINT 3 (S5-S6) — Fiche Événement & Mapbox

> Référence maquette : `mockups/details_evenement.html`

**Objectif :** La fiche événement donne envie de s'inscrire et répond à toutes les questions logistiques.

#### Backend

- [ ] `GET /events/:id` : réponse enrichie incluant :
  - `organizer` (nom, avatar, type, badge certifié)
  - `registeredUsers` count + `waitlistCount`
  - `routeGeoJson` (nullable) — tracé GPS du parcours
  - `trainingPackSuggestions` (nullable — si event dans > 14 jours)
- [ ] Endpoint `GET /events/:id/training-pack` :
  - Lecture du `FitnessProfile` de l'utilisateur connecté
  - Algorithme de recommandation : croise `activityType` de l'événement, `level`, et jours restants
  - Retourne un plan structuré : `{ weeks: number, sessions: [{ activityType, facilityFilters, frequency }] }` + 3 salles partenaires correspondantes
- [ ] Tests : recommandation IA selon profil, arrondi des dates, `trainingPackSuggestions: null` si < 14 jours

#### Mobile

- [ ] Écran `EventDetailScreen` :
  - Hero image plein-écran avec overlay gradient
  - Badge catégorie + badge niveau
  - Titre + dates + lieu (lien deep-link Maps)
  - Grille d'infos structurées (Niveau requis, Format, Frais, Organisateur, Places)
  - Description longue avec points `check_circle`
  - CTAs flottants sticky en bas : "S'inscrire Maintenant" + "Consulter le Règlement"
- [ ] Composant `MapboxEventMap` :
  - Carte interactive `mapbox-gl` centrée sur le lieu
  - Tracé du parcours GeoJSON si fourni
  - Pin lieu de départ/arrivée distincts
  - Bouton "Directions" (deep-link Apple Maps / Google Maps)
  - Annotations : parking, point de retrait dossard
- [ ] Bloc "Pack Préparation IA" (si event > 14 jours) :
  - Résumé du plan sur X semaines
  - 3 cards de salles partenaires recommandées (lien vers fiche salle)
  - CTA "Débloquer le Pack" (ouvre sélection de séances)
- [ ] Profil organisateur en bas de page (avatar, nom, link)
- [ ] Bouton "Partager" (Share API native)
- [ ] Tests composant : deep links, bloc IA conditionnel, tracé GeoJSON

**Critère de sortie :** La fiche d'un tournoi de padel à Lyon affiche la carte avec le complexe sportif, les infos structurées et le bloc IA si l'événement est dans 3 semaines.

---

### SPRINT 4 (S7-S8) — Billetterie & Inscription

> Référence maquette : `mockups/inscription_billetterie_evenement.html`

**Objectif :** Un utilisateur peut s'inscrire à un événement en 4 étapes et payer.

#### Backend

- [ ] `POST /events/:id/register` — initialise une inscription (statut `PENDING_PAYMENT`) :
  - Vérification capacité (atomic avec `$transaction` + `SELECT FOR UPDATE`)
  - Vérification doublon (unique constraint `eventId + userId`)
  - Création `EventRegistration` avec `formAnswers` JSON
  - Si `requiresMedical: true` → statut `PENDING_DOCUMENTS` d'abord
- [ ] `POST /events/:id/register/documents` :
  - Upload certificat médical vers S3/R2 (pré-signé URL)
  - Chiffrement AES-256 côté serveur
  - Passage statut → `PENDING_PAYMENT`
- [ ] `POST /events/:id/register/payment` :
  - Création Stripe Payment Intent avec `metadata.registrationId`
  - Ou débit crédits PulsePass si solde suffisant
  - Option assurance annulation (+X€ via Stripe)
  - Passage statut → `CONFIRMED` sur succès webhook Stripe
- [ ] Attribution `bibNumber` unique (`PPE-XXXXX`) et `waveGroup` à la confirmation
- [ ] Notification push : "Inscription confirmée ! Votre pass est prêt."
- [ ] `DELETE /events/:id/register` — annulation :
  - Remboursement selon politique (plein si > 7j, partiel si 2-7j, 0 si < 48h)
  - Si assurance souscrite : remboursement complet dans tous les cas
  - Décrémentation `registeredCount` + notification waitlist
- [ ] Tests : inscription avec paiement crédits, paiement Stripe (mock), annulation avec remboursement

#### Mobile

- [ ] Écran `EventRegisterScreen` — Stepper 4 étapes :
  - Barre de progression (4 steps, accent Electric Lime)
  - **Étape 1 — Profil Participant** :
    - Champs pré-remplis depuis le profil utilisateur
    - Sélecteur niveau visuel (Débutant / Intermédiaire / Pro)
    - Taille maillot si applicable (S/M/L/XL pills)
    - Champs custom JSON de l'organisateur (renderer dynamique)
    - Numéro de licence fédérale (si compétition officielle)
  - **Étape 2 — Documents** :
    - Zone d'upload (dashed Electric Lime border, icône `cloud_upload`)
    - Accès caméra (scan) ou galerie
    - Indicateur d'upload (progress bar)
    - Note "Examiné sous 24h"
    - Bouton "Ignorer" si optionnel
    - Signature décharge de responsabilité (ScrollView + checkbox)
  - **Étape 3 — Paiement** :
    - Récap commande (nom événement, frais, service fee)
    - Option assurance annulation (toggle + prix)
    - Total TTC mis à jour en temps réel
    - Sélecteur moyen de paiement : Crédits / Apple Pay / Google Pay / Carte
    - Bouton "Payer X€" → Stripe Payment Sheet ou débit crédits
  - **Étape 4 — Confirmation** :
    - Animation succès (Lottie checkmark Electric Lime)
    - Résumé de l'inscription (événement, date, vague)
    - Prévisualisation du pass numérique (minature)
    - CTAs : "Voir mon Pass" + "Aller sur le Mur de l'événement"
- [ ] Gestion des erreurs : complet (redirection liste d'attente), paiement refusé (retry), documents refusés
- [ ] Tests écran : navigation entre étapes, validations formulaire, erreurs réseau

**Critère de sortie :** Inscription complète à un événement avec paiement crédits PulsePass en < 3 minutes.

---

### SPRINT 5 (S9-S10) — Pass Numérique & QR Check-in

**Objectif :** Le billet numérique est vérifiable à l'entrée de l'événement, téléchargeable sur Apple/Google Wallet.

#### Backend

- [ ] `GET /events/:id/register/pass` — génère et retourne le pass :
  - QR Code : payload signé HMAC-SHA256 (`registrationId:userId:eventId:timestamp`)
  - QR rotatif toutes les 30 secondes (timestamp dans le payload)
  - Données du pass : nom, événement, date, vague, numéro de dossard
- [ ] Endpoint `POST /events/:id/checkin` (usage organisateur / ADMIN) :
  - Vérifie signature HMAC du QR
  - Vérifie `timestamp` (QR invalide si > 60s)
  - Marque l'inscription comme `CHECKED_IN`
  - Retourne infos participant pour affichage à l'entrée
- [ ] Génération pass **Apple Wallet** (`.pkpass`) :
  - Librairie `passkit-generator` (Node.js)
  - Certificats Apple Dev Program (P12)
  - Champs : `eventName`, `dateTime`, `location`, `bibNumber`, `waveGroup`
  - QR Code intégré dans le pass
  - Push update du pass si infos changent (APNs)
- [ ] Génération pass **Google Wallet** :
  - JWT signé avec Service Account Google
  - Classe `GenericClass` + objet `GenericObject`
  - Deeplink `https://pay.google.com/gp/v/save/{token}`
- [ ] Endpoint `GET /users/me/tickets` — mes billets (liste de toutes mes inscriptions confirmées)
- [ ] Tests : signature QR (valide, expiré, falsifié), génération pass Apple (format), annulation d'un ticket

#### Mobile

- [ ] Écran `EventPassScreen` — Billet numérique :
  - Design "Athlete Pass" : fond sombre, accent Electric Lime
  - Nom participant + avatar
  - Nom événement + date + lieu
  - Numéro de dossard + vague (`WAVE 04 / B`)
  - QR Code animé (rotation toutes 30s avec countdown)
  - Boutons : "Add to Apple Wallet", "Add to Google Wallet", "Enregistrer en PDF"
- [ ] Écran `MyTicketsScreen` (accessible depuis Profil > Mes Billets) :
  - Liste des billets à venir + passés
  - Card billet : statut (CONFIRMED / CHECKED_IN / CANCELLED)
  - Accès rapide au QR Pass
- [ ] Intégration `expo-apple-wallet` (deep link pour ouvrir `.pkpass`)
- [ ] Intégration Google Wallet (WebView ou deep link)
- [ ] Partage billet (Share API — PDF ou lien)
- [ ] Notifications push : J-7 "Votre événement approche", J-1 "Rappel + lien pass", Jour J "Bonne chance !"
- [ ] Tests : countdown QR, états billet, deep links Wallet

**Critère de sortie :** Le QR Code dans l'app est scannable avec une caméra et valide la présence. Le pass s'ajoute à Apple Wallet en un tap.

---

### SPRINT 6 (S11-S12) — Mur Social & Carpooling

> Référence maquette : `mockups/mur_evenement_communaute.html`

**Objectif :** Les participants peuvent interagir entre eux avant et pendant l'événement.

#### Backend

##### Mur Social

- [ ] `GET /events/:id/wall` :
  - Posts triés par Récent / Populaire
  - Filtre `organizerOnly` (posts de l'organisateur uniquement)
  - Pagination cursor-based
  - Accessibilité restreinte aux inscrits confirmés
- [ ] `POST /events/:id/wall` :
  - Texte (max 500 chars) + photos (max 4, upload S3)
  - Modération automatique : liste de mots interdits + rate limit (5 posts/heure)
- [ ] `POST /events/:id/wall/:postId/like`
- [ ] `POST /events/:id/wall/:postId/replies`
- [ ] `DELETE /events/:id/wall/:postId` (auteur ou organisateur ou ADMIN)
- [ ] WebSocket : topic `event:{id}:wall` — push nouveaux posts + likes en temps réel
- [ ] Job BullMQ : archivage du mur 48h après fin événement, suppression 30 jours après
- [ ] Tests : accès restreint aux inscrits, modération, pagination, WebSocket

##### Leaderboard Strava

- [ ] OAuth Strava : `GET /auth/strava` + `GET /auth/strava/callback`
- [ ] Stockage token Strava dans `User.stravaToken` (chiffré)
- [ ] `GET /events/:id/wall/leaderboard` :
  - Agrégat Strava : km/semaine, dénivelé sur les 30 derniers jours
  - Fallback : wearables connectés (Apple Health / Google Fit déjà intégrés)
  - Classement parmi les participants de l'événement uniquement
- [ ] Job BullMQ : refresh leaderboard toutes les heures
- [ ] Tests : calcul agrégat, fallback sans Strava, classement partiel

##### Carpooling

- [ ] `GET /events/:id/carpool` — liste des offres avec matching géographique
- [ ] `POST /events/:id/carpool` — créer une offre
- [ ] `DELETE /events/:id/carpool/:offerId` — supprimer sa propre offre
- [ ] `POST /events/:id/carpool/:offerId/contact` :
  - Crée une conversation in-app (service messagerie existant)
  - Retourne `conversationId`
  - Ne révèle jamais les coordonnées directement
- [ ] Tests : matching géographique, contact sans partage de données personnelles

#### Mobile

##### Mur Social

- [ ] Écran `EventWallScreen` :
  - Header : nom de l'événement + badge "LIVE" si en cours
  - Tabs : "Récent" | "Populaire" | "Organisateur"
  - Feed de posts : texte + photos, likes, réponses
  - Bouton "Publier" (FAB Electric Lime)
  - Composer modal : textarea + sélecteur photo + preview
  - Réponses imbriquées (1 niveau)
  - Signalement de post (3 dots menu)
- [ ] Leaderboard section (en haut du mur) :
  - Top 3 podium visuel
  - Bouton "Sync Strava" (OAuth WebView)
  - Liste des autres participants (paginée)
- [ ] Updates temps réel (WebSocket) : nouveaux posts insérés en haut du feed
- [ ] Bannière "Mur fermé" 48h après l'événement (lecture seule)

##### Carpooling

- [ ] Bloc "Smart Carpooling" dans le mur :
  - Compteur "X participants réduisent leur empreinte"
  - Boutons "Proposer un trajet" / "Trouver un trajet"
  - Modal "Proposer" : ville départ, date/heure, places, accepte vélo
  - Liste des offres avec matching (distance départ, date)
  - Bouton "Contacter" → ouvre conversation in-app existante
- [ ] Tests : feed, composer, Strava OAuth, carpool modal

**Critère de sortie :** Un participant inscrit peut poster sur le mur, voir le leaderboard Strava, et contacter un conducteur pour le carpooling sans que les numéros ne soient échangés.

---

### SPRINT 7 (S13-S14) — Innovations : Ligues & Pack Cross-Training IA

**Objectif :** Livrer les 2 fonctionnalités différenciantes qui positionnent PulsePass au-delà de l'agrégateur.

#### Backend — Ligues & Tournois

- [ ] Nouveaux modèles : `Tournament`, `TournamentParticipant`, `TournamentMatch`, `TournamentScore`
- [ ] Enums : `TournamentFormat` (ROUND_ROBIN | SINGLE_ELIMINATION | GROUPS_THEN_FINAL), `TournamentSport`
- [ ] `POST /tournaments` — créer un tournoi :
  - Validation : 4-128 participants, sport supporté, dates cohérentes
  - Génération automatique du calendrier (algorithme round-robin / bracket)
- [ ] `GET /tournaments/:id` — fiche + bracket + classement temps réel
- [ ] `POST /tournaments/:id/join` — s'inscrire (avec paiement optionnel)
- [ ] `POST /tournaments/:id/matches/:matchId/score` :
  - Saisie par les deux joueurs (double validation)
  - En cas de désaccord : statut `DISPUTED`, notif à l'organisateur
  - Mise à jour classement après validation
- [ ] `GET /tournaments/:id/bracket` — bracket visuel (JSON structuré par rounds)
- [ ] Tests : génération calendrier, double validation score, résolution de litige

#### Mobile — Ligues & Tournois

- [ ] Écran `CreateTournamentScreen` :
  - Formulaire : sport, format, dates, capacité, frais optionnels
  - Sélecteur de salles partenaires suggérées (avec filtres courts adaptés)
- [ ] Écran `TournamentDetailScreen` :
  - Bracket visuel interactif (arbre de tournoi scrollable)
  - Classement en temps réel (Round Robin)
  - Liste des matchs à venir + résultats
- [ ] Écran `MatchScoreScreen` :
  - Saisie score simple (sets / games / points selon le sport)
  - Statut "En attente de validation adversaire"
  - Résolution litige (bouton "Contacter l'organisateur")
- [ ] Intégration dans l'onglet Événements (sous-tab "Ligues")

#### Backend — Pack Cross-Training IA (finalisation)

> Le service `trainingPackSuggestions` est créé en Sprint 3. Ce sprint le complète.

- [ ] Endpoint `POST /events/:id/training-pack/subscribe` :
  - Crée des créneaux pré-réservés dans les salles recommandées
  - Applique les crédits bonus promis (débloqués à complétion)
- [ ] Job BullMQ : rappel hebdomadaire du plan (push + email)
- [ ] Job BullMQ : vérification de complétion à J-3 de l'événement :
  - Si ≥ 80% des séances complétées → attribution crédits bonus + badge "Bien Préparé"
  - Sinon → encouragement "Il reste encore une séance, c'est maintenant !"
- [ ] Tests : souscription, rappels, calcul pourcentage de complétion, attribution badge

#### Mobile — Pack Cross-Training IA (finalisation)

- [ ] Écran `TrainingPackScreen` :
  - Calendrier du plan (vues semaine)
  - Chaque séance : activité, salle recommandée, créneau suggéré, statut (À faire / Complété)
  - Bouton "Réserver ce créneau" → ouvre le flux de réservation salle existant
  - Barre de progression globale (X/Y séances complétées)
  - Badge à débloquer affiché en aperçu
- [ ] Bloc "Mon Pack" sur la fiche événement (si souscrit) : progression en mini-card
- [ ] Notification push J-14, J-7 avec progression
- [ ] Tests : calendrier, statuts, intégration réservation salle

**Critère de sortie (Sprint 7) :**

- Un utilisateur peut créer et gérer un tournoi de padel en 8 joueurs
- Un utilisateur inscrit à un semi-marathon voit et souscrit à un plan de préparation 8 semaines lié aux salles PulsePass

---

## 5. Modèle de Données

### Migrations à créer dans l'ordre

| Sprint | Nom de migration   | Contenu                                                                     |
| ------ | ------------------ | --------------------------------------------------------------------------- |
| 1      | `add_events_base`  | `Event`, `EventRegistration` (sans Wallet link)                             |
| 1      | `add_event_wall`   | `EventWallPost`, `EventWallReply`                                           |
| 1      | `add_carpool`      | `CarpoolOffer`                                                              |
| 5      | `add_strava_token` | `User.stravaToken String?`                                                  |
| 7      | `add_tournaments`  | `Tournament`, `TournamentParticipant`, `TournamentMatch`, `TournamentScore` |

### Relations avec les modèles existants

```
User          ──< EventRegistration >── Event
User          ──< EventWallPost   >── Event
User          ──< CarpoolOffer    >── Event
EventWallPost ──< EventWallReply
User          ──< TournamentParticipant >── Tournament
TournamentParticipant ──< TournamentMatch (×2 via homeId/awayId)
Event.organizer ──> User (via FK organizerId)
EventRegistration ──> Stripe (via stripePaymentId)
```

### Indexs critiques à prévoir

```sql
CREATE INDEX idx_events_status_startAt ON events(status, "startAt");
CREATE INDEX idx_events_geo ON events USING GIST (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));
CREATE INDEX idx_event_registrations_userId ON event_registrations("userId");
CREATE INDEX idx_event_wall_posts_eventId ON event_wall_posts("eventId", "createdAt" DESC);
```

> L'index géographique nécessite l'extension `postgis`. Ajouter `CREATE EXTENSION IF NOT EXISTS postgis;` dans la première migration.

---

## 6. APIs & Contrats

### Événements

| Méthode  | Route         | Auth                 | Description                                      |
| -------- | ------------- | -------------------- | ------------------------------------------------ |
| `GET`    | `/events`     | Public               | Liste filtrée + paginée                          |
| `GET`    | `/events/:id` | Public               | Fiche + `placesLeft` + `trainingPackSuggestions` |
| `POST`   | `/events`     | PARTNER / ADMIN      | Créer un événement                               |
| `PATCH`  | `/events/:id` | Organisateur / ADMIN | Modifier (si aucune inscription confirmée)       |
| `DELETE` | `/events/:id` | Organisateur / ADMIN | Annuler + remboursement auto                     |

### Inscriptions

| Méthode  | Route                            | Auth            | Description                       |
| -------- | -------------------------------- | --------------- | --------------------------------- |
| `POST`   | `/events/:id/register`           | USER            | Initialiser inscription (étape 1) |
| `POST`   | `/events/:id/register/documents` | USER            | Uploader certificat médical       |
| `POST`   | `/events/:id/register/payment`   | USER            | Finaliser paiement                |
| `GET`    | `/events/:id/register/pass`      | USER inscrit    | Pass numérique signé              |
| `POST`   | `/events/:id/checkin`            | PARTNER / ADMIN | Scanner QR et valider présence    |
| `DELETE` | `/events/:id/register`           | USER            | Annuler inscription               |
| `GET`    | `/users/me/tickets`              | USER            | Tous mes billets                  |

### Mur social

| Méthode  | Route                              | Auth                          | Description                 |
| -------- | ---------------------------------- | ----------------------------- | --------------------------- |
| `GET`    | `/events/:id/wall`                 | USER inscrit                  | Feed paginé                 |
| `POST`   | `/events/:id/wall`                 | USER inscrit                  | Publier un post             |
| `POST`   | `/events/:id/wall/:postId/like`    | USER inscrit                  | Liker                       |
| `POST`   | `/events/:id/wall/:postId/replies` | USER inscrit                  | Répondre                    |
| `DELETE` | `/events/:id/wall/:postId`         | Auteur / Organisateur / ADMIN | Supprimer                   |
| `GET`    | `/events/:id/wall/leaderboard`     | USER inscrit                  | Classement Strava/wearables |

### Carpooling

| Méthode  | Route                                  | Auth         | Description              |
| -------- | -------------------------------------- | ------------ | ------------------------ |
| `GET`    | `/events/:id/carpool`                  | USER inscrit | Offres avec matching géo |
| `POST`   | `/events/:id/carpool`                  | USER inscrit | Proposer un trajet       |
| `DELETE` | `/events/:id/carpool/:offerId`         | Auteur       | Supprimer son offre      |
| `POST`   | `/events/:id/carpool/:offerId/contact` | USER inscrit | Ouvrir conversation      |

### Tournois

| Méthode | Route                                     | Auth           | Description          |
| ------- | ----------------------------------------- | -------------- | -------------------- |
| `POST`  | `/tournaments`                            | USER / PARTNER | Créer un tournoi     |
| `GET`   | `/tournaments/:id`                        | Public         | Fiche + classement   |
| `GET`   | `/tournaments/:id/bracket`                | Public         | Structure du bracket |
| `POST`  | `/tournaments/:id/join`                   | USER           | S'inscrire           |
| `POST`  | `/tournaments/:id/matches/:matchId/score` | Participant    | Saisir score         |

### Pack IA

| Méthode | Route                                 | Auth | Description       |
| ------- | ------------------------------------- | ---- | ----------------- |
| `GET`   | `/events/:id/training-pack`           | USER | Plan recommandé   |
| `POST`  | `/events/:id/training-pack/subscribe` | USER | Souscrire au pack |

---

## 7. Architecture Technique

### WebSocket — Topics Events

```
event:{id}:places      → placesLeft mis à jour (broadcast à tous les viewers)
event:{id}:wall        → nouveau post / like (broadcast aux inscrits connectés)
event:{id}:leaderboard → refresh toutes les heures (rank mis à jour)
tournament:{id}:score  → score validé (broadcast aux participants)
```

### Jobs BullMQ (nouveaux)

| Queue      | Job                  | Déclencheur              | Action                                |
| ---------- | -------------------- | ------------------------ | ------------------------------------- |
| `events`   | `eventReminder`      | Cron J-7, J-1, J 08:00   | Push notification aux inscrits        |
| `events`   | `closeEventWall`     | 48h après `endAt`        | Passage mur en lecture seule          |
| `events`   | `purgeEventWall`     | 30j après `endAt`        | Suppression posts                     |
| `events`   | `processWaitlist`    | Annulation d'inscription | Notif au premier de la waitlist       |
| `strava`   | `refreshLeaderboard` | Cron toutes les heures   | Fetch Strava API → update leaderboard |
| `training` | `trainingReminder`   | Cron hebdo               | Push plan de la semaine               |
| `training` | `checkCompletion`    | J-3 avant événement      | Calcul %, attribution badge/crédits   |

### Sécurité

- **QR Check-in** : HMAC-SHA256 avec secret serveur, expiration 60s, `nonce` dans payload (anti-replay)
- **Certificats médicaux** : chiffrement AES-256-GCM côté serveur avant stockage S3, clé dans AWS KMS
- **Strava tokens** : chiffrés en DB avec `crypto.createCipheriv`, jamais exposés dans les réponses API
- **Mur social** : rate limit 5 posts/heure/user via Redis + modération texte (liste mots, regex)

---

## 8. Stratégie de Tests

### Tests par sprint

| Sprint | Fichier de test                    | Cas critiques                                                          |
| ------ | ---------------------------------- | ---------------------------------------------------------------------- |
| 1      | `tests/event.test.ts`              | CRUD, permissions organisateur vs USER                                 |
| 2      | `tests/event-catalog.test.ts`      | Filtres géo, pagination, tri, WebSocket places                         |
| 3      | `tests/event-detail.test.ts`       | Pack IA conditionnel (< 14j = null), tracé GeoJSON                     |
| 4      | `tests/event-registration.test.ts` | Inscription, paiement crédits, Stripe mock, annulation + remboursement |
| 5      | `tests/event-pass.test.ts`         | QR signé, QR expiré, QR falsifié, check-in valide/invalide             |
| 6      | `tests/event-wall.test.ts`         | Accès restreint inscrits, posts, likes, modération                     |
| 6      | `tests/carpool.test.ts`            | Matching géo, contact sans exposition de données                       |
| 7      | `tests/tournament.test.ts`         | Génération bracket, double validation score, litige                    |

### Couverture minimale attendue

- Tous les endpoints : test happy path + error case
- Flux inscription complet : test e2e (étape 1 → 4)
- QR Check-in : test sécurité (3 cas : valide, expiré, falsifié)
- Remboursement annulation : test des 3 tranches de date
- Permissions : chaque route testée avec un token USER non autorisé

---

## 9. Intégrations Tierces

| Service                    | Sprint | Effort | Notes                                                                                                              |
| -------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------ |
| **Mapbox GL JS**           | 3      | M      | Compte Mapbox, token dans `.env`. `@rnmapbox/maps` pour RN                                                         |
| **Strava OAuth2**          | 6      | M      | App Strava dev console. Scopes : `activity:read_all`                                                               |
| **Apple Wallet (PassKit)** | 5      | L      | Certificat Apple Dev Program requis (Pass Type ID). Librairie `passkit-generator`                                  |
| **Google Wallet API**      | 5      | M      | Service Account GCP, activer API "Google Wallet". JWT pour passes                                                  |
| **AWS S3 / Cloudflare R2** | 4      | M      | Pour stockage certificats médicaux chiffrés et photos de mur                                                       |
| **PostGIS**                | 1      | S      | Extension PostgreSQL. `CREATE EXTENSION postgis` dans migration. Alternative légère : formule Haversine en SQL pur |

**Effort :** S = < 1j, M = 1-3j, L = 3-5j

---

## 10. Risques & Mitigations

| #   | Risque                                                    | Probabilité | Impact | Mitigation                                                                                            |
| --- | --------------------------------------------------------- | ----------- | ------ | ----------------------------------------------------------------------------------------------------- |
| R1  | Certificats Apple Wallet (délai Dev Program)              | Haute       | Moyen  | Démarrer la demande en début de Sprint 3. Fallback : PDF QR Code en attendant.                        |
| R2  | PostGIS non disponible en hébergement                     | Moyenne     | Moyen  | Implémenter d'abord en Haversine SQL pur (S1), migrer PostGIS si infra le permet.                     |
| R3  | Strava API rate limit (600 req/15min)                     | Haute       | Faible | Cache Redis 1h sur les données leaderboard. Agrégat au niveau endpoint, pas par requête individuelle. |
| R4  | Fraude billetterie (QR partagé par screenshot)            | Haute       | Fort   | QR rotatif 30s (Sprint 5). Vérification nonce côté serveur (single-use).                              |
| R5  | Volume de posts mur éphémère (spam)                       | Moyenne     | Moyen  | Rate limit Redis (5 posts/h), modération auto texte, signalement communautaire.                       |
| R6  | Algorithme bracket tournoi (edge cases : nombres impairs) | Moyenne     | Faible | Librairie `tournament-bracket` ou implémentation testée avec fixtures (4, 7, 8, 16 joueurs).          |
| R7  | RGPD certificats médicaux                                 | Haute       | Fort   | Chiffrement AES-256 + KMS, durée rétention 90j, UI de consentement explicite, DPA avec AWS/R2.        |

---

## 11. Critères de Succès par Phase

### Sprint 1 — Infrastructure

- [ ] `GET /events` retourne les 5 événements seed
- [ ] La Tab Bar mobile affiche 5 onglets sans régression sur les 4 existants
- [ ] 100% des tests `event.test.ts` passent

### Sprint 2 — Catalogue

- [ ] Filtre géographique (10 km autour de Paris) retourne < 20 résultats cohérents
- [ ] La jauge de places se met à jour en temps réel (< 500ms après POST inscription)
- [ ] L'écran `EventsCatalogScreen` charge en < 1s sur connexion 4G simulée

### Sprint 3 — Fiche Événement

- [ ] La carte Mapbox affiche le lieu et (si fourni) le tracé GeoJSON
- [ ] Le deep link "Ouvrir dans Maps" fonctionne sur iOS et Android
- [ ] Le bloc Pack IA est absent si l'événement est dans < 14 jours

### Sprint 4 — Billetterie

- [ ] Inscription complète (étapes 1→4) en moins de 3 minutes
- [ ] L'annulation avec remboursement crédite le wallet en < 5 secondes
- [ ] Test de concurrence : 2 utilisateurs simultanés sur la dernière place → 1 seul inscrit

### Sprint 5 — Pass Numérique

- [ ] Le QR scanné avec une caméra retourne les infos du participant en < 1s
- [ ] Un QR de plus de 60 secondes est rejeté avec code `401`
- [ ] Le pass s'ajoute à Apple Wallet avec les bonnes données

### Sprint 6 — Mur Social

- [ ] Un non-inscrit obtient `403` sur `GET /events/:id/wall`
- [ ] Un nouveau post apparaît sur le mur d'un autre participant en < 2s (WebSocket)
- [ ] Le contact carpooling ouvre une conversation sans révéler de données personnelles

### Sprint 7 — Innovations

- [ ] Un tournoi Round Robin à 8 joueurs génère 28 matchs (formule n×(n-1)/2)
- [ ] Le double-validation score fonctionne : le classement ne change qu'après confirmation des 2 joueurs
- [ ] Un utilisateur avec profil "coureur intermédiaire" inscrit à un marathon reçoit un plan de 12 semaines avec salles correspondant aux filtres `CARDIO` + `MAT_AREA`
- [ ] La progression > 80% déclenche l'attribution de crédits bonus dans les 60 secondes

---

## Annexe — Ordre d'implémentation recommandé par fichier

### Backend (par sprint)

```
S1: prisma/schema.prisma (Event, Registration, Wall, Carpool)
    prisma/migrations/add_events_module/
    src/services/event.ts
    src/plugins/event.ts
    src/routes/event.ts
    tests/event.test.ts

S2: src/services/event.ts (filtres géo + pagination)
    src/routes/event.ts (query params)
    tests/event-catalog.test.ts

S3: src/services/event.ts (training pack suggestions)
    src/services/trainingPack.ts (nouveau)
    src/routes/event.ts (GET /events/:id/training-pack)
    tests/event-detail.test.ts

S4: src/services/eventRegistration.ts (nouveau)
    src/routes/eventRegistration.ts (nouveau)
    src/lib/eventPayment.ts (nouveau — logique Stripe + crédits)
    tests/event-registration.test.ts

S5: src/lib/eventPass.ts (QR HMAC, Apple Wallet, Google Wallet)
    src/routes/eventRegistration.ts (GET /pass, POST /checkin)
    tests/event-pass.test.ts

S6: src/services/eventWall.ts (nouveau)
    src/services/carpool.ts (nouveau)
    src/lib/stravaSync.ts (nouveau)
    src/routes/eventWall.ts (nouveau)
    src/routes/carpool.ts (nouveau)
    tests/event-wall.test.ts
    tests/carpool.test.ts

S7: prisma/schema.prisma (Tournament models)
    src/services/tournament.ts (nouveau)
    src/services/trainingPack.ts (subscribe + completion check)
    src/routes/tournament.ts (nouveau)
    tests/tournament.test.ts
```

### Mobile (par sprint)

```
S1: app/(tabs)/_layout.tsx (5 onglets)
    app/(tabs)/events/index.tsx (squelette)
    app/(tabs)/events/[id].tsx (squelette)
    types/events.ts

S2: app/(tabs)/events/index.tsx (catalogue complet)
    components/events/EventCard.tsx
    components/events/EventFilters.tsx
    hooks/useEventsFeed.ts (WebSocket places)

S3: app/(tabs)/events/[id].tsx (fiche complète)
    components/events/MapboxEventMap.tsx
    components/events/TrainingPackPreview.tsx

S4: app/(tabs)/events/[id]/register.tsx (stepper 4 étapes)
    components/events/RegistrationStepper.tsx
    components/events/DocumentUpload.tsx

S5: app/(tabs)/events/[id]/pass.tsx
    app/(tabs)/profile/tickets.tsx
    components/events/EventQrPass.tsx (QR rotatif)
    lib/wallet.ts (Apple/Google Wallet deeplinks)

S6: app/(tabs)/events/[id]/wall.tsx
    components/events/WallPost.tsx
    components/events/CarpoolBlock.tsx
    components/events/StravaLeaderboard.tsx

S7: app/(tabs)/events/tournaments/index.tsx
    app/(tabs)/events/tournaments/[id].tsx
    components/tournament/TournamentBracket.tsx
    app/(tabs)/events/[id]/training-pack.tsx
```
