// Source dates mix Excel serials (epoch 1899-12-30, absorbing Excel's 1900 leap-year bug)
// and text DD-MM-YYYY / DD.MM.YYYY strings, inconsistently per column. One parser handles both.
export function parseFlexibleDate(value: string | number | null | undefined): Date | null {
  if (value == null || value === '') return null;

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null;
    return new Date(Date.UTC(1899, 11, 30) + value * 86400000);
  }

  const s = value.trim();
  if (!s) return null;

  const dmy = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    return new Date(Date.UTC(year, month - 1, day));
  }

  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  }

  const asNumber = Number(s);
  if (Number.isFinite(asNumber) && asNumber > 0) {
    return new Date(Date.UTC(1899, 11, 30) + asNumber * 86400000);
  }

  return null;
}

export function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function yearKey(d: Date): string {
  return String(d.getUTCFullYear());
}

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function monthKeyToLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} ${year}`;
}

export function sortedUnique(keys: string[]): string[] {
  return Array.from(new Set(keys)).sort();
}
