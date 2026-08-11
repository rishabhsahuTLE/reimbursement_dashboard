import type { NormalizedClaim, TopSpendersJson } from '../lib/types';

export function buildTopSpenders(claims: NormalizedClaim[]): TopSpendersJson {
  const byEmployee = new Map<string, NormalizedClaim[]>();
  for (const claim of claims) {
    const list = byEmployee.get(claim.empCode) ?? [];
    list.push(claim);
    byEmployee.set(claim.empCode, list);
  }

  const ranked = Array.from(byEmployee.entries())
    .map(([empCode, empClaims]) => {
      const totalApproved = empClaims.reduce((sum, c) => sum + c.actionAmount, 0);
      const totalClaimed = empClaims.reduce((sum, c) => sum + c.billAmount, 0);
      const first = empClaims[0];

      const byClaimTypeMap = new Map<string, { count: number; totalApproved: number }>();
      for (const c of empClaims) {
        const e = byClaimTypeMap.get(c.claimType) ?? { count: 0, totalApproved: 0 };
        e.count += 1;
        e.totalApproved += c.actionAmount;
        byClaimTypeMap.set(c.claimType, e);
      }

      return {
        empCode,
        name: first.employeeName,
        department: first.department,
        designation: first.designation,
        claimCount: empClaims.length,
        totalClaimed,
        totalApproved,
        byClaimType: Array.from(byClaimTypeMap.entries())
          .map(([claimType, v]) => ({ claimType, ...v }))
          .sort((a, b) => b.totalApproved - a.totalApproved),
        claims: empClaims
          .sort((a, b) => b.claimDate.getTime() - a.claimDate.getTime())
          .map((c) => ({
            claimId: c.claimId,
            claimDate: c.claimDate.toISOString().slice(0, 10),
            claimType: c.claimType,
            claimSubType: c.claimSubType,
            billAmount: c.billAmount,
            actionAmount: c.actionAmount,
            claimStatus: c.claimStatus,
          })),
      };
    })
    .sort((a, b) => b.totalApproved - a.totalApproved)
    .slice(0, 10);

  return { generatedAt: '', top10: ranked };
}
