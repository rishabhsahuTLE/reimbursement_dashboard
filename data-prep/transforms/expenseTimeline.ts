import { sortedUnique } from '../lib/dateUtils';
import type { ExpenseTimelineBucket, ExpenseTimelineJson, NormalizedClaim } from '../lib/types';

function buildBucket(claims: NormalizedClaim[], periodOf: (c: NormalizedClaim) => string): ExpenseTimelineBucket {
  const periods = sortedUnique(claims.map(periodOf));
  const periodIndex = new Map(periods.map((p, i) => [p, i]));

  const deptSeries = new Map<string, number[]>();
  const empMeta = new Map<string, { name: string; department: string }>();
  const empSeries = new Map<string, number[]>();

  for (const claim of claims) {
    const idx = periodIndex.get(periodOf(claim))!;

    const dSeries = deptSeries.get(claim.department) ?? new Array(periods.length).fill(0);
    dSeries[idx] += claim.actionAmount;
    deptSeries.set(claim.department, dSeries);

    const eSeries = empSeries.get(claim.empCode) ?? new Array(periods.length).fill(0);
    eSeries[idx] += claim.actionAmount;
    empSeries.set(claim.empCode, eSeries);
    empMeta.set(claim.empCode, { name: claim.employeeName, department: claim.department });
  }

  return {
    periods,
    byDepartment: Array.from(deptSeries.entries())
      .map(([department, series]) => ({ department, series }))
      .sort((a, b) => a.department.localeCompare(b.department)),
    byEmployee: Array.from(empSeries.entries())
      .map(([empCode, series]) => ({ empCode, ...empMeta.get(empCode)!, series }))
      .sort((a, b) => b.series.reduce((s, v) => s + v, 0) - a.series.reduce((s, v) => s + v, 0)),
  };
}

export function buildExpenseTimeline(claims: NormalizedClaim[]): ExpenseTimelineJson {
  return {
    generatedAt: '',
    monthly: buildBucket(claims, (c) => c.monthKey),
    yearly: buildBucket(claims, (c) => c.yearKey),
  };
}
