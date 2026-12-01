---
name: ui-design
description: >-
  Creates a reusable commercial SaaS design system, semantic Tailwind CSS v4 tokens, shadcn/ui
  (Base UI) component specifications, and responsive page specifications with full state coverage.
  Use this skill before building new UI pages, redesigning views, or standardizing component styles.
---

# UI Design Skill (`ui-design`)

## 1. Purpose
Establish a cohesive, commercial-grade **Design System & Page Specification** (`docs/design-system.md` and semantic CSS/Tailwind v4 tokens in `src/index.css` or `src/styles/`) that enforces visual restraint, WCAG AA+ accessibility, responsive layouts, and explicit `loading`, `empty`, `error`, and `success` states in compliance with `.agents/rules/design-system.md` and `.agents/rules/frontend.md`.

## 2. When It Should Be Activated
- Before implementing new pages, dashboards, forms, or reusable component libraries.
- When establishing or updating a project's typography, color palette, spacing tokens, or dark/light theme.
- When refactoring an interface to replace generic AI aesthetics, excessive glassmorphism, or inconsistent spacing with commercial SaaS polish.

## 3. Required Inputs
- **Product & UI Requirements**: User journeys and view requirements from `docs/requirements.md`.
- **Design System & Frontend Rules**: `.agents/rules/design-system.md` and `.agents/rules/frontend.md`.
- **Existing Styles**: Current `src/index.css`, Tailwind config, and component primitives.

## 4. Step-by-Step Execution Instructions

### Step 1: Define Semantic Design Tokens
1. Author or update semantic CSS custom properties / Tailwind CSS v4 `@theme` tokens in `src/index.css` (or `src/styles/tokens.css`):
   - **Surface & Background Tokens**: `background`, `foreground`, `card`, `muted`, `popover`, `border`, `input`, `ring`.
   - **Brand & Semantic Status Tokens**: `primary`, `secondary`, `destructive`, `success`, `warning` (each with accessible foreground pairs meeting WCAG AA+ ≥ 4.5:1 contrast for body text and ≥ 3:1 for UI components).
   - **Typography & Spacing Scale**: Font families (sans, mono), size/line-height hierarchy (`xs` through `3xl`), border radii, and subtle elevation shadows.
2. Avoid unnecessary multi-stop neon gradients and excessive glassmorphism.

### Step 2: Specify Reusable `shadcn/ui` (Base UI) Component Standards
1. Define component anatomy, sizing variants (`sm`, `md`, `lg`), and Lucide icon guidelines (`lucide-react`).
2. Specify every interactive state for buttons, inputs, selects, cards, dialogs, and tables:
   - `default`, `hover`, `focus-visible` (visible 2px keyboard focus ring), `active`, `disabled`, and `loading`.
3. Ensure all Tailwind class names are static and complete (never dynamically concatenated like `` `bg-${color}-500` ``).

### Step 3: Author Responsive Page & View Specifications
1. For each screen or feature view, specify in `docs/design-system.md`:
   - **Layout Grid & Breakpoints**: Mobile (`<640px`), Tablet (`640px–1024px`), Desktop (`>1024px`) container widths, column reflow, and spacing.
   - **4 Mandatory Data States**:
     - **Loading State**: Skeleton placeholders matching the final content layout (no jarring layout shifts).
     - **Empty State**: Clear illustration/Lucide icon, helpful explanation, and primary call-to-action button.
     - **Error State**: Non-alarmist error banner/card with a human-readable message and a "Retry" action.
     - **Success State**: Clean data presentation with clear visual hierarchy.
   - **Accessibility Contract**: Semantic HTML landmarks (`<main>`, `<nav>`, `<header>`, `<section>`), `aria-label` requirements, keyboard tab order, and modal focus trapping.

### Step 4: Verify Token Compilation & Live Appearance
1. Run `npx tsc -b` and `npm run build` (or check the running dev server) to confirm CSS/Tailwind tokens compile without errors.
2. When a live UI is available, invoke the `browser` subagent to inspect the rendered tokens and layout.

## 5. Required Outputs
- **Design System & Page Specification Document**: `docs/design-system.md` containing:
  1. Color Token Table with WCAG contrast ratios
  2. Typography & Spacing Scale
  3. Component State Matrix (`default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`)
  4. Page-by-Page Responsive Layout & 4-State (`loading`, `empty`, `error`, `success`) Specifications
  5. Accessibility & Keyboard Navigation Checklist
- **Design Token Stylesheet**: Updated `src/index.css` (or `src/styles/tokens.css`).

## 6. Verification Criteria
- [ ] `docs/design-system.md` and token stylesheet exist and define semantic tokens for all colors, typography, spacing, and radii.
- [ ] All foreground/background color pairs meet WCAG AA+ contrast ratios.
- [ ] Every specified page includes explicit `loading`, `empty`, `error`, and `success` state designs.
- [ ] Zero generic AI dashboard clichés (excessive neon gradients, heavy glassmorphism) or dynamic Tailwind class patterns are used.

## 7. Common Failure Scenarios
- **Generic AI Aesthetics**: Overusing purple-to-cyan gradients, glowing neon borders, and heavy blur overlays on every card. *Fix*: Use clean neutral surfaces, crisp 1px borders, subtle shadows, and restrained primary accents.
- **Missing Focus Rings or Low Contrast**: Removing outlines without providing a visible `focus-visible:ring-2` replacement, or using light gray text on white backgrounds. *Fix*: Audit contrast ratios and keyboard focus states explicitly.
- **Dynamic Tailwind Class Construction**: Recommending template strings like `` `text-${status}-600` `` which Tailwind's static scanner purges. *Fix*: Always use a static lookup map of complete class strings.
