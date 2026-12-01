# CARES Component & Accessibility Guidelines (`COMPONENT_GUIDELINES.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0  
**UI Primitives**: `shadcn/ui` (`style: "base-nova"`, `@base-ui/react`) + Tailwind CSS v4 + `lucide-react`  
**Companion Documents**: [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), [`PAGE_SPECIFICATIONS.md`](./PAGE_SPECIFICATIONS.md), [`API_CONTRACTS.md`](./API_CONTRACTS.md)

---

## 1. Engineering & Styling Guardrails

1. **Base UI (`base-nova`) Conventions**:
   - `client/components.json` uses `"style": "base-nova"` built on `@base-ui/react` primitives (NOT Radix UI).
   - Use Base UI's `render` prop for polymorphic triggers (e.g., `<Button render={<Link to="/ordinances/1" />} />`) instead of Radix `asChild`.
   - Leverage Base UI's native focus trapping, `Escape` dismissal, outside-click dismissal, and roving `tabIndex` keyboard navigation for `Dialog`, `AlertDialog`, `Sheet`, `Select`, `Tabs`, and `DropdownMenu`.
2. **Strict Static Tailwind Classes**:
   - **NEVER** interpolate dynamic Tailwind classes such as `` `bg-${tone}-100` `` or `` `text-${color}-700` ``.
   - Always resolve dynamic styling through typed `Record<VariantKey, string>` static lookup objects containing complete Tailwind class names.
3. **Lucide Iconography Discipline**:
   - Use `lucide-react` with a consistent refined stroke weight (`strokeWidth={1.75}`) so icons feel unified and authoritative rather than thin generic outlines.
   - Sizing standard: `14px` (`h-3.5 w-3.5`) inside badges & breadcrumbs; `16px` (`h-4 w-4`) inside buttons, inputs, nav items, and table actions; `20px` (`h-5 w-5`) inside KPI cards & section headers; `28px` (`h-7 w-7`) inside `EmptyState` containers.
   - Every icon-only button MUST define an explicit `aria-label`. Decorative icons adjacent to visible text MUST set `aria-hidden="true"`.
   - Zero decorative AI glyphs (no `Sparkles`, `Wand2`, `Bot`, or emoji characters in UI chrome).
4. **Zero `dangerouslySetInnerHTML`**:
   - Render all database text (`ordinances.title`, `details`, `relatedOrdinances`, `records_logs.action`, `sponsor_name`) strictly as React text nodes.

---

## 2. Core `shadcn/ui` (Base UI `base-nova`) Primitives

All primitives live in `client/src/components/ui/` and consume semantic CSS variables from `client/src/styles/globals.css`.

| Component | Variants & Sizes | Visual Spec & Key Props |
| --- | --- | --- |
| **`Button`** | Variants: `default` (`bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active shadow-xs`), `secondary` (`bg-secondary text-secondary-foreground hover:bg-slate-200`), `outline` (`bg-card border border-input text-foreground hover:bg-accent`), `ghost` (`text-foreground hover:bg-accent`), `destructive` (`bg-destructive text-destructive-foreground hover:bg-destructive-hover`), `link` (`text-primary underline-offset-4 hover:underline`).<br>Sizes: `sm` (`h-8 px-3 text-xs`, desktop dense actions), `md` (`h-10 px-4 text-sm`, default), `lg` (`h-11 px-5 text-sm`, mobile CTAs & auth submit), `icon` (`h-10 w-10` desktop / `min-h-[44px] min-w-[44px]` mobile touch areas). | Rounded `rounded-md`. Optional `isLoading?: boolean` prop automatically disables click, sets `aria-busy="true"`, and prepends `<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />`. |
| **`Input`** | Standard single-line text, search, password, email, date (`h-10` desktop, `min-h-[44px]` on mobile auth/public forms). | `bg-card border border-input rounded-md px-3 text-sm text-foreground placeholder:text-muted-foreground`. Error state: `aria-invalid="true"` applies `border-destructive focus-visible:ring-destructive`. |
| **`Select`** | Base UI `Select.Root`, `Select.Trigger`, `Select.Portal`, `Select.Positioner`, `Select.Popup`, `Select.Item`. | Trigger matches `Input` height (`h-10` / `min-h-[44px]` mobile) and `border-input`. Popup uses `bg-popover border border-border rounded-lg shadow-md p-1 max-h-72 overflow-y-auto`. Selected item displays `Check` icon (`14px`) + `bg-primary-subtle text-primary font-medium`. |
| **`Badge`** | Soft rounded rectangle (`rounded-md px-2 py-0.5 text-xs font-medium border inline-flex items-center gap-1.5 whitespace-nowrap`), never glowing pill capsules. | Variants: `default`, `secondary`, `outline`, `success`, `warning`, `destructive`, `info`, `neutral`. |
| **`Card`** | Subcomponents: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`. | `bg-card text-card-foreground border border-border rounded-lg shadow-xs`. No blur/glassmorphism, no decorative colored left border. |
| **`Dialog`** | Base UI `Dialog.Root`, `Dialog.Backdrop` (`bg-slate-900/45`), `Dialog.Popup` (`bg-card border border-border rounded-xl shadow-lg w-full max-w-lg sm:max-w-xl max-h-[90dvh] overflow-y-auto p-6`). | Always renders visible top-right Close button (`X` icon, `aria-label="Close dialog"`, `min-h-[40px] min-w-[40px]`). Traps keyboard focus and closes on `Escape`. |
| **`AlertDialog`** | Base UI `AlertDialog` reserved exclusively for high-impact confirmation prompts (Soft Delete, Restore, Delete Report, Delete Sponsor, Archive Audit Log, Delete User). | Backdrop click does NOT silently dismiss destructive confirmations; user must explicitly click Cancel, press `Escape`, or confirm. Initial focus lands safely on Cancel for destructive confirmations. |
| **`Sheet`** | Slide-over drawer built on Base UI `Dialog` (`side="left"` for mobile Backoffice navigation; `side="right"` for mobile Public Portal menu & filter drawer). | Width `w-[280px] max-w-[85vw]` (nav) or `w-[360px] max-w-[92vw]` (filters). Uses `bg-card border-border shadow-lg`. |
| **`Tabs`** | Base UI `Tabs.Root`, `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`. | Used on Backoffice Ordinances (`Active` / `Trash`) and Dashboard Date Range (`7d` / `30d` / `90d` / `12m` / `All`). Active tab uses `bg-card text-primary font-semibold shadow-xs border border-border` (segmented) or `border-b-2 border-primary text-primary` (underline). Arrow keys switch tabs cleanly. |
| **`Table`** | Semantic HTML `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` wrapped inside `<div className="w-full overflow-x-auto">`. | Header row: `bg-secondary text-muted-foreground text-xs font-semibold uppercase tracking-wide border-b border-border`. Body rows: `border-b border-border-subtle hover:bg-accent/60 transition-colors`. |
| **`Skeleton`** | Static muted placeholder (`bg-slate-200/80 rounded-md animate-pulse`, disabling pulse under `prefers-reduced-motion`). | Must match exact dimensions and line count of real content to prevent Cumulative Layout Shift (CLS). |
| **`Tooltip`** | Base UI `Tooltip.Provider`, `Tooltip.Root`, `Tooltip.Trigger`, `Tooltip.Popup`. | `bg-foreground text-card text-xs px-2.5 py-1.5 rounded-md shadow-md max-w-xs`. Never store essential information exclusively in a hover tooltip (touch users must remain able to read or act without hover). |
| **`DropdownMenu`** | Base UI `Menu.Root`, `Menu.Trigger`, `Menu.Popup`, `Menu.Item`, `Menu.Separator`. | Used for Topbar User Menu and compact row action overflow. Items have `min-h-[36px]` desktop / `min-h-[44px]` mobile, clear focus highlight (`bg-accent`), and destructive items styled in `text-destructive-text hover:bg-destructive-subtle`. |
| **`Avatar`** | Circular (`rounded-full overflow-hidden border border-border bg-primary-subtle text-primary font-semibold`). | Sizes: `sm` (`32px`, Topbar), `md` (`40px`, User table), `lg` (`72px`, Profile settings). Falls back cleanly to 2-letter uppercase initials (`firstName[0] + lastName[0]`) when `avatarUrl` is `null` or image fails to load (`onError`). |
| **`Toast / Sonner`** | Bottom-right desktop (`top-center` mobile), `role="status"` / `aria-live="polite"`. | Crisp white card (`bg-card border border-border shadow-md rounded-lg`) with semantic icon (`CheckCircle2`, `AlertCircle`, `Info`) and explicit dismiss button. Auto-dismiss `4000ms` (success/info) or `6000ms` (error). |

---

## 3. Domain Composite Components

Located in `client/src/components/feedback/`, `client/src/components/shared/`, or the owning feature module.

### 3.1 `StatusBadge`
Normalizes any production or new `ordinances.status` (or sponsor `Active`/`Inactive` and trash states) case-insensitively to a deterministic static Tailwind class map + semantic Lucide icon (never color-only).

```ts
export type StatusTone = "success" | "warning" | "destructive" | "info" | "neutral";

export const STATUS_BADGE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success-subtle text-success-text border-success-border",
  warning: "bg-warning-subtle text-warning-text border-warning-border",
  destructive: "bg-destructive-subtle text-destructive-text border-destructive-border",
  info: "bg-info-subtle text-info-text border-info-border",
  neutral: "bg-secondary text-subtle-foreground border-border",
};
```
- **Case-Insensitive Mapping Function (`resolveOrdinanceStatusTone`)**:
  - `enacted`, `approved`, `active`, `effective`, `passed` -> `success` (`CheckCircle2` icon)
  - `amended`, `pending`, `draft`, `for review`, `proposed`, `under review` -> `warning` (`Clock` / `FilePenLine` icon)
  - `repealed`, `revoked`, `deleted`, `trashed`, `void`, `vetoed` -> `destructive` (`XCircle` / `Trash2` icon)
  - `archived`, `inactive`, `superseded`, or any unknown legacy string -> `neutral` (`Archive` / `CircleDot` icon)
- Displays original trimmed `status` text (or `"Unspecified"` when `null`/empty) so legacy production terminology is never lost.

### 3.2 `DocumentTypeBadge`
Distinguishes legislative document categories cleanly via static classes:
```ts
export const DOC_TYPE_CLASSES: Record<"ordinance" | "resolution" | "executive" | "other", string> = {
  ordinance: "bg-primary-subtle text-primary border-primary-subtle-border",
  resolution: "bg-info-subtle text-info-text border-info-border",
  executive: "bg-civic-brass-subtle text-civic-brass border-civic-brass-border",
  other: "bg-secondary text-subtle-foreground border-border",
};
```
- Matches lowercased `documentType` containing `"ordinance"`, `"resolution"`, `"executive"`, or falls back to `"other"`. Renders `FileText` or `ScrollText` (`14px`) alongside the exact label.

### 3.3 `RoleBadge`
- `admin`: `bg-primary-subtle text-primary border-primary-subtle-border` + `ShieldCheck` (`14px`) + `"Admin"`
- `staff`: `bg-secondary text-subtle-foreground border-border` + `User` (`14px`) + `"Staff"`

### 3.4 `OrdinanceCard`
Used in the Public Portal Directory (`/`, `/ordinances`):
- **Container**: `<article className="bg-card border border-border rounded-lg shadow-xs hover:shadow-sm hover:border-primary-subtle-border transition-shadow flex flex-col justify-between p-4 sm:p-5">`
- **Top Metadata Row**: Monospace docket tag (`font-mono text-xs font-medium bg-secondary text-foreground px-2 py-0.5 rounded-sm border border-border-subtle`) + `DocumentTypeBadge` + `StatusBadge` (wraps gracefully on `375px`).
- **Body**:
  - Title `<Link to={`/ordinances/${item.id}`}>` in `text-base font-semibold text-foreground hover:text-primary line-clamp-2 focus-visible:underline`.
  - Metadata list (`text-xs text-muted-foreground space-y-1.5 mt-3`): Sponsor (`User` icon) and Date Issued (`Calendar` icon, `font-mono`).
- **Footer (`mt-4 pt-3 border-t border-border-subtle flex items-center justify-between gap-2`)**:
  - Left: Download count (`Download` icon + `tabular-nums`) and Supporting Reports count (`Paperclip` icon + `tabular-nums`).
  - Right: `"View Details"` subtle button + direct primary-file Download icon button (`min-h-[36px] min-w-[36px]` desktop, `min-h-[44px] min-w-[44px]` mobile) rendered only when `item.hasFile === true`.

### 3.5 `FilterToolbar`
Reusable responsive toolbar for Public Directory, Backoffice Ordinances, Sponsors, Audit Logs, and Users:
- **Anatomy**: Primary debounced Search `Input` (leading `Search` icon, trailing clear `X` button when non-empty, `aria-label` matching view context) + filter dropdown slots + Sort dropdown + conditional `"Reset Filters"` ghost button.
- **Active Filter Chips Row**: Appears only when >= 1 filter is active; each chip shows `Field: Value` with an accessible remove `X` button (`aria-label="Remove status filter"`).
- **Mobile Behavior (`< 768px`)**: Search bar stays pinned full width; secondary filter selects move inside a labeled `"Filters"` button (`SlidersHorizontal` icon + active count badge) that opens a `Sheet`, keeping the viewport clean and uncluttered.

### 3.6 `PaginationBar`
- **Layout**: `flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border-subtle`.
- **Left**: `"Showing 1 to 12 of 148 results"` (`text-xs text-muted-foreground tabular-nums`).
- **Right**: `<nav aria-label="Pagination">` with `Previous`, numbered page buttons (ellipses when `totalPages > 7`), and `Next`. Active page uses `bg-primary text-primary-foreground` with `aria-current="page"`. All buttons meet `min-h-[36px] min-w-[36px]` desktop and `min-h-[44px] min-w-[44px]` mobile. Hidden cleanly when `totalPages <= 1`.

### 3.7 `FileDropzone`
Used for Primary Ordinance upload (`.pdf`, `.doc`, `.docx`, max 25 MB), Documentation Reports (`.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg`, max 25 MB), and User Avatars (`.png`, `.jpg`, `.jpeg`, `.webp`, max 5 MB):
- **Keyboard & Touch Accessible**: Wraps a visually hidden `<input type="file" accept={...} />` triggered by a real focusable `<button type="button">` (`min-h-[44px]`) AND supports drag-and-drop (`onDragOver`, `onDragLeave`, `onDrop`).
- **Visual States**:
  - `default`: `border-2 border-dashed border-input bg-background/60 rounded-lg p-5 text-center` with `UploadCloud` icon, explicit allowed extensions & max size copy (`"PDF, DOC, or DOCX up to 25 MB"`).
  - `drag-active`: `border-primary bg-primary-subtle`.
  - `selected`: Crisp file summary card showing sanitized filename, formatted size (`tabular-nums`, e.g., `2.4 MB`), file type icon, and `"Remove"` button (`aria-label="Remove selected file"`).
  - `error`: `border-destructive bg-destructive-subtle` + inline `role="alert"` client-side pre-validation message (oversized file or unsupported extension) before upload is even sent.

### 3.8 `PdfPreviewModal`
Built on Base UI `Dialog` (`max-w-5xl w-[95vw] h-[88dvh] flex flex-col`):
- **Header**: Filename (`font-mono text-sm truncate`), file type indicator, `"Open in New Tab"` link, `"Download"` button, and Close (`X`) button.
- **Body**:
  - For `.pdf`: `<iframe src={previewUrl} title={`Preview of ${fileName}`} className="w-full flex-1 rounded-b-lg bg-slate-100" />` calling `?inline=1` (never inflating `downloadCount`).
  - For `.png`/`.jpg`/`.jpeg`/`.webp` reports: Centered responsive `<img>` (`max-h-full max-w-full object-contain`).
  - Fallback notice bar at bottom: `"If the preview does not display in your browser, use Download to view the file locally."`

### 3.9 `DataTable`
Standard wrapper for all backoffice lists (`Ordinances`, `Sponsors`, `Audit Trail`, `Users`):
- Encapsulates `Card` shell, `<div className="overflow-x-auto">` horizontal containment, sticky `<thead>`, explicit column alignments (`text-left` for text, `text-right tabular-nums` for numbers/downloads, `text-right` for actions), sortable column headers (`aria-sort="ascending" | "descending" | "none"`), and unified slots for `isLoading` (`TableRowSkeleton`), `isError` (`ErrorAlert`), and `isEmpty` (`EmptyState`).
- Supports optional `renderMobileCard` prop so dense tables automatically reflow into stacked thumb-friendly cards below `768px` (`md:hidden` cards + `hidden md:block` table).

### 3.10 `KpiMetricCard`
Used on `/admin/dashboard`:
- **Structure**: `bg-card border border-border rounded-lg p-4 sm:p-5 shadow-xs`.
- **Top Row**: Uppercase-free clear metric label (`text-xs font-medium text-muted-foreground`) + right-aligned `36px` subtle icon box (`bg-primary-subtle text-primary rounded-md`).
- **Value Row**: Large `text-kpi font-bold text-foreground tabular-nums mt-2` (e.g., `148` or `3,290`).
- **Optional Footnote**: Grounded factual context only (e.g., `"Across active published records"`, `"Selected 30d window"`). Zero invented percentage deltas.

### 3.11 `EmptyState`
- **Props**: `icon: LucideIcon`, `title: string`, `description: string`, `action?: ReactNode`, `secondaryAction?: ReactNode`, `compact?: boolean`.
- **Visual**: Centered container (`py-10 px-4 text-center`), `48px` rounded-lg icon well (`bg-secondary text-muted-foreground mx-auto mb-3`), `text-base font-semibold text-foreground`, concise `max-w-md mx-auto text-sm text-muted-foreground mt-1`, action buttons (`mt-5 flex flex-wrap items-center justify-center gap-2`).
- **Copy Rule**: Always explains *why* the view is empty (first-run vs. filtered-to-zero vs. empty trash) and provides the direct recovery CTA.

### 3.12 `ErrorAlert`
- **Props**: `title?: string`, `message: string`, `onRetry?: () => void`, `isRetrying?: boolean`.
- **Visual**: `<div role="alert" className="bg-destructive-subtle border border-destructive-border text-destructive-text rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">`.
- Pairs `AlertCircle` icon (`18px`, `shrink-0`) with human-readable message and right-aligned `"Retry"` outline button (showing spinner if `isRetrying`). Never exposes raw stack traces or server paths.

### 3.13 `ConfirmDialog`
- Built on Base UI `AlertDialog`.
- **Props**: `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `cancelLabel = "Cancel"`, `tone: "destructive" | "primary"`, `isPending?: boolean`, `onConfirm: () => void`.
- Disables Cancel & Confirm while `isPending === true` and shows spinner on Confirm button (`"Deleting..."` / `"Restoring..."`).

---

## 4. Interactive State Matrix (All Controls)

Every interactive control across CARES MUST implement all six states consistently:

| Control Type | `default` | `hover` | `focus-visible` | `active` | `disabled` | `loading` |
| --- | --- | --- | --- | --- | --- | --- |
| **Primary Button** | `bg-primary text-primary-foreground shadow-xs` | `bg-primary-hover` | `outline-2 outline-offset-2 outline-ring` | `bg-primary-active` | `opacity-50 pointer-events-none cursor-not-allowed` | Spinner icon + `"Saving..."` text, `aria-busy="true"`, non-clickable |
| **Outline / Secondary Button** | `bg-card border border-input text-foreground` | `bg-accent border-foreground/40` | `outline-2 outline-offset-2 outline-ring` | `bg-slate-200/80` | `opacity-50 pointer-events-none` | Spinner icon + disabled |
| **Destructive Button** | `bg-destructive text-destructive-foreground` | `bg-destructive-hover` | `outline-2 outline-offset-2 outline-destructive` | `bg-red-900` | `opacity-50 pointer-events-none` | Spinner icon + disabled |
| **Text Input / Select** | `bg-card border border-input text-foreground` | `border-slate-700` | `border-ring ring-2 ring-ring/25 outline-none` | N/A | `bg-muted text-muted-foreground cursor-not-allowed opacity-75` | Subtle trailing spinner (async combobox/search) |
| **Table Row / OrdinanceCard** | `bg-card border-border` | `bg-accent/50` (row) or `shadow-sm border-primary-subtle-border` (card) | Focused inner link/button shows `2px solid --ring` | Slight background darken (`bg-accent`) | N/A | `Skeleton` placeholder matching exact height |
| **Switch / Toggle** | Unchecked: `bg-slate-400 border border-input`; Checked: `bg-primary` | Slight contrast darken | `outline-2 outline-offset-2 outline-ring` | Thumb press | `opacity-50 cursor-not-allowed` | Per-row inline `Loader2` next to switch while mutating |
| **Nav Link (Sidebar / Header)** | `text-subtle-foreground` | `bg-accent text-foreground` | `outline-2 outline-offset-2 outline-ring` | `bg-primary-subtle text-primary` | N/A | N/A |

---

## 5. WCAG 2.1 AA+ Accessibility & Keyboard Navigation Checklist

All views and components MUST satisfy every item below before Phase 7 Visual QA sign-off:

- [ ] **Landmarks & Heading Hierarchy**: Every page has exactly one `<main>`, one `<h1>`, logical heading nesting (`h1` -> `h2` -> `h3` without skipped levels), `<header>`, `<nav aria-label="...">`, and `<footer>` (on public shell).
- [ ] **Skip Navigation**: Both `PublicLayout` and `BackofficeLayout` include a keyboard-focusable `"Skip to main content"` link as the first focusable DOM element.
- [ ] **Color Contrast (WCAG 1.4.3 & 1.4.11)**:
  - All normal text pairings >= `4.5:1` (body `#0F172A`, secondary `#334155`, muted `#475569` on `#FFFFFF`/`#F8FAFC`/`#F1F5F9`).
  - All interactive component boundaries (`--input` `#64748B`, focus ring `#1D4ED8`) and chart series meet >= `3.0:1` against adjacent backgrounds.
  - Zero color-only status cues: every `StatusBadge`, `ErrorAlert`, and validation state pairs color with explicit text and an icon.
- [ ] **Visible Focus Indicators**: `:focus-visible` renders a `2px solid #1D4ED8` ring with `2px` offset across every interactive element. Zero `outline: none` without a high-contrast replacement.
- [ ] **Complete Keyboard Operability**:
  - `Tab` / `Shift+Tab` traverses interactive elements in visual DOM order.
  - `Enter` / `Space` activates buttons, links, checkboxes, switches, and file dropzone triggers.
  - `Escape` closes `Dialog`, `AlertDialog`, `Sheet`, `DropdownMenu`, `Select`, and `PdfPreviewModal`, returning focus to the invoking trigger.
  - `ArrowLeft` / `ArrowRight` (and `ArrowUp` / `ArrowDown`) navigate `Tabs`, `Select` options, and `DropdownMenu` items.
- [ ] **Accessible Forms & Error Announcements**:
  - Every input has a programmatic `<label htmlFor="...">` (never placeholder-only labels).
  - Invalid inputs set `aria-invalid="true"` and `aria-describedby` pointing to the inline error message ID.
  - Form-level submission errors and `ErrorAlert` components use `role="alert"`.
  - Async loading regions and toast notifications use `aria-live="polite"`.
- [ ] **Mobile Usability & 200% Zoom**:
  - Zero horizontal document overflow (`document.documentElement.scrollWidth <= window.innerWidth`) at `375px`, `768px`, `1280px`, and `1440px`.
  - Mobile touch targets meet `44px x 44px` minimum with `>= 8px` spacing between adjacent controls.
  - Layout remains readable and unclipped when browser text is zoomed to 200%.
- [ ] **Reduced Motion & Copy Hygiene**:
  - All transitions and skeleton pulses honor `@media (prefers-reduced-motion: reduce)`.
  - Zero em dashes (`—`), zero AI buzzwords, zero fake/hardcoded statistics, zero dead controls.
