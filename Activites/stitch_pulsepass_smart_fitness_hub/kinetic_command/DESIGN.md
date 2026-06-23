---
name: Kinetic Command
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c4c9ac'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#8e9379'
  outline-variant: '#444933'
  surface-tint: '#abd600'
  primary: '#ffffff'
  on-primary: '#283500'
  primary-container: '#c3f400'
  on-primary-container: '#556d00'
  inverse-primary: '#506600'
  secondary: '#adc6ff'
  on-secondary: '#002e68'
  secondary-container: '#4a8eff'
  on-secondary-container: '#00285c'
  tertiary: '#ffffff'
  on-tertiary: '#601400'
  tertiary-container: '#ffdbd1'
  on-tertiary-container: '#b63712'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c3f400'
  primary-fixed-dim: '#abd600'
  on-primary-fixed: '#161e00'
  on-primary-fixed-variant: '#3c4d00'
  secondary-fixed: '#d8e2ff'
  secondary-fixed-dim: '#adc6ff'
  on-secondary-fixed: '#001a41'
  on-secondary-fixed-variant: '#004493'
  tertiary-fixed: '#ffdbd1'
  tertiary-fixed-dim: '#ffb5a1'
  on-tertiary-fixed: '#3b0900'
  on-tertiary-fixed-variant: '#882000'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
  competition-official: '#ccff00'
  social-leisure: '#0072EE'
  expert-red: '#FF6B42'
  beginner-green: '#297E2D'
  surface-elevated: '#1E1E1E'
  surface-stroke: '#333333'
typography:
  display-lg:
    fontFamily: Montserrat
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-sm:
    fontFamily: Montserrat
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-lg-mobile:
    fontFamily: Montserrat
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
  title-md:
    fontFamily: Montserrat
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Montserrat
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Montserrat
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: Montserrat
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  stats-numeric:
    fontFamily: Montserrat
    fontSize: 20px
    fontWeight: '800'
    lineHeight: 24px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 20px
  margin-mobile: 16px
  margin-desktop: 48px
---

## Brand & Style

The design system is a high-performance, dark-mode framework designed for large-scale events and competitive social ecosystems. It targets active communities, athletes, and organizers who require a balance of technical precision and high-energy motivation.

The aesthetic is a fusion of **Corporate/Modern** and **High-Contrast Bold**. It utilizes a deep-space background to provide a canvas for vibrant, high-visibility "Electric Lime" accents. The visual language conveys speed, authority, and mechanical precision, ensuring that whether a user is registering for an official competition or browsing a social feed, the interface feels reactive and high-stakes.

Key principles include:

- **Kinetic Energy:** Use of diagonal motifs and high-saturation highlights to guide the eye.
- **Command Control:** Dense but legible information architecture for managing complex event logistics.
- **Social Frictionlessness:** Streamlined feed elements that prioritize visual media and quick-action level indicators.

## Colors

The palette is anchored in a true dark-mode foundation. **Electric Lime** (#ccff00) is the primary "Kinetic" color, used for critical actions, competition branding, and primary highlights.

**Categorical Color Logic:**

- **Primary (Electric Lime):** Assigned to "Official Competition" categories and high-priority system states.
- **Secondary (Active Blue):** Assigned to "Social & Leisure" events to provide a cooler, more relaxed contrast to the competitive track.
- **Tertiary (Blaze Orange):** Used exclusively for high-alert items or "Expert" level indicators.
- **Status Neutrals:** Success states utilize the identified deep green (#297E2D), while surfaces are built from a layered grayscale starting at #121212.

Text is primarily #FFFFFF for maximum legibility against dark backgrounds, with secondary labels using a 60% opacity white.

## Typography

This design system exclusively uses **Montserrat** to maintain a bold, geometric, and modern athletic feel.

- **Display & Headlines:** Use heavy weights (700-800) for event titles and scoreboards. Apply slight negative letter-spacing to large display text to increase visual impact.
- **Labels:** Small labels, such as "Beginner" or "Expert" tags, must use the `label-caps` style with increased letter-spacing to ensure readability at small scales on high-density screens.
- **Numbers:** For ticketing and leaderboard counts, use the `stats-numeric` style to ensure data is the hero of the interface.
- **Mobile Reflow:** For display styles, drop the font size by 20% on mobile devices while maintaining line-height ratios.

## Layout & Spacing

The layout utilizes a **12-column fluid grid** for desktop and a **4-column grid** for mobile. A strict 4px/8px baseline rhythm is enforced to maintain a "technical" feel.

- **Feed Layouts:** Community feeds should use a centered max-width container (800px) on desktop to prevent eye strain, while event dashboards should span the full width to accommodate multi-pane data.
- **Ticketing Flows:** Use a single-column "focused" layout for registration forms to minimize distraction.
- **Card Gutters:** Maintain a consistent 20px gap between event cards to allow the dark background to act as a natural separator.

## Elevation & Depth

In this dark-mode environment, depth is communicated through **Tonal Layers** and **Low-contrast Outlines** rather than heavy shadows.

- **Surface 0:** Base background (#121212).
- **Surface 1:** Primary containers and cards (#1E1E1E).
- **Surface 2:** Popovers, modals, and tooltips (#2A2A2A).
- **Outlines:** All containers use a 1px border (#333333). Active or hovered states replace this border with the Primary Electric Lime color.
- **Glow Effects:** Critical components (like a "Live" event status or "Download Ticket" button) may use a subtle, 4px blur outer glow matching the accent color to simulate an illuminated physical interface.

## Shapes

The design system uses "Round 4" corners (calculated as 0.5rem or 8px) to soften the aggressive high-contrast aesthetic and improve touch-target ergonomics.

- **Primary Radius:** 8px for cards, buttons, and input fields.
- **Large Radius (rounded-lg):** 16px for major containers and modal wrappers.
- **Pill:** Reserved exclusively for level indicators (Beginner, Intermediate, Expert) and Category Tags (Official, Social) to distinguish them from functional buttons.

## Components

### Buttons & Inputs

- **Primary Button:** Electric Lime background with black text. Bold weight.
- **Secondary Button:** Transparent background with an Electric Lime 1px stroke.
- **Form Fields:** Dark background (#1E1E1E) with a subtle bottom-only or full stroke. Focus state triggers an Electric Lime border.

### Ticketing & Documents

- **QR Pass:** High-contrast white container within the dark card. Ensure a 16px safe-zone around the code.
- **Upload Zone:** Dashed Electric Lime border with a centered "Cloud" icon.
- **Registration Form:** Stepper-based progress indicator at the top using the primary accent color.

### Event & Social Feed

- **Event Cards:** Background #1E1E1E. Image at the top, followed by title, date, and a "Pill" tag for the category (Lime for Competition, Blue for Social).
- **Level Indicators:** Small pill-shaped tags. Expert (Orange), Intermediate (Blue), Beginner (Green).
- **Community Feed Post:** Minimalist card with a 1px stroke. High-action icons (Like/Comment) appear in white at 60% opacity, turning Electric Lime on interaction.
