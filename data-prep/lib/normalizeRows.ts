import { monthKey, parseFlexibleDate, yearKey } from './dateUtils';
import { normalizeEmpCode, normalizePassengerName, normalizeTransactionLabel, signedAmount } from './normalize';
import type { NormalizedBooking, NormalizedClaim, RawQuest2travelRow, RawZingRow } from './types';
import { SheetQualityReport } from './qualityReport';

export function normalizeZingRows(rows: RawZingRow[], report: SheetQualityReport): NormalizedClaim[] {
  const claims: NormalizedClaim[] = [];

  for (const row of rows) {
    report.countRow();

    const empCode = normalizeEmpCode(row.EmpCode);
    if (!empCode) {
      report.flag('missing_emp_code');
      continue;
    }

    const claimDate = parseFlexibleDate(row['Claim Date']);
    if (!claimDate) {
      report.flag('unparseable_claim_date');
      continue;
    }

    const actionAmount = typeof row['Action Amount'] === 'number' ? row['Action Amount'] : null;
    if (actionAmount == null) {
      report.flag('missing_action_amount');
      continue;
    }

    const billAmount = typeof row['Bill Amount'] === 'number' ? row['Bill Amount'] : actionAmount;
    const claimAmount = typeof row['Claim Amount'] === 'number' ? row['Claim Amount'] : billAmount;

    claims.push({
      empCode,
      employeeName: (row['Employee Name'] ?? 'Unknown').toString().trim(),
      department: (row.Department ?? 'Unassigned').toString().trim() || 'Unassigned',
      designation: (row.Designation ?? '').toString().trim(),
      location: (row.Location ?? '').toString().trim(),
      claimId: (row['Claim Id'] ?? '').toString().trim(),
      claimType: (row['Claim Type'] ?? 'Unspecified').toString().trim() || 'Unspecified',
      claimSubType: (row['Claim Sub Type'] ?? 'Unspecified').toString().trim() || 'Unspecified',
      claimDate,
      monthKey: monthKey(claimDate),
      yearKey: yearKey(claimDate),
      billAmount,
      claimAmount,
      actionAmount,
      claimStatus: (row['Claim Status Description'] ?? '').toString().trim(),
      grade: (row.Grade ?? 'Unspecified').toString().trim() || 'Unspecified',
      isViolation: (row['Is Violation'] ?? '').toString().trim() === 'Violated',
      billNo: (row['Bill No'] ?? '').toString().trim(),
      bookingStatus: (row['Booking Status'] ?? '').toString().trim() || 'Not booked',
      postingStatus: (row['Posting Status'] ?? '').toString().trim() || 'Not set',
    });
  }

  return claims;
}

export function normalizeQuestRows(
  rows: RawQuest2travelRow[],
  report: SheetQualityReport,
): NormalizedBooking[] {
  const bookings: NormalizedBooking[] = [];

  for (const row of rows) {
    report.countRow();

    const empId = normalizeEmpCode(row['Emp ID']);
    if (!empId) {
      report.flag('missing_emp_id');
      continue;
    }

    const travelMonth = parseFlexibleDate(row['Travel Month']);
    if (!travelMonth) {
      report.flag('unparseable_travel_month');
      continue;
    }

    const label = normalizeTransactionLabel(row['Nature of Transaction']);
    if (!label) {
      report.flag(`unrecognized_transaction_label:${row['Nature of Transaction']}`);
      continue;
    }

    const rawAmount = typeof row.Amounts === 'number' ? row.Amounts : null;
    if (rawAmount == null) {
      report.flag('missing_amount');
      continue;
    }

    const { display } = normalizePassengerName(row['Name of Passenger']);

    bookings.push({
      empId,
      passengerName: display,
      location: (row.Location ?? '').toString().trim() || 'Unspecified',
      bu: (row.BU ?? '').toString().trim() || 'Unassigned',
      expenseType: label.expenseType,
      transactionKind: label.transactionKind,
      amount: signedAmount(rawAmount, label.transactionKind),
      travelMonthKey: monthKey(travelMonth),
    });
  }

  return bookings;
}
