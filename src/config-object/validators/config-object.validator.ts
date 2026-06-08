/**
 * Validator Config Object — kiểm tra output fields và sheet mapping.
 * Config Object validator — checks output fields and sheet mapping.
 */

import {
  ComputingColumn,
  ConfigObject,
  DirectColumn,
  LabelColumn,
  MappingColumn,
} from '../types/config-object.types';
import { ValidationError, ValidationResult } from '../types/validation.types';
import { findSheetName } from '../utils/config-object.utils';

const VALID_OUTPUT_GROUPS = new Set(['direct', 'mapping', 'label', 'computing']);

const MAPPING_SHEET_DISPLAY_NAMES: Record<string, string> = {
  model_mapping: 'Model_Mapping',
  shop_mapping: 'Shop_Mapping',
  label_config: 'Label_Config',
};

export type OutputColumnEntry =
  | { path: string; column: DirectColumn }
  | { path: string; column: MappingColumn }
  | { path: string; column: LabelColumn }
  | { path: string; column: ComputingColumn };

/**
 * Kiểm tra giá trị null/empty hoặc placeholder `—`/`-`.
 * Checks for null/empty values or placeholder `—`/`-`.
 */
export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }

  const normalized = String(value).trim();
  return normalized === '' || normalized === '—' || normalized === '-';
}

/**
 * Gom 4 nhóm cột thành danh sách phẳng kèm path để báo lỗi.
 * Flattens four column groups into a list with paths for error reporting.
 */
export function flattenOutputColumns(config: ConfigObject): OutputColumnEntry[] {
  const entries: OutputColumnEntry[] = [];

  config.direct_columns.forEach((column, index) => {
    entries.push({ path: `direct_columns[${index}]`, column });
  });
  config.mapping_columns.forEach((column, index) => {
    entries.push({ path: `mapping_columns[${index}]`, column });
  });
  config.label_columns.forEach((column, index) => {
    entries.push({ path: `label_columns[${index}]`, column });
  });
  config.computing_columns.forEach((column, index) => {
    entries.push({ path: `computing_columns[${index}]`, column });
  });

  return entries;
}

function addError(errors: ValidationError[], field: string, message: string): void {
  errors.push({ field, message, severity: 'error' });
}

function resolveMappingSheetDisplayName(mappingSheet: string): string {
  return MAPPING_SHEET_DISPLAY_NAMES[mappingSheet] ?? mappingSheet;
}

function sheetExistsInWorkbook(availableSheets: string[], mappingSheet: string): boolean {
  const displayName = resolveMappingSheetDisplayName(mappingSheet);
  return Boolean(findSheetName(availableSheets, displayName));
}

/**
 * Validate Config Object theo quy tắc output fields và sheet mapping.
 * Validates a Config Object against output field and sheet mapping rules.
 */
export function validateConfigObject(config: ConfigObject): ValidationResult {
  const errors: ValidationError[] = [];

  if (isEmptyValue(config.config_name)) {
    addError(errors, 'config_name', 'config_name không được để trống');
  }

  if (isEmptyValue(config.sheet_name)) {
    addError(errors, 'sheet_name', 'sheet_name không được để trống');
  }

  const outputColumns = flattenOutputColumns(config);

  if (config.row_count <= 0 || outputColumns.length === 0) {
    addError(errors, 'output_columns', 'Config phải có ít nhất một output column');
  }

  for (const { path, column } of outputColumns) {
    const outputGroup = String((column as { output_group?: string }).output_group ?? '').trim();

    if (!VALID_OUTPUT_GROUPS.has(outputGroup)) {
      addError(
        errors,
        `${path}.output_group`,
        `output_group phải thuộc một trong: direct, mapping, label, computing (nhận: "${outputGroup}")`,
      );
    }

    if (isEmptyValue(column.output_name)) {
      addError(errors, `${path}.output_name`, 'output_name không được để trống');
    }

    if (isEmptyValue(column.output_field)) {
      addError(errors, `${path}.output_field`, 'output_field không được để trống');
    }

    if (outputGroup === 'mapping' || outputGroup === 'label') {
      const mappingColumn = column as MappingColumn | LabelColumn;
      const mappingSheet = String(mappingColumn.mapping_sheet ?? '').trim();

      if (isEmptyValue(mappingSheet)) {
        addError(errors, `${path}.mapping_sheet`, 'mapping_sheet không được để trống');
      } else if (!sheetExistsInWorkbook(config.available_sheets, mappingSheet)) {
        const displayName = resolveMappingSheetDisplayName(mappingSheet);
        addError(
          errors,
          `${path}.mapping_sheet`,
          `Thiếu sheet mapping: ${mappingSheet} (${displayName} không tồn tại trong workbook)`,
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errorCount: errors.length,
    warningCount: 0,
    errors,
    warnings: [],
  };
}
