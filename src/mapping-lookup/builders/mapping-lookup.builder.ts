/**
 * Builder index mapping lookup từ raw sheet rows.
 * Builds indexed mapping lookups from raw sheet rows.
 */

import { toSnakeCase } from '../../common/string.utils';
import { MappingLookupsBySheet, RawSheetRows } from '../types/mapping-lookup.types';

const SHEET_KEY_MAP: Record<string, string> = {
  model_mapping: 'model_mapping',
  shop_mapping: 'shop_mapping',
  label_config: 'label_config',
};

/**
 * Parse target_value: numeric string → number, còn lại giữ string.
 * Parses target_value to number when numeric, otherwise string.
 */
export function parseTargetValue(value: unknown): string | number {
  const str = String(value ?? '').trim();
  if (str === '') {
    return str;
  }
  const num = Number(str);
  if (!Number.isNaN(num) && str !== '') {
    return num;
  }
  return str;
}

/**
 * Build index model_mapping keyed by model_id.
 * Builds model_mapping index keyed by model_id.
 */
export function buildModelMappingIndex(rows: unknown[]): Record<string, Record<string, unknown>> {
  const index: Record<string, Record<string, unknown>> = {};

  for (const row of rows) {
    const record = row as Record<string, unknown>;
    const modelId = String(record.model_id ?? '').trim();
    if (!modelId) {
      continue;
    }

    const fields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (key === 'model_id') {
        continue;
      }
      fields[toSnakeCase(key)] = value;
    }
    index[modelId] = fields;
  }

  return index;
}

/**
 * Build index shop_mapping keyed by shop_id.
 * Builds shop_mapping index keyed by shop_id.
 */
export function buildShopMappingIndex(rows: unknown[]): Record<string, Record<string, unknown>> {
  const index: Record<string, Record<string, unknown>> = {};

  for (const row of rows) {
    const record = row as Record<string, unknown>;
    const shopId = String(record.shop_id ?? '').trim();
    if (!shopId) {
      continue;
    }

    const fields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (key === 'shop_id') {
        continue;
      }
      fields[toSnakeCase(key)] = value;
    }
    index[shopId] = fields;
  }

  return index;
}

/**
 * Build index label_config keyed by label_id, merge nhiều target_field.
 * Builds label_config index keyed by label_id, merging multiple target_fields.
 */
export function buildLabelConfigIndex(rows: unknown[]): Record<string, Record<string, unknown>> {
  const index: Record<string, Record<string, unknown>> = {};

  for (const row of rows) {
    const record = row as Record<string, unknown>;
    const labelId = String(record.label_id ?? '').trim();
    const targetField = String(record.target_field ?? '').trim();
    if (!labelId || !targetField) {
      continue;
    }

    if (!index[labelId]) {
      index[labelId] = {};
    }
    index[labelId][toSnakeCase(targetField)] = parseTargetValue(record.target_value);
  }

  return index;
}

function resolveSheetKey(sheetName: string): string | null {
  const normalized = toSnakeCase(sheetName);
  return SHEET_KEY_MAP[normalized] ?? null;
}

/**
 * Gom raw sheets thành mappingLookups index.
 * Assembles raw sheets into mappingLookups indexes.
 *
 * @param rawSheets - Rows keyed by actual sheet name / Rows keyed by sheet name
 * @returns Index keyed by model_mapping, shop_mapping, label_config
 */
export function buildMappingLookups(rawSheets: RawSheetRows): MappingLookupsBySheet {
  const result: MappingLookupsBySheet = {};

  for (const [sheetName, rows] of Object.entries(rawSheets)) {
    const sheetKey = resolveSheetKey(sheetName);
    if (!sheetKey || !Array.isArray(rows)) {
      continue;
    }

    if (sheetKey === 'model_mapping') {
      result.model_mapping = buildModelMappingIndex(rows);
    } else if (sheetKey === 'shop_mapping') {
      result.shop_mapping = buildShopMappingIndex(rows);
    } else if (sheetKey === 'label_config') {
      result.label_config = buildLabelConfigIndex(rows);
    }
  }

  return result;
}
