/**
 * Builder execution plan config object (không I/O).
 * Builds the config object execution plan (no I/O).
 */

import * as XLSX from 'xlsx';
import { ConfigObject, ConfigObjectRawRow } from '../types/config-object.types';
import { buildFieldReferenceMap } from '../field-reference/field-reference-map.builder';
import { groupConfigRows } from '../grouping/config-row.grouper';
import { mapDirectColumns } from '../mappers/direct-column.mapper';
import { mapMappingColumns } from '../mappers/mapping-column.mapper';
import { mapLabelColumns } from '../mappers/label-column.mapper';
import { mapComputingColumns } from '../mappers/computing-column.mapper';

/**
 * Gom pipeline domain: field map → group → 4 mapper → execution plan.
 * Assembles the domain pipeline: field map → group → 4 mappers → config object.
 *
 * Thứ tự / Pipeline order:
 * 1. `buildFieldReferenceMap(normalizedRows)`
 * 2. `groupConfigRows(normalizedRows)`
 * 3. `mapDirectColumns`, `mapMappingColumns`, `mapLabelColumns`, `mapComputingColumns`
 * 4. Tính `row_count` và assemble `ConfigObject`
 *
 * @param workbook - Workbook config client / Client config workbook
 * @param configFileName - Tên file config gốc / Source config file name
 * @param overviewSheetName - Tên sheet Overview / Overview sheet name
 * @param normalizedRows - Rows đã parse / Parsed Overview rows
 * @returns Execution plan đầy đủ / Complete config object
 */
export function buildConfigObject(
  workbook: XLSX.WorkBook,
  configFileName: string,
  overviewSheetName: string,
  normalizedRows: ConfigObjectRawRow[],
): ConfigObject {
  const fieldReferenceMap = buildFieldReferenceMap(normalizedRows);
  const groupedRows = groupConfigRows(normalizedRows);
  const directColumns = mapDirectColumns(groupedRows.direct_columns);
  const mappingColumns = mapMappingColumns(groupedRows.mapping_columns);
  const labelColumns = mapLabelColumns(groupedRows.label_columns);
  const computingColumns = mapComputingColumns(groupedRows.computing_columns, fieldReferenceMap);

  return {
    config_name: configFileName,
    sheet_name: overviewSheetName,
    row_count:
      groupedRows.direct_columns.length +
      groupedRows.mapping_columns.length +
      groupedRows.label_columns.length +
      groupedRows.computing_columns.length,
    direct_columns: directColumns,
    mapping_columns: mappingColumns,
    label_columns: labelColumns,
    computing_columns: computingColumns,
    available_sheets: workbook.SheetNames,
  };
}
