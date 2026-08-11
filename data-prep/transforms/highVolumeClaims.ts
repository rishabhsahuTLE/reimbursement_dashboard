import type { HighVolumeClaimsJson, NormalizedClaim } from '../lib/types';

export function buildHighVolumeClaims(claims: NormalizedClaim[]): HighVolumeClaimsJson {
  const byType = new Map<string, NormalizedClaim[]>();
  for (const claim of claims) {
    const list = byType.get(claim.claimType) ?? [];
    list.push(claim);
    byType.set(claim.claimType, list);
  }

  const tiles = Array.from(byType.entries())
    .map(([claimType, typeClaims]) => {
      const bySubTypeMap = new Map<string, { count: number; totalAmount: number }>();
      for (const c of typeClaims) {
        const e = bySubTypeMap.get(c.claimSubType) ?? { count: 0, totalAmount: 0 };
        e.count += 1;
        e.totalAmount += c.actionAmount;
        bySubTypeMap.set(c.claimSubType, e);
      }

      return {
        claimType,
        claimCount: typeClaims.length,
        totalAmount: typeClaims.reduce((sum, c) => sum + c.actionAmount, 0),
        subTypes: Array.from(bySubTypeMap.entries())
          .map(([claimSubType, v]) => ({ claimSubType, ...v }))
          .sort((a, b) => b.count - a.count),
      };
    })
    .sort((a, b) => b.claimCount - a.claimCount)
    .slice(0, 5);

  return { generatedAt: '', tiles };
}
