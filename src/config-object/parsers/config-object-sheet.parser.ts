/**
 * Parse sheet Overview thành rows snake_case.
 * Parses the Overview sheet into snake_case rows.
 */

import * as XLSX from 'xlsx';
import { ConfigObjectRawRow } from '../types/config-object.types';
import { normalizeHeaders } from '../utils/config-object.utils';

/**
 * Đọc sheet Overview: bỏ 2 dòng đầu, header row 1, filter dòng trống.
 * Reads the Overview sheet: skips first 2 rows, uses row 1 as header, filters empty rows.
 *
 * @param sheet - Worksheet Overview / Overview worksheet
 * @returns Rows với key snake_case / Rows with snake_case keys
 */
export function parseSheetToSnakeCaseRows(sheet: XLSX.WorkSheet): ConfigObjectRawRow[] {
  const sheetRows = XLSX.utils.sheet_to_json(sheet, {
    range: 2,
    header: 1,
    defval: '',
  }) as unknown[][];

  if (sheetRows.length === 0) {
    return [];
  }

  const headerRow = sheetRows.shift() ?? [];
  const headers = normalizeHeaders(headerRow);

  return sheetRows
    .filter((row) => row.some((cell) => cell !== '' && cell !== null && cell !== undefined))
    .map((row) =>
      headers.reduce((accumulator, header, index) => {
        accumulator[header] = row[index] ?? '';
        return accumulator;
      }, {} as ConfigObjectRawRow),
    );
}
