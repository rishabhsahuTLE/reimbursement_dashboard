import { monthKeyToLabel, sortedUnique } from '../lib/dateUtils';
import type { NormalizedBooking, TravelAnalyticsJson, TravelDimensionRow } from '../lib/types';

function aggregate(
  bookings: NormalizedBooking[],
  keyOf: (b: NormalizedBooking) => string,
  labelOf: (key: string, sample: NormalizedBooking) => string,
): TravelDimensionRow[] {
  const groups = new Map<string, { label: string; bookingCount: number; totalAmount: number }>();

  for (const booking of bookings) {
    const key = keyOf(booking);
    const entry = groups.get(key) ?? { label: labelOf(key, booking), bookingCount: 0, totalAmount: 0 };
    entry.bookingCount += 1;
    entry.totalAmount += booking.amount;
    groups.set(key, entry);
  }

  return Array.from(groups.entries())
    .map(([key, v]) => ({
      key,
      label: v.label,
      bookingCount: v.bookingCount,
      totalAmount: v.totalAmount,
      avgFare: v.bookingCount ? v.totalAmount / v.bookingCount : 0,
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);
}

const EXPENSE_TYPE_ORDER = ['Air', 'Hotel', 'Rail', 'Bus'];

export function buildTravelAnalytics(bookings: NormalizedBooking[]): TravelAnalyticsJson {
  const byEmployee = aggregate(
    bookings,
    (b) => b.empId,
    (_key, b) => b.passengerName || b.empId,
  );

  const byMonthRaw = aggregate(
    bookings,
    (b) => b.travelMonthKey,
    (key) => monthKeyToLabel(key),
  );
  const monthOrder = sortedUnique(bookings.map((b) => b.travelMonthKey));
  const byMonth = monthOrder
    .map((key) => byMonthRaw.find((r) => r.key === key))
    .filter((r): r is TravelDimensionRow => Boolean(r));

  const byLocation = aggregate(
    bookings,
    (b) => b.location,
    (key) => key,
  );

  const byExpenseTypeRaw = aggregate(
    bookings,
    (b) => b.expenseType,
    (key) => key,
  );
  const byExpenseType = EXPENSE_TYPE_ORDER.map(
    (type) => byExpenseTypeRaw.find((r) => r.key === type) ?? { key: type, label: type, bookingCount: 0, totalAmount: 0, avgFare: 0 },
  );

  // Quest2travel has no genuine separate "mode" column ("Nature of Ticket" duplicates
  // "Nature of Transaction" with messy casing/Debit/Credit noise) — aliased to
  // Expense Type per product decision rather than shipping a broken/empty breakdown.
  const byTravelMode = byExpenseType;

  return { generatedAt: '', byEmployee, byMonth, byLocation, byExpenseType, byTravelMode };
}
