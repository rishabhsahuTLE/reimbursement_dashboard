import type { DepartmentBudget } from '../lib/budgetSource';
import { monthKeyToLabel } from '../lib/dateUtils';
import type { DepartmentSpendJson, NormalizedBooking, NormalizedClaim } from '../lib/types';

// Real budget figures exist for only 6 of Zing's ~20 departments (see budgetSource.ts)
// and for none of Quest2travel's BU codes. Everywhere else, and for the BU view
// entirely, neither "budget" nor a per-category Zing/Quest2travel split can be read
// off the sheets directly, so both are modeled here for illustration only:
//   - budget: mocked per category via a seeded PRNG (deterministic across reruns).
//   - the "other sheet's" contribution to each category is *allocated* pro-rata from
//     its real grand total (by claim-count share for departments, booking-count share
//     for BUs) rather than invented outright, so grand totals still reconcile to the
//     real sheet totals — only the per-category split is estimated.
// Flagged in the widget's caption; do not mistake mocked `budget`/`travelAllocated`/
// `zingAllocated` for reported figures. Real-budget departments get a `ytd*` slice
// (see buildDepartmentSpend) scoped to the same FY26-27 months as the real budget, so
// the bar shown against a real budget isn't the mismatched all-time actualTotal.

// Deterministic string-seeded PRNG so `npm run data:refresh` doesn't reshuffle mock
// budget numbers on every run — same category name always yields the same figure.
function seededRatio(seed: string, min: number, max: number): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  const unit = (h >>> 0) / 0xffffffff;
  return min + unit * (max - min);
}

// Mostly comfortably under budget, a minority deliberately over — "just to view".
const OVER_BUDGET_THRESHOLD = 0.8; // ~20% of categories land over budget
function mockBudget(seed: string, actualTotal: number): number {
  const bucketRoll = seededRatio(`${seed}:bucket`, 0, 1);
  const ratio =
    bucketRoll < OVER_BUDGET_THRESHOLD
      ? seededRatio(`${seed}:under`, 1.08, 1.35) // budget exceeds actual
      : seededRatio(`${seed}:over`, 0.85, 0.98); // actual exceeds budget
  return Math.round(actualTotal * ratio);
}

export function buildDepartmentSpend(
  claims: NormalizedClaim[],
  bookings: NormalizedBooking[],
  departmentBudgets: Map<string, DepartmentBudget>,
): DepartmentSpendJson {
  const byDepartmentMap = new Map<
    string,
    { department: string; claimedTotal: number; approvedTotal: number; claimCount: number }
  >();

  for (const claim of claims) {
    const entry = byDepartmentMap.get(claim.department) ?? {
      department: claim.department,
      claimedTotal: 0,
      approvedTotal: 0,
      claimCount: 0,
    };
    entry.claimedTotal += claim.billAmount;
    entry.approvedTotal += claim.actionAmount;
    entry.claimCount += 1;
    byDepartmentMap.set(claim.department, entry);
  }

  const byBUMap = new Map<string, { bu: string; totalAmount: number; bookingCount: number }>();
  for (const booking of bookings) {
    const entry = byBUMap.get(booking.bu) ?? { bu: booking.bu, totalAmount: 0, bookingCount: 0 };
    entry.totalAmount += booking.amount;
    entry.bookingCount += 1;
    byBUMap.set(booking.bu, entry);
  }

  const totalTravelSpend = bookings.reduce((s, b) => s + b.amount, 0);
  const totalClaimCount = claims.length;
  const totalZingApproved = claims.reduce((s, c) => s + c.actionAmount, 0);
  const totalBookingCount = bookings.length;

  // Real budget months run Apr 2026-Mar 2027 (FY26-27). The actual data may not have
  // reached the end of that year yet (and may also predate it) — restrict the
  // real-budget comparison to whichever FY26-27 months the actual data has reached,
  // so a full year's budget is never compared against a partial year's actual.
  const maxActualMonth = [...claims.map((c) => c.monthKey), ...bookings.map((b) => b.travelMonthKey)].reduce(
    (max, m) => (m > max ? m : max),
    '',
  );
  const anyBudget = departmentBudgets.values().next().value as DepartmentBudget | undefined;
  const availableBudgetMonths = anyBudget
    ? Array.from(anyBudget.monthly.keys())
        .filter((m) => m <= maxActualMonth)
        .sort()
    : [];
  const budgetPeriodLabel = availableBudgetMonths.length
    ? availableBudgetMonths.length === 1
      ? monthKeyToLabel(availableBudgetMonths[0])
      : `${monthKeyToLabel(availableBudgetMonths[0])} – ${monthKeyToLabel(availableBudgetMonths[availableBudgetMonths.length - 1])}`
    : '';

  // Windowed twin of the all-time aggregation above, restricted to availableBudgetMonths,
  // so the real-budget departments' `ytd*` figures use a pro-rata travel allocation
  // computed consistently within that same window (not mixed with all-time totals).
  const windowSet = new Set(availableBudgetMonths);
  const ytdByDepartment = new Map<string, { approvedTotal: number; claimCount: number }>();
  let ytdTotalClaimCount = 0;
  let ytdTravelSpend = 0;
  if (windowSet.size > 0) {
    for (const claim of claims) {
      if (!windowSet.has(claim.monthKey)) continue;
      const entry = ytdByDepartment.get(claim.department) ?? { approvedTotal: 0, claimCount: 0 };
      entry.approvedTotal += claim.actionAmount;
      entry.claimCount += 1;
      ytdByDepartment.set(claim.department, entry);
      ytdTotalClaimCount += 1;
    }
    for (const booking of bookings) {
      if (windowSet.has(booking.travelMonthKey)) ytdTravelSpend += booking.amount;
    }
  }

  const byDepartment = Array.from(byDepartmentMap.values())
    .map((e) => {
      // Quest2travel bookings aren't tagged by department — allocate the sheet's
      // real total pro-rata by this department's share of claim volume.
      const travelAllocated = totalClaimCount ? totalTravelSpend * (e.claimCount / totalClaimCount) : 0;
      const actualTotal = e.approvedTotal + travelAllocated;

      const realBudget = departmentBudgets.get(e.department);
      if (realBudget && availableBudgetMonths.length > 0) {
        const ytd = ytdByDepartment.get(e.department) ?? { approvedTotal: 0, claimCount: 0 };
        const ytdTravelAllocated = ytdTotalClaimCount ? ytdTravelSpend * (ytd.claimCount / ytdTotalClaimCount) : 0;
        const ytdBudget = availableBudgetMonths.reduce((s, m) => s + (realBudget.monthly.get(m) ?? 0), 0);
        return {
          ...e,
          travelAllocated: Math.round(travelAllocated),
          actualTotal: Math.round(actualTotal),
          budget: Math.round(ytdBudget),
          budgetSource: 'real' as const,
          ytdApprovedTotal: Math.round(ytd.approvedTotal),
          ytdTravelAllocated: Math.round(ytdTravelAllocated),
          ytdActualTotal: Math.round(ytd.approvedTotal + ytdTravelAllocated),
          budgetFYTotal: Math.round(realBudget.fyTotalRupees),
          budgetPeriodLabel,
        };
      }

      return {
        ...e,
        travelAllocated: Math.round(travelAllocated),
        actualTotal: Math.round(actualTotal),
        budget: mockBudget(e.department, actualTotal),
        budgetSource: 'mock' as const,
      };
    })
    .sort((a, b) => b.actualTotal - a.actualTotal);

  const byBU = Array.from(byBUMap.values())
    .map((e) => {
      // Zing claims aren't tagged by BU — allocate the sheet's real total pro-rata
      // by this BU's share of booking volume.
      const zingAllocated = totalBookingCount ? totalZingApproved * (e.bookingCount / totalBookingCount) : 0;
      const actualTotal = e.totalAmount + zingAllocated;
      return {
        ...e,
        avgAmount: e.bookingCount ? e.totalAmount / e.bookingCount : 0,
        zingAllocated: Math.round(zingAllocated),
        actualTotal: Math.round(actualTotal),
        budget: mockBudget(e.bu, actualTotal),
        budgetSource: 'mock' as const,
      };
    })
    .sort((a, b) => b.actualTotal - a.actualTotal);

  return {
    generatedAt: '',
    byDepartment,
    byBU,
  };
}
