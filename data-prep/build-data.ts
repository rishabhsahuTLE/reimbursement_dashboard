import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readWorkbook } from './lib/readWorkbook';
import { readDepartmentBudgets } from './lib/budgetSource';
import { normalizeQuestRows, normalizeZingRows } from './lib/normalizeRows';
import { SheetQualityReport } from './lib/qualityReport';
import type { DataQualityJson } from './lib/types';

import { buildClaimTypeDistribution } from './transforms/claimTypeDistribution';
import { buildConsolidatedReport } from './transforms/consolidatedReport';
import { buildDepartmentSpend } from './transforms/departmentSpend';
import { buildExpenseTimeline } from './transforms/expenseTimeline';
import { buildMonthlyTrend } from './transforms/monthlyTrend';
import { buildTopSpenders } from './transforms/topSpenders';
import { buildTravelAnalytics } from './transforms/travelAnalytics';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE_XLSX = join(__dirname, '..', 'source-data', 'Employee Dashboard .xlsx');
const BUDGET_XLSX = join(__dirname, '..', 'source-data', 'Employee Travel Dashboard.xlsx');
const OUT_DIR = join(__dirname, '..', 'src', 'data');

function writeJson(name: string, data: unknown) {
  const withTimestamp = { ...(data as Record<string, unknown>), generatedAt: new Date().toISOString() };
  writeFileSync(join(OUT_DIR, name), JSON.stringify(withTimestamp, null, 2) + '\n', 'utf-8');
  console.log(`wrote src/data/${name}`);
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  console.log(`Reading ${SOURCE_XLSX}`);
  const { zingRows, questRows } = readWorkbook(SOURCE_XLSX);

  const zingReport = new SheetQualityReport();
  const questReport = new SheetQualityReport();

  const claims = normalizeZingRows(zingRows, zingReport);
  const bookings = normalizeQuestRows(questRows, questReport);

  console.log(`Zing: ${claims.length}/${zingReport.totalRows} rows usable`);
  console.log(`Quest2travel: ${bookings.length}/${questReport.totalRows} rows usable`);

  const departmentBudgets = readDepartmentBudgets(BUDGET_XLSX);
  console.log(`Budget workbook: real budget loaded for ${departmentBudgets.size} department(s)`);

  writeJson('departmentSpend.json', buildDepartmentSpend(claims, bookings, departmentBudgets));
  writeJson('consolidatedReport.json', buildConsolidatedReport(claims));
  writeJson('topSpenders.json', buildTopSpenders(claims));
  writeJson('claimTypeDistribution.json', buildClaimTypeDistribution(claims, bookings));
  writeJson('expenseTimeline.json', buildExpenseTimeline(claims));
  writeJson('monthlyTrend.json', buildMonthlyTrend(claims));
  writeJson('travelAnalytics.json', buildTravelAnalytics(bookings));

  const dataQuality: DataQualityJson = {
    generatedAt: new Date().toISOString(),
    zing: zingReport.toJSON(),
    quest2travel: questReport.toJSON(),
  };
  writeFileSync(join(OUT_DIR, '_dataQuality.json'), JSON.stringify(dataQuality, null, 2) + '\n', 'utf-8');
  console.log('wrote src/data/_dataQuality.json');
}

main();
