# Reimbursement Dashboard — context for Claude sessions

Internal analytics dashboard for TeamLease Edtech, visualizing employee reimbursement
claims (Zing) and travel bookings (Quest2Travel). Static React site — no backend.
Keep this file updated via the `repo-guardian` agent whenever structure/scripts/schemas drift.

## Stack

- Vite + React + TypeScript, plain CSS (no framework), Recharts for charts.
- Data pipeline: a **manual** Node/TS script (`data-prep/`) parses the source xlsx into
  static JSON committed under `src/data/`. The React app never talks to a backend —
  every chart `import`s its JSON directly.
- `source-data/Employee Dashboard .xlsx` is gitignored (PII) — lives locally only, never committed.

## Commands

- `npm run dev` — Vite dev server.
- `npm run data:refresh` — re-parse `source-data/Employee Dashboard .xlsx` → `src/data/*.json`. Requires the xlsx to exist locally; **not** run as part of `build`.
- `npm run build` — `tsc -b && vite build`. Does NOT depend on `data:refresh` — builds straight from committed JSON, so Vercel never needs the xlsx.
- `npm run smoke` — `scripts/smoke-test.sh` — build + grep bundle for expected content + preview server responds 200. See `.claude/agents/repo-guardian.md`.

## Source data (two sheets in the xlsx)

- **Zing**: employee reimbursement claims. Key fields: `EmpCode`, `Employee Name`, `Department`, `BU Head` (identical to Department in this sheet), `Designation`, `Grade`, `Location`, `Claim Id`, `Claim Type`/`Claim Sub Type`, `Claim Date`, `Bill Amount` (claimed), `Claim Amount` (distinct from `Bill Amount` — differs on 16/3999 rows), `Action Amount` (approved/paid — the "actual" figure everywhere), `Claim Status Description`, `Is Violation` (`Violated`/`Not Violated`, ~2.7% violated), `Bill No` (67% populated, mixed number/string like `"1"`/`"08DaR"`), `Booking Status` (normalized to `Booked`/`Not booked` — only 617/3999 rows are `Booked`), `Posting Status` (normalized to always `Not set` — this raw column is **100% empty** in the source; kept for UI/filter completeness anyway).
- **Quest2travel**: travel vendor bookings. Key fields: `Emp ID`, `Name of Passenger`, `Travel Month`, `Location` (route), `Nature of Transaction` (Airways/Railways/Bus/Hotel ± Debit/Credit), `Amounts` (fare), `BU` (32 short codes, distinct from Zing's Department/BU Head naming).
- No *real* budget figures exist anywhere. Every widget except `DepartmentSpendChart` reframes
  "budget vs actual" as **Claimed vs Approved**. `DepartmentSpendChart` is the one exception —
  at explicit user request it shows a mocked/illustrative budget vs. a cross-allocated actual
  (see widgets table + `data-prep/transforms/departmentSpend.ts`).
- Dates mix Excel serials and `DD-MM-YYYY`/`DD.MM.YYYY` text in both sheets — handled by one parser: `data-prep/lib/dateUtils.ts#parseFlexibleDate`.
- Credit-note rows (`Hotel Credit`, `Bus Credit`) store the refund as a **positive** number in the source — negated during aggregation (`normalize.ts#signedAmount`) so refunds reduce spend rather than inflate it.
- Quest2travel has no genuine "travel mode" field distinct from expense type (`Nature of Ticket` is a messy duplicate) — `byTravelMode` in `travelAnalytics.json` is deliberately aliased to `byExpenseType`.

## Data pipeline (`data-prep/`)

```
data-prep/build-data.ts        entry point — orchestrates everything below
data-prep/lib/
  readWorkbook.ts               SheetJS read of the two sheets
  dateUtils.ts                  parseFlexibleDate, month/year bucketing
  normalize.ts                  EmpCode/name normalization, transaction-label lookup table, signedAmount
  normalizeRows.ts              raw rows -> NormalizedClaim[] / NormalizedBooking[], skip+log bad rows
  qualityReport.ts              accumulates skip counts -> src/data/_dataQuality.json
  types.ts                      raw row shapes + output JSON shapes (source of truth)
data-prep/transforms/           one file per output JSON (departmentSpend, consolidatedReport,
                                 topSpenders, claimTypeDistribution, expenseTimeline, monthlyTrend,
                                 travelAnalytics)
```

Output JSON shapes are mirrored by hand in `src/types/data.ts` — if you change a transform's
output shape, update both `data-prep/lib/types.ts` and `src/types/data.ts`.

## Widgets (`src/components/charts/`)

Order in `App.tsx`: ConsolidatedReportTable, DepartmentSpendChart, HighVolumeCarousel, ClaimTypeDonutChart,
ExpenseSummaryLineChart, TopSpendersWidget, MonthlyTrendComboChart, TravelAnalyticsPanel.

| Component | Data file | Notes |
|---|---|---|
| `ConsolidatedReportTable` | `consolidatedReport.json` | Renders as three pieces, not one table: (1) a "Report overview" controls Card (span 12) — Entity dropdown (TLE/TLEF; no source data distinguishes entities so the whole dataset is treated as TLE and picking TLEF intentionally shows zero rows, with a caption explaining why), a financial-year dropdown (client-computed Apr–Mar FY from `monthKey`), a free-text search (empCode/employeeName/claimId/billNo), a "Filter" button opening `FilterDrawer`, and an "Export" button (client-side CSV download of the currently-filtered rows); (2) a 6-tile KPI row (Total claim amount, Approved amount, Approval rate, Total claims, Employees, Violations) recomputed live from the filtered rows; (3) the "Consolidated report" table Card (span 12) — one row per Zing claim (3999 rows, no aggregation/cap), fed `filteredRows`, sortable/paginated via `DataTable`. The `FilterDrawer` (slide-in-from-right, opened by the Filter button) holds 10 more dropdown filters — Employee, Claim Type, Claim Sub Type, Department, Location, Grade, Claim Status, Violation, Booking Status, Posting Status — all jointly ANDed with the entity/year/search controls above. |
| `DepartmentSpendChart` | `departmentSpend.json` | Toggle: Department / BU (top 15 + "Other"). Grouped bars: mocked illustrative **budget** (seeded PRNG per category, ~80% under/~20% over) vs. a stacked **actual** = the sheet's own real total for that category + the *other* sheet's grand total allocated pro-rata onto it (by claim-count share for departments, by booking-count share for BUs — Zing Department and Quest2travel BU aren't a joinable key). Grand totals reconcile to real sheet totals; only the per-category split + budget are estimated. Colored by entity (Zing/Quest2travel/Budget), not stack position. |
| `HighVolumeCarousel` | `departmentSpend.json` | "Budget utilization alerts" — repurposed from claim-type volume to departments/BUs at ≥90% of (mocked) budget utilization. Department/BU `ToggleGroup` (mirrors `DepartmentSpendChart`'s); same `.ticket*` carousel shell + `useAutoRotate`, tile now shows utilization %, budget, actual, Zing/Quest2travel breakdown. |
| `ClaimTypeDonutChart` | `claimTypeDistribution.json` | Span 5, "By Claim Type". All 8 Zing claim types + a synthetic 9th category (`Quest2travel (travel bookings)`, total travel spend as one more expense head, broken down by expense type). Top-5/Top-10 dropdown, always folds down to ≤7 individual slices + one neutral "Other" to stay within the 8-color categorical palette; Quest2travel pinned to `var(--series-3)`. |
| `TopSpendersWidget` + `EmployeeDetailModal` | `topSpenders.json` | Span 12, "Employee-wise expense summary". All ~161 employees (no top-10 cap), sortable/paginated via `DataTable`; click row → modal (unchanged). |
| `ExpenseSummaryLineChart` | `expenseTimeline.json` | Dropdowns: department/employee-wise × monthly/yearly; search-to-add entities, capped at 8 series |
| `MonthlyTrendComboChart` | `monthlyTrend.json` | Two stacked single-axis charts (total spend bars + % change bars) — deliberately NOT a dual-axis chart, see dataviz anti-patterns |
| `TravelAnalyticsPanel` | `travelAnalytics.json` | Dropdown across 5 dimensions, plots average fare |

`src/components/common/DataTable.tsx` — shared generic sortable (click column header, toggles asc/desc)
+ paginated (rows-per-page dropdown + prev/next) table, used by `ConsolidatedReportTable` and
`TopSpendersWidget`. `TopSpendersJson.employees` (was `.top10`) holds all employees now, not just top 10.

`src/components/common/FilterDrawer.tsx` — shared generic slide-in-from-right drawer (Escape-to-close,
backdrop-click-to-close; same interaction pattern as `Modal.tsx` but a side panel, not a centered dialog).
Currently only used by `ConsolidatedReportTable`'s "Filter" button.

## Design conventions

- Color tokens, chart chrome, and mark specs follow the `dataviz` Claude Code skill
  (categorical palette in `src/index.css` `:root`, no dual-axis charts anywhere,
  legends only for 2+ series, rect legend icons for bars vs line icons for lines).
- Currency formatting uses `Intl.NumberFormat('en-IN', ...)` (`src/utils/format.ts`) for
  Indian digit grouping and K/L/Cr compact notation — not `$`/`K`/`M`.
- Light mode only — dark mode (`@media (prefers-color-scheme: dark)` block in `src/index.css`) was
  removed entirely at explicit user request. `:root` light tokens are the only theme.
- All Recharts `Bar`/`Line` elements set `isAnimationActive={false}` — deterministic
  render, no flash-of-unstyled-chart on first paint.

## Known gotchas

- **This repo lives on a Windows-mounted path under WSL** (`/mnt/c/...`) — Vite's file
  watcher needs polling (`vite.config.ts` sets `server.watch.usePolling`), or edits won't
  trigger HMR/dev-server reloads.
- `npm run preview`'s child `vite` process doesn't receive signals forwarded to `npm`'s
  own PID — `scripts/smoke-test.sh` kills by port (`lsof -ti:$PORT`), not by `$!`.
