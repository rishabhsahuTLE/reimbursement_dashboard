import type { ClaimTypeDistributionJson, NormalizedBooking, NormalizedClaim } from '../lib/types';

const QUEST2TRAVEL_KEY = 'quest2travel';
const QUEST2TRAVEL_LABEL = 'Quest2travel (travel bookings)';

export function buildClaimTypeDistribution(
  claims: NormalizedClaim[],
  bookings: NormalizedBooking[],
): ClaimTypeDistributionJson {
  const byType = new Map<string, NormalizedClaim[]>();
  for (const claim of claims) {
    const list = byType.get(claim.claimType) ?? [];
    list.push(claim);
    byType.set(claim.claimType, list);
  }

  const zingCategories = Array.from(byType.entries()).map(([claimType, typeClaims]) => {
    const bySubTypeMap = new Map<string, { count: number; totalAmount: number }>();
    for (const c of typeClaims) {
      const e = bySubTypeMap.get(c.claimSubType) ?? { count: 0, totalAmount: 0 };
      e.count += 1;
      e.totalAmount += c.actionAmount;
      bySubTypeMap.set(c.claimSubType, e);
    }

    return {
      key: claimType,
      label: claimType,
      count: typeClaims.length,
      totalAmount: typeClaims.reduce((sum, c) => sum + c.actionAmount, 0),
      subTypes: Array.from(bySubTypeMap.entries())
        .map(([label, v]) => ({ label, ...v }))
        .sort((a, b) => b.totalAmount - a.totalAmount),
    };
  });

  // Quest2travel has no "claim type" of its own — treated here as one more expense
  // head alongside Zing's real claim types, broken down by its own expense-type
  // dimension (Air/Hotel/Rail/Bus) so it still carries a comparable sub-breakdown.
  const byExpenseType = new Map<string, { count: number; totalAmount: number }>();
  for (const b of bookings) {
    const e = byExpenseType.get(b.expenseType) ?? { count: 0, totalAmount: 0 };
    e.count += 1;
    e.totalAmount += b.amount;
    byExpenseType.set(b.expenseType, e);
  }

  const quest2travelCategory = {
    key: QUEST2TRAVEL_KEY,
    label: QUEST2TRAVEL_LABEL,
    count: bookings.length,
    totalAmount: bookings.reduce((sum, b) => sum + b.amount, 0),
    subTypes: Array.from(byExpenseType.entries())
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.totalAmount - a.totalAmount),
  };

  const categories = [...zingCategories, quest2travelCategory].sort((a, b) => b.totalAmount - a.totalAmount);

  return { generatedAt: '', categories };
}
