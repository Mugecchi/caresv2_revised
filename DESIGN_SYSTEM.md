# CARES Design System Specification (`DESIGN_SYSTEM.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0  
**Phase**: Phase 3: Design System, Page Specifications, and Component Guidelines  
**Stack**: Tailwind CSS v4, `shadcn/ui` (`style: "base-nova"`, `@base-ui/react`), Lucide Icons (`lucide-react`)  
**Companion Documents**: [`PAGE_SPECIFICATIONS.md`](./PAGE_SPECIFICATIONS.md), [`COMPONENT_GUIDELINES.md`](./COMPONENT_GUIDELINES.md), [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md)

---

## 1. Visual Direction & Brand Identity

### 1.1 Design Read & Liveliness Dials
> Reading this as: Public legislative records portal and municipal backoffice console for citizens, legislative clerks, and administrators, in a calm civic-editorial SaaS visual language, dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

- **ENERGY 1 (Authoritative & Calm)**: Government and legislative records demand immediate credibility, legibility, and zero visual gimmicks. Surfaces are quiet, typography carries hierarchy, and color communicates legal status rather than decoration.
- **RHYTHM 2 (Structured with Purposeful Breaks)**: Layouts maintain a predictable 4px/8px grid, while varying composition where content demands it (for example: an editorial masthead with compact search header on the Public Portal vs. a two-column legislative metadata + document workspace on Ordinance Detail vs. task-first tables in the Backoffice).
- **MOTION 1 (Functional State Feedback Only)**: Transitions communicate direct manipulation (hover, focus ring, modal/drawer open and close, skeleton pulse). Zero decorative floating, bouncing, or ambient looping animations.

### 1.2 Core Aesthetic Rules & Design Rationale
Every major visual choice below carries an explicit one-line purpose:

| Decision | Specification | Rationale |
| --- | --- | --- |
| **Theme Polarity** | Light-mode-first (`#F8FAFC` canvas, `#FFFFFF` cards) | Legislative documents, PDFs, and long-form ordinances are read most comfortably on high-contrast light paper surfaces in bright municipal offices and public mobile screens. |
| **Primary Brand Color** | **Civic Navy (`#1B365D`)** | Anchors institutional authority and public trust while staying completely distinct from generic SaaS indigo/violet palettes. |
| **Deliberate Accent** | **Civic Brass (`#8A5A00`)** | Used sparingly (official seal rule, active navigation markers, verified legislative notice) so key civic anchors stand out without flooding the UI. |
| **Typography Pairing** | **Public Sans** (UI/Prose) + **JetBrains Mono** (Structured IDs) | Public Sans was engineered by USWDS specifically for civic legibility and dense metadata tables; JetBrains Mono keeps docket numbers (`ORD-2025-014`), timestamps, file sizes, and IP addresses unmistakably scannable. |
| **Surface Depth** | 1px crisp borders + restrained elevation shadows (only on popovers, dropdowns, modals, sticky bars) | Keeps data-dense tables and legislative metadata grounded on the page instead of floating in soft shadows. |
| **Zero AI Slop Policy** | Zero purple/cyan/neon gradients, zero page-wide glassmorphism, zero glowing borders, zero decorative status dots, zero emoji in UI chrome | Preserves high signal-to-noise ratio and institutional credibility across both citizen and staff workflows. |

### 1.3 Brand Wordmark & Identity Motif
- **Wordmark**: `CARES` set in `Public Sans` 700 (`tracking-tight`, `#1B365D`) paired with a crisp geometric civic seal/landmark glyph (`Landmark` icon at `20px`, `strokeWidth={1.75}` inside a `32px x 32px` `#1B365D` rounded-md square with `#FFFFFF` stroke) and subtle subtitle `"Legislative Records Portal"` (public) or `"Records Console"` (backoffice).
- **Identity Motif**: A crisp `2px` Civic Navy (`#1B365D`) top institutional bar on the Public Portal masthead and structured uppercase monospace docket tags (`ORD-2025-014`) on every ordinance record. No decorative colored left stripes on generic cards.

---

## 2. Color System & Verified WCAG AA+ Contrast Matrix

The active palette is strictly bounded to **1 neutral architectural scale + 1 Civic Navy primary + 1 restrained Civic Brass accent + 4 functional semantic status families** (`success`, `warning`, `destructive`, `info`).

### 2.1 Semantic Surface, Text & Interactive Tokens

| Token (`CSS Custom Property`) | Hex Value | Tailwind Utility Role | Usage |
| --- | --- | --- | --- |
| `--background` | `#F8FAFC` | `bg-background` | Primary page canvas (soft cool paper, reduces white glare) |
| `--foreground` | `#0F172A` | `text-foreground` | Primary headings, ordinance titles, primary body text |
| `--card` | `#FFFFFF` | `bg-card` | Elevated content cards, forms, data table containers |
| `--card-foreground` | `#0F172A` | `text-card-foreground` | Primary text inside cards |
| `--popover` | `#FFFFFF` | `bg-popover` | Dropdowns, select menus, tooltips, dialogs |
| `--popover-foreground` | `#0F172A` | `text-popover-foreground` | Text inside popovers and overlays |
| `--secondary` | `#F1F5F9` | `bg-secondary` | Subtle table headers, secondary button fills, segmented control tracks |
| `--secondary-foreground` | `#1E293B` | `text-secondary-foreground` | Text on secondary surfaces |
| `--muted` | `#F1F5F9` | `bg-muted` | Recessed panels, disabled backgrounds, skeleton bases |
| `--muted-foreground` | `#475569` | `text-muted-foreground` | Metadata labels, captions, timestamps, helper text (never lighter than `#475569`!) |
| `--subtle-foreground` | `#334155` | `text-subtle-foreground` | Body prose, ordinance descriptions, table cell secondary copy |
| `--border` | `#CBD5E1` | `border-border` | Structural card borders, table row dividers, section hairlines |
| `--border-subtle` | `#E2E8F0` | `border-border-subtle` | Inner row separators inside dense tables |
| `--input` | `#64748B` | `border-input` | Interactive form input, select, checkbox, and outline-button borders (meets WCAG 1.4.11 >= 3:1) |
| `--ring` | `#1D4ED8` | `ring-ring` | High-contrast 2px keyboard `:focus-visible` ring |

### 2.2 Brand & Civic Accent Tokens

| Token | Hex Value | Usage |
| --- | --- | --- |
| `--primary` | `#1B365D` | Primary action buttons, active tab indicators, institutional header badge, primary links |
| `--primary-hover` | `#142947` | Primary button hover state |
| `--primary-active` | `#0E1E36` | Primary button pressed/active state |
| `--primary-foreground` | `#FFFFFF` | Text and icons on `--primary` surfaces |
| `--primary-subtle` | `#EEF3F9` | Active sidebar nav fill, soft highlight row, selected filter chip fill |
| `--primary-subtle-border` | `#B9CBE0` | Border for selected filter chips and primary callout strips |
| `--accent` | `#F1F5F9` | Hover background for ghost buttons, dropdown menu items, table row hover |
| `--accent-foreground` | `#0F172A` | Text on `--accent` hover surfaces |
| `--civic-brass` | `#8A5A00` | Sparing institutional accent (official record verification text, subtle seal highlight) |
| `--civic-brass-subtle` | `#FDF8EC` | Soft brass notice background |
| `--civic-brass-border` | `#D9B86C` | Border for brass notice strips |

### 2.3 Ordinance Lifecycle & Semantic Status Tokens

Every status color is paired with a text label and a Lucide status icon (never color-only).

| Semantic Family | Legislative Mapping | Solid Fill (`bg`) | Solid Text | Subtle Badge Fill | Subtle Badge Text | Subtle Badge Border |
| --- | --- | --- | --- | --- | --- | --- |
| **Success** | `Enacted`, `Approved`, `Active`, `Effective` | `#15803D` | `#FFFFFF` | `#ECFDF3` | `#14532D` | `#86EFAC` |
| **Warning** | `Amended`, `Pending`, `Draft`, `For Review` | `#B45309` | `#FFFFFF` | `#FFFBEB` | `#78350F` | `#FCD34D` |
| **Destructive** | `Repealed`, `Revoked`, `Soft-Deleted`, `Trash`, `Error` | `#B91C1C` | `#FFFFFF` | `#FEF2F2` | `#991B1B` | `#FCA5A5` |
| **Info** | `Ordinance`, `Resolution`, `Executive Order`, Info Banners | `#1D4ED8` | `#FFFFFF` | `#EFF6FF` | `#1E3A8A` | `#93C5FD` |
| **Neutral** | `Archived`, `Inactive`, `Superseded`, Unknown Legacy Values | `#475569` | `#FFFFFF` | `#F1F5F9` | `#334155` | `#CBD5E1` |

### 2.4 Data Visualization Palette (Backoffice Dashboard Charts)
Ordered for clear visual separation (>= 3:1 luminance/hue distinction between adjacent series and clean readability for color-vision deficiency):
1. `--chart-1`: `#1B365D` (Civic Navy - primary series / Enacted ordinances / portal visits)
2. `--chart-2`: `#1D4ED8` (Civic Blue - secondary series / Resolutions)
3. `--chart-3`: `#0F766E` (Deep Teal - supporting reports / approved count)
4. `--chart-4`: `#B45309` (Warm Amber - amended / pending)
5. `--chart-5`: `#64748B` (Slate - archived / other legacy statuses)

### 2.5 Verified WCAG 2.1 AA+ Contrast Ratio Audit Table

All contrast ratios are mathematically computed via the WCAG 2.1 sRGB relative luminance formula `(L1 + 0.05) / (L2 + 0.05)`:

| Foreground | Background | Computed Ratio | WCAG Normal Text (>= 4.5:1) | WCAG Large / UI (>= 3.0:1) | Usage |
| --- | --- | :---: | :---: | :---: | --- |
| `#0F172A` (`--foreground`) | `#FFFFFF` (`--card`) | **17.83 : 1** | PASS (AAA) | PASS | Primary headings & card text |
| `#0F172A` (`--foreground`) | `#F8FAFC` (`--background`) | **17.04 : 1** | PASS (AAA) | PASS | Page headings on canvas |
| `#0F172A` (`--foreground`) | `#F1F5F9` (`--muted`) | **16.27 : 1** | PASS (AAA) | PASS | Active values on muted surfaces |
| `#334155` (`--subtle-foreground`) | `#FFFFFF` (`--card`) | **10.35 : 1** | PASS (AAA) | PASS | Ordinance details & table copy |
| `#334155` (`--subtle-foreground`) | `#F1F5F9` (`--muted`) | **9.45 : 1** | PASS (AAA) | PASS | Neutral badge text on muted badge |
| `#475569` (`--muted-foreground`) | `#FFFFFF` (`--card`) | **7.58 : 1** | PASS (AAA) | PASS | Field labels, helper text, metadata |
| `#475569` (`--muted-foreground`) | `#F8FAFC` (`--background`) | **7.25 : 1** | PASS (AAA) | PASS | Page subtitles & captions |
| `#475569` (`--muted-foreground`) | `#F1F5F9` (`--muted`) | **6.92 : 1** | PASS (AA+) | PASS | Table header labels & timestamps |
| `#FFFFFF` (`--primary-foreground`) | `#1B365D` (`--primary`) | **12.12 : 1** | PASS (AAA) | PASS | Primary button label |
| `#FFFFFF` (`--primary-foreground`) | `#142947` (`--primary-hover`) | **14.60 : 1** | PASS (AAA) | PASS | Primary button hover label |
| `#1B365D` (`--primary`) | `#EEF3F9` (`--primary-subtle`) | **10.87 : 1** | PASS (AAA) | PASS | Active sidebar nav & filter chips |
| `#1D4ED8` (`--ring` / link) | `#FFFFFF` (`--card`) | **6.70 : 1** | PASS (AA+) | PASS | Text links & focus rings on cards |
| `#1D4ED8` (`--ring` / link) | `#F8FAFC` (`--background`) | **6.40 : 1** | PASS (AA+) | PASS | Focus rings on canvas |
| `#64748B` (`--input` border) | `#FFFFFF` (`--card`) | **4.76 : 1** | PASS (AA) | PASS (UI 1.4.11) | Input, select, checkbox borders |
| `#64748B` (`--input` border) | `#F8FAFC` (`--background`) | **4.55 : 1** | PASS (AA) | PASS (UI 1.4.11) | Standalone search input borders |
| `#14532D` (Success text) | `#ECFDF3` (Success subtle) | **8.64 : 1** | PASS (AAA) | PASS | Enacted / Active status badge |
| `#FFFFFF` | `#15803D` (Success solid) | **5.01 : 1** | PASS (AA) | PASS | Success toast / solid action |
| `#78350F` (Warning text) | `#FFFBEB` (Warning subtle) | **8.75 : 1** | PASS (AAA) | PASS | Amended / Pending status badge |
| `#FFFFFF` | `#B45309` (Warning solid) | **5.02 : 1** | PASS (AA) | PASS | Warning confirmation action |
| `#991B1B` (Destructive text) | `#FEF2F2` (Destructive subtle) | **7.89 : 1** | PASS (AAA) | PASS | Repealed / Deleted badge & error alert |
| `#FFFFFF` | `#B91C1C` (Destructive solid) | **6.47 : 1** | PASS (AA+) | PASS | Destructive button label |
| `#1E3A8A` (Info text) | `#EFF6FF` (Info subtle) | **9.68 : 1** | PASS (AAA) | PASS | Document type badge & info banner |
| `#8A5A00` (`--civic-brass`) | `#FDF8EC` (`--civic-brass-subtle`) | **5.63 : 1** | PASS (AA+) | PASS | Civic notice / official badge |

> **Hard Contrast Guardrail**: Never use `text-slate-400` (`#94A3B8`) or `text-slate-500` (`#64748B`) for readable text or placeholder instructions on light surfaces. Placeholder text in inputs must use `#475569` (or `placeholder:text-muted-foreground`) so field hints remain readable in all lighting conditions.

---

## 3. Typography System

### 3.1 Font Families & Loading Strategy
- **Sans (`--font-sans`)**: `"Public Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- **Mono (`--font-mono`)**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- Load Google Fonts via `<link>` in `client/index.html` with `display=swap` (weights: Public Sans `400;500;600;700`, JetBrains Mono `400;500;600`) so the app renders immediately with crisp system metrics and upgrades seamlessly.

### 3.2 Responsive Type Scale

Font sizes use `rem` units (never rigid pixel clipping) so users can zoom browser text to 200% without layout breakage (WCAG 1.4.4).

| Token / Role | Mobile (`< 768px`) | Desktop (`>= 768px`) | Line Height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- | --- | --- |
| **Display / Portal Hero (`text-display`)** | `1.625rem` (26px) | `2rem` (32px) | `1.2` | `700` | `-0.025em` | Public Portal main heading (`<h1>`) |
| **Page Title (`text-h1`)** | `1.375rem` (22px) | `1.5rem` (24px) | `1.25` | `700` | `-0.02em` | Backoffice page headers, Ordinance Detail `<h1>` |
| **Section Heading (`text-h2`)** | `1.125rem` (18px) | `1.25rem` (20px) | `1.3` | `600` | `-0.015em` | Card section titles, Dialog titles, Reports heading |
| **Subsection / Card Title (`text-h3`)** | `1rem` (16px) | `1.0625rem` (17px) | `1.35` | `600` | `-0.01em` | Ordinance card titles, form group headings |
| **Body Default (`text-body`)** | `0.9375rem` (15px) | `0.9375rem` (15px) | `1.6` | `400` | `0` | Ordinance details prose, modal body text, form descriptions |
| **UI / Table Body (`text-ui`)** | `0.875rem` (14px) | `0.875rem` (14px) | `1.45` | `400` / `500` | `0` | Table cells, inputs, buttons, nav items, filters |
| **Label / Metadata (`text-caption`)** | `0.8125rem` (13px) | `0.8125rem` (13px) | `1.4` | `500` | `0` | Form labels, table column headers, badge text, helper text |
| **Micro Metadata (`text-micro`)** | `0.75rem` (12px) | `0.75rem` (12px) | `1.35` | `500` | `0.02em` | Breadcrumbs, secondary timestamps, pagination summaries |
| **KPI Value (`text-kpi`)** | `1.5rem` (24px) | `1.875rem` (30px) | `1.15` | `700` | `-0.02em` | Dashboard KPI figures (always with `tabular-nums`) |
| **Docket / Code (`font-mono`)** | `0.8125rem` (13px) | `0.8125rem` (13px) | `1.4` | `500` | `0` | Ordinance numbers (`ORD-2025-014`), ISO dates, file sizes, IP addresses |

### 3.3 Numeric & Legibility Rules
1. **Tabular Numerals (`tabular-nums`)**: Mandatory on all KPI metric cards, download counters, table numeric columns, pagination indices, and timestamps so digits align vertically without horizontal jitter.
2. **Prose Measure**: Long-form `ordinances.details` text MUST be constrained to `max-w-[72ch]` with `leading-relaxed` (`1.65`) and `whitespace-pre-line` so multi-paragraph legislative text reads cleanly without sprawling across 1440px monitors.
3. **Zero Truncation Without Access**: When table titles wrap or clamp (`line-clamp-2`), full text is always accessible on the detail view or via row expansion/title attribute.

---

## 4. Spacing, Layout Grid, Radii & Elevation

### 4.1 Spacing Scale (4px / 8px Base Grid)
- Micro gaps (icon to label, badge padding): `4px` (`gap-1`), `6px` (`gap-1.5`), `8px` (`gap-2`).
- Control internal padding & dense groups: `12px` (`p-3`), `16px` (`p-4`).
- Card interior padding: `16px` mobile (`p-4`), `20px` to `24px` desktop (`sm:p-5 lg:p-6`).
- Section vertical rhythm: `20px` mobile (`space-y-5`), `24px` to `32px` desktop (`md:space-y-6 lg:space-y-8`).
- Page container padding: `16px` horizontal on mobile (`px-4`), `24px` on tablet (`sm:px-6`), `32px` on desktop (`lg:px-8`).

### 4.2 Container & Shell Dimensions
- **Public Portal Max Content Width**: `max-w-7xl` (`1280px`) centered (`mx-auto`).
- **Public Ordinance Detail Reading Width**: `max-w-6xl` (`1152px`) split 2/3 reading column + 1/3 sticky metadata/action rail on desktop (`lg:grid-cols-[minmax(0,1fr)_340px]`).
- **Backoffice Sidebar Width**:
  - Expanded desktop: `248px` (`w-[248px]`).
  - Collapsed desktop icon rail: `68px` (`w-[68px]`) with accessible tooltips.
  - Mobile/Tablet (`< 1024px`): Off-canvas `Sheet` drawer (`w-[280px]`, max `85vw`).
- **Top Header Bar Height**: `60px` (`h-[60px]`) on Public Portal; `56px` (`h-14`) on Backoffice shell (compact so mobile screens retain maximum vertical reading space).
- **Backoffice Form Container**: `max-w-4xl` (`896px`) for ordinance forms and profile settings so inputs never stretch awkwardly wide.

### 4.3 Border Radius Hierarchy
Uniform pill shapes everywhere are prohibited. Radius distinguishes component role:

| Token | Value | Components |
| --- | --- | --- |
| `--radius-sm` | `0.25rem` (`4px`) | Checkboxes, keyboard shortcut chips, inline code/docket tags |
| `--radius-md` | `0.375rem` (`6px`) | Buttons, inputs, selects, dropdown items, status badges (soft rounded rectangle, not noisy AI capsule pills) |
| `--radius-lg` | `0.5rem` (`8px`) | Cards, table containers, alert banners, file dropzones, KPI tiles |
| `--radius-xl` | `0.75rem` (`12px`) | Modals (`Dialog`, `AlertDialog`), login card, PDF preview frame |
| `--radius-full` | `9999px` | User avatars (`Avatar`), active filter remove dot button, radio indicators |

### 4.4 Elevation & Shadow Scale
Most surfaces remain flat with crisp `1px solid var(--border)`. Shadows are strictly functional elevation markers:

| Token | Value | Usage |
| --- | --- | --- |
| `--shadow-none` | `none` | Default table rows, secondary panels, inline alerts, form sections |
| `--shadow-xs` | `0 1px 2px 0 rgb(15 23 42 / 0.05)` | Cards (`Card`), primary buttons, interactive filter bar |
| `--shadow-sm` | `0 2px 6px -1px rgb(15 23 42 / 0.08), 0 1px 2px -1px rgb(15 23 42 / 0.04)` | Interactive card hover (`OrdinanceCard`), sticky top header on scroll |
| `--shadow-md` | `0 8px 20px -4px rgb(15 23 42 / 0.10), 0 2px 6px -2px rgb(15 23 42 / 0.05)` | Dropdowns (`DropdownMenu`), `Select` popups, `Tooltip`, `Toast` |
| `--shadow-lg` | `0 18px 36px -8px rgb(15 23 42 / 0.16), 0 4px 12px -4px rgb(15 23 42 / 0.06)` | `Dialog`, `AlertDialog`, `Sheet` drawer, `PdfPreviewModal` |

---

## 5. Motion, Transitions & Reduced Motion

- **Duration Tokens**:
  - `--duration-fast`: `120ms` (button hover/active, checkbox toggle, focus ring appearance)
  - `--duration-normal`: `180ms` (dropdown/popover fade, modal scale/opacity, tab indicator)
  - `--duration-slow`: `240ms` (sidebar collapse width, mobile `Sheet` drawer slide)
- **Easing**: `cubic-bezier(0.2, 0, 0, 1)` (crisp, zero bounce/overshoot).
- **Prohibited Motion**: No continuous floating/pulsing status dots, no staggered entrance fade-ups on every card, no parallax scrolling.
- **Reduced Motion Compliance**:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 6. Responsive Breakpoints & Touch Target Standards

Every view is engineered across **three continuous responsive tiers** (never a two-state phone-or-desktop jump):

| Tier | Breakpoint Range | Tailwind Prefix | Key Layout Behaviors |
| --- | --- | :---: | --- |
| **Mobile** | `320px` to `767px` (tested at `375px`) | Default (`sm:` at `640px`) | Single-column flow; off-canvas `Sheet` nav; stacked filter drawer/collapsible panel; card-list or horizontal scroll tables (`overflow-x-auto` wrapper inside card, zero page-level overflow); minimum `44px x 44px` tap targets with `>= 8px` gap between adjacent actions. |
| **Tablet** | `768px` to `1279px` (tested at `768px` & `1024px`) | `md:` (`768px`), `lg:` (`1024px`) | 2-column ordinance card grid; 2-column KPI grid; compact filter bar wrapping cleanly into 2 rows; backoffice sidebar uses drawer below `1024px` and collapsible sidebar from `1024px` upward. |
| **Desktop** | `1280px+` (tested at `1280px` & `1440px`) | `xl:` (`1280px`), `2xl:` (`1536px`) | 3-column ordinance card grid (or spacious dense table toggle); 3/4-column KPI overview; persistent expanded `248px` backoffice sidebar; 2-column detail reading + sticky metadata action sidebar. |

---

## 7. Authoritative Tailwind CSS v4 Token Stylesheet (`client/src/styles/globals.css`)

Frontend Engineer should implement this exact semantic token architecture in `client/src/styles/globals.css` (compatible with `shadcn/ui` `style: "base-nova"` and Tailwind CSS v4 `@theme inline`):

```css
@import "tailwindcss";

:root {
  /* Core Surfaces & Typography */
  --background: #f8fafc;
  --foreground: #0f172a;
  --subtle-foreground: #334155;

  --card: #ffffff;
  --card-foreground: #0f172a;

  --popover: #ffffff;
  --popover-foreground: #0f172a;

  /* Civic Brand Primary */
  --primary: #1b365d;
  --primary-hover: #142947;
  --primary-active: #0e1e36;
  --primary-foreground: #ffffff;
  --primary-subtle: #eef3f9;
  --primary-subtle-border: #b9cbe0;

  /* Secondary, Muted & Interactive Accent */
  --secondary: #f1f5f9;
  --secondary-foreground: #1e293b;

  --muted: #f1f5f9;
  --muted-foreground: #475569;

  --accent: #f1f5f9;
  --accent-foreground: #0f172a;

  /* Restrained Civic Brass Accent */
  --civic-brass: #8a5a00;
  --civic-brass-subtle: #fdf8ec;
  --civic-brass-border: #d9b86c;

  /* Borders, Inputs & Focus Ring */
  --border: #cbd5e1;
  --border-subtle: #e2e8f0;
  --input: #64748b;
  --ring: #1d4ed8;

  /* Semantic Statuses */
  --success: #15803d;
  --success-foreground: #ffffff;
  --success-subtle: #ecfdf3;
  --success-text: #14532d;
  --success-border: #86efac;

  --warning: #b45309;
  --warning-foreground: #ffffff;
  --warning-subtle: #fffbeb;
  --warning-text: #78350f;
  --warning-border: #fcd34d;

  --destructive: #b91c1c;
  --destructive-hover: #991b1b;
  --destructive-foreground: #ffffff;
  --destructive-subtle: #fef2f2;
  --destructive-text: #991b1b;
  --destructive-border: #fca5a5;

  --info: #1d4ed8;
  --info-foreground: #ffffff;
  --info-subtle: #eff6ff;
  --info-text: #1e3a8a;
  --info-border: #93c5fd;

  /* Sidebar Surface Tokens */
  --sidebar: #ffffff;
  --sidebar-foreground: #0f172a;
  --sidebar-border: #cbd5e1;
  --sidebar-accent: #eef3f9;
  --sidebar-accent-foreground: #1b365d;

  /* Chart Series Tokens */
  --chart-1: #1b365d;
  --chart-2: #1d4ed8;
  --chart-3: #0f766e;
  --chart-4: #b45309;
  --chart-5: #64748b;

  /* Radius Scale */
  --radius-sm: 0.25rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;
  --radius-xl: 0.75rem;

  /* Elevation Shadows */
  --shadow-xs: 0 1px 2px 0 rgb(15 23 42 / 0.05);
  --shadow-sm: 0 2px 6px -1px rgb(15 23 42 / 0.08), 0 1px 2px -1px rgb(15 23 42 / 0.04);
  --shadow-md: 0 8px 20px -4px rgb(15 23 42 / 0.10), 0 2px 6px -2px rgb(15 23 42 / 0.05);
  --shadow-lg: 0 18px 36px -8px rgb(15 23 42 / 0.16), 0 4px 12px -4px rgb(15 23 42 / 0.06);
}

@theme inline {
  --font-sans: "Public Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-subtle-foreground: var(--subtle-foreground);

  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);

  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);

  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-primary-active: var(--primary-active);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-subtle: var(--primary-subtle);
  --color-primary-subtle-border: var(--primary-subtle-border);

  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);

  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);

  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);

  --color-civic-brass: var(--civic-brass);
  --color-civic-brass-subtle: var(--civic-brass-subtle);
  --color-civic-brass-border: var(--civic-brass-border);

  --color-border: var(--border);
  --color-border-subtle: var(--border-subtle);
  --color-input: var(--input);
  --color-ring: var(--ring);

  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-success-subtle: var(--success-subtle);
  --color-success-text: var(--success-text);
  --color-success-border: var(--success-border);

  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-warning-subtle: var(--warning-subtle);
  --color-warning-text: var(--warning-text);
  --color-warning-border: var(--warning-border);

  --color-destructive: var(--destructive);
  --color-destructive-hover: var(--destructive-hover);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-destructive-subtle: var(--destructive-subtle);
  --color-destructive-text: var(--destructive-text);
  --color-destructive-border: var(--destructive-border);

  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
  --color-info-subtle: var(--info-subtle);
  --color-info-text: var(--info-text);
  --color-info-border: var(--info-border);

  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);

  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);

  --radius-sm: var(--radius-sm);
  --radius-md: var(--radius-md);
  --radius-lg: var(--radius-lg);
  --radius-xl: var(--radius-xl);

  --shadow-xs: var(--shadow-xs);
  --shadow-sm: var(--shadow-sm);
  --shadow-md: var(--shadow-md);
  --shadow-lg: var(--shadow-lg);
}

@layer base {
  * {
    box-sizing: border-box;
    border-color: var(--border);
  }

  html {
    font-synthesis: none;
    text-rendering: optimizeLegibility;
    background-color: var(--background);
    color: var(--foreground);
  }

  body {
    margin: 0;
    min-width: 320px;
    min-height: 100dvh;
    font-family: var(--font-sans);
    background-color: var(--background);
    color: var(--foreground);
    -webkit-font-smoothing: antialiased;
  }

  /* Universal accessible keyboard focus ring */
  :focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
