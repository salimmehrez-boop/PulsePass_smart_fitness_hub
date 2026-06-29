# PulsePass — Audit Global & Plan Développement Web

**Date** : 2026-06-29 | **Version** : 1.0

---

## Table des matières

1. [Audit global — État des lieux](#1-audit-global--état-des-lieux)
2. [Analyse des écarts Web](#2-analyse-des-écarts-web)
3. [Plan — Version Web de l'Application (`apps/web`)](#3-plan--version-web-de-lapplication-appsweb)
4. [Plan — Pages Marketing (`apps/landing`)](#4-plan--pages-marketing-appslanding)
5. [Plan — Package API Client partagé (`packages/api-client`)](#5-plan--package-api-client-partagé-packagesapi-client)
6. [Plan — Enrichissement Design System (`packages/ui`)](#6-plan--enrichissement-design-system-packagesui)
7. [Roadmap synthétique](#7-roadmap-synthétique)
8. [Suivi des sessions](#8-suivi-des-sessions)

---

## 1. Audit global — État des lieux

### 1.1 Backend (`apps/api`) — ✅ Mature

| Indicateur | Statut |
|---|---|
| Services métier | 28 (auth, booking, facility, wallet, event, tournament, etc.) |
| Routes REST | 28 préfixes enregistrés |
| Plugins Fastify | 27 (prisma, auth, services, chat socket.io) |
| Modèles Prisma | 32 tables + 17 enums |
| Workers BullMQ | 3 (badges, complétion activités, archivage wall) |
| Tests | 50 tests d'intégration Vitest — verts |
| Auth | JWT RS256 + OAuth Google/Apple + refresh token rotation |
| Paiement | Stripe (Payment Intents + webhooks) + CMI |
| Validation | Zod sur toutes les entrées |
| Temps réel | Socket.IO pour le chat |

**Verdict :** Le backend ne nécessite **aucune modification** pour le web. L'API REST est déjà CORS-compatible et prête pour la production.

---

### 1.2 Mobile (`apps/mobile`) — ✅ Fonctionnel (natif)

| Indicateur | Statut |
|---|---|
| Écrans | 55 routes Expo Router (auth, tabs, partner, events, tournaments, social) |
| State management | Zustand (4 stores) + TanStack Query v5 |
| Composants | 10 composants partagés |
| Hooks | 8 hooks (dont 4 avec variante `.web.ts` noop) |
| Libs | API client, auth, geofencing, notifications, NFC, health, socket |
| Design system | `@pulsepass/ui` (Button, Card, Typography, Input, Icon) |
| Tests | **0 test mobile** (Jest passe avec `--passWithNoTests`) |
| Build web | `expo export --platform web` — passe en CI |

**Verdict :** L'app native est complète. Le build web actuel via Expo/RNW est un MVP technique mais pas une expérience web utilisable.

---

### 1.3 Web actuel (Expo Web via `apps/mobile`) — ⚠️ Bridé

**Ce qui fonctionne :**
- Build statique via `expo export --platform web` avec Metro
- Pattern cross-platform `.web.tsx` (MapView, QrCode, useHealthProvider, useHealthSync)
- `react-native-web` + `react-dom` pour le rendu

**Ce qui ne fonctionne PAS :**
- L'UI est une app mobile rendue dans un navigateur (pas de layout desktop, pas de responsive)
- La carte est un placeholder texte (`MapView.web.tsx`)
- NFC, HealthKit, geofencing sont noop
- Pas de navigation web-native (tout est en stack navigator mobile)
- Pas de SEO, pas de `<head>`, pas de meta tags
- Bundle RN complet chargé même pour une page simple
- Pas de PWA, pas de Service Worker, pas offline

---

### 1.4 Design System (`packages/ui`) — ⚠️ À enrichir

**Existant :**
- `Button`, `Card`, `Typography`, `Input`, `Icon`
- `kineticTokens` : palette couleurs, typo, espacement, ombres

**Manquant pour le web :**
- Pas d'export CSS (tokens uniquement en objet JS)
- Pas de composants layout : Grid, Container, Sidebar, Header, Footer
- Pas de composants data : Table, Chart, StatCard, DataGrid
- Pas de composants navigation : Breadcrumb, Pagination, Tabs, Menu
- Pas de composants feedback : Modal, Toast, Alert, Skeleton, Progress
- Pas de media queries ou breakpoints pour le responsive
- Pas de `tailwind.config.ts` basé sur les tokens

---

### 1.5 Marketing / Pages vitrine — ❌ Inexistantes

- Le `index.html` racine est un index des maquettes (catalogue design), pas un site marketing
- 38 maquettes HTML/PNG dans `mockups/` — statiques, non intégrées
- Aucune landing page, pas de pricing, pas de SEO, pas de blog
- Aucun suivi analytics

---

### 1.6 Infra & CI/CD

| Élément | Statut |
|---|---|
| GitHub Actions CI | ✅ lint, typecheck, test, build:check |
| Docker Compose | ✅ postgres, redis, mailpit |
| Turbo | ✅ configuré (build, dev, lint, typecheck, test) |
| pnpm workspaces | ✅ `apps/*` + `packages/*` |
| Prettier | ✅ configuré |
| ESLint | ✅ configuré (`@eslint/js` + `typescript-eslint`) |

---

## 2. Analyse des écarts Web

### 2.1 Fonctionnalités à porter du mobile au web

| Fonctionnalité | Mobile (natif) | Web (cible) | Compatibilité |
|---|---|---|---|
| Auth email/mdp | ✅ | ✅ | Direct — API REST identique |
| OAuth Google | ✅ expo-auth-session | ✅ NextAuth/Auth.js | Flow redirect web standard |
| OAuth Apple | ✅ expo-apple-authentication | ✅ Sign in with Apple JS | Restreint au domaine enregistré |
| Onboarding fitness | ✅ | ✅ | Composants formulaire web |
| Explorer / Carte | ✅ react-native-maps | ✅ Leaflet/MapLibre | Besoin intégration web |
| Réservation | ✅ | ✅ | API identique |
| QR Code | ✅ react-native-qrcode-svg | ✅ qrcode (SVG) | Déjà fonctionnel (QrCode.web.tsx) |
| Check-in (scanner) | ✅ expo-camera | ⚠️ Saisie manuelle code | Pas de scanner natif web |
| Paiement (Apple/Google Pay) | ✅ natif | ✅ Stripe Checkout/Elements | Besoin intégration web |
| Geofencing | ✅ expo-location | ❌ Noop | Non pertinent sur desktop |
| NFC | ✅ react-native-nfc-manager | ❌ Noop | Non pertinent sur desktop |
| HealthKit/Health Connect | ✅ natif | ❌ Noop | Non pertinent sur desktop |
| Messagerie | ✅ Socket.IO | ✅ Socket.IO | Code client identique |
| Badges | ✅ | ✅ | API identique |
| Notifications push | ✅ Expo Push | ⚠️ Web Push API | Optionnel PWA |

### 2.2 Nouvelles fonctionnalités web-first

| Fonctionnalité | Description |
|---|---|
| Dashboard analytics | Graphiques, KPIs, exports — bien meilleurs sur desktop |
| Gestion de données | Tableaux paginés, filtres avancés, upload de fichiers |
| Export CSV/PDF | Téléchargement de rapports |
| Admin panel | Gestion utilisateurs, salles, modération |
| Intégration calendrier | Export iCal, Google Calendar |
| Webhooks management | Interface de configuration pour partenaires |

---

## 3. Plan — Version Web de l'Application (`apps/web`)

### 3.1 Architecture

**Choix technique : Next.js 15 App Router**

| Critère | Expo Web | Next.js | Décision |
|---|---|---|---|
| Desktop UX | Mobile-in-browser | Responsive natif | **Next.js** |
| SEO | Aucun | SSG/SSR/ISR | **Next.js** |
| Performance bundle | Bundle RN complet | Optimisé, code splitting | **Next.js** |
| Routing | Expo Router | App Router (standard) | **Next.js** |
| Écosystème | Limité à RN | React web complet | **Next.js** |
| Auth web | Inexistant | NextAuth / Auth.js | **Next.js** |
| Partner dashboard | Inadapté | Idéal (tableaux, charts) | **Next.js** |

### 3.2 Stack

```json
{
  "framework": "Next.js 15 (App Router)",
  "styling": "Tailwind CSS 4 + tokens Kinetic (CSS vars)",
  "state": "Zustand + TanStack Query v5",
  "auth": "Auth.js (NextAuth) ou client API maison",
  "maps": "Leaflet ou MapLibre GL (open-source, pas de clé API)",
  "charts": "Recharts",
  "payments": "@stripe/stripe-js + Stripe Elements",
  "realtime": "socket.io-client",
  "forms": "React Hook Form + Zod",
  "testing": "Vitest + Playwright (E2E)",
  "pwa": "next-pwa (optionnel)"
}
```

### 3.3 Structure cible

```
apps/web/
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── public/
│   ├── images/
│   ├── favicon.ico
│   └── manifest.json
├── src/
│   ├── app/
│   │   ├── layout.tsx              # RootLayout (fonts, providers)
│   │   ├── page.tsx                # Landing → redirect /home ou /login
│   │   ├── not-found.tsx
│   │   ├── error.tsx
│   │   ├── (auth)/                 # Groupe — non authentifié
│   │   │   ├── layout.tsx          # Layout centré (fond Kinetic)
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── register/
│   │   │   │   └── page.tsx
│   │   │   ├── forgot-password/
│   │   │   │   └── page.tsx
│   │   │   ├── reset-password/
│   │   │   │   └── page.tsx
│   │   │   ├── verify-email/
│   │   │   │   └── page.tsx
│   │   │   └── onboarding/
│   │   │       ├── goals/page.tsx
│   │   │       ├── activities/page.tsx
│   │   │       ├── level/page.tsx
│   │   │       └── frequency/page.tsx
│   │   ├── (app)/                  # Groupe — authentifié (dashboard layout)
│   │   │   ├── layout.tsx          # Layout dashboard (sidebar + header)
│   │   │   ├── home/
│   │   │   │   └── page.tsx        # Dashboard utilisateur
│   │   │   ├── explore/
│   │   │   │   └── page.tsx        # Carte + liste salles
│   │   │   ├── facility/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx    # Fiche salle + réservation
│   │   │   ├── bookings/
│   │   │   │   ├── page.tsx        # Liste réservations
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx    # Détail réservation
│   │   │   │       └── pass/
│   │   │   │           └── page.tsx # QR code
│   │   │   ├── wallet/
│   │   │   │   ├── page.tsx        # Solde + historique
│   │   │   │   └── purchase/
│   │   │   │       └── page.tsx    # Achat crédits
│   │   │   ├── badges/
│   │   │   │   └── page.tsx
│   │   │   ├── messages/
│   │   │   │   ├── page.tsx        # Liste conversations
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx    # Chat
│   │   │   ├── community/
│   │   │   │   └── page.tsx        # Buddy system
│   │   │   ├── buddy-connections/
│   │   │   │   └── page.tsx
│   │   │   ├── events/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── tournaments/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   ├── wearables/
│   │   │   │   └── page.tsx
│   │   │   └── profile/
│   │   │       ├── page.tsx        # Profil utilisateur
│   │   │       └── edit/
│   │   │           └── page.tsx    # Édition profil
│   │   ├── (partner)/              # Groupe — partenaire
│   │   │   ├── layout.tsx          # Layout partenaire (sidebar dédiée)
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx        # KPIs + graphiques
│   │   │   ├── slots/
│   │   │   │   └── page.tsx        # Gestion créneaux
│   │   │   ├── check-ins/
│   │   │   │   └── page.tsx        # Historique check-ins
│   │   │   ├── payouts/
│   │   │   │   └── page.tsx        # Versements + export
│   │   │   ├── facilities/
│   │   │   │   └── page.tsx        # Paramètres salles
│   │   │   └── analytics/
│   │   │       └── page.tsx        # Analytics détaillés
│   │   └── (admin)/               # Groupe — admin
│   │       ├── layout.tsx
│   │       ├── users/
│   │       │   └── page.tsx
│   │       ├── facilities/
│   │       │   └── page.tsx
│   │       └── moderation/
│   │           └── page.tsx
│   ├── components/
│   │   ├── ui/                     # Composants web génériques
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Table.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Tabs.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── Toast.tsx
│   │   │   └── ...
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── Shell.tsx           # Layout dashboard
│   │   │   ├── AuthShell.tsx       # Layout pages auth
│   │   │   └── MobileNav.tsx
│   │   ├── maps/
│   │   │   └── MapView.tsx         # Leaflet/MapLibre
│   │   ├── charts/
│   │   │   ├── LineChart.tsx
│   │   │   ├── BarChart.tsx
│   │   │   └── PieChart.tsx
│   │   └── qr/
│   │       └── QrCode.tsx          # QR code SVG (lib qrcode)
│   ├── lib/
│   │   ├── api.ts                  # → importé de @pulsepass/api-client
│   │   ├── auth.ts                 # Auth web (NextAuth ou client custom)
│   │   ├── stripe.ts              # Stripe.js client
│   │   └── utils.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useMediaQuery.ts
│   ├── stores/
│   │   ├── auth.ts                 # Zustand (peut être partagé)
│   │   └── wallet.ts
│   └── styles/
│       └── globals.css             # Tailwind + tokens Kinetic
```

### 3.4 Phases de développement Web App

#### Phase W1 — Setup & Fondations (estimé : 3 semaines)

**Objectif :** Projet Next.js qui boot, auth fonctionnelle, composants de base.

- [ ] **W1.1** Scaffold `apps/web` avec `create-next-app` (TS, Tailwind, App Router)
- [ ] **W1.2** Configurer Turborepo : ajouter `apps/web` dans les tasks `dev`, `build`, `lint`, `typecheck`
- [ ] **W1.3** Variables d'environnement `apps/web/.env.local` (NEXT_PUBLIC_API_URL)
- [ ] **W1.4** Intégrer les tokens Kinetic en CSS custom properties dans Tailwind
- [ ] **W1.5** Composants UI de base : Button, Card, Input, Badge (inspirés de `@pulsepass/ui` mais web)
- [ ] **W1.6** Composants Layout : AuthShell (centré), Shell (sidebar), Header
- [ ] **W1.7** Middleware Next.js : protéger routes `/(app)` et `/(partner)`
- [ ] **W1.8** Pages auth : login, register, forgot-password, reset-password
- [ ] **W1.9** CI : ajouter `pnpm --filter @pulsepass/web build`, `lint`, `typecheck`
- [ ] **W1.10** Tests unitaires config (Vitest)

**Critère de sortie :** Un utilisateur peut se créer un compte et se connecter depuis le web.

---

#### Phase W2 — Dashboard Utilisateur (estimé : 4 semaines)

**Objectif :** Toutes les fonctionnalités utilisateur accessibles depuis le web.

- [ ] **W2.1** Dashboard utilisateur (crédits, prochaine séance, stats semaine, badges)
- [ ] **W2.2** Onboarding fitness (4 étapes : objectifs, activités, niveau, fréquence)
- [ ] **W2.3** Explore : carte Leaflet/MapLibre + liste filtrable
- [ ] **W2.4** Fiche salle : galerie photos, équipements, créneaux, popup réservation
- [ ] **W2.5** Réservation : sélection créneau → confirmation → débit crédits
- [ ] **W2.6** Mes réservations : liste, détail, annulation
- [ ] **W2.7** QR Code : page `/bookings/[id]/pass` avec refresh 15s
- [ ] **W2.8** Wallet : solde, historique transactions, achat crédits (Stripe Checkout)
- [ ] **W2.9** Profil : affichage + édition
- [ ] **W2.10** Badges : galerie, détails
- [ ] **W2.11** Messagerie : liste conversations + chat Socket.IO
- [ ] **W2.12** Buddy system : sessions publiques, connexions

**Critère de sortie :** Parité fonctionnelle avec l'app mobile pour le flux utilisateur.

---

#### Phase W3 — Partenaire & Admin (estimé : 3 semaines)

**Objectif :** Dashboard partenaire complet + administration de base.

- [ ] **W3.1** Dashboard partenaire KPIs : cartes métriques, graphiques Recharts
- [ ] **W3.2** Gestion créneaux : calendrier visuel, CRUD, annulation
- [ ] **W3.3** Check-ins : liste temps réel, détail membre
- [ ] **W3.4** Payouts : historique + export CSV
- [ ] **W3.5** Analytics : fréquentation, répartition activités, tendances
- [ ] **W3.6** Paramètres salles : édition nom, adresse, équipements, horaires
- [ ] **W3.7** Admin : gestion utilisateurs (liste, bloquer, supprimer)
- [ ] **W3.8** Admin : gestion salles (validation, suspension)
- [ ] **W3.9** Admin : modération (reports, logs)

**Critère de sortie :** Un partenaire peut gérer son activité depuis le web.

---

#### Phase W4 — PWA & Polish (estimé : 2 semaines)

- [ ] **W4.1** Service Worker + cache stratégies
- [ ] **W4.2** IndexedDB pour données offline (réservations, profil)
- [ ] **W4.3** Manifest PWA, install prompt
- [ ] **W4.4** Optimisation images (next/image, WebP)
- [ ] **W4.5** Lazy loading routes, code splitting
- [x] **W4.6** Tests E2E Playwright (playwright.config.ts + 3 suites : auth, navigation, accessibilité)
- [x] **W4.7** Accessibilité (WCAG 2.1 AA — aria-invalid, aria-describedby, role=alert, aria-current=page)
- [ ] **W4.8** Error boundaries, Suspense, loading states

---

## 4. Plan — Pages Marketing (`apps/landing`)

### 4.1 Architecture

**Choix technique : Astro 5**

| Critère | Next.js | Astro | Décision |
|---|---|---|---|
| JS par défaut | Oui (hydratation) | 0 JS | **Astro** |
| Performance statique | Bonne | Excellente | **Astro** |
| Core Web Vitals | Bons | Parfaits | **Astro** |
| SEO | SSG natif | SSG natif | Égal |
| Content collections | Via MDX | Natif | **Astro** |
| Complexité | Élevée | Faible | **Astro** |
| Déploiement | Vercel | Vercel/Cloudflare | Égal |

### 4.2 Stack

```json
{
  "framework": "Astro 5",
  "styling": "Tailwind CSS 4",
  "content": "Astro Content Collections (Markdown/MDX)",
  "deployment": "Vercel ou Cloudflare Pages",
  "analytics": "Plausible (privacy-first) ou Google Analytics 4",
  "newsletter": "ConvertKit / Beehiiv",
  "seo": "astro-seo, astro-sitemap, astro-robots-txt"
}
```

### 4.3 Structure cible

```
apps/landing/
├── astro.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── package.json
├── public/
│   ├── images/
│   │   ├── hero.webp
│   │   ├── features/
│   │   ├── screenshots/
│   │   └── og/
│   ├── favicon.ico
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── pages/
│   │   ├── index.astro              # Hero + proposition valeur + features + CTA
│   │   ├── fonctionnalites.astro    # 8 features détaillées avec visuels
│   │   ├── tarifs.astro            # Forfaits crédits + simulateur
│   │   ├── partenaires.astro       # Devenir partenaire
│   │   ├── a-propos.astro          # Équipe, mission
│   │   ├── contact.astro           # Formulaire
│   │   ├── faq.astro               # FAQ par thème
│   │   ├── blog/
│   │   │   ├── index.astro         # Liste articles
│   │   │   └── [slug].astro        # Article
│   │   ├── mentions-legales.astro
│   │   ├── confidentialite.astro
│   │   ├── cgv.astro
│   │   └── rss.xml.js              # Flux RSS
│   ├── components/
│   │   ├── BaseHead.astro           # <head> avec meta, OG, structured data
│   │   ├── Header.astro
│   │   ├── Footer.astro
│   │   ├── Hero.astro
│   │   ├── FeatureGrid.astro
│   │   ├── FeatureCard.astro
│   │   ├── PricingCard.astro
│   │   ├── TestimonialCard.astro
│   │   ├── CTASection.astro
│   │   ├── NewsletterForm.astro
│   │   ├── FAQItem.astro
│   │   ├── Logo.astro
│   │   └── MobileMenu.astro
│   ├── layouts/
│   │   └── BaseLayout.astro         # Header + slot + Footer
│   ├── content/
│   │   ├── blog/
│   │   │   ├── bienfaits-sport-multi-activites.md
│   │   │   ├── comment-choisir-salle-sport.md
│   │   │   └── tendances-fitness-2026.md
│   │   └── config.ts
│   ├── styles/
│   │   └── globals.css              # Tailwind + tokens Kinetic
│   └── lib/
│       └── constants.ts             # Liens, données structurées
```

### 4.4 Pages marketing — Contenu détaillé

#### Accueil (`/`)
- **Hero** : Titre accrocheur, sous-titre, CTA "Télécharger l'app" + "Essayer le web"
- **Stats** : X salles partenaires, Y utilisateurs, Z séances/mois
- **Features teaser** : 3 features clés (explore → book → access)
- **Comment ça marche** : 3 étapes visuelles
- **Témoignages** : 3 citations utilisateurs
- **Partenaires** : Logos des salles
- **CTA final** : Téléchargement badges App Store / Google Play + QR code

#### Fonctionnalités (`/fonctionnalites`)
- **Exploration** : Carte interactive, filtres, favoris
- **Réservation** : Créneaux, crédits, confirmation
- **Accès** : QR code dynamique, check-in
- **Buddy System** : Sessions partagées, messagerie
- **Gamification** : Badges, défis
- **IA** : Recommandations personnalisées
- **Wearables** : Sync santé
- **Portefeuille** : Crédits, historique

#### Tarifs (`/tarifs`)
- Forfaits crédits (5, 10, 20, 50 crédits)
- Simulateur de coût (séances/mois → crédits nécessaires)
- Pas d'abonnement, paiement à l'usage
- FAQ pricing

#### Partenaires (`/partenaires`)
- Avantages : visibilité, gestion simplifiée, analytics
- Dashboard démo : captures d'écran
- Témoignages partenaires
- Formulaire de candidature

#### Blog (`/blog`)
- Articles SEO optimisés : fitness, bien-être, comparatifs, guides
- Catégories : Fitness, Lifestyle, Produit, Partenaires
- RSS feed

#### Légal
- Mentions légales
- Politique de confidentialité (RGPD)
- CGV / CGU
- Politique de cookies

### 4.5 SEO Checklist

- [ ] `<title>` unique et `<meta description>` sur chaque page
- [ ] Open Graph (og:title, og:description, og:image, og:url)
- [ ] Twitter Cards
- [ ] Structured data JSON-LD : Organization, SoftwareApplication, FAQ, Article
- [ ] Sitemap.xml généré automatiquement
- [ ] robots.txt
- [ ] Canonical URLs
- [ ] hreflang (FR, EN, AR)
- [ ] Images optimisées (WebP, srcset, lazy loading)
- [ ] Favicon + Apple Touch Icon
- [ ] Google Search Console vérifié
- [ ] Analytics configuré (Plausible ou GA4)

### 4.6 Phases Marketing

#### Phase M1 — Fondations (estimé : 2 semaines)

- [ ] **M1.1** Scaffold Astro + Tailwind
- [ ] **M1.2** Tokens Kinetic → variables CSS + tailwind.config.ts
- [ ] **M1.3** Layout BaseLayout (Header, Footer, SEO head)
- [ ] **M1.4** Page Accueil complète
- [ ] **M1.5** Page Fonctionnalités
- [ ] **M1.6** Page Tarifs
- [ ] **M1.7** Responsive mobile/tablet/desktop
- [ ] **M1.8** Déploiement Vercel/Cloudflare Pages

**Critère de sortie :** Site live avec 3 pages clés, responsive.

---

#### Phase M2 — Contenu & Conversion (estimé : 2 semaines)

- [ ] **M2.1** Page Partenaires + formulaire
- [ ] **M2.2** Page FAQ
- [ ] **M2.3** Page À propos
- [ ] **M2.4** Page Contact
- [ ] **M2.5** Pages légales (3 pages)
- [ ] **M2.6** Blog : index + 3 articles SEO
- [ ] **M2.7** Newsletter (ConvertKit)

**Critère de sortie :** Site complet avec blog, formulaire contact fonctionnel.

---

#### Phase M3 — Optimisation (estimé : 1 semaine)

- [x] **M3.1** Analytics (Plausible — opt-in via CookieConsent, chargement dynamique post-consentement)
- [x] **M3.2** Cookie consent RGPD (bannière CookieConsent.astro, localStorage, lien politique)
- [x] **M3.3** Performance audit (Lighthouse 100/100/100/100 — FCP 0.8s, LCP 0.8s, TBT 20ms)
- [x] **M3.4** SEO audit (crawler 16 pages — 155 checks passed, 0 warnings, 0 failures)
- [x] **M3.5** Structured data (SoftwareApplication homepage, FAQPage /faq, Article /blog/[slug])
- [x] **M3.6** Sitemap + robots.txt (@astrojs/sitemap, sitemap-index.xml, robots.txt)

---

## 5. Plan — Package API Client partagé (`packages/api-client`)

### 5.1 Objectif

Extraire la logique `apps/mobile/src/lib/api.ts` et `apps/mobile/src/lib/auth.ts` dans un package partagé utilisable par `apps/mobile`, `apps/web`, et toute future app.

### 5.2 Structure

```
packages/api-client/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts              # Export public
│   ├── client.ts             # makeRequest, refreshAccessToken, api.get/post/patch/delete
│   ├── auth.ts               # login, register, logout, refresh, verifyEmail
│   ├── storage.ts            # Interface abstraite (getTokens, setTokens, clearTokens)
│   ├── wallet.ts             # getWallet, getTransactions, purchase, simulate
│   ├── facilities.ts         # getFacilities, getFacility, getSlots
│   ├── bookings.ts           # createBooking, getBookings, cancelBooking, getPass
│   ├── badges.ts             # getBadges
│   ├── profile.ts            # getProfile, updateUser, getFitnessProfile
│   ├── buddy.ts              # getBuddySessions, open/close
│   ├── messages.ts           # getConversations, getConversation, sendMessage
│   ├── partner.ts            # getPartnerDashboard, slots, check-ins, payouts, analytics
│   ├── events.ts             # Events, tournaments (si existant)
│   ├── types.ts              # Tous les types partagés
│   └── errors.ts             # Classes d'erreur métier
```

### 5.3 Interface de stockage abstraite

```ts
// packages/api-client/src/storage.ts
export interface TokenStorage {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  saveTokens(accessToken: string, refreshToken: string): Promise<void>;
  clearTokens(): Promise<void>;
}
```

Chaque app injecte son implémentation :
- **Mobile** : `expo-secure-store`
- **Web** : `localStorage` (ou cookies httpOnly)

### 5.4 Phases

- [ ] **C1.1** Scaffold `packages/api-client` (TS config)
- [ ] **C1.2** Extraire `client.ts` + `storage.ts`
- [ ] **C1.3** Extraire tous les modules métier (auth, wallet, facilities, etc.)
- [ ] **C1.4** Extraire tous les types
- [ ] **C1.5** Mettre à jour `apps/mobile` pour utiliser `@pulsepass/api-client`
- [ ] **C1.6** CI : ajouter build/lint/typecheck pour le package

---

## 6. Plan — Enrichissement Design System (`packages/ui`)

### 6.1 Objectif

Rendre `@pulsepass/ui` utilisable depuis le web (CSS custom properties, Tailwind preset).

### 6.2 Ajouts nécessaires

- [ ] **U1.1** Exporter `kineticTokens` en fichier CSS (`tokens.css`) en plus de l'objet JS
- [ ] **U1.2** Créer un preset Tailwind `@pulsepass/ui/tailwind` basé sur les tokens
- [ ] **U1.3** Ajouter les variables de typographie (font-family, font-size scale)
- [ ] **U1.4** Ajouter les breakpoints responsive dans les tokens
- [ ] **U1.5** Exporter les composants RN existants en version "headless" (logique sans rendu)

### 6.3 Fichiers à créer

```
packages/ui/
├── src/
│   ├── index.ts                         # (existant)
│   ├── components/                      # (existant)
│   ├── theme/
│   │   ├── tokens.ts                    # (existant)
│   │   ├── tokens.css                   # NOUVEAU : CSS custom properties
│   │   └── tailwind-preset.ts           # NOUVEAU : Tailwind preset
│   └── web/                             # NOUVEAU : variants web
│       ├── Button.tsx                   # Button web (Tailwind)
│       └── Card.tsx                     # Card web
```

---

## 7. Roadmap synthétique

```
Semaines 1-2   │  C1  API Client       │  U1  UI Tokens CSS    │  M1  Landing fondations
Semaines 3-4   │  W1  Web App fondations│  M2  Contenu marketing│
Semaines 5-8   │  W2  Dashboard user    │  M3  Optimisation     │
Semaines 9-11  │  W3  Partenaire + Admin│                       │
Semaines 12-13 │  W4  PWA + Polish      │                       │
```

### Ordre des dépendances

```
packages/api-client  ──►  apps/web, apps/mobile
packages/ui (CSS)    ──►  apps/web, apps/landing
apps/landing          (indépendant)
apps/web              (nécessite api-client + ui CSS)
```

### Priorités par lot

| Lot | Priorité | Bloquant pour |
|---|---|---|
| `packages/api-client` | P0 | web app, toute feature future |
| `packages/ui` tokens CSS | P0 | web app, landing |
| `apps/landing` Phase M1 | P0 | Présence en ligne, SEO |
| `apps/web` Phase W1 | P1 | Dépend de api-client + ui |
| `apps/web` Phase W2 | P1 | Dépend de W1 |
| `apps/landing` Phase M2-M3 | P2 | Contenu secondaire |
| `apps/web` Phase W3-W4 | P2 | Post-lancement |

---

## 8. Suivi des sessions

| Session | Date | Lot travaillé | Tâches complétées | Statut |
|---|---|---|---|---|
| #1 | 2026-06-29 | Audit + Plan | Document créé | ✅ |
| #2 | 2026-06-29 | packages/api-client | Création complète (15 modules : client, auth, wallet, facilities, bookings, badges, profile, buddy, buddy-connections, messages, partner, moderation, types, errors, storage) | ✅ |
| #2 | 2026-06-29 | apps/mobile → api-client | Migration des 34+28 imports vers le package partagé, rétrocompatibilité préservée | ✅ |
| #2 | 2026-06-29 | packages/ui enrichissement | tokens.css (CSS custom properties) + tailwind-preset.ts | ✅ |
| #2 | 2026-06-29 | apps/landing scaffold | Astro 7 + Tailwind 4 + 3 pages (accueil, fonctionnalités, tarifs) + composants (Hero, FeatureGrid, CTASection, Header, Footer, BaseHead, BaseLayout) | ✅ |
| #3 | 2026-06-29 | apps/landing pages M2 | Pages partenaires, FAQ standalone (26 questions, 5 thèmes), blog (index + 5 articles preview), a-propos, contact, mentions legales, confidentialite, CGV | ✅ |
| #4 | 2026-06-29 | apps/web Phase W1 | Next.js 16 App Router scaffold, 12 routes (auth, onboarding 4 étapes, home dashboard), proxy auth, 4 composants UI (Button, Card, Input, Badge), 3 layouts (AuthShell, Shell+sidebar, PageHeader), TokenStorage localStorage, fonts next/font | ✅ |
| #5 | 2026-06-29 | apps/web Phase W2 | 10 nouvelles pages (explore+carte Leaflet, facility détail+réservation, bookings+QR, wallet+achat, messages+chat, badges, profil, communauté, buddy-connections), composants QrCode+MapView | ✅ |
| #6 | 2026-06-29 | apps/web Phase W3 + Admin | 9 pages (partner: dashboard+KPI+Recharts, slots CRUD, check-ins, payouts+CSV, analytics line/bar/pie, facilities CRUD ; admin: users, facilities, moderation), ShellPartner layout, sidebar partner+admin | ✅ |
| #7 | 2026-06-29 | apps/web Phase W4 | PWA (manifest, Service Worker cache-first, icônes SVG), IndexedDB offline store (bookings/facilities/profile), ErrorBoundary, OfflineBanner (useNetworkStatus), LoadingScreen/LoadingCard, Suspense root, métadonnées SEO/OG/Viewport, indicateur hors-ligne sidebar | ✅ |
| #8 | 2026-06-29 | apps/web Phase finale | API modules events/tournaments/wearables/strava, pages événements (liste, détail onglets wall+carpool+training), pages tournois (liste, création, détail bracket+scores), page wearables (connexions, stats, score forme SVG), page Strava (OAuth), liens sidebar | ✅ |
| #9 | 2026-06-29 | apps/landing Phase M3 | @astrojs/sitemap (sitemap-index.xml), robots.txt, CookieConsent RGPD (Plausible analytics opt-in, localStorage), SoftwareApplication JSON-LD homepage, FAQPage JSON-LD /faq, Article JSON-LD par article, /blog/[slug] avec contenu complet 5 articles | ✅ |
| #10 | 2026-06-29 | apps/landing M3.3 Lighthouse | Score 100/100/100/100 (perf/a11y/best-practices/seo) — fix render-blocking fonts (media=print async load + preload), footer h4→p (heading order), FCP 2.9s→0.8s | ✅ |
| #11 | 2026-06-29 | apps/landing M3.4 SEO audit | 155 checks / 16 pages : 0 failures, 0 warnings — fix: BaseHead auto-truncation title (58+12≤70) + description (≤160), pageTitle prop for OG/title split, sitemap trailing-slash normalization confirmed correct | ✅ |
| #9 | 2026-06-29 | apps/web W4.6 Playwright E2E | playwright.config.ts (3 browsers : Chromium, Firefox, iPhone 14), e2e/auth.spec.ts, e2e/navigation.spec.ts, e2e/accessibility.spec.ts — flux critiques : login, redirect guard, sidebar a11y, h1 uniqueness, offline, labels | ✅ |
| #9 | 2026-06-29 | apps/web W4.7 Accessibilité WCAG 2.1 AA | Input : aria-invalid + aria-describedby sur erreurs champ ; login : role="alert" sur erreur formulaire ; Shell : aria-current="page" + highlight actif sur lien nav courant | ✅ |

---

## Annexe A — Commandes utiles pour le dev web

```bash
# Nouveaux workspaces à scaffold
pnpm --filter @pulsepass/web dev
pnpm --filter @pulsepass/landing dev
pnpm --filter @pulsepass/api-client build

# Vérifications globales (à mettre à jour après ajout des packages)
pnpm lint
pnpm typecheck
pnpm build        # Vérifie que tout compile

# Déploiement landing (Astro → Cloudflare Pages)
pnpm --filter @pulsepass/landing build
# → déployer le dossier dist/

# Déploiement web app (Next.js → Vercel)
# → connecter le repo GitHub à Vercel, root = apps/web
```

## Annexe B — Variables d'environnement web

```bash
# apps/web/.env.local
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3001

# apps/landing/.env (si nécessaire)
PUBLIC_SITE_URL=https://pulsepass.app
PUBLIC_API_URL=https://api.pulsepass.app
```
