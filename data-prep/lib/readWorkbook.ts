import XLSX from 'xlsx';
import type { RawQuest2travelRow, RawZingRow } from './types';

export function readWorkbook(path: string): {
  zingRows: RawZingRow[];
  questRows: RawQuest2travelRow[];
} {
  const workbook = XLSX.readFile(path, { cellDates: false });

  const zingSheet = workbook.Sheets['Zing'];
  const questSheet = workbook.Sheets['Quest2travel'];
  if (!zingSheet) throw new Error('Sheet "Zing" not found in workbook');
  if (!questSheet) throw new Error('Sheet "Quest2travel" not found in workbook');

  const zingRows = XLSX.utils.sheet_to_json<RawZingRow>(zingSheet, { raw: true, defval: null });
  const questRows = XLSX.utils.sheet_to_json<RawQuest2travelRow>(questSheet, {
    raw: true,
    defval: null,
  });

  return { zingRows, questRows };
}
