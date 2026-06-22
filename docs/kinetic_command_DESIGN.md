---
name: Kinetic Command
colors:
  surface: '#001428'
  surface-dim: '#001428'
  surface-bright: '#162b45'
  surface-container-lowest: '#000f20'
  surface-container-low: '#071d31'
  surface-container: '#0d233a'
  surface-container-high: '#182b40'
  surface-container-highest: '#23364b'
  on-surface: '#d1e4ff'
  on-surface-variant: '#c4c9ac'
  inverse-surface: '#d1e4ff'
  inverse-on-surface: '#1f3247'
  outline: '#8e9379'
  outline-variant: '#444933'
  surface-tint: '#abd600'
  primary: '#ffffff'
  on-primary: '#283500'
  primary-container: '#c3f400'
  on-primary-container: '#556d00'
  inverse-primary: '#506600'
  secondary: '#b7c8e1'
  on-secondary: '#213146'
  secondary-container: '#3a4a5f'
  on-secondary-container: '#a9bad3'
  tertiary: '#ffffff'
  on-tertiary: '#00363d'
  tertiary-container: '#9cf0ff'
  on-tertiary-container: '#006f7c'
  error: '#ff3b3b'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c3f400'
  primary-fixed-dim: '#abd600'
  on-primary-fixed: '#161e00'
  on-primary-fixed-variant: '#3c4d00'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#9cf0ff'
  tertiary-fixed-dim: '#00daf3'
  on-tertiary-fixed: '#001f24'
  on-tertiary-fixed-variant: '#004f58'
  background: '#001428'
  on-background: '#d1e4ff'
  surface-variant: '#23364b'
  success: '#00ff88'
  warning: '#ffbb00'
  data-blue: '#2d7ff9'
  data-purple: '#bf5af2'
typography:
  display-lg:
    fontFamily: Montserrat
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Montserrat
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-md:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Montserrat
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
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
  body-sm:
    fontFamily: Montserrat
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  data-num-lg:
    fontFamily: JetBrains Mono
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-lg-mobile:
    fontFamily: Montserrat
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  container-gap: 24px
  data-grid-gap: 8px
---

## Brand & Style

The design system is engineered for the "Command Center" experience: a professional, high-precision environment for partners to manage high-performance data. The brand personality is **authoritative, energetic, and technical**. It balances the intensity of elite athletics with the clinical accuracy of a financial dashboard.

The visual style is **Corporate / Modern** with a **Technical** edge. It utilizes a deep, nocturnal foundation to make data "pop" with neon-inspired accents. The interface prioritizes information density and glanceability, using structured grids and clear visual hierarchies to reduce cognitive load during complex decision-making. Expect sharp execution, purposeful motion, and a feeling of real-time responsiveness.

## Colors

The palette is anchored in a **Dark Mode** default to emphasize the "Command Center" aesthetic.

- **Primary (Electric Lime):** Reserved for critical actions, active states, and high-priority highlights.
- **Secondary (Deep Navy):** The core foundational color for large surfaces and backgrounds.
- **Surface Container & Bright:** These tokens introduce depth within complex data layouts. Use `surface-container` for card backgrounds and `surface-bright` for elevated elements like header bars or hovered states.
- **Status Indicators:** Success, Warning, and Error colors are saturated to remain legible against the dark backgrounds.
- **Data Visualization:** A secondary set of "Data" colors (Blue, Purple, Cyan) is provided for multi-series charts to ensure distinct contrast without clashing with the primary brand colors.

## Typography

This system uses **Montserrat** for all primary communication to maintain a bold, geometric, and professional tone. To enhance the "Technical/Analytics" feel, **JetBrains Mono** is introduced for labels, status indicators, and numeric data.

- **High-Density Focus:** Use `body-md` as the standard for data tables and dashboard cards to maximize information per screen.
- **Tabular Figures:** All numeric data in charts or countdowns must use the monospaced family to prevent layout "jitter" during real-time updates.
- **All-Caps Labels:** Small labels (using `label-md`) should be set in all-caps with the defined letter spacing for a disciplined, military-grade appearance.

## Layout & Spacing

The layout follows a **Fluid Grid** model with high-density spacing. A strict 4px baseline grid ensures alignment across all components.

- **Dashboard Grid:** On desktop, use a 12-column grid. For the Partner Dashboard, cards should typically span 3 columns (quarter-width) or 6 columns (half-width).
- **Density:** Use `data-grid-gap` (8px) for internal card elements to keep information grouped tightly. Use `container-gap` (24px) to separate major functional modules.
- **Responsive Behavior:** At the tablet breakpoint (768px), move to an 8-column grid. For mobile, use a single-column stack with 16px side margins.

## Elevation & Depth

This system uses **Tonal Layers** rather than heavy shadows to convey depth, maintaining a sleek and modern digital aesthetic.

- **Level 0 (Floor):** Base background using the Secondary color (#031427).
- **Level 1 (Card):** Surface Container (#0d233a) with a subtle 1px border (#162b45).
- **Level 2 (Overlay/Modal):** Surface Bright (#162b45) with a soft, 20% opacity primary-tinted shadow (8px blur) to indicate active focus.
- **Interactive States:** High-energy elements (like the Electric Lime buttons) use a subtle outer glow (0px 0px 12px) of their own color when hovered or active to simulate a "lit" display.

## Shapes

The shape language is **Soft (0.25rem)**, emphasizing precision and structural integrity.

- **Containers:** Standard cards and input fields use the 4px (0.25rem) radius.
- **Status Badges:** Use `rounded-lg` (8px) to provide a slight visual distinction from functional buttons.
- **Action Buttons:** While the system is generally soft-rectilinear, specific "High-Energy" CTAs can utilize a pill-shape to draw immediate ocular attention within a dense data environment.

## Components

- **Buttons:** Primary buttons are Solid Electric Lime with black text. Secondary buttons are outlined with Electric Lime. Ghost buttons use JetBrains Mono in all-caps.
- **Status Indicators:** Use a "Dot + Label" pattern. A 8px solid circle of the status color (Success/Warning/Error) next to a JetBrains Mono label.
- **Data Cards:** Must feature a `headline-sm` title, a `data-num-lg` primary metric, and a micro-sparkline chart for trend visualization.
- **Input Fields:** Dark-filled (#0a1f33) with a 1px border (#162b45). On focus, the border changes to Electric Lime.
- **Charts:** Use thin 2px lines for line charts. Area charts should use a vertical gradient from the data color to transparent. Grid lines within charts must be subtle (Secondary color + 10% lightness).
- **Complex Lists:** Use alternating row highlights (Zebra striping) using Surface Container and Surface Bright to maintain readability across wide data sets.
