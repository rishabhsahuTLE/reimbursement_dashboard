import { useMemo, useState, type ReactNode } from 'react';
import { Dropdown } from './Dropdown';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  sortable?: boolean; // default true
  sortValue: (row: T) => string | number;
  render?: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  defaultSort?: { key: string; direction: 'asc' | 'desc' };
  pageSizeOptions?: number[];
  defaultPageSize?: number;
}

const DEFAULT_PAGE_SIZES = [5, 10, 25, 50, 100];

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  defaultSort,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  defaultPageSize = 5,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSort?.key ?? null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(defaultSort?.direction ?? 'asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const sortColumn = columns.find((c) => c.key === sortKey) ?? null;

  const sortedRows = useMemo(() => {
    if (!sortColumn) return rows;
    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = sortColumn.sortValue(a);
      const bv = sortColumn.sortValue(b);
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [rows, sortColumn, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const clampedPage = Math.min(page, totalPages);
  const startIdx = (clampedPage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIdx, startIdx + pageSize);
  const rangeStart = sortedRows.length === 0 ? 0 : startIdx + 1;
  const rangeEnd = Math.min(startIdx + pageSize, sortedRows.length);

  function toggleSort(col: DataTableColumn<T>) {
    if (col.sortable === false) return;
    if (sortKey === col.key) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDirection('asc');
    }
    setPage(1);
  }

  return (
    <div className="data-table-wrap">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.align === 'right' ? 'num' : undefined}>
                  {col.sortable === false ? (
                    col.label
                  ) : (
                    <button type="button" className="sortable-th" onClick={() => toggleSort(col)}>
                      {col.label}
                      <span className={`sort-icon${sortKey === col.key ? ' active' : ''}`}>
                        {sortKey === col.key ? (sortDirection === 'asc' ? '▲' : '▼') : '⇕'}
                      </span>
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr
                key={getRowKey(row)}
                className={onRowClick ? 'row-clickable' : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                role={onRowClick ? 'button' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') onRowClick(row);
                      }
                    : undefined
                }
              >
                {columns.map((col) => (
                  <td key={col.key} className={col.align === 'right' ? 'num' : undefined}>
                    {col.render ? col.render(row) : String(col.sortValue(row))}
                  </td>
                ))}
              </tr>
            ))}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="caption" style={{ padding: '18px 10px' }}>
                  No rows.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-pagination">
        <div className="table-pagination-size">
          <span className="caption">Rows per page</span>
          <Dropdown
            ariaLabel="Rows per page"
            value={String(pageSize)}
            onChange={(v) => {
              setPageSize(Number(v));
              setPage(1);
            }}
            options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
          />
        </div>
        <div className="table-pagination-range caption">
          {rangeStart}–{rangeEnd} of {sortedRows.length}
        </div>
        <div className="table-pagination-nav">
          <button
            type="button"
            className="ticket-nav"
            aria-label="Previous page"
            disabled={clampedPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ‹
          </button>
          <span className="caption mono">
            Page {clampedPage} / {totalPages}
          </span>
          <button
            type="button"
            className="ticket-nav"
            aria-label="Next page"
            disabled={clampedPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}
