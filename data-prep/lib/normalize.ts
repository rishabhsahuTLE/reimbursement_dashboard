import type { ExpenseType, TransactionKind } from './types';

export function normalizeEmpCode(raw: string | null | undefined): string {
  return (raw ?? '').trim().toUpperCase();
}

const NAME_PREFIX_RE = /^(mr|mrs|ms|dr)\.?\s+/i;

export function normalizePassengerName(raw: string | null | undefined): {
  display: string;
  matchKey: string;
} {
  const display = (raw ?? '').trim().replace(/\s+/g, ' ');
  const stripped = display.replace(NAME_PREFIX_RE, '');
  return { display, matchKey: stripped.toUpperCase() };
}

interface TransactionLabel {
  expenseType: ExpenseType;
  transactionKind: TransactionKind;
}

// Confirmed by direct inspection of the source file: exactly these 8 raw values
// cover all 999 Quest2travel rows. Kept as an explicit table (not fuzzy matching)
// so a 9th label variant in a future export logs loudly instead of silently
// falling into the wrong bucket.
const TRANSACTION_LABELS: Record<string, TransactionLabel> = {
  'airways ticket': { expenseType: 'Air', transactionKind: 'Booking' },
  hotel: { expenseType: 'Hotel', transactionKind: 'Booking' },
  'hotel debit': { expenseType: 'Hotel', transactionKind: 'Debit' },
  'hotel credit': { expenseType: 'Hotel', transactionKind: 'Credit' },
  'railways ticket': { expenseType: 'Rail', transactionKind: 'Booking' },
  'bus ticket': { expenseType: 'Bus', transactionKind: 'Booking' },
  'bus debit': { expenseType: 'Bus', transactionKind: 'Debit' },
  'bus credit': { expenseType: 'Bus', transactionKind: 'Credit' },
};

export function normalizeTransactionLabel(raw: string | null | undefined): TransactionLabel | null {
  const key = (raw ?? '').trim().toLowerCase();
  return TRANSACTION_LABELS[key] ?? null;
}

// Credit-note rows store the refund amount as a positive number in the source
// (confirmed: "Hotel Credit" / "Bus Credit" rows are positive), so they must be
// negated here — otherwise a refund would inflate spend instead of reducing it.
export function signedAmount(amount: number, transactionKind: TransactionKind): number {
  return transactionKind === 'Credit' ? -Math.abs(amount) : amount;
}
