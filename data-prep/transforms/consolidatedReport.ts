import type { ConsolidatedReportJson, NormalizedClaim } from '../lib/types';

export function buildConsolidatedReport(claims: NormalizedClaim[]): ConsolidatedReportJson {
  const rows = [...claims]
    .sort((a, b) => b.claimDate.getTime() - a.claimDate.getTime())
    .map((c) => ({
      claimId: c.claimId,
      empCode: c.empCode,
      employeeName: c.employeeName,
      department: c.department,
      location: c.location,
      grade: c.grade,
      claimType: c.claimType,
      claimSubType: c.claimSubType,
      monthKey: c.monthKey,
      billAmount: c.billAmount,
      claimAmount: c.claimAmount,
      actionAmount: c.actionAmount,
      claimStatus: c.claimStatus,
      isViolation: c.isViolation,
      billNo: c.billNo,
      bookingStatus: c.bookingStatus,
      postingStatus: c.postingStatus,
    }));

  return { generatedAt: '', rows };
}
