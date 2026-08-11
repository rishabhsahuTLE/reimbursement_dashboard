const compactFmt = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  compactDisplay: 'short',
  maximumFractionDigits: 1,
});

const fullFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatINR(amount: number): string {
  return `₹${fullFmt.format(amount)}`;
}

export function formatINRCompact(amount: number): string {
  return `₹${compactFmt.format(amount)}`;
}

export function formatNumber(n: number): string {
  return fullFmt.format(n);
}

export function formatPct(n: number | null): string {
  if (n == null) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}%`;
}
