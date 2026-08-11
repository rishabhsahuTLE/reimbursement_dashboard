import type { ReactNode } from 'react';

export function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="dashboard-grid">{children}</div>;
}
