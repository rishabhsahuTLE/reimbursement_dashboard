import { existsSync } from 'node:fs';
import XLSX from 'xlsx';

// Real BU-wise monthly travel budget, sourced from a small standalone workbook
// ("Employee Travel Dashboard.xlsx", Sheet1) that covers only 6 of Zing's ~20
// departments — the largest BUs — for FY26-27 (Apr 2026-Mar 2027). Values in the
// sheet are expressed in ₹ Crore. The sheet's "BU" column is actually a coarser,
// typo'd variant of Zing's `Department` field (confirmed against Zing's own
// department names), not Quest2travel's BU codes — mapped by hand below.
const CRORE_TO_RUPEES = 1_00_00_000;

// Month columns are date-formatted cells ("Apr-26"), so sheet_to_json's header keys
// (always the cell's formatted text, never the raw serial) come through as "Apr-26"
// style labels rather than numbers — parsed by hand instead of parseFlexibleDate.
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseMonthColumnLabel(label: string): string | null {
  const match = label.match(/^([A-Za-z]{3})-(\d{2})$/);
  if (!match) return null;
  const monthIndex = MONTH_ABBR.findIndex((m) => m.toLowerCase() === match[1].toLowerCase());
  if (monthIndex === -1) return null;
  const year = 2000 + Number(match[2]);
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

const BU_LABEL_TO_DEPARTMENT: Record<string, string> = {
  'Univ BD': 'University BD',
  'Premeir Inst': 'Premier Institutes',
  'Univ Ops': 'Operations',
  Enterprise: 'Enterprise',
  Impact: 'Impact',
  Corporate: 'Edtech Corporate',
};

export interface DepartmentBudget {
  department: string;
  monthly: Map<string, number>; // monthKey ("YYYY-MM") -> ₹
  fyTotalRupees: number;
}

// Returns an empty map (all departments fall back to the mocked/illustrative budget)
// if the workbook isn't present locally — this file is a secondary enhancement on
// top of the main Zing/Quest2travel workbook, not a hard requirement for data:refresh.
export function readDepartmentBudgets(path: string): Map<string, DepartmentBudget> {
  const result = new Map<string, DepartmentBudget>();
  if (!existsSync(path)) {
    console.warn(`Budget workbook not found at ${path} — all departments will use the mocked budget.`);
    return result;
  }

  const workbook = XLSX.readFile(path, { cellDates: false });
  const sheet = workbook.Sheets['Sheet1'];
  if (!sheet) throw new Error('Sheet "Sheet1" not found in budget workbook');
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { raw: true, defval: null });

  for (const row of rows) {
    const rawBU = String(row.BU ?? '').trim();
    const department = BU_LABEL_TO_DEPARTMENT[rawBU];
    if (!department) {
      console.warn(`Budget workbook: unmapped BU label "${rawBU}", skipping`);
      continue;
    }

    const monthly = new Map<string, number>();
    let fyTotalRupees = 0;

    for (const [key, value] of Object.entries(row)) {
      if (key === 'BU' || value == null) continue;
      const monthKey = parseMonthColumnLabel(key);
      if (monthKey) {
        monthly.set(monthKey, Number(value) * CRORE_TO_RUPEES);
      } else {
        // The one non-month column, e.g. "FY-27" — the whole-year total.
        fyTotalRupees = Number(value) * CRORE_TO_RUPEES;
      }
    }

    result.set(department, { department, monthly, fyTotalRupees });
  }

  return result;
}
