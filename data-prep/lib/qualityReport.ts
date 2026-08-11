export class SheetQualityReport {
  totalRows = 0;
  skippedRows = 0;
  private issues = new Map<string, number>();

  countRow() {
    this.totalRows += 1;
  }

  flag(issue: string) {
    this.skippedRows += 1;
    this.issues.set(issue, (this.issues.get(issue) ?? 0) + 1);
  }

  toJSON() {
    return {
      totalRows: this.totalRows,
      skippedRows: this.skippedRows,
      issues: Object.fromEntries(this.issues),
    };
  }
}
