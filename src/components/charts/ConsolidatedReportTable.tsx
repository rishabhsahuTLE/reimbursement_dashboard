import { useMemo, useState } from 'react';
import { Card } from '../layout/Card';
import { DataTable, type DataTableColumn } from '../common/DataTable';
import { Dropdown } from '../common/Dropdown';
import { FilterDrawer } from '../common/FilterDrawer';
import { formatINR, formatINRCompact } from '../../utils/format';
import consolidatedReport from '../../data/consolidatedReport.json';

type ReportRow = (typeof consolidatedReport.rows)[number];

const ALL_ROWS = consolidatedReport.rows;

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function periodLabel(key: string): string {
  const [year, month] = key.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} '${year.slice(2)}`;
}

// TeamLease's fiscal year runs April→March — "26-27" means Apr 2026-Mar 2027.
function financialYear(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const fyStart = month >= 4 ? year : year - 1;
  return `${String(fyStart).slice(2)}-${String(fyStart + 1).slice(2)}`;
}

function distinctSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

const FY_OPTIONS = distinctSorted(ALL_ROWS.map((r) => financialYear(r.monthKey)));
const CLAIM_TYPE_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.claimType));
const CLAIM_SUBTYPE_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.claimSubType));
const DEPARTMENT_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.department));
const LOCATION_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.location));
const GRADE_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.grade));
const CLAIM_STATUS_OPTIONS = distinctSorted(ALL_ROWS.map((r) => r.claimStatus));
const EMPLOYEE_OPTIONS = Array.from(new Map(ALL_ROWS.map((r) => [r.empCode, r.employeeName])).entries()).sort(
  (a, b) => a[1].localeCompare(b[1]),
);

interface Filters {
  entity: 'TLE' | 'TLEF';
  fy: string;
  search: string;
  employee: string;
  claimType: string;
  claimSubType: string;
  department: string;
  location: string;
  grade: string;
  claimStatus: string;
  violation: 'all' | 'violated' | 'not_violated';
  bookingStatus: 'all' | 'booked' | 'not_booked';
  postingStatus: 'all' | 'not_set';
}

const DEFAULT_FILTERS: Filters = {
  entity: 'TLE',
  fy: 'all',
  search: '',
  employee: 'all',
  claimType: 'all',
  claimSubType: 'all',
  department: 'all',
  location: 'all',
  grade: 'all',
  claimStatus: 'all',
  violation: 'all',
  bookingStatus: 'all',
  postingStatus: 'all',
};

function applyFilters(rows: ReportRow[], f: Filters): ReportRow[] {
  // No source data is tagged by legal entity — everything on hand is effectively
  // "TLE". TLEF has no rows anywhere in this dataset, so it always returns empty
  // rather than silently showing TLE's numbers under the wrong entity.
  if (f.entity === 'TLEF') return [];

  const q = f.search.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.fy !== 'all' && financialYear(r.monthKey) !== f.fy) return false;
    if (q) {
      const haystack = `${r.empCode} ${r.employeeName} ${r.claimId} ${r.billNo}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (f.employee !== 'all' && r.empCode !== f.employee) return false;
    if (f.claimType !== 'all' && r.claimType !== f.claimType) return false;
    if (f.claimSubType !== 'all' && r.claimSubType !== f.claimSubType) return false;
    if (f.department !== 'all' && r.department !== f.department) return false;
    if (f.location !== 'all' && r.location !== f.location) return false;
    if (f.grade !== 'all' && r.grade !== f.grade) return false;
    if (f.claimStatus !== 'all' && r.claimStatus !== f.claimStatus) return false;
    if (f.violation !== 'all' && (f.violation === 'violated') !== r.isViolation) return false;
    if (f.bookingStatus !== 'all') {
      const wantBooked = f.bookingStatus === 'booked';
      if ((r.bookingStatus === 'Booked') !== wantBooked) return false;
    }
    if (f.postingStatus !== 'all' && r.postingStatus !== 'Not set') return false;
    return true;
  });
}

function computeKpis(rows: ReportRow[]) {
  const totalClaimAmount = rows.reduce((s, r) => s + r.claimAmount, 0);
  const approvedAmount = rows.reduce((s, r) => s + r.actionAmount, 0);
  const approvalRate = totalClaimAmount > 0 ? (approvedAmount / totalClaimAmount) * 100 : 0;
  return {
    totalClaimAmount,
    approvedAmount,
    approvalRate,
    totalClaims: rows.length,
    employees: new Set(rows.map((r) => r.empCode)).size,
    violations: rows.filter((r) => r.isViolation).length,
  };
}

const CSV_COLUMNS: { label: string; get: (r: ReportRow) => string }[] = [
  { label: 'Claim Id', get: (r) => r.claimId },
  { label: 'EmpCode', get: (r) => r.empCode },
  { label: 'Employee', get: (r) => r.employeeName },
  { label: 'Department', get: (r) => r.department },
  { label: 'Location', get: (r) => r.location },
  { label: 'Grade', get: (r) => r.grade },
  { label: 'Type', get: (r) => r.claimType },
  { label: 'Sub Type', get: (r) => r.claimSubType },
  { label: 'Month', get: (r) => periodLabel(r.monthKey) },
  { label: 'Bill', get: (r) => String(r.billAmount) },
  { label: 'Claim', get: (r) => String(r.claimAmount) },
  { label: 'Approved', get: (r) => String(r.actionAmount) },
  { label: 'Status', get: (r) => r.claimStatus },
  { label: 'Violation', get: (r) => (r.isViolation ? 'Violated' : 'Not Violated') },
];

function exportCsv(rows: ReportRow[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [CSV_COLUMNS.map((c) => esc(c.label)).join(',')];
  for (const r of rows) lines.push(CSV_COLUMNS.map((c) => esc(c.get(r))).join(','));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `consolidated-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function FilterIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3v12M6 11l6 6 6-6M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const columns: DataTableColumn<ReportRow>[] = [
  { key: 'claimId', label: 'Claim Id', sortValue: (r) => r.claimId },
  { key: 'empCode', label: 'EmpCode', sortValue: (r) => r.empCode },
  { key: 'employeeName', label: 'Employee', sortValue: (r) => r.employeeName },
  { key: 'department', label: 'Department', sortValue: (r) => r.department },
  { key: 'location', label: 'Location', sortValue: (r) => r.location },
  { key: 'grade', label: 'Grade', sortValue: (r) => r.grade },
  { key: 'claimType', label: 'Type', sortValue: (r) => r.claimType },
  { key: 'claimSubType', label: 'Sub Type', sortValue: (r) => r.claimSubType },
  {
    key: 'monthKey',
    label: 'Month',
    sortValue: (r) => r.monthKey,
    render: (r) => periodLabel(r.monthKey),
  },
  {
    key: 'billAmount',
    label: 'Bill ₹',
    align: 'right',
    sortValue: (r) => r.billAmount,
    render: (r) => formatINR(r.billAmount),
  },
  {
    key: 'claimAmount',
    label: 'Claim ₹',
    align: 'right',
    sortValue: (r) => r.claimAmount,
    render: (r) => formatINR(r.claimAmount),
  },
  {
    key: 'actionAmount',
    label: 'Approved ₹',
    align: 'right',
    sortValue: (r) => r.actionAmount,
    render: (r) => formatINR(r.actionAmount),
  },
  { key: 'claimStatus', label: 'Status', sortValue: (r) => r.claimStatus },
  {
    key: 'isViolation',
    label: 'Violation',
    sortValue: (r) => (r.isViolation ? 1 : 0),
    render: (r) => (
      <span className={r.isViolation ? 'text-critical' : 'text-muted'}>
        {r.isViolation ? 'Violated' : 'Not Violated'}
      </span>
    ),
  },
];

export function ConsolidatedReportTable() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function setFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  const filteredRows = useMemo(() => applyFilters(ALL_ROWS, filters), [filters]);
  const kpis = useMemo(() => computeKpis(filteredRows), [filteredRows]);

  return (
    <>
      <Card
        title="Report overview"
        subtitle="Entity, year, search, and the filter drawer all apply to the consolidated report below"
        span={12}
      >
        <div className="report-controls">
          <div className="report-control-group">
            <label>Entity</label>
            <Dropdown
              ariaLabel="Entity"
              value={filters.entity}
              onChange={(v) => setFilter('entity', v)}
              options={[
                { value: 'TLE', label: 'TLE' },
                { value: 'TLEF', label: 'TLEF' },
              ]}
            />
          </div>
          <div className="report-control-group">
            <label>Year</label>
            <Dropdown
              ariaLabel="Financial year"
              value={filters.fy}
              onChange={(v) => setFilter('fy', v)}
              options={[{ value: 'all', label: 'All years' }, ...FY_OPTIONS.map((fy) => ({ value: fy, label: fy }))]}
            />
          </div>
          <input
            type="text"
            className="search-input"
            style={{ maxWidth: 260 }}
            placeholder="Search emp / name / claim id / bill no"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
          <div className="report-control-spacer" />
          <div className="report-actions">
            <button type="button" className="btn-outline" onClick={() => setDrawerOpen(true)}>
              <FilterIcon /> Filter
            </button>
            <button type="button" className="btn-outline" onClick={() => exportCsv(filteredRows)}>
              <DownloadIcon /> Export
            </button>
          </div>
        </div>

        <div className="kpi-row">
          <div className="kpi-tile">
            <div className="kpi-label">Total claim amount</div>
            <div className="kpi-value">{formatINRCompact(kpis.totalClaimAmount)}</div>
          </div>
          <div className="kpi-tile">
            <div className="kpi-label">Approved amount</div>
            <div className="kpi-value">{formatINRCompact(kpis.approvedAmount)}</div>
          </div>
          <div className="kpi-tile">
            <div className="kpi-label">Approval rate</div>
            <div className="kpi-value">{kpis.approvalRate.toFixed(1)}%</div>
          </div>
          <div className="kpi-tile">
            <div className="kpi-label">Total claims</div>
            <div className="kpi-value">{kpis.totalClaims.toLocaleString('en-IN')}</div>
          </div>
          <div className="kpi-tile">
            <div className="kpi-label">Employees</div>
            <div className="kpi-value">{kpis.employees.toLocaleString('en-IN')}</div>
          </div>
          <div className="kpi-tile">
            <div className="kpi-label">Violations</div>
            <div className="kpi-value text-critical">{kpis.violations.toLocaleString('en-IN')}</div>
          </div>
        </div>

        {filters.entity === 'TLEF' && (
          <p className="caption" style={{ marginTop: 10 }}>
            No claims are tagged under a "TLEF" entity anywhere in the source data — this dataset only covers TLE, so
            switching to TLEF intentionally shows nothing rather than a guess.
          </p>
        )}
      </Card>

      {drawerOpen && (
        <FilterDrawer title="Select Filters" onClose={() => setDrawerOpen(false)}>
          <div className="drawer-field">
            <label>Employee</label>
            <Dropdown
              ariaLabel="Employee"
              value={filters.employee}
              onChange={(v) => setFilter('employee', v)}
              options={[
                { value: 'all', label: 'All Employees' },
                ...EMPLOYEE_OPTIONS.map(([empCode, name]) => ({ value: empCode, label: `${name} (${empCode})` })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Claim Type</label>
            <Dropdown
              ariaLabel="Claim type"
              value={filters.claimType}
              onChange={(v) => setFilter('claimType', v)}
              options={[
                { value: 'all', label: 'All Claim Types' },
                ...CLAIM_TYPE_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Claim Sub Type</label>
            <Dropdown
              ariaLabel="Claim sub type"
              value={filters.claimSubType}
              onChange={(v) => setFilter('claimSubType', v)}
              options={[
                { value: 'all', label: 'All Sub Types' },
                ...CLAIM_SUBTYPE_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Department</label>
            <Dropdown
              ariaLabel="Department"
              value={filters.department}
              onChange={(v) => setFilter('department', v)}
              options={[
                { value: 'all', label: 'All Departments' },
                ...DEPARTMENT_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Location</label>
            <Dropdown
              ariaLabel="Location"
              value={filters.location}
              onChange={(v) => setFilter('location', v)}
              options={[
                { value: 'all', label: 'All Locations' },
                ...LOCATION_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Grade</label>
            <Dropdown
              ariaLabel="Grade"
              value={filters.grade}
              onChange={(v) => setFilter('grade', v)}
              options={[{ value: 'all', label: 'All Grades' }, ...GRADE_OPTIONS.map((v) => ({ value: v, label: v }))]}
            />
          </div>
          <div className="drawer-field">
            <label>Claim Status</label>
            <Dropdown
              ariaLabel="Claim status"
              value={filters.claimStatus}
              onChange={(v) => setFilter('claimStatus', v)}
              options={[
                { value: 'all', label: 'All Status' },
                ...CLAIM_STATUS_OPTIONS.map((v) => ({ value: v, label: v })),
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Violation</label>
            <Dropdown
              ariaLabel="Violation"
              value={filters.violation}
              onChange={(v) => setFilter('violation', v)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'violated', label: 'Violated' },
                { value: 'not_violated', label: 'Not Violated' },
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Booking Status</label>
            <Dropdown
              ariaLabel="Booking status"
              value={filters.bookingStatus}
              onChange={(v) => setFilter('bookingStatus', v)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'booked', label: 'Booked' },
                { value: 'not_booked', label: 'Not booked' },
              ]}
            />
          </div>
          <div className="drawer-field">
            <label>Posting Status</label>
            <Dropdown
              ariaLabel="Posting status"
              value={filters.postingStatus}
              onChange={(v) => setFilter('postingStatus', v)}
              options={[
                { value: 'all', label: 'All' },
                { value: 'not_set', label: 'Not set' },
              ]}
            />
            <p className="caption" style={{ marginTop: 6 }}>
              Not populated in the source data for any row.
            </p>
          </div>
        </FilterDrawer>
      )}

      <Card
        title="Consolidated report"
        subtitle={`${filteredRows.length.toLocaleString('en-IN')} of ${ALL_ROWS.length.toLocaleString('en-IN')} Zing claims · click a column to sort`}
        span={12}
      >
        <DataTable
          columns={columns}
          rows={filteredRows}
          getRowKey={(r) => r.claimId}
          defaultSort={{ key: 'monthKey', direction: 'desc' }}
          defaultPageSize={25}
        />
      </Card>
    </>
  );
}
