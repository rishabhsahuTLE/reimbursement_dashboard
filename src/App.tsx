import { DashboardLayout } from './components/layout/DashboardLayout';
import { ConsolidatedReportTable } from './components/charts/ConsolidatedReportTable';
import { DepartmentSpendChart } from './components/charts/DepartmentSpendChart';
import { HighVolumeCarousel } from './components/charts/HighVolumeCarousel';
import { ClaimTypeDonutChart } from './components/charts/ClaimTypeDonutChart';
import { TopSpendersWidget } from './components/charts/TopSpendersWidget';
import { ExpenseSummaryLineChart } from './components/charts/ExpenseSummaryLineChart';
import { MonthlyTrendComboChart } from './components/charts/MonthlyTrendComboChart';
import { TravelAnalyticsPanel } from './components/charts/TravelAnalyticsPanel';
import departmentSpend from './data/departmentSpend.json';
import dataQuality from './data/_dataQuality.json';

function App() {
  const generatedAt = new Date(departmentSpend.generatedAt);
  const totalRows = dataQuality.zing.totalRows + dataQuality.quest2travel.totalRows;
  const skippedRows = dataQuality.zing.skippedRows + dataQuality.quest2travel.skippedRows;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1 className="topbar-title">Reimbursement Analytics</h1>
          <div className="topbar-org">TeamLease Edtech · Zing &amp; Quest2Travel</div>
        </div>
        <div className="topbar-meta">
          <div>
            Data as of{' '}
            {generatedAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
          <div>
            {totalRows.toLocaleString('en-IN')} rows parsed
            {skippedRows > 0 ? ` · ${skippedRows} skipped` : ''}
          </div>
        </div>
      </header>

      <DashboardLayout>
        <ConsolidatedReportTable />
        <DepartmentSpendChart />
        <HighVolumeCarousel />
        <ClaimTypeDonutChart />
        <ExpenseSummaryLineChart />
        <TopSpendersWidget />
        <MonthlyTrendComboChart />
        <TravelAnalyticsPanel />
      </DashboardLayout>
    </div>
  );
}

export default App;
