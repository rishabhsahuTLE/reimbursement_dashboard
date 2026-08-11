import type { DepartmentSpendJson, NormalizedBooking, NormalizedClaim } from '../lib/types';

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

  return {
    generatedAt: '',
    byDepartment: Array.from(byDepartmentMap.values()).sort((a, b) => b.approvedTotal - a.approvedTotal),
    byBU: Array.from(byBUMap.values())
      .map((e) => ({ ...e, avgAmount: e.bookingCount ? e.totalAmount / e.bookingCount : 0 }))
      .sort((a, b) => b.totalAmount - a.totalAmount),
  };
}
