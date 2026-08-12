import type { DepartmentSpendJson, NormalizedBooking, NormalizedClaim } from '../lib/types';

// No real budget figures exist anywhere in the source data, and Zing's Department
// and Quest2travel's BU are separate, non-joinable dimensions (see CLAUDE.md) — so
// neither "budget" nor a per-category Zing/Quest2travel split can be read off the
// sheets directly. Both are modeled here, deliberately, for illustration only:
//   - budget: mocked per category via a seeded PRNG (deterministic across reruns).
//   - the "other sheet's" contribution to each category is *allocated* pro-rata from
//     its real grand total (by claim-count share for departments, booking-count share
//     for BUs) rather than invented outright, so grand totals still reconcile to the
//     real sheet totals — only the per-category split is estimated.
// Flagged in the widget's caption; do not mistake `budget`/`travelAllocated`/
// `zingAllocated` for reported figures.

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

  const byDepartment = Array.from(byDepartmentMap.values())
    .map((e) => {
      // Quest2travel bookings aren't tagged by department — allocate the sheet's
      // real total pro-rata by this department's share of claim volume.
      const travelAllocated = totalClaimCount ? totalTravelSpend * (e.claimCount / totalClaimCount) : 0;
      const actualTotal = e.approvedTotal + travelAllocated;
      return {
        ...e,
        travelAllocated: Math.round(travelAllocated),
        actualTotal: Math.round(actualTotal),
        budget: mockBudget(e.department, actualTotal),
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
      };
    })
    .sort((a, b) => b.actualTotal - a.actualTotal);

  return {
    generatedAt: '',
    byDepartment,
    byBU,
  };
}
