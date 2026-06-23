# Spécifications Fonctionnelles — Module "Events & Social"

**PulsePass Smart Fitness Hub**
Version 1.0 — Juin 2026

---

## 1. Vue d'ensemble

Le module **Events & Social** transforme PulsePass d'une plateforme de réservation de salles en un écosystème sportif complet. Il couvre la découverte, l'inscription, la billetterie et la dimension sociale des événements sportifs — qu'ils soient officiels (compétitions homologuées) ou amateurs (sorties en groupe, bootcamps).

**Positionnement** : Dépasser Active.com sur le plan social en créant du lien entre participants avant, pendant et après l'événement, tout en s'appuyant sur le réseau de salles partenaires comme infrastructure de préparation.

### Maquettes associées

| Écran                               | Fichier                                          |
| ----------------------------------- | ------------------------------------------------ |
| Catalogue / Découverte d'événements | `mockups/evenements_decouverte.html`             |
| Fiche détaillée d'un événement      | `mockups/details_evenement.html`                 |
| Inscription & Billetterie           | `mockups/inscription_billetterie_evenement.html` |
| Mur social de l'événement           | `mockups/mur_evenement_communaute.html`          |

---

## 2. Architecture des Écrans — Nouvelle Tab Bar

L'ajout du module nécessite une évolution de la navigation principale.

### Avant

```
🏠 Accueil  |  🔍 Explorer  |  👥 Communauté  |  👤 Profil
```

### Après

```
🏠 Accueil  |  🔍 Explorer  |  🏆 Événements  |  👥 Communauté  |  👤 Profil
```

#### Description des onglets

| Onglet            | Contenu                                                     |
| ----------------- | ----------------------------------------------------------- |
| 🏠 **Accueil**    | Recommandations IA, prochaines réservations, badges récents |
| 🔍 **Explorer**   | Salles partenaires, filtres équipements/commodités, carte   |
| 🏆 **Événements** | Catalogue d'événements, mes inscriptions, mes billets       |
| 👥 **Communauté** | Buddy system, groupes, défis, classements amis              |
| 👤 **Profil**     | Passes, billets, wearables, paramètres                      |

---

## 3. Module 3.1 — Catalogue d'Événements (Découverte)

> Référence maquette : `mockups/evenements_decouverte.html`

### 3.1.1 Description

Écran de listing des événements avec filtres avancés, inspiré d'Active.com mais enrichi de données sociales en temps réel (places restantes, participants inscrits, carpooling disponible).

### 3.1.2 Filtres

| Filtre              | Valeurs                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| **Catégorie**       | Tous · Compétitions Officielles · Social & Loisirs                             |
| **Type d'activité** | Course · Triathlon · Padel · Cyclisme · Randonnée · Bootcamp · Yoga · Natation |
| **Niveau**          | Débutant · Intermédiaire · Expert                                              |
| **Distance**        | Rayon géographique (5 km, 10 km, 25 km, Illimité)                              |
| **Date**            | Ce week-end · Ce mois · Plage personnalisée                                    |
| **Prix**            | Gratuit · < 20 € · < 50 € · Tous                                               |

### 3.1.3 Carte Événement

Chaque carte affiche dans l'ordre :

- **Badge catégorie** : pill "COMPÉTITION OFFICIELLE" (Electric Lime `#ccff00`) ou "SOCIAL & LOISIRS" (Bleu `#0072EE`)
- **Niveau requis** : pill DÉBUTANT (vert `#297E2D`) / INTERMÉDIAIRE (bleu) / EXPERT (orange `#FF6B42`)
- **Titre** de l'événement
- **Date & heure** (icône `calendar_today`)
- **Lieu** (icône `location_on`)
- **Prix** ou "GRATUIT – RÉSERVÉ AUX MEMBRES"
- **Jauge de places** : texte "X PLACES RESTANTES" ou "COMPLET" en rouge
- **Actions rapides** : bouton primaire (Réserver / Rejoindre) + icône partage

### 3.1.4 Comportement temps réel

- La jauge de places est mise à jour via WebSocket (même système que les créneaux de salles)
- Badge "SOLD OUT" superposé sur la carte si 0 place restante
- Tri par défaut : événements les plus proches géographiquement

---

## 4. Module 3.2 — Fiche Événement Détaillée

> Référence maquette : `mockups/details_evenement.html`

### 4.1 En-tête

- Photo de couverture plein-écran (ratio 16:9) avec overlay gradient
- Badge catégorie (Compétition / Social)
- Titre de l'événement
- Dates (ex : "15 - 17 Novembre 2024")
- Lieu avec lien "Ouvrir dans Maps"
- Deux CTAs flottants : **S'inscrire Maintenant** (primaire) + **Consulter le Règlement** (secondaire)

### 4.2 Informations structurées

| Champ               | Icône                 | Exemple                       |
| ------------------- | --------------------- | ----------------------------- |
| Niveau requis       | `monitoring`          | Intermédiaire (P300+)         |
| Format              | `groups`              | Double Hommes / Mixte         |
| Frais d'inscription | `payments`            | 45 € / Joueur                 |
| Organisateur        | `person` / `business` | Club, Entreprise, Ambassadeur |
| Capacité totale     | `group`               | 64 équipes                    |
| Places restantes    | `event_seat`          | Jauge en temps réel           |

### 4.3 Description longue

Texte markdown avec points clés mis en avant :

- `check_circle` Phase de poules (vendredi et samedi matin)
- `check_circle` Tableau final à élimination directe (dimanche)
- `check_circle` Dotation et prize money

### 4.4 Carte & Tracé GPS

- Carte interactive **Mapbox** centrée sur le lieu
- Pour les courses : tracé du parcours superposé (GeoJSON)
- Infos logistiques : parking, accès transports, point de départ/arrivée
- Bouton "OUVRIR DANS MAPS" (deep link Apple Maps / Google Maps)

### 4.5 Organisateur

- Avatar + nom + type (Club officiel / Entreprise / Ambassadeur PulsePass)
- Badge de vérification si organisateur certifié
- Lien vers profil et autres événements organisés

### 4.6 Section Préparation Cross-Training _(Innovation PulsePass)_

Si l'événement est à > 3 semaines, un bloc s'affiche automatiquement :

> **"Pack Préparation IA" — Prépare-toi avec le réseau PulsePass**
> Basé sur ton niveau et la date de l'événement, notre IA te recommande :
>
> - 2× séances de musculation/semaine → salles partenaires avec zone `FREE_WEIGHTS`
> - 1× séance de yoga récupération/semaine → studios avec `MAT_AREA`
> - Crédits spéciaux débloqués pour ce pack préparation

---

## 5. Module 3.3 — Billetterie & Inscription

> Référence maquette : `mockups/inscription_billetterie_evenement.html`

### 5.1 Flux en 4 étapes

Le flux est présenté sous forme de **stepper** (progress bar, 4 étapes, accent Electric Lime).

#### Étape 1 — Informations Participant

Formulaire dynamique configuré par l'organisateur :

- Prénom / Nom (pré-rempli depuis le profil)
- **Niveau de jeu** : Débutant · Intermédiaire · Pro (sélecteur visuel)
- **Taille du maillot officiel** : S · M · L · XL (si le package inclut un jersey)
- Numéro de licence fédérale (si compétition homologuée)
- Champs custom ajoutés par l'organisateur (via formulaire builder)

#### Étape 2 — Vérification Documents

Module natif d'upload de documents :

- **Zone de dépôt** : bordure pointillée Electric Lime, icône `cloud_upload`
- Libellé : "Photographier ou importer votre certificat médical"
- Formats acceptés : PDF, JPG, PNG (max 5 Mo)
- Note : "Documents chiffrés et examinés par le panel médical sous 24h"
- Bouton "Ignorer" si l'organisateur a marqué le document comme optionnel
- Décharge de responsabilité numérique (checkbox avec texte légal)

#### Étape 3 — Paiement

- Récapitulatif de commande :
  - Frais d'inscription (ex : 120 €)
  - Service fee PulsePass (ex : 4,50 €)
  - **Option assurance annulation** (checkbox, ex : + 8 €)
  - **Total TTC**
- Moyens de paiement :
  - Crédits PulsePass (si suffisants)
  - Apple Pay / Google Pay
  - Carte bancaire (Stripe)
- Validation sécurisée 3DS si carte

#### Étape 4 — Confirmation & Pass Événement

- Animation de succès
- **ATHLETE PASS** (billet numérique) affiché :
  - Nom du participant
  - Nom de l'événement
  - Date et vague de départ (ex : HEATS WAVE 04/B)
  - Numéro de dossard unique (`#SHT-82910`)
  - QR Code de contrôle à l'entrée
- **Boutons d'export** :
  - `Add to Apple Wallet` (pass `.pkpass`)
  - `Add to Google Wallet` (pass JWT)
  - `Save as PDF`

### 5.2 Gestion des billets

- Les billets sont accessibles dans l'onglet **Profil > Mes Billets**
- Notification push J-7, J-1 et J du départ
- Option de transfert de billet à un autre utilisateur PulsePass

---

## 6. Module 3.4 — Mur Social de l'Événement (Community Wall)

> Référence maquette : `mockups/mur_evenement_communaute.html`

### 6.1 Description

Espace de discussion **éphémère** dédié à l'événement, accessible aux inscrits uniquement. Disparaît 48h après la fin de l'événement (données archivées côté serveur).

### 6.2 Composants du Mur

#### Classement Entraînement (Pre-event Leaderboard)

- Synchronisation Strava / wearables connectés
- Affichage : classement des participants sur les 30 derniers jours
- Métriques : km/semaine, dénivelé cumulé, séances complétées
- Bouton **SYNC STRAVA** (OAuth Strava)
- Visuel : podium top 3, liste paginée des autres participants

#### Smart Carpooling _(Innovation PulsePass)_

Bloc dédié au covoiturage sportif :

- **"Je propose une place"** → formulaire : ville de départ, date/heure, nombre de places, accepte vélo (oui/non)
- **"Je cherche un trajet"** → formulaire : ville de départ, date/heure souhaitée
- Matching automatique par proximité géographique et date
- Contact via messagerie intégrée PulsePass (pas d'exposition de n° de téléphone)
- Compteur "84 participants réduisent leur empreinte carbone"

#### Feed Éphémère (Mur)

- Posts des participants : texte + photos
- Exemples de cas d'usage :
  - Questions logistiques ("Quelqu'un fait du covoiturage depuis le centre-ville ?")
  - Reccos parcours ("La montée km 45 est sévère, voilà mes conseils")
  - Socialisation ("Qui vient au dîner pré-course vendredi soir ?")
- Réactions : `thumb_up` + compteur · `chat_bubble` avec réponses imbriquées
- Modération : signalement, blocage, règles de l'organisateur applicables
- Tri : Récent · Populaire · Seulement organisateur

---

## 7. Innovation A — Ligues & Tournois Automatisés

### 7.1 Description

Permettre aux utilisateurs et aux clubs de créer des tournois auto-gérés (ex : ligue de padel sur 6 semaines).

### 7.2 Fonctionnalités

- **Création de tournoi** :
  - Format : Round Robin · Élimination directe · Phase de poules + finale
  - Sport : Padel, Tennis, Badminton, Squash, Pétanque, Foot 5
  - Nombre de participants : 4 à 128
  - Durée : 1 jour à 12 semaines
- **Génération automatique du calendrier** des matchs
- **Saisie des scores** par les joueurs après la rencontre (validation double côté)
- **Classement mis à jour en temps réel** avec historique des résultats
- **Tableau de bord tournoi** : bracket visuel, statistiques par joueur
- **Lieu suggéré** : salles partenaires PulsePass avec terrains adaptés

### 7.3 Monétisation

- Création de tournoi gratuite (jusqu'à 8 participants)
- Pack "Tournoi Pro" : crédits PulsePass ou abonnement organisateur
- Commission sur les frais d'inscription si l'organisateur les active

---

## 8. Innovation B — Smart Carpooling Sportif

> Déjà décrit dans §6.2. Détails additionnels :

### 8.1 Algorithme de matching

1. Filtrage par événement (même destination)
2. Calcul de proximité départ (rayon 15 km configurable)
3. Compatibilité date/heure (± 2h de flexibilité)
4. Compatibilité matériel (vélo, poussette, etc.)
5. Score de confiance basé sur le profil PulsePass (badges, historique)

### 8.2 Sécurité

- Numéros de téléphone jamais partagés directement
- Contact exclusivement via messagerie in-app
- Signalement de comportement inapproprié
- Notation après le trajet (1-5 étoiles)

---

## 9. Innovation C — Pack Cross-Training IA

### 9.1 Description

Quand un utilisateur s'inscrit à un événement, l'IA génère un **plan de préparation personnalisé** lié aux salles partenaires du réseau.

### 9.2 Logique de recommandation

| Événement inscrit                  | Recommandations IA                                                       |
| ---------------------------------- | ------------------------------------------------------------------------ |
| Semi-marathon (dans 3 mois)        | 2× muscu (zone `FREE_WEIGHTS`) + 1× yoga (`MAT_AREA`) / semaine          |
| Tournoi de padel (dans 2 semaines) | 1× cardio + 1× renforcement + 1× étirements                              |
| Triathlon (dans 6 mois)            | Plan périodisé : natation (`SWIMMING_LANE`) + vélo (`CYCLING`) + running |
| Bootcamp urbain (demain)           | Récupération active : 1× yoga + 1× sauna (salle avec `SAUNA`)            |

### 9.3 Intégration dans le parcours

- Affiché sur la **fiche événement** (§4.6)
- Affiché sur l'**écran de confirmation** après inscription
- Notification push J-14, J-7 avec rappel du plan
- Crédits bonus débloqués si l'utilisateur complète ≥ 80% du plan avant l'événement
- Passerelle parfaite entre le module Événements et le cœur de métier (réseau de salles)

---

## 10. Modèle de Données

### Nouveaux modèles Prisma

```prisma
enum EventCategory {
  OFFICIAL_COMPETITION
  SOCIAL_LEISURE
}

enum EventLevel {
  BEGINNER
  INTERMEDIATE
  EXPERT
}

enum EventStatus {
  DRAFT
  PUBLISHED
  FULL
  ONGOING
  COMPLETED
  CANCELLED
}

enum RegistrationStatus {
  PENDING_DOCUMENTS
  PENDING_PAYMENT
  CONFIRMED
  WAITLISTED
  CANCELLED
}

model Event {
  id               String        @id @default(uuid())
  organizerId      String
  title            String
  description      String
  category         EventCategory
  level            EventLevel
  activityType     ActivityType
  startAt          DateTime
  endAt            DateTime
  address          String
  latitude         Float
  longitude        Float
  routeGeoJson     Json?         // tracé parcours GPS
  coverPhotoUrl    String?
  capacity         Int
  registeredCount  Int           @default(0)
  price            Int           @default(0) // centimes
  cancellationFee  Int           @default(0)
  requiresMedical  Boolean       @default(false)
  customFormFields Json          @default("[]")
  status           EventStatus   @default(DRAFT)
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt

  organizer     User               @relation(fields: [organizerId], references: [id])
  registrations EventRegistration[]
  wallPosts     EventWallPost[]
  carpoolOffers CarpoolOffer[]

  @@index([startAt])
  @@index([category])
  @@index([status])
  @@map("events")
}

model EventRegistration {
  id               String             @id @default(uuid())
  eventId          String
  userId           String
  status           RegistrationStatus @default(PENDING_PAYMENT)
  formAnswers      Json               @default("{}")
  medicalDocUrl    String?
  bibNumber        String?            @unique
  waveGroup        String?
  stripePaymentId  String?
  walletPassId     String?            // Apple/Google Wallet
  cancelInsurance  Boolean            @default(false)
  createdAt        DateTime           @default(now())
  updatedAt        DateTime           @updatedAt

  event Event @relation(fields: [eventId], references: [id], onDelete: Cascade)
  user  User  @relation(fields: [userId], references: [id])

  @@unique([eventId, userId])
  @@index([eventId])
  @@index([userId])
  @@map("event_registrations")
}

model EventWallPost {
  id        String   @id @default(uuid())
  eventId   String
  authorId  String
  content   String
  photoUrls String[]
  likes     Int      @default(0)
  createdAt DateTime @default(now())

  event     Event           @relation(fields: [eventId], references: [id], onDelete: Cascade)
  author    User            @relation(fields: [authorId], references: [id])
  replies   EventWallReply[]

  @@index([eventId])
  @@map("event_wall_posts")
}

model EventWallReply {
  id        String   @id @default(uuid())
  postId    String
  authorId  String
  content   String
  createdAt DateTime @default(now())

  post   EventWallPost @relation(fields: [postId], references: [id], onDelete: Cascade)
  author User          @relation(fields: [authorId], references: [id])

  @@index([postId])
  @@map("event_wall_replies")
}

model CarpoolOffer {
  id             String   @id @default(uuid())
  eventId        String
  driverId       String
  departureCity  String
  departureAt    DateTime
  seats          Int
  acceptsBike    Boolean  @default(false)
  createdAt      DateTime @default(now())

  event  Event @relation(fields: [eventId], references: [id], onDelete: Cascade)
  driver User  @relation(fields: [driverId], references: [id])

  @@index([eventId])
  @@map("carpool_offers")
}
```

---

## 11. APIs à Implémenter

### Événements

| Méthode  | Route         | Description                                                  |
| -------- | ------------- | ------------------------------------------------------------ |
| `GET`    | `/events`     | Liste avec filtres (catégorie, niveau, distance, date, prix) |
| `GET`    | `/events/:id` | Fiche détaillée avec places restantes temps réel             |
| `POST`   | `/events`     | Créer un événement (PARTNER ou USER ambassadeur)             |
| `PATCH`  | `/events/:id` | Modifier (organisateur ou ADMIN)                             |
| `DELETE` | `/events/:id` | Annuler (remboursement automatique des inscrits)             |

### Inscriptions

| Méthode  | Route                            | Description                        |
| -------- | -------------------------------- | ---------------------------------- |
| `POST`   | `/events/:id/register`           | Démarrer une inscription (étape 1) |
| `POST`   | `/events/:id/register/documents` | Uploader certificat médical        |
| `POST`   | `/events/:id/register/payment`   | Finaliser le paiement              |
| `GET`    | `/events/:id/register/pass`      | Générer le billet numérique        |
| `DELETE` | `/events/:id/register`           | Annuler son inscription            |

### Mur social

| Méthode | Route                              | Description           |
| ------- | ---------------------------------- | --------------------- |
| `GET`   | `/events/:id/wall`                 | Posts du mur (paginé) |
| `POST`  | `/events/:id/wall`                 | Publier un post       |
| `POST`  | `/events/:id/wall/:postId/replies` | Répondre              |
| `POST`  | `/events/:id/wall/:postId/like`    | Liker                 |

### Carpooling

| Méthode | Route                                  | Description                                      |
| ------- | -------------------------------------- | ------------------------------------------------ |
| `GET`   | `/events/:id/carpool`                  | Offres de covoiturage disponibles                |
| `POST`  | `/events/:id/carpool`                  | Proposer un trajet                               |
| `POST`  | `/events/:id/carpool/:offerId/contact` | Contacter le conducteur (ouvre une conversation) |

### Pack Cross-Training IA

| Méthode | Route                       | Description                                |
| ------- | --------------------------- | ------------------------------------------ |
| `GET`   | `/events/:id/training-pack` | Plan IA personnalisé + salles recommandées |

---

## 12. Intégrations Tierces

| Service                    | Usage                                             | SDK/API                              |
| -------------------------- | ------------------------------------------------- | ------------------------------------ |
| **Mapbox**                 | Carte interactive + tracé parcours GPS            | `mapbox-gl-js`, `@mapbox/mapbox-sdk` |
| **Strava**                 | Sync entraînements pour le leaderboard pré-course | Strava OAuth 2.0 + API Activities    |
| **Apple Wallet**           | Génération de pass `.pkpass`                      | PassKit (backend Node.js)            |
| **Google Wallet**          | Génération de pass JWT                            | Google Wallet API                    |
| **Stripe**                 | Paiement inscription + assurance annulation       | Stripe Payment Intents               |
| **AWS S3 / Cloudflare R2** | Stockage certificats médicaux (chiffrés)          | SDK S3                               |

---

## 13. Contraintes & Règles Métier

1. **Un événement ne peut pas être modifié** si des inscriptions confirmées existent (sauf annulation globale avec remboursement).
2. **Le billet numérique** est généré côté serveur (non falsifiable), signé HMAC-SHA256, avec un QR rotatif toutes les 30 secondes lors du contrôle d'entrée.
3. **Les certificats médicaux** sont chiffrés AES-256 au repos, accessibles uniquement par l'organisateur certifié et supprimés 90 jours après l'événement (conformité RGPD).
4. **Le mur éphémère** est fermé en écriture 48h après la fin de l'événement et supprimé définitivement après 30 jours.
5. **Le Smart Carpooling** ne partage jamais les coordonnées personnelles directement — le contact passe obligatoirement par la messagerie PulsePass.
6. **Le Pack Cross-Training IA** n'est proposé que si l'événement est à plus de 14 jours et que l'utilisateur a un profil fitness complété.
7. **Les tournois** requièrent la validation des deux joueurs/équipes avant d'enregistrer un score. En cas de désaccord, un arbitre (ADMIN ou organisateur) tranche.

---

## 14. Glossaire

| Terme                  | Définition                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| **Événement officiel** | Compétition homologuée par une fédération ou un club certifié. Badge Electric Lime.      |
| **Événement social**   | Sortie groupe, bootcamp, run amateur. Badge bleu. Pas de niveau requis obligatoire.      |
| **Ambassadeur**        | Utilisateur PulsePass (non professionnel) autorisé à créer des événements sociaux.       |
| **Bib / Dossard**      | Numéro unique attribué à chaque inscription. Format `#PPE-XXXXX`.                        |
| **Wave**               | Vague de départ lors d'une course (regroupement par niveau/temps estimé).                |
| **Pack Préparation**   | Ensemble de créneaux en salles partenaires recommandés par l'IA en amont d'un événement. |
| **Mur éphémère**       | Feed de discussion lié à un événement, disparaissant 30 jours après la clôture.          |
