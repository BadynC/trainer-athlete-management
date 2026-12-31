---
name: Arcform
description: A precise, dark training companion for planning, logging, and everyday wellness.
colors:
  background: "#080C11"
  surface: "#111820"
  surface-raised: "#18232D"
  surface-week: "#0E151D"
  border: "#273542"
  primary: "#39B6FF"
  primary-pressed: "#168CDA"
  primary-dim: "#122B3B"
  text: "#F2F6FA"
  text-muted: "#A8B5C0"
  text-subtle: "#7C8B98"
  success: "#71D5B0"
  warning: "#F3C66B"
  danger: "#FF8A8A"
  muscle-activation: "#FF5D67"
  tier-developing: "#48BFFF"
  tier-intermediate: "#63D6AE"
  tier-advanced: "#B995FF"
  tier-elite: "#F3C66B"
  tier-god: "#FF67D5"
typography:
  display:
    fontSize: "30px"
    fontWeight: 700
    letterSpacing: "-0.8px"
  title:
    fontSize: "19px"
    fontWeight: 600
    letterSpacing: "-0.25px"
  body:
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.47
  label:
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "1.2px"
rounded:
  sm: "10px"
  md: "16px"
  lg: "22px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  xxl: "44px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#06121A"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "48px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "16px"
---

# Design System: Arcform

## Overview

**Creative North Star: "Precision in Motion"**

Arcform treats training as a clear record of intention and effort. The interface feels like a considered field log: calm, compact, and legible while moving between a workout and the rest of the day. Native platform behavior and system type scaling keep the product practical rather than decorative.

The near-black foundation gives the electric-blue accent room to signal actions and measurable progress. Personal records, illustrative starter content, and service-dependent features stay visually distinct so the interface does not imply data or capabilities it does not have.

**Key Characteristics:**
- Dark, high-contrast surfaces with restrained electric-blue emphasis.
- Compact data presentation balanced by readable labels and touch targets.
- Responsive browser navigation, mobile-safe scrolling, and system typography behavior.

## Colors

The palette pairs cool blue-black neutrals with one bright action color and subdued status tones.

### Primary
- **Electric Blue** (#39B6FF): Main action, selected state, and progress indicator. Use sparingly so active and measurable states remain easy to scan.
- **Pressed Blue** (#168CDA): Pressed primary action state.

### Neutral
- **Carbon** (#080C11): App background.
- **Slate Surface** (#111820): Default card and navigation surface.
- **Raised Graphite** (#18232D): Raised controls, fields, and secondary surfaces.
- **Week Record Surface** (#0E151D): Subtle tonal variation for the weekly summary panel.
- **Instrument Border** (#273542): Fine card, field, and divider strokes.
- **Ice Text** (#F2F6FA): Primary text.
- **Muted Text** (#A8B5C0): Supporting copy and secondary values.
- **Subtle Text** (#7C8B98): Hints and low-priority metadata.

### Secondary
- **Blue Shadow** (#122B3B): Quiet accent fill behind selected or emphasized blue details.
- **Recent Muscle Activation** (#FF5D67): Logged training in the last seven days; not a measure of muscle size or recovery.
- **Progression Tiers:** Gray (#778592), blue (#48BFFF), green (#63D6AE), purple (#B995FF), gold (#F3C66B), and magenta (#FF67D5) identify playful log milestones, never validated strength or development scores.

### Named Rules
**The Measured Accent Rule.** Use electric blue to identify an action, selection, or measured progress; do not make every surface an accent surface.

## Typography

**Display Font:** Native iOS or Android system sans-serif  
**Body Font:** Native iOS or Android system sans-serif  
**Label/Mono Font:** No separate family; tabular numerals are used for quantities where appropriate.

**Character:** System typography preserves familiar platform rendering and accessibility scaling. Weight, size, and restrained negative tracking create hierarchy without introducing a brand font.

### Hierarchy
- **Display** (700, 30px, -0.8px tracking): Screen titles and prominent totals.
- **Title** (600, 19px, -0.25px tracking): Section headings.
- **Body** (400, 15px, approximately 22px line height): Supporting copy and primary content.
- **Label** (700, 12px, 1.2px tracking, uppercase when used as an eyebrow): Compact categories and metric labels.
- **Control** (600, 15px): Button labels.

### Named Rules
**The System Scale Rule.** Keep platform system fonts and font scaling; use hierarchy and contrast rather than a fixed custom typeface.

## Layout

Use mobile-first responsive web layouts with safe-area-aware scrolling. Keep page content readable and centered on wide screens; use compact bottom navigation on narrow screens and persistent side navigation on desktop. Page content uses 24px horizontal gutters and a 24px default section rhythm; cards and controls use the 16px spacing step internally. Keep interactive controls at least 48px high and let longer records and forms scroll rather than compressing text or controls.

## Elevation & Depth

The interface uses tonal layering and thin borders, not drop shadows. Separate the background, card, and raised-control surfaces with small color shifts; reserve the brightest contrast for active states and key values.

### Named Rules
**The Flat-By-Default Rule.** Do not add shadows to ordinary cards or controls; use the existing surface and border tokens to communicate grouping.

## Shapes

Cards use a 16px radius, controls and notices use a 10px radius, and selected chips or progress tracks use a pill radius. Fine borders define card and field edges. Avoid ornamental outlines that compete with data.

## Components

### Buttons
- **Shape:** 10px radius; minimum 48px height.
- **Primary:** Electric-blue fill with dark text, 16px horizontal padding, and a clear pressed opacity state.
- **Secondary:** Raised graphite fill with a fine border and primary text color.
- **Quiet / Danger:** Transparent treatment; use blue for quiet actions and danger red for destructive intent.
- **Disabled:** Reduce opacity and mute the label; do not make the disabled control appear active.

### Chips
- **Style:** Raised graphite fill, fine border, muted text, pill silhouette.
- **State:** Selected chips use the blue-shadow fill, electric-blue border, and electric-blue text.

### Cards / Containers
- **Corner Style:** 16px radius.
- **Background:** Slate surface by default; use the weekly-summary surface only for that distinct dashboard panel.
- **Shadow Strategy:** No shadow; tonal contrast and fine borders provide separation.
- **Internal Padding:** 16px by default, with 24px on prominent summary cards.

### Inputs / Fields
- **Style:** Raised graphite fill, instrument border, 10px radius, 48px minimum height, 16px horizontal padding.
- **Focus:** Electric-blue selection and cursor color; maintain clear labels and readable placeholder contrast.
- **Error:** Use the dark red error surface with light red copy, and show an explicit recovery action when available.

### Navigation
- **Style:** Use responsive browser navigation: compact bottom navigation on narrow screens and persistent side navigation on desktop. The slate surface separates navigation from page content.
- **State:** Electric blue marks the selected destination; keep the five labels concise and stable. Preserve native tabs for the planned iOS build.

### Progress
- Use a quiet raised track with a thin electric-blue fill. Pair progress with a readable numeric value or explanatory label; never rely on color alone.
- Body progression is derived from saved strength/core sets, distinct sessions, and active training weeks. Explain this calculation on-screen and keep recent activation coral distinct from tier colors.
- The body is a selectable front/back muscle-group illustration, not a realistic 3D anatomy model. Exercise movement panels are technique schematics, never videos.

## Do's and Don'ts

### Do:
- **Do** use the shared color, spacing, and radius tokens from `mobile/src/theme.ts`.
- **Do** preserve browser keyboard navigation, touch targets, mobile safe areas, and the compact web navigation layout.
- **Do** keep data values legible with tabular numerals where supported.
- **Do** distinguish saved personal records from illustrative starter content in the copy.
- **Do** provide visible loading, empty, error, and disabled states.

### Don't:
- **Don't** use electric blue as a broad decorative background; reserve it for active actions and progress.
- **Don't** imply that illustrative workouts or manually entered nutrition values are verified personal guidance.
- **Don't** add ordinary card shadows; this system uses tonal layers and borders for depth.
- **Don't** reduce touch targets below the established 48px control height.
