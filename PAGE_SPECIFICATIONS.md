# CARES Page & Layout Specifications (`PAGE_SPECIFICATIONS.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0  
**Companion Documents**: [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), [`COMPONENT_GUIDELINES.md`](./COMPONENT_GUIDELINES.md), [`API_CONTRACTS.md`](./API_CONTRACTS.md), [`USER_ROLES.md`](./USER_ROLES.md)

---

## 1. Information Architecture & Layout Shells

CARES separates citizen discovery from internal municipal record operations using three purpose-built shells. Every navigation item links to an implemented route (zero dead links).

### 1.1 `PublicLayout` (`/`, `/ordinances`, `/ordinances/:id`)
- **Skip Link**: Visually hidden `<a href="#main-content">Skip to main content</a>` that becomes visible on `:focus-visible` (`top-2 left-2 bg-primary text-primary-foreground px-3 py-2 rounded-md z-50`).
- **Top Accent Bar**: `2px` solid `--primary` (`#1B365D`) institutional stripe at the top edge of the viewport.
- **Sticky Civic Header (`<header>`, height `60px`, `bg-card border-b border-border`)**:
  - **Left**: CARES civic seal (`Landmark` icon on `#1B365D` square) + `CARES` wordmark + subtle divider + `"Public Legislative Portal"` (subtitle hidden below `640px` to prevent crowding).
  - **Right (Desktop `>= 768px`)**:
    - `"Ordinances Directory"` nav link (`/`), underlined in `--primary` when active.
    - `"Staff Sign In"` outline button (`/login`) when unauthenticated, OR `"Backoffice Console"` primary-subtle button (`/admin/dashboard`) when already signed in.
  - **Right (Mobile `< 768px`)**:
    - Compact labeled `"Menu"` button (`min-h-[44px] px-3`, `Menu` icon + `"Menu"` label, never a bare unlabeled hamburger) opening a right-side `Sheet` containing `"Ordinances Directory"` and `"Staff Sign In"` (or `"Backoffice Console"`).
- **Main Container (`<main id="main-content">`)**: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8`.
- **Visit Telemetry Hook**: Fires `POST /api/v1/public/visits` once per session (`sessionStorage` key `cares_visit_logged`). Silent on failure; never shows error banners.
- **Civic Footer (`<footer>`, `bg-card border-t border-border mt-12`)**:
  - Clean two-part single-band layout (not a padded 4-column marketing footer):
    - Left: `CARES Legislative Records Portal` + concise public transparency notice (`"Official public repository of active ordinances, resolutions, and supporting documentation."`).
    - Right: Real links only (`Ordinances Directory` -> `/`, `Staff Portal` -> `/login`).

### 1.2 `AuthLayout` (`/login`)
- **Structure**: Full-viewport `min-h-dvh bg-background flex flex-col justify-between px-4 py-8`.
- **Top Return Bar**: Subtle `"Back to Public Ordinances Portal"` link (`ArrowLeft` icon -> `/`) aligned top-left within `max-w-md mx-auto w-full`.
- **Center Card**: `max-w-[420px] w-full mx-auto bg-card border border-border rounded-xl shadow-sm p-6 sm:p-8`.
- **Route Guard**: Wrapped in `GuestOnly` (redirects authenticated users immediately to `/admin/dashboard`).

### 1.3 `BackofficeLayout` (`/admin/*`)
- **Skip Link**: `<a href="#backoffice-main">Skip to workspace content</a>`.
- **Desktop Sidebar (`<aside>`, `>= 1024px`)**:
  - Width: `248px` expanded, `68px` collapsed (persisted in `localStorage` key `cares_sidebar_collapsed`, toggled via `PanelLeftClose` / `PanelLeftOpen` button with `aria-label` and `aria-expanded`).
  - Surface: `bg-sidebar border-r border-sidebar-border` (crisp white surface with `1px` border).
  - Top Brand Header (`h-14 border-b border-border-subtle px-4`): CARES seal + `"CARES Console"`.
  - Navigation Groups (`<nav aria-label="Backoffice navigation">`):
    - **Workspace**:
      - `Dashboard` (`/admin/dashboard`, `LayoutDashboard`)
      - `Ordinances` (`/admin/ordinances`, `FileText`)
      - `Sponsors` (`/admin/sponsors`, `UsersRound`)
      - `Audit Trail` (`/admin/audit-logs`, `ClipboardList`)
    - **Administration** *(rendered ONLY when `user.role === "admin"`; completely omitted for `staff`)*:
      - `User Management` (`/admin/users`, `ShieldCheck`)
    - **Account**:
      - `My Profile` (`/admin/profile`, `UserCircle`)
  - Active Nav Item Styling: `bg-primary-subtle text-primary font-semibold` with crisp left indicator (`before:w-[3px] before:bg-primary`) and static classes.
  - Bottom Utility Link: `"View Public Portal"` (`/`, `ExternalLink` icon, opens `/` cleanly).
- **Mobile & Tablet Navigation (`< 1024px`)**:
  - Sidebar collapses into a left-side `Sheet` drawer (`w-[280px] max-w-[85vw]`) opened via a labeled `"Menu"` button (`min-h-[44px]`) in the Top Header.
- **Sticky Top Header (`<header>`, height `56px`, `bg-card border-b border-border sticky top-0 z-30`)**:
  - **Left**: Mobile `"Menu"` trigger (`< 1024px`) + Breadcrumb trail (`aria-label="Breadcrumb"`, e.g. `Console / Ordinances / ORD-2025-014`).
  - **Right**:
    - `"Public Portal"` ghost link (`hidden sm:inline-flex`, links to `/`).
    - Authenticated User Menu (`DropdownMenu` trigger, `min-h-[44px]`): User `Avatar` (photo from `avatarUrl` or high-contrast initials fallback), full name (`hidden md:block`), canonical `RoleBadge` (`Admin` or `Staff`), chevron. Menu contains: `My Profile` (`/admin/profile`) and `Sign Out` (calls `POST /api/v1/auth/logout`).

### 1.4 Role-Conditional UI Visibility Matrix
Client-side hiding is a UX convenience strictly backed by server `403 Forbidden` enforcement (`USER_ROLES.md`).

| UI Element / Route | `staff` | `admin` |
| --- | :---: | :---: |
| Sidebar item: `User Management` (`/admin/users`) | Hidden (direct URL redirects to `/admin/dashboard` with access-denied toast) | Visible |
| Sponsors row action: `Delete Sponsor` | Hidden | Visible (with `ConfirmDialog`) |
| Audit Trail filter: `"Include Archived Logs"` switch | Hidden | Visible |
| Audit Trail row actions: `Archive Log` / `Restore Log` | Hidden | Visible |
| User Management: Delete button on own row | N/A | Disabled with tooltip `"Cannot delete your own account"` |
| Ordinances: Active / Trash tabs, Create, Edit, Soft Delete, Restore, Reports CRUD | Visible | Visible |

---

## 2. Route-by-Route Specifications (All 10 Views + 404)

### View 1: Public Portal Home & Ordinances Directory (`/`, `/ordinances`)
- **Primary User Job**: Find a specific local ordinance or resolution by keyword, number, status, document type, sponsor, or year, then open or download it.
- **Focal Point**: Search input and active ordinance list.
- **Data Sources**: `GET /api/v1/public/ordinances`, `GET /api/v1/public/ordinances/filters`.
- **URL State Sync (`useSearchParams`)**: `search`, `status`, `documentType`, `sponsor`, `year`, `sort`, `page`, `limit` (`12` default).

#### Layout & Responsive Wireframe
```text
Desktop (>= 1280px):
+-----------------------------------------------------------------------+
| Civic Header: [Seal] CARES Public Legislative Portal   [Staff Sign In]|
+-----------------------------------------------------------------------+
| Compact Institutional Masthead (bg-card border-b border-border)       |
|  H1: Public Ordinances & Resolutions Directory                        |
|  Sub: Search active local legislative enactments and official files.  |
|  [ Search by title, ordinance number, sponsor, or keyword... ][Search]|
+-----------------------------------------------------------------------+
| Filter Toolbar (single bar, wraps cleanly):                           |
| [Status v] [Doc Type v] [Sponsor v] [Year v]  |  [Sort: Newest v]     |
| Active filter chips (only when active): [Status: Approved x] [Reset]  |
+-----------------------------------------------------------------------+
| Results count ("Showing 1-12 of 148 active records") | [Grid | List]  |
+-----------------------------------------------------------------------+
| +-------------------+ +-------------------+ +-------------------+     |
| | [ORD-2025-014]    | | [ORD-2025-013]    | | [RES-2025-008]    |     |
| | [Ordinance][Appr] | | [Ordinance][Amen] | | [Resolution][Appr]|     |
| | Title (2 lines)   | | Title (2 lines)   | | Title (2 lines)   |     |
| | Sponsor | Issued  | | Sponsor | Issued  | | Sponsor | Issued  |     |
| | 42 dl | 2 reports | | 19 dl | 0 reports | | 7 dl  | 1 report  |     |
| | [View Details] [v]| | [View Details] [v]| | [View Details] [v]|     |
| +-------------------+ +-------------------+ +-------------------+     |
+-----------------------------------------------------------------------+
| PaginationBar: Page 1 of 13    [< Prev] [1] [2] [3] ... [13] [Next >] |
+-----------------------------------------------------------------------+
```
- **Mobile (`375px`)**:
  - Compact masthead (`py-5`), search input full width (`min-h-[44px]`).
  - Filter controls collapse behind a `"Filters (N)"` button opening a bottom/right `Sheet` so citizens see ordinances immediately above the fold without scrolling past 5 stacked selects; Sort dropdown stays directly accessible next to `"Filters"`.
  - Cards stack in 1 column (`grid-cols-1 gap-4`); View Toggle hidden on `< 640px` (always clean single-column cards).
- **Tablet (`768px`)**:
  - Filter dropdowns flow in a 2x2 grid (`sm:grid-cols-2 lg:flex`); Ordinance cards render in 2 columns (`md:grid-cols-2 xl:grid-cols-3`).
- **Card Content & Nullable Fallbacks**:
  - `number`: Monospace pill (`font-mono`), fallback `"Unnumbered"`.
  - `title`: `text-h3 line-clamp-2`, fallback `"Untitled Ordinance"`.
  - `documentType`: `DocumentTypeBadge` (omitted if `null`).
  - `status`: `StatusBadge` (fallback `"Unspecified"` in neutral style).
  - `sponsor`: `User` icon + text (fallback `"Sponsor not listed"`).
  - `dateIssued`: `Calendar` icon + raw/formatted date string (fallback `"Date not specified"`).
  - Footer metadata: `downloadCount` (`tabular-nums`, e.g., `"42 downloads"`), `reportsCount` (`"2 reports"`), primary `"View Details"` link (`/ordinances/:id`), and direct download icon button (`aria-label="Download primary file for ORD-2025-014"`) rendered only when `hasFile === true`.

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Masthead remains interactive; filter selects show subtle loading indicator; 6 skeleton cards (`OrdinanceCardSkeleton`) matching exact card height and padding (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`). Announces `"Loading ordinances directory"` via `aria-live="polite"`. |
| **`empty`** | **With active filters/search**: `EmptyState` (`FileSearch` icon) titled `"No ordinances match your filters"`, listing active filter summary, with primary CTA `"Reset All Filters"`. **Unfiltered (0 records in DB)**: `EmptyState` (`Landmark` icon) titled `"No published ordinances available"`, explanation `"Published legislative records will appear here once added by municipal staff."` |
| **`error`** | Inline `ErrorAlert` above results area preserving current search/filter inputs, explaining `"Unable to load public ordinances right now. Please try again."` with primary `"Retry"` button calling `refetch()`. |
| **`success`** | Result count summary + Grid/List views + `PaginationBar`. |

---

### View 2: Public Ordinance Detail & Document Preview/Download (`/ordinances/:id`)
- **Primary User Job**: Read complete ordinance details, inspect official dates/sponsor/status, preview or download the primary PDF/Word document, follow related ordinances, and download supporting documentation reports.
- **Focal Point**: Legislative title, primary document actions, and full `details` text.
- **Data Sources**: `GET /api/v1/public/ordinances/:id`, `GET /api/v1/public/ordinances/:id/download` (`?inline=1` for modal PDF preview; default attachment increments `downloadCount`), `GET /api/v1/public/documentation-reports/:id/download`.

#### Layout & Responsive Wireframe
```text
Desktop (>= 1024px):
+-----------------------------------------------------------------------+
| Breadcrumb: Ordinances Directory / ORD-2025-014                       |
+-----------------------------------------------------------------------+
| Header Block:                                                         |
|  [ORD-2025-014]  [Ordinance]  [Approved]                              |
|  H1: Municipal Waste Segregation Ordinance                            |
+-----------------------------------------------------------------------+
| Left Main Column (minmax(0, 1fr))     | Right Sticky Rail (340px)     |
|                                       |                               |
| [Card: Legislative Details]           | [Card: Official Document]     |
|  Full `details` text (max-w-72ch,     |  Filename: ord-2025-014.pdf   |
|  whitespace-pre-line)                 |  [ Download Document (Primary)|
|                                       |  [ Preview PDF (Outline) ]*   |
| [Card: Related Ordinances]            |  Downloads: 42 (tabular-nums) |
|  Clickable chips for resolved links   |                               |
|  + raw `relatedOrdinances` text       | [Card: Legislative Metadata]  |
|                                       |  Sponsor: Hon. Maria Santos   |
| [Card: Supporting Documentation (2)]  |  Date Issued: 2025-03-14      |
|  Row 1: Committee Hearing Minutes     |  Effectivity: 2025-04-01      |
|    hearing-minutes.pdf [Preview][Dl]  |  Document Type: Ordinance     |
|  Row 2: Environmental Impact Study    |  Record Status: Approved      |
|    impact-study.docx   [Download]     |                               |
+-----------------------------------------------------------------------+
* Preview button shown only when file is PDF/image (inline-safe).
```
- **Mobile (`375px`) & Tablet (`768px`)**:
  - Single column stack; **Official Document action card moves directly under the Header Block** (above long `details` text) so mobile citizens can download immediately without scrolling past multi-page text.
  - Download & Preview buttons are full-width `min-h-[44px]`.
  - Supporting Documentation items stack label + filename above full-width/side-by-side action buttons (`gap-2`).
- **Live Download Count Update**: Clicking `"Download Document"` triggers file download and invalidates `queryKeys.publicOrdinances.detail(id)` after a brief tick so `downloadCount` reflects the incremented server value cleanly.
- **Related Ordinances Safety**: Renders `resolvedRelatedOrdinances` as `<Link to="/ordinances/:id">` chips (docket number + title) and displays raw `relatedOrdinances` string safely as plain React text (never `dangerouslySetInnerHTML`).

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Structured detail skeleton: breadcrumb bar, badge row + 2-line title skeleton, 2-column grid with prose skeleton bars on left and metadata/button card skeleton on right. |
| **`empty`** | Optional sections handle missing fields gracefully: `details == null` shows muted notice `"No summary or legislative details recorded for this ordinance."`; `hasFile === false` shows `"No primary document file is attached to this record."` (disabling download/preview); empty `documentationReports` shows `"No supporting documentation reports are attached to this ordinance."`; empty `relatedOrdinances` omits the section or shows `"No related ordinances referenced."` |
| **`error`** | **HTTP 404 (missing or soft-deleted)**: Dedicated `EmptyState` card (`FileX2` icon) titled `"Ordinance not found"`, body `"This legislative record does not exist or is no longer publicly available."`, primary CTA `"Back to Ordinances Directory"` (`/`). **HTTP 400 / 5xx / Network**: `ErrorAlert` with `"Retry"` and `"Back to Directory"`. Download 404 (missing physical file) displays non-technical toast `"The attached document file is currently unavailable."` |
| **`success`** | Full 2-column detail workspace with working `PdfPreviewModal` (`?inline=1`) and attachment downloads. |

---

### View 3: Backoffice Login (`/login`)
- **Primary User Job**: Authenticate municipal staff or administrators securely into the CARES Backoffice Console.
- **Focal Point**: Username + password login card.
- **Data Sources**: `POST /api/v1/auth/login`.

#### Layout & Responsive Wireframe
- Centered single card (`max-w-[420px]`) inside `AuthLayout`:
  - Top: CARES seal (`40px`) + `H1`: `"Sign in to CARES Console"` + concise subtitle `"Authorized legislative staff and administrators only."`
  - Form (`React Hook Form` + `loginRequestSchema` from `@repo/shared`):
    - `Username` (`Input`, `autoComplete="username"`, `autoFocus`, placeholder `"Enter your username"`).
    - `Password` (`Input` with accessible show/hide toggle button `Eye`/`EyeOff`, `aria-label="Show password"`, `autoComplete="current-password"`, placeholder `"Enter your password"`).
    - Full-width primary button (`min-h-[44px]`): `"Sign In"`.
  - Footer note inside card: `"Forgot your password? Contact your system administrator for a password reset."` (honest guidance matching FR-11 admin reset workflow; no fake self-reset link!).

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Submit button displays inline spinner + `"Signing in..."`, disabled; inputs read-only during request. |
| **`empty`** | Clean untouched form with empty inputs and cursor focus in `username`. |
| **`error`** | Inline `role="alert"` destructive banner directly above form fields for `401` (`"Invalid username or password."`), `403` (`"Account role is not configured. Contact an administrator."`), or `429` (`"Too many sign-in attempts. Please wait before trying again."`); plus field-level Zod validation messages below inputs. |
| **`success`** | Zustand `authStore` populated with `AuthUser`, toast `"Signed in as <firstName>"`, immediate redirect to `?redirect=` target (validated as internal `/admin/*` path) or `/admin/dashboard`. |

---

### View 4: Backoffice Dashboard & Executive Analytics (`/admin/dashboard`)
- **Primary User Job**: Monitor legislative archive health, citizen engagement trends, top downloaded ordinances, and recent staff mutations across a selectable timeframe.
- **Focal Point**: KPI summary band + time-bounded visitor traffic & legislative composition charts.
- **Data Sources**: `GET /api/v1/analytics/dashboard?range=7d|30d|90d|12m|all`.

#### Layout & Responsive Wireframe
```text
+-----------------------------------------------------------------------+
| Page Header: H1 "Legislative Overview"                                |
|  Right: Date Range Segmented Control [7d] [30d] [90d] [12m] [All]     |
|         Quick CTA: [+ New Ordinance]                                  |
+-----------------------------------------------------------------------+
| KPI Metric Row (grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4):     |
| [Active Ordinances] [Total Downloads] [Portal Visits (Period)] [Docs] |
| Secondary Compact Stat Strip (grid-cols-1 sm:grid-cols-3 gap-4):      |
| [Total All-Time Visits] [Active Sponsors] [In Trash (Soft-Deleted)]   |
+-----------------------------------------------------------------------+
| Analytics Row 1 (grid-cols-1 xl:grid-cols-12 gap-6):                  |
| [xl:col-span-7: Card "Portal Visits Over Selected Period" Line/Area]  |
| [xl:col-span-5: Card "Active Ordinances by Status" Horizontal Bars]   |
+-----------------------------------------------------------------------+
| Analytics Row 2 (grid-cols-1 xl:grid-cols-12 gap-6):                  |
| [xl:col-span-5: Card "Ordinances by Document Type" Bar Breakdown]     |
| [xl:col-span-7: Card "Top 5 Most Downloaded Ordinances" Compact Table]|
+-----------------------------------------------------------------------+
| Activity Panel (Full width):                                          |
| [Card: "Recent Audit Activity" (latest 10 logs) + "View All Logs ->"] |
+-----------------------------------------------------------------------+
```
- **Chart Clarity Rules**:
  - Every chart answers a specific question in its title (e.g., `"Public Portal Visits (Last 30 Days)"`, `"Active Ordinances by Lifecycle Status"`, `"Active Ordinances by Document Type"`).
  - Zero fabricated comparison deltas (`"+12%"`) since the backend returns exact counts/series, not synthetic percentages.
  - All counts use `tabular-nums`.
  - Top 5 Downloaded Ordinances rows link directly to `/admin/ordinances/:id`.
  - Recent Audit Activity rows show actor name (`actorName` / `actorUsername`), action description, linked ordinance docket badge (if `ordinanceId`), and relative/exact timestamp.
- **Responsive Reflow**:
  - `375px`: Header stacks date range selector below title; KPI cards 1 column; charts 1 column (`h-[240px]`); Top 5 table wraps in horizontal scroll container.
  - `768px`: KPI cards 2 columns; charts stack cleanly full width (`h-[280px]`).
  - `1280px+`: 4 primary KPIs + 3 secondary stat strip + 7/5 and 5/7 asymmetric chart rows (`RHYTHM 2`).

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | 4 primary + 3 secondary `KpiMetricCard` skeletons, 3 chart rectangle skeletons with axis placeholder bars, and 5-row activity list skeleton. |
| **`empty`** | If `visitorTrend` has zero points: chart panel renders clean zero-state `"No public portal visits recorded in this period."` If `topDownloadedOrdinances` is empty: `"No ordinance downloads recorded yet."` If `recentActivity` is empty: `"No audit activity recorded yet."` KPI cards display `0` honestly. |
| **`error`** | Non-crashing inline `ErrorAlert` inside the dashboard workspace (`"Unable to load analytics data."` + `"Retry"` button) while keeping sidebar/navigation and `"+ New Ordinance"` CTA operational. |
| **`success`** | Populated KPIs, interactive tooltips on charts, clickable top ordinances and recent audit trail links. Switching date range (`7d`/`30d`/`90d`/`12m`/`all`) smoothly updates period visits & trend chart (keeping previous data visible via `placeholderData: keepPreviousData` with subtle header updating indicator). |

---

### View 5: Ordinances Management + Trash Tab (`/admin/ordinances`)
- **Primary User Job**: Search, filter, inspect, create, edit, soft-delete, or restore legislative ordinances.
- **Focal Point**: Active/Trash tabbed ordinance table with direct management actions.
- **Data Sources**: `GET /api/v1/ordinances?deleted=false|true`, `GET /api/v1/public/ordinances/filters` (or backoffice facets), `DELETE /api/v1/ordinances/:id`, `POST /api/v1/ordinances/:id/restore`.
- **URL State Sync**: `tab` (`active` | `trash`), `search`, `status`, `documentType`, `sponsor`, `sort`, `page`, `limit` (`10` default).

#### Layout & Responsive Wireframe
- **Page Header**:
  - Left: `H1` `"Ordinances"` + subtitle `"Manage published ordinances, supporting reports, and archived trash records."`
  - Right: Primary CTA `"+ New Ordinance"` (`/admin/ordinances/new`, `Plus` icon).
- **Tab Bar (`Tabs`)**:
  - `Active Ordinances` (`deleted=false`) with live count badge.
  - `Trash / Archived` (`deleted=true`) with live count badge and subtle trash icon.
- **Filter Toolbar**:
  - Search input (`"Search by docket number, title, or sponsor..."`), Status select, Document Type select, Sort select, and `"Reset"` button when filters are active.
- **Data Table Columns (Decision-First Order)**:
  1. `Number` (`font-mono font-medium`, e.g., `ORD-2025-014`)
  2. `Title & Sponsor` (2-line title link to `/admin/ordinances/:id`, subtitle with sponsor name)
  3. `Type` (`DocumentTypeBadge`)
  4. `Status` (`StatusBadge` + `"In Trash"` destructive badge when on Trash tab)
  5. `Date Issued` (`font-mono text-caption`)
  6. `Files` (Primary file indicator icon + report count pill, e.g., `PDF + 2 reports` or `No file`)
  7. `Downloads` (`tabular-nums`, right-aligned)
  8. `Actions` (Sticky right or crisp action cluster):
     - **Active Tab**: `Edit / Manage` (`/admin/ordinances/:id`), `Preview File` (if `hasFile`), `Move to Trash` (destructive ghost/dropdown action -> opens `ConfirmDialog`).
     - **Trash Tab**: `Inspect` (`/admin/ordinances/:id`), `Restore` (primary-subtle action -> opens `ConfirmDialog` confirming restoration to Public Portal).
- **Responsive Reflow**:
  - `375px`: Table switches to compact stacked management cards (or horizontal scroll table with sticky first column + card summary) so every row's Edit and Soft-Delete/Restore actions meet `44px` tap targets without horizontal overflow.
  - `768px`: Horizontal-scroll `DataTable` inside `overflow-x-auto` card container.
  - `1280px+`: Full-width table with zero horizontal scroll.

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Sticky table header + 10 `TableRowSkeleton` rows; filter inputs disabled briefly only on initial cold load. Row mutation buttons show inline spinner during Soft Delete / Restore. |
| **`empty`** | **Active tab (unfiltered)**: `EmptyState` (`FileText` icon) `"No ordinances recorded yet"` + primary CTA `"Create First Ordinance"`. **Active tab (filtered)**: `"No active ordinances match your search"` + `"Clear Filters"`. **Trash tab**: `EmptyState` (`Trash2` icon) `"Trash is empty"` + `"Soft-deleted ordinances will appear here and can be restored at any time."` |
| **`error`** | Dismissible `ErrorAlert` above table with `"Retry"` button; failed soft-delete/restore mutation surfaces descriptive error toast without clearing filters. |
| **`success`** | Paginated Active/Trash tables with instant cache invalidation on Soft Delete / Restore (`toast.success("Ordinance moved to Trash")` / `toast.success("Ordinance restored to Public Portal")`). |

---

### View 6: Ordinance Create / Edit & Documentation Reports Manager (`/admin/ordinances/new`, `/admin/ordinances/:id`, `/admin/ordinances/:id/edit`)
- **Primary User Job**: Author a new ordinance or update an existing ordinance's metadata, primary document file, and attached supporting documentation reports.
- **Route Handling**:
  - `/admin/ordinances/new`: Focused single-workspace **Create Ordinance Form** (once created, redirects to `/admin/ordinances/:id` with success toast so staff can immediately attach supporting documentation reports).
  - `/admin/ordinances/:id` and `/admin/ordinances/:id/edit`: Unified **Ordinance Record & Documentation Reports Workspace** (keeps `/admin/ordinances/:id/edit` as a direct route alias/focus state on the form so both route patterns work seamlessly).
- **Data Sources**: `GET /api/v1/ordinances/:id`, `POST /api/v1/ordinances`, `PATCH /api/v1/ordinances/:id`, `GET /api/v1/ordinances/:id/file`, `GET /api/v1/sponsors?active=true`, `GET/POST /api/v1/ordinances/:ordinanceId/documentation-reports`, `PATCH/DELETE/GET /api/v1/documentation-reports/:id`.

#### Layout & Responsive Wireframe
```text
+-----------------------------------------------------------------------+
| Breadcrumb: Ordinances / ORD-2025-014 (or "New Ordinance")            |
| Header: H1 "Edit Ordinance ORD-2025-014" [StatusBadge] [In Trash*]    |
|  Right: [View on Public Portal*] [Move to Trash / Restore]            |
+-----------------------------------------------------------------------+
| * Banner if soft-deleted: Warning strip "This ordinance is in Trash   |
|   and hidden from the Public Portal." + [Restore Ordinance] button.   |
+-----------------------------------------------------------------------+
| Two-Zone Workspace (Desktop lg:grid-cols-[minmax(0,1fr)_360px] gap-6):|
|                                                                       |
| Left Primary Column:                  | Right Column:                 |
| [Card: Legislative Metadata Form]     | [Card: Primary Document File] |
|  Row 1: Docket Number* | Doc Type*    |  Current file chip (if edit): |
|  Row 2: Title* (full width)           |   ord-2025-014.pdf            |
|  Row 3: Status* | Sponsor (Combobox)  |   [Preview] [Download] [Rm]   |
|  Row 4: Date Issued | Date Effectivity|  FileDropzone (.pdf/.doc/.docx|
|  Row 5: Related Ordinances (textarea) |   max 25 MB)                  |
|  Row 6: Details / Full Text (textarea)|                               |
|  Footer: [Cancel] [Save Ordinance]    | [Card: Record Summary*]       |
|                                       |  Downloads: 42 (read-only)    |
| [Card: Supporting Documentation (Edit |  Reports Attached: 2          |
|  mode only)]                          |                               |
|  Header: "Documentation Reports (2)"  |                               |
|          [+ Upload Report]            |                               |
|  List of reports:                     |                               |
|   - Committee Hearing Minutes (.pdf)  |                               |
|     [Preview] [Download] [Edit] [Del] |                               |
+-----------------------------------------------------------------------+
```
- **Legacy Production Field Handling**:
  - `sponsor`: Searchable combobox populated from active `sponsor` records (`GET /api/v1/sponsors?active=true&limit=100`), while explicitly allowing free-text entry or preserving legacy `ordinances.sponsor` values that are no longer in the active sponsor table.
  - `dateIssued` / `dateEffectivity`: Native date input helper writing `YYYY-MM-DD` for new entries, while displaying and allowing editing of legacy non-ISO string dates (e.g., `"May 12, 2023"`) without clearing or crashing the field (toggleable text/date input or text input with calendar picker helper).
  - `status` & `documentType`: Combobox/select pre-populated with standard values (`Approved`, `Enacted`, `Amended`, `Pending`, `Repealed`; `Ordinance`, `Resolution`, `Executive Order`) plus existing legacy value support.
- **Documentation Reports Sub-Workflow (Edit Mode)**:
  - `"+ Upload Report"` opens a `Dialog` containing `relatedDocuments` input (required, 1 to 500 chars) + `FileDropzone` (PDF, DOC, DOCX, XLS, XLSX, PNG, JPG/JPEG, max 25 MB).
  - `Edit` opens the same `Dialog` pre-filled with `relatedDocuments` and optional replacement file.
  - `Delete` opens `ConfirmDialog` explaining the report will be permanently removed and logged in the audit trail.
  - Backoffice preview/download calls `GET /api/v1/ordinances/:id/file` and `GET /api/v1/documentation-reports/:id/file` (never inflating public `downloadCount`).

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Edit route renders structured 2-column form skeleton + reports card skeleton while fetching ordinance & active sponsors. Submit buttons show spinner (`"Saving..."` / `"Uploading..."`) and disable duplicate clicks. |
| **`empty`** | Create route shows clean empty form with clear helper placeholders (never fake data). Reports card on Edit route with 0 reports renders `EmptyState` (`Paperclip` icon) `"No documentation reports attached yet"` + `"Upload Report"` CTA. |
| **`error`** | Inline field-level Zod errors under each invalid control (`aria-invalid="true"`, `aria-describedby`); top form `ErrorAlert` for `400`/`413`/`415`/network errors (e.g., `"File content does not match its declared file type"` or `"File exceeds 25 MB limit"`) while preserving all unsaved user inputs. `404` on `/admin/ordinances/:id` renders Not Found card with `"Back to Ordinances"`. |
| **`success`** | Toast confirmation (`"Ordinance created"` / `"Ordinance updated"` / `"Documentation report uploaded"`), live refreshed file/reports list, and dirty-form indicator reset. |

---

### View 7: Sponsors Directory (`/admin/sponsors`)
- **Primary User Job**: Maintain the official roster of legislative sponsors and control which sponsors appear as active options in the Ordinance form.
- **Focal Point**: Searchable sponsors table with instant Active/Inactive status toggle.
- **Data Sources**: `GET /api/v1/sponsors`, `POST /api/v1/sponsors`, `PATCH /api/v1/sponsors/:sponsorId`, `PATCH /api/v1/sponsors/:sponsorId/status`, `DELETE /api/v1/sponsors/:sponsorId` (Admin only).

#### Layout & Responsive Wireframe
- **Page Header**: `H1` `"Sponsors Directory"` + primary CTA `"+ Add Sponsor"` (opens `Dialog`).
- **Filter Toolbar**: Search input (`"Search sponsor name or title..."`) + Segmented status filter (`All` | `Active` | `Inactive`).
- **Table Columns**:
  1. `Sponsor Name` (`sponsorName`, `font-medium text-foreground`)
  2. `Official Title / Position` (`title`, fallback `"Not specified"`)
  3. `Status` (`StatusBadge`: `Active` green / `Inactive` neutral)
  4. `Active Toggle` (Accessible switch/toggle button calling `PATCH /api/v1/sponsors/:sponsorId/status`, `aria-label="Toggle active status for <sponsorName>"`, per-row pending spinner)
  5. `Actions`:
     - `Edit` (opens Add/Edit Sponsor `Dialog` for both `staff` and `admin`)
     - `Delete` (**Admin ONLY**, hidden for `staff`; opens `ConfirmDialog` stating `"Existing ordinances referencing this sponsor name will not be affected."`)
- **Add / Edit Sponsor Dialog**:
  - `sponsorName` (required, max 255, placeholder `"e.g., Hon. Council Member Name"`).
  - `title` (optional, max 255, placeholder `"e.g., Committee Chair on Environment"`).
  - `isActive` (checkbox/switch, defaults to `true` on create).
- **Responsive Reflow**: Mobile stacks each sponsor into a clean card with name, title, status badge, active switch, and Edit (+ Admin Delete) buttons (`>= 44px` tap targets).

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | 8-row `TableRowSkeleton`; per-row toggle switch displays disabled spinner while status patch is in flight. |
| **`empty`** | Unfiltered: `EmptyState` (`UsersRound` icon) `"No sponsors registered yet"` + `"Add Sponsor"` CTA. Filtered: `"No sponsors match your filter"` + `"Clear Filters"`. |
| **`error`** | Inline `ErrorAlert` with `"Retry"` for list failures; `409 Conflict` duplicate sponsor name renders directly as an inline field error on `sponsorName` inside the Dialog. |
| **`success`** | Paginated sponsors directory with immediate toggle feedback and toast notifications. |

---

### View 8: Audit Trail / Records Logs (`/admin/audit-logs`)
- **Primary User Job**: Inspect chronological accountability records for every ordinance, documentation report, and user mutation; filter by actor, ordinance, keyword, or date range; and export sanitized CSV reports (plus Admin-only soft-archiving).
- **Focal Point**: Chronological audit log table with high-clarity filter bar and CSV export.
- **Data Sources**: `GET /api/v1/audit-logs`, `GET /api/v1/audit-logs/export`, `PATCH /api/v1/audit-logs/:id/archive` (Admin), `PATCH /api/v1/audit-logs/:id/restore` (Admin).

#### Layout & Responsive Wireframe
- **Page Header**:
  - Left: `H1` `"Audit Trail"` + subtitle `"Append-only activity log of legislative and administrative changes."`
  - Right: Outline CTA `"Export CSV"` (`Download` icon, triggers filtered `GET /api/v1/audit-logs/export` download with loading spinner while streaming).
- **Filter Toolbar**:
  - Search keyword in action (`"Search actions..."`)
  - Date From (`YYYY-MM-DD`) and Date To (`YYYY-MM-DD`)
  - Actor filter (`userId` numeric/select) and Ordinance ID filter (`ordinanceId`)
  - **Admin-Only Control**: `"Include Archived"` toggle switch (completely hidden for `staff`)
  - `"Reset Filters"` button when any filter is active.
- **Table Columns**:
  1. `Timestamp` (`font-mono tabular-nums text-caption`, formatted UTC/local with tooltip; fallback `"Unknown timestamp"` for legacy `NULL`)
  2. `Actor` (Full name + `@username` in `font-mono`, or muted `"System / Deleted User"` when `userId === null`)
  3. `Ordinance` (Clickable `font-mono` docket link to `/admin/ordinances/:ordinanceId` + truncated title, or `"-"` when `ordinanceId === null`)
  4. `Action` (Full human-readable action text, wrapping cleanly without clipping)
  5. `State / Actions` (**Admin-only column**):
     - If active (`deletedAt === null`): `Archive` button -> `ConfirmDialog` (`"Soft-archive this audit entry? Archived logs are hidden from staff and can be restored by an administrator."`).
     - If archived (`deletedAt !== null`): `Archived` neutral badge (with archived date tooltip) + `Restore` button -> restores log cleanly.
- **Responsive Reflow**:
  - `375px`: Filter controls collapse into expandable `"Filters"` panel; rows render as chronological timeline cards showing timestamp, actor, ordinance chip, action description, and Admin archive/restore button.
  - `768px+`: Dense `DataTable` inside `overflow-x-auto` card container.

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | 10-row `TableRowSkeleton`; `"Export CSV"` button displays spinner `"Exporting..."` while generating file. |
| **`empty`** | Filtered: `EmptyState` (`ClipboardList` icon) `"No audit logs match the selected filters"` + `"Reset Filters"`. Unfiltered: `"No audit activity recorded yet"`. |
| **`error`** | Inline `ErrorAlert` with `"Retry"`; export failure triggers descriptive destructive toast. |
| **`success`** | Paginated reverse-chronological log table (`NULL` timestamps sorted last), working CSV download, and Admin archive/restore controls. |

---

### View 9: User Management (`/admin/users` - Admin Only)
- **Primary User Job**: Provision, update, assign canonical roles (`admin` / `staff`), reset passwords, and safely remove staff accounts while preserving historical audit logs.
- **Access Control**: Wrapped in `RequireRole(["admin"])`; Staff users never see this route in the sidebar and attempting direct navigation redirects cleanly to `/admin/dashboard` with an informational toast.
- **Data Sources**: `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/:id`, `POST /api/v1/users/:id/reset-password`, `DELETE /api/v1/users/:id`.

#### Layout & Responsive Wireframe
- **Page Header**: `H1` `"User Management"` + primary CTA `"+ Add User"` (opens Create User `Dialog`).
- **Filter Toolbar**: Search input (`"Search name, username, office, or email..."`) + Role segmented filter (`All` | `Admin` | `Staff`).
- **Table Columns**:
  1. `User` (`Avatar` photo/initials + full name + `@username` in `font-mono` + `"You"` badge on current user's row)
  2. `Role` (`RoleBadge`: `Admin` Civic Navy subtle badge with `Shield` icon; `Staff` neutral badge with `User` icon)
  3. `Office` (`office`)
  4. `Email` (`email`)
  5. `Actions`: `Edit` (opens Edit User `Dialog`), `Reset Password` (opens dedicated Reset Password `Dialog`), `Delete` (disabled on own account with tooltip `"Cannot delete your own account"`; otherwise opens safeguarded `ConfirmDialog` explaining historical `records_logs` will be preserved with detached user reference).
- **Dialogs**:
  - **Create / Edit User Dialog**: `username` (`a-zA-Z0-9._-`), `role` (`admin` | `staff`), `firstName`, `middleName` (optional), `lastName`, `office`, `email`, optional `avatar` (`FileDropzone`, PNG/JPG/WebP max 5 MB), plus `password` (Create only, showing explicit password policy checklist: min 8 chars, at least 1 letter and 1 number).
  - **Reset Password Dialog**: Displays target username, `newPassword` input + confirmation field + policy rules.
  - **Delete User ConfirmDialog**: Explicitly notes `"Audit log history created by this user will be preserved."`

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | 8-row `TableRowSkeleton`; dialog submit buttons show inline spinner and disable inputs while mutating. |
| **`empty`** | Filtered: `EmptyState` (`Users` icon) `"No users match your search"` + `"Clear Filters"`. |
| **`error`** | Inline `ErrorAlert` with `"Retry"` for list load errors; `409 Conflict` (duplicate username or last-admin protection) and `400 Bad Request` (self-delete/self-demote guard) display clearly inside the active Dialog without closing it. |
| **`success`** | Paginated user table (never exposing password hashes) with instant reflection of role, avatar, and account changes. |

---

### View 10: My Profile & Password (`/admin/profile`)
- **Primary User Job**: View own account identity, update personal profile details and avatar, and rotate own password securely.
- **Data Sources**: `GET /api/v1/auth/me`, `PATCH /api/v1/auth/profile`, `POST /api/v1/auth/profile/avatar`, `POST /api/v1/auth/change-password`.

#### Layout & Responsive Wireframe
- Container: `max-w-4xl space-y-6`.
- **Page Header**: `H1` `"My Profile"` + subtitle `"Manage your account details, profile photo, and sign-in password."`
- **Card 1: Account Identity & Avatar**:
  - Left: `72px` circular `Avatar` (`avatarUrl` or high-contrast initials) + `"Upload Photo"` button (`FileDropzone` / file picker trigger, PNG/JPG/WebP max 5 MB) with instant preview & upload progress.
  - Right: Read-only identity summary (`@username` in `font-mono` + `RoleBadge` + subtle helper `"Username and role are managed by an administrator."`).
- **Card 2: Personal Information Form (`PATCH /api/v1/auth/profile`)**:
  - 2-column grid (`grid-cols-1 sm:grid-cols-2 gap-4`): `First Name*`, `Middle Name (optional)`, `Last Name*`, `Office / Department*`, `Email Address*` (spans full width on `sm:col-span-2`).
  - Footer: `"Save Changes"` primary button (enabled only when form is dirty).
- **Card 3: Change Password Form (`POST /api/v1/auth/change-password`)**:
  - `Current Password*` (with show/hide toggle), `New Password*`, `Confirm New Password*` (client-side match validation).
  - Inline policy hint: `"Minimum 8 characters, including at least one letter and one number."`
  - Footer: `"Update Password"` button.

#### Mandatory 4-State Design
| State | Presentation |
| --- | --- |
| **`loading`** | Skeleton cards matching avatar header + 2 form blocks while hydrating `/auth/me`; individual Save/Upload/Update buttons show spinner independently during submission. |
| **`empty`** | Missing `user_image` renders crisp Civic Navy initials `Avatar`; empty `middleName` displays an empty input with `"Optional"` placeholder. |
| **`error`** | Inline field errors (incorrect `currentPassword`, password mismatch, invalid avatar format/size > 5 MB) and retryable top `ErrorAlert` if `/auth/me` fails. |
| **`success`** | Success toast confirmation; Zustand `authStore` updates immediately so sidebar/header name and avatar refresh without reload; Change Password form clears all fields upon success. |

---

### View 11: 404 Not Found Fallback (`*`)
- Context-aware shell (`BackofficeLayout` if path starts with `/admin` and user is authenticated, else `PublicLayout`).
- Centered `EmptyState` card (`Compass` or `FileQuestion` icon, `max-w-md mx-auto my-16`):
  - `H1`: `"Page not found"`
  - Body: `"The page you requested does not exist or may have moved."`
  - Action: `"Return to Ordinances Directory"` (`/`) or `"Return to Dashboard"` (`/admin/dashboard`).
