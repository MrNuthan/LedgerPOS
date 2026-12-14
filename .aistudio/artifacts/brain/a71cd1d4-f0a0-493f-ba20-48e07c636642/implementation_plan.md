# LedgerPOS — Enterprise Hospitality Billing & F&B Intelligence Redesign

Transform LedgerPOS into a compact, commercial-grade hotel billing and F&B operations platform uniting an Executive Business Intelligence portal for owners with a high-velocity Table & Counter POS portal for staff. The redesign introduces the **Midnight Financial** dark theme and **Porcelain Professional** light theme (with automatic System preference detection), bespoke interactive financial charts, React Bits motion primitives, and sortable, filterable, paginated data tables while preserving 100% of existing calculations, PIN authentication, KOT workflows, and browser-local storage.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The architectural and visual direction below incorporates all preferences confirmed during clarification. Please review and approve to begin implementation, or request any revisions before code changes start.

- **Default Theme Mode (Confirmed)**: Defaults to **Match system theme automatically** on first visit, with an inline three-state theme selector (**System / Light / Dark**) in the top bar that persists cleanly without reload flicker.
- **Business Owner Home Screen (Confirmed)**: Upgraded into a full **Executive BI Dashboard** featuring a compact KPI performance strip, interactive revenue/expense area trend chart, meal & payment breakdown donut chart, expense category bars, tomorrow’s forecast snapshot, recent activity ledger, and quick module actions—all driven strictly by real app data.
- **React Bits Motion Intensity (Confirmed)**: **Balanced executive polish**—subtle blur/split reveals on page headings, cursor-tracked spotlight & gentle 3D tilt on selected hero/KPI cards, restrained magnetic pull on key CTAs, and an ultra-lightweight CSS aurora wash on authentication and executive hero bands, with automatic static fallbacks for mobile and `prefers-reduced-motion`.
- **Data Table Architecture (Confirmed)**: **Compact rows with sorting, filters, and pagination** rolled out consistently across Bills, Expenses, Reports, Staff, and Suppliers tables, with clear status indicators (`Paid`, `Unpaid`, `Split`, `Present`, `Half day`, `Absent`, `Good price`, `Overpaid`).

---

## 1. Overview & Core Concept

- **What It Does**: LedgerPOS manages daily hospitality food & beverage operations across two role-isolated workspaces protected by 4–6 digit PINs:
  - **Business Owner Portal** (`Home`, `Bills`, `Overview`, `Expenses`, `Staff`, `Suppliers`, `Reports`, `Forecast`, `Settings`): Financial intelligence, month-to-date P&L, meal margin analysis, supplier rate auditing, payroll tracking, 7-day demand/prep forecasting, and business configuration.
  - **Billing Staff POS Portal** (`Home`, `Billing`, `Dashboard`, `Expenses`, `Staff`, `Suppliers`, `Add details`): Rapid table and counter order entry, Kitchen Order Ticket (KOT) generation and cancellation tracking, GST billing with single or split settlement, daily collection reconciliation, multi-row purchase entry with live quote alerts, daily attendance marking, and supplier price updates.
- **Target Audience**: Independent hoteliers, restaurant owners, F&B managers, cashiers, and floor billing staff working across desktop terminals, tablets, and mobile devices during extended shifts.
- **Key Value**: Compresses visual bloat into high-density, effortless-to-scan enterprise screens so owners spot margin leaks and revenue trends in seconds while billing staff complete table-to-KOT-to-settlement cycles with minimal taps and zero visual fatigue.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Zero-State & Portal Entry**: First-time setup captures distinct Owner and Staff PINs (4–6 digits) against a subtle Midnight/Porcelain aurora backdrop. Returning users choose Business Owner or Billing Staff POS, authenticate via PIN, and land directly in their portal. Switching portals from the top bar lets Owners jump directly to Staff POS and prompts Staff for the Owner PIN inline before elevating access.
2. **Owner Executive BI Workflow**: Opens on the Executive Home Dashboard displaying real-time Today’s Sales, Monthly Revenue, Total Expenses, Net Profit, and Outstanding Unpaid Bills alongside interactive Revenue Trend (area/line), Sales Mix (donut), Expense Breakdown (bar), Tomorrow’s Forecast, and Recent Bills. Drilling into `Overview`, `Reports`, `Forecast`, `Bills`, `Expenses`, `Staff`, `Suppliers`, or `Settings` preserves full analytical depth with compact sortable tables and date-range controls.
3. **Staff Fast-POS Workflow**: Opens on an action-first Staff Home hub highlighting **Billing** as the primary focal anchor alongside **Dashboard** (today’s collections & unpaid count) and compact shortcuts to **Expense entry**, **Staff entry**, **Suppliers**, and **Add details**. Inside **Billing**, staff select any table/room, filter or Enter-search the menu to add dishes, adjust quantities/discounts, send a printable KOT (tracking new vs. cancelled items), save the GST bill, and settle immediately via Cash (with live change calculator), UPI, Card, Room charge, or Split payment (with one-tap remaining balance auto-fill).

### Visual Identity & Theme

- **Aesthetic Direction**: Modern financial-grade hospitality SaaS—crisp architectural lines, tight information hierarchy, hairline single-elevation borders, subtle ambient luminance, and tactile micro-interactions without decorative clutter.
- **Dual Color System (Token-Driven via CSS Variables & Tailwind v4 `@custom-variant dark`)**:
  - **Dark Mode — Midnight Financial**:
    - `--bg-primary`: `#0B1020`, `--bg-secondary`: `#10182A`, `--bg-sidebar`: `#0D1424`
    - `--bg-card`: `#121C30`, `--bg-elevated`: `#1B263B`, `--border`: `#26334A`
    - `--accent-primary`: `#3867F5`, `--accent-secondary`: `#35D6B0`
    - `--text-primary`: `#F1F5FC`, `--text-secondary`: `#A0AEC2`, `--text-muted`: `#73829A`
    - Semantic states: Success `#35D6B0`, Warning `#F5B84B`, Danger `#F16F79`, Info `#63A5FF`
  - **Light Mode — Porcelain Professional**:
    - `--bg-primary`: `#F4F7FC`, `--bg-secondary`: `#EDF2F8`, `--bg-sidebar`: `#FFFFFF`
    - `--bg-card`: `#FFFFFF`, `--bg-elevated`: `#FFFFFF`, `--border`: `#E2E8F0`
    - `--accent-primary`: `#2457E8`, `--accent-secondary`: `#0D9B78`
    - `--text-primary`: `#17243A`, `--text-secondary`: `#65738A`, `--text-muted`: `#8995A7`
    - Semantic states: Success `#0D9B78`, Warning `#D99720`, Danger `#DC5364`, Info `#3478E5`
  - **Flash-Free Persistence**: Inline startup script resolves stored preference (`system`, `light`, or `dark`) before first paint and listens to OS `prefers-color-scheme` changes dynamically when set to `system`.
- **Typography & Compact Scale**:
  - *Display & Headings*: `Plus Jakarta Sans` (Page headings `23px–26px`, card titles `14px–15px`, balanced wrapping).
  - *Body & Navigation*: `DM Sans` (Body `13px–14px`, secondary/meta `12px–13px`, sidebar links `13px`).
  - *Financial Figures & Tables*: `JetBrains Mono` with strict `tabular-nums` (`23px–28px` KPI values, vertically aligned currency/dates/totals).
- **Compact Component & Layout Geometry**:
  - *Sidebar*: `228px` expanded / `68px` collapsed on desktop, grouped navigation sections (`Workspace`, `Operations`, `Intelligence`, `Administration`), compact 34px–36px nav rows with animated active rail, hover tooltips when collapsed, hotel brand mark at top, and portal identity footer. Slide-over drawer on mobile.
  - *Top Header*: Compact `56px` bar with contextual breadcrumb (`Hotel Name / Page`), tri-state `System / Light / Dark` theme switcher, and `Switch Portal` dropdown.
  - *Metric Cards*: Compact `112px–138px` height, `16px–18px` padding, `36px` icon container, `12px–14px` radius, hairline borders (`border-[var(--border)]`), zero nested card boxes, and zero thick left accent stripes.
- **Interactive Data Visualisations (Theme-Aware SVG & Motion)**:
  - **Revenue & Expense Trend Area/Line Chart**: Smooth curved dual-series area/line chart with interactive crosshair hover tooltip showing exact date, sales, expenses, and net profit.
  - **Sales & Collections Breakdown Donut Chart**: Crisp interactive ring chart toggling between Meal share (`Breakfast / Lunch / Dinner`) and Payment Method collections (`Cash / UPI / Card / Room charge / Unpaid`) with hover segment highlight and center summary.
  - **Expense & Margin Bar Charts**: Animated comparative horizontal bars and 14-day stacked/grouped comparison bars with interactive tooltips.

### Interactive Feedback & React Bits Motion

Following React Bits’ copy-paste source-ownership architecture (using existing `motion` + lightweight React/CSS hooks with zero heavy WebGL packages):

- **Typography**: `BlurText` / `SplitText` for smooth page title entrances and `GradientText` accents on key hero headings (with instant render fallback under reduced motion).
- **Cards**: `SpotlightCard` (cursor-following radial illumination) on dashboard metric cards, `TiltedCard` + subtle `GlareHover` on primary portal launch/action tiles (clamped gentle tilt so clicks stay effortless).
- **Controls & Entrances**: `Magnet` (subtle magnetic pull) on high-intent primary CTA buttons, `AnimatedContent` / `FadeContent` for staggered section entrances (150–260ms easing).
- **Atmosphere**: Lightweight CSS-composited `Aurora` soft ambient gradient wash strictly on the Login screen and Executive Dashboard header strip—never obstructing tables or POS buttons.
- **Data Tables & States**: Reusable `DataTable` engine providing column sorting, live search, status/category filter chips, compact 38px–42px rows, page-size & page controls, crisp status indicators, and dedicated empty/loading states.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Lightweight React Bits Primitives vs. Heavy WebGL (`ogl`/`three`)**:
  - *Chosen Approach*: Implement React Bits–patterned `BlurText`, `SplitText`, `GradientText`, `SpotlightCard`, `TiltedCard`, `GlareHover`, `Magnet`, `AnimatedContent`, `FadeContent`, and a pure-CSS GPU-composited `Aurora` layer using our installed `motion` library and native pointer events.
  - *Why*: Preserves React 19 compatibility, avoids adding bulky WebGL bundles that drain battery on POS tablets, respects `prefers-reduced-motion`, and keeps routine interactions strictly under 200ms.
  - *Alternatives Considered*: Installing `ogl` / `three` or `gsap` for shader backgrounds—passed over because WebGL contexts add overhead on multi-tab restaurant POS devices without improving billing speed.

- **Decision 2 — Custom Theme-Aware SVG Charts vs. Heavy Charting Libraries**:
  - *Chosen Approach*: Build bespoke, responsive, token-aware SVG chart components (Dual-Series Area/Line Trend, Interactive Donut Ring, 14-Day Comparison Bars, and Animated Breakdown Bars) with interactive hover tooltips and tabular numerals.
  - *Why*: Guarantees instant dark/light theme transitions via CSS tokens, crisp retina rendering at compact dashboard sizes, zero third-party React 19 peer dependency conflicts, and complete print compatibility.
  - *Alternatives Considered*: Adding Recharts or Chart.js—heavier bundle and harder to synchronize custom hairline/token styling across rapid theme switches.

- **Decision 3 — Preserving Local Browser Persistence (`hmm1` & `hmmrole`)**:
  - *Chosen Approach*: Retain 100% compatibility with the existing `localStorage` (`hmm1`) schema, deterministic 36-day demo seed, `sessionStorage` (`hmmrole`) portal session, and PIN authentication—plus store the tri-state theme (`system` | `light` | `dark`) in `hmm_theme`.
  - *Why*: Ensures zero data loss for existing users, preserves every billing/KOT/payroll/forecast formula faithfully, and avoids fabricating backend APIs.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        Browser Storage & Theme Layer                       │
│  localStorage('hmm1')  │  sessionStorage('hmmrole')  │  localStorage('hmm_theme')
└──────────────┬─────────────────────────┬─────────────────────────┬─────────┘
               ▼                         ▼                         ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                   Core Domain Engine & State Orchestrator                  │
│   • Seeding & Schema Normalization     • KOT Diffing & Open Table Merging  │
│   • GST Billing & Split Settlement     • Daily Payroll & Fixed Cost Pro-Rate│
│   • 7-Day Forecast & Insights Engine   • Supplier Quote & Overpayment Audit│
└──────────────┬───────────────────────────────────────────────────┬─────────┘
               │                                                   │
               ▼                                                   ▼
┌──────────────────────────────────────────┐  ┌──────────────────────────────┐
│         Design System & Motion           │  │      Persistent App Shell    │
│  • Midnight & Porcelain Semantic Tokens  │  │  • Collapsible Grouped Nav   │
│  • React Bits Primitives (BlurText,      │  │  • Mobile Slide-Over Drawer  │
│    SpotlightCard, TiltedCard, Magnet,    │  │  • Compact Breadcrumb TopBar │
│    AnimatedContent, CSS Aurora)          │  │  • Tri-State Theme Switcher  │
│  • Reusable Sortable/Paginated DataTable │  │  • Portal Switcher + PIN Gate│
│  • Interactive Charts (Area, Donut, Bar) │  │  • Print CSS (Bill & KOT)    │
└──────────────┬───────────────────────────┘  └──────────────┬───────────────┘
               └──────────────────────┬──────────────────────┘
                                      ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                       Role-Scoped Application Portals                      │
│                                                                            │
│  ┌─ Auth Gate ──────────────────┐  ┌─ Global Modals & Feedback ──────────┐ │
│  │ • First-Time PIN Setup       │  │ • KOT Slip Modal (Thermal Print)    │ │
│  │ • Role Select & PIN Login    │  │ • Bill Invoice & Settlement Modal   │ │
│  └──────────────────────────────┘  │ • Toast Notification Banner         │ │
│                                    └─────────────────────────────────────┘ │
│  ┌─ Business Owner Portal ──────┐  ┌─ Billing Staff POS Portal ──────────┐ │
│  │ • Executive BI Home Dashboard│  │ • Action-First POS Home Hub         │ │
│  │ • Overview (P&L + 14d Chart) │  │ • Billing POS (Tables, Menu, Cart,  │ │
│  │ • Bills Ledger (Sortable)    │  │   KOT Status, Sticky Action Bar)    │ │
│  │ • Expenses Report (Filtered) │  │ • Daily Dashboard (Method Filters)  │ │
│  │ • Staff & Salary Report      │  │ • Purchase Entry (Multi-Row Calc)   │ │
│  │ • Suppliers Comparison Audit │  │ • Staff Entry (Attendance + Add)    │ │
│  │ • Reports (Collections + P&L)│  │ • Suppliers (Quick Update + Pack    │ │
│  │ • 7-Day Forecast & Prep Plan │  │   Math + WhatsApp Quote Requests)   │ │
│  │ • Settings & Data Correction │  │ • Add Details (Config, Menu, Calc)  │ │
│  └──────────────────────────────┘  └─────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Core Persisted Store (`hmm1`)**:
  - `cfg`: Hotel name, GSTIN, GST %, next bill number, monthly fixed costs, table count, Owner PIN, Staff PIN.
  - `bills` & `sales`: Itemized GST invoices (with single or split payment `parts`, linked KOT numbers, table/room) synchronized with meal-level taxable revenue & guest counts.
  - `open` & `draft`: Active table/counter carts, kitchen-sent item snapshots (`sent`), and KOT histories (`kots`), automatically saved and merged when switching tables.
  - `exp`: Categorized daily purchases (`Groceries`, `Meat & fish`, `Dairy & eggs`, `Gas & power`, `Daily labour`, `Other`) with optional unit quantity, unit rate, and supplier link.
  - `emp` & `att`: Staff roster with start/end dates, monthly salaries, and daily attendance factors (`1` Present, `0.5` Half day, `0` Absent) pro-rated daily into P&L.
  - `sup` & `quotes`: Distributor directory (with WhatsApp phone numbers) and dated unit price quotes for cheapest-supplier comparisons and 30-day overpayment calculations.
- **UI & Ephemeral State**: Active role (`owner` | `staff` | `null`), active view, sidebar collapsed state, tri-state theme mode (`system` | `light` | `dark`), date range filters (`1` / `7` / `30` days), table sort/page/filter state, active KOT modal, active Bill/Settlement modal, and toast queue.

### Interactive Component & State Mapping

- **Theme Switcher (`System / Light / Dark`)**: Cycles or selects theme mode, updates `document.documentElement.classList` immediately, persists to `localStorage('hmm_theme')`, and dynamically re-themes all surfaces, SVG charts, tables, modals, and inputs.
- **Executive Owner Home & Overview**: Computes real-time KPIs, 14-day revenue/expense area curves, meal & payment breakdown donut slices, category bars, and recent bills directly from `data`; clicking any quick link or recent bill row navigates immediately or opens the invoice view.
- **Billing POS Flow**: Selecting a table persists and merges any active cart into `open`, restores the target table’s cart/KOT state, and updates live GST totals; tapping menu items or pressing Enter in menu search increments quantities; **1. Send KOT** computes pending/cancelled deltas, increments daily KOT numbering, updates `sent`, and opens the printable KOT slip; **2. Save bill** enforces zero pending KOT items, commits the bill + linked sale record, clears the table cart, and opens the Settlement modal.
- **Settlement & Print Flow**: Supports single-method settlement (`Cash` with live Return/Short calculator, `UPI`, `Card`, `Room charge`) and `Split payment` (four method inputs with live remaining validation and one-tap `= ₹remaining` auto-fill), plus WhatsApp bill sharing, clipboard copy, and isolated `@media print` layouts for clean thermal KOTs and GST invoices.
- **Sortable & Paginated Data Tables**: Every primary table (Bills, Expenses, Reports day-by-day, Staff report, Supplier comparison) supports instant column sorting (ascending/descending), live search and category/status filtering, page navigation with item counts, and clear semantic status labels.
- **Operational Forms & Settings**: Multi-row Purchase Entry preserves keyboard Enter flow (`Item → Qty → Price → next row`), auto-categorization, and live cheapest-quote warnings; Quick Price Update supports pack math (`460/5`), GST/delivery calculation, cheapest-mix savings alerts, bulk quote saving, and one-click order recording; Settings preserves live config editing, PIN rotation, menu management, the Menu Price Helper calculator, inline salary editing, mistake deletion, and two-tap fresh data reset.
