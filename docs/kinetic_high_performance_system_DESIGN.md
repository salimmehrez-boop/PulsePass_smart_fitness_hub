---
name: Kinetic High-Performance System
colors:
  surface: '#031427'
  surface-dim: '#031427'
  surface-bright: '#2a3a4f'
  surface-container-lowest: '#000f21'
  surface-container-low: '#0b1c30'
  surface-container: '#102034'
  surface-container-high: '#1b2b3f'
  surface-container-highest: '#26364a'
  on-surface: '#d3e4fe'
  on-surface-variant: '#c4c9ac'
  inverse-surface: '#d3e4fe'
  inverse-on-surface: '#213145'
  outline: '#8e9379'
  outline-variant: '#444933'
  surface-tint: '#abd600'
  primary: '#ffffff'
  on-primary: '#283500'
  primary-container: '#c3f400'
  on-primary-container: '#556d00'
  inverse-primary: '#506600'
  secondary: '#bec6e0'
  on-secondary: '#283044'
  secondary-container: '#3f465c'
  on-secondary-container: '#adb4ce'
  tertiary: '#ffffff'
  on-tertiary: '#00363e'
  tertiary-container: '#a2eeff'
  on-tertiary-container: '#006f7e'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c3f400'
  primary-fixed-dim: '#abd600'
  on-primary-fixed: '#161e00'
  on-primary-fixed-variant: '#3c4d00'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#a2eeff'
  tertiary-fixed-dim: '#2fd9f4'
  on-tertiary-fixed: '#001f25'
  on-tertiary-fixed-variant: '#004e5a'
  background: '#031427'
  on-background: '#d3e4fe'
  surface-variant: '#26364a'
typography:
  display-lg:
    fontFamily: Montserrat
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Montserrat
    fontSize: 36px
    fontWeight: '800'
    lineHeight: '1.1'
  headline-md:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.2'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.1em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  container-margin: 20px
  gutter: 16px
  stack-sm: 8px
  stack-md: 24px
  stack-lg: 48px
---

## Brand & Style

The design system is engineered for high-energy fitness environments, targeting an audience that values efficiency, data-driven progress, and peak performance. The aesthetic sits at the intersection of **Modern Tech** and **High-Contrast athleticism**, utilizing a dark-mode foundation to make performance metrics pop.

The UI evokes an "Active, Instant, and Intelligent" emotional response through:

- **Kinetic Energy:** Using vibrant accents against deep backgrounds to simulate neon-lit gym environments.
- **Precision Intelligence:** Clean, structured layouts that prioritize rapid data consumption.
- **Glassmorphism:** Strategic use of frosted surfaces to maintain depth and context without cluttering the visual field.

## Colors

This design system utilizes a high-contrast palette optimized for dark environments.

- **Primary (Electric Lime):** Used exclusively for high-priority actions, progress indicators, and active states. It represents the "Pulse" and movement.
- **Secondary (Deep Navy/Charcoal):** The foundational surface color. It provides a premium, tech-focused "pro" feel that reduces eye strain during high-intensity workouts.
- **Tertiary (Neon Cyan):** Used for data visualization, secondary metrics, and distinguishing between different types of biological data (e.g., heart rate vs. pace).
- **Surface Strategy:** Backgrounds use a true deep navy (#020617) to ensure the Electric Lime reaches maximum perceived brightness.

## Typography

Typography is used to create a sense of urgency and authority.

- **Headlines:** Montserrat is utilized in extra-bold weights with tight letter spacing to mimic the look of premium sportswear branding.
- **Body:** Inter provides a clean, neutral balance to the aggressive headings, ensuring that workout instructions and health data remain highly legible.
- **Data Labels:** JetBrains Mono is introduced for technical metrics (BPM, Pace, Calories). The monospaced nature ensures that rapidly changing digits don't cause layout shift during live tracking.

## Layout & Spacing

The layout follows a **Fluid Grid** model designed for mobile-first usage, where users are often in motion.

- **Grid:** A 4-column grid for mobile and a 12-column grid for tablet/desktop.
- **Rhythm:** An 8pt linear scale is used for all padding and margins to maintain mathematical harmony.
- **Safe Zones:** Generous touch targets and 20px horizontal margins ensure that buttons are easy to hit even with sweaty hands or during movement.
- **Adaptive Reflow:** On larger screens, data cards transition from a vertical stack to a multi-column masonry layout to maximize "at-a-glance" dashboarding.

## Elevation & Depth

Depth is achieved through **Glassmorphism** and **Tonal Layering** rather than traditional drop shadows.

- **The Glass Layer:** Primary cards use a background blur (16px - 24px) with a 10% white tint. This allows the background colors of the app to bleed through, creating a dynamic, high-tech "HUD" (Heads-Up Display) effect.
- **Strokes as Elevation:** Instead of shadows, use 1px inner borders (linear gradients from top-left to bottom-right) to define card edges.
- **Active State Glow:** When an element is active or "pulsing," a soft outer glow in the primary color (#CCFF00) is applied with a 20px blur at 30% opacity to simulate light emission.

## Shapes

The shape language is bold and modern, favoring high-radius corners that feel friendly yet engineered.

- **Cards & Containers:** Use a default 16px radius (`rounded-lg`) to provide a sleek, contemporary look.
- **Action Elements:** Primary buttons and "Instant" triggers use a pill-shape (`rounded-xl` / 32px+) to distinguish them from informational containers.
- **Iconography:** Icons should be thick-stroked (2px minimum) with slightly rounded terminals to match the typography.

## Components

- **High-Contrast CTAs:** Primary buttons must be Electric Lime with Deep Navy text for maximum legibility. Use a subtle scale-down transform (0.98) on tap to provide tactile feedback.
- **Glass Cards:** Use for dashboard widgets. They should feature a semi-transparent border and a backdrop filter.
- **Metric Chips:** Small, dark-pill containers with monospaced text for secondary data points like "Avg HR" or "Distance."
- **Progress Rings:** Use thick, 8px strokes for circular progress indicators. The unfilled portion of the track should be a 10% opacity version of the stroke color.
- **Active Pulse Tabs:** The active state in navigation should include a small "Pulse" dot in Electric Lime above the icon to indicate the current view.
- **Segmented Controls:** Use a dark-charcoal track with a glassmorphic sliding indicator to toggle between "Day," "Week," and "Month" views.
