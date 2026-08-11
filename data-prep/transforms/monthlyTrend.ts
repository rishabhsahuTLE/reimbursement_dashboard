import { sortedUnique } from '../lib/dateUtils';
import type { MonthlyTrendJson, NormalizedClaim } from '../lib/types';

export function buildMonthlyTrend(claims: NormalizedClaim[]): MonthlyTrendJson {
  const months = sortedUnique(claims.map((c) => c.monthKey));
  const totals = new Map<string, number>(months.map((m) => [m, 0]));

  for (const claim of claims) {
    totals.set(claim.monthKey, (totals.get(claim.monthKey) ?? 0) + claim.actionAmount);
  }

  const totalAmount = months.map((m) => totals.get(m)!);
  const pctChangeVsPrevMonth: (number | null)[] = totalAmount.map((value, i) => {
    if (i === 0) return null;
    const prev = totalAmount[i - 1];
    if (prev === 0) return null;
    return Number((((value - prev) / prev) * 100).toFixed(1));
  });

  return { generatedAt: '', months, totalAmount, pctChangeVsPrevMonth };
}
