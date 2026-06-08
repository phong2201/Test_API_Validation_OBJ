/**
 * Field resolvers for config object columns.
 */

import { ConfigObjectRawRow } from '../types/config-object.types';
import { toSnakeCase } from '../utils/config-object.utils';

/**
 * Resolves `output_field` — prefers explicit value, falls back to snake_case.
 *
 * @param row - Raw Overview row
 * @param outputName - Output column name
 * @returns Resolved output field name
 */
export function resolveOutputField(row: ConfigObjectRawRow, outputName: string): string {
  const explicitField = String(row.output_field ?? '').trim();

  if (explicitField) {
    return explicitField;
  }

  return toSnakeCase(outputName) || toSnakeCase(String(row.source_field ?? ''));
}

/**
 * Classifies a direct column: 1 = product_item, 2 = date/shard, 3 = mapping table.
 *
 * @param row - Raw Overview row
 * @param outputField - Resolved output field
 * @param outputName - Output column name
 * @returns Type code 1, 2, or 3
 */
export function resolveDirectType(row: ConfigObjectRawRow, outputField: string, outputName: string): number {
  const normalizedOutputName = toSnakeCase(outputName);
  const normalizedSourceTable = toSnakeCase(String(row.source_table ?? ''));
  const sourceField = String(row.source_field ?? '').trim().toLowerCase();

  if (normalizedOutputName === 'date' || outputField === 'date' || sourceField === 'shard') {
    return 2;
  }

  if (normalizedSourceTable.includes('product_item_monthly') || normalizedSourceTable.includes('product_item_weekly')) {
    return 1;
  }

  return 3;
}

/**
 * Infers mapping table name from source table or output name heuristics.
 *
 * @param sourceTable - Source table cell value
 * @param outputName - Output column name
 * @returns Mapping table name
 */
export function resolveMappingTable(sourceTable: unknown, outputName: string): string {
  const normalizedSourceTable = toSnakeCase(String(sourceTable ?? ''));
  const normalizedOutputName = toSnakeCase(outputName);

  if (normalizedSourceTable.includes('model')) {
    return 'models';
  }

  if (normalizedSourceTable.includes('shop')) {
    return 'shops';
  }

  if (normalizedSourceTable.includes('label')) {
    return 'label_config';
  }

  if (normalizedOutputName.includes('model')) {
    return 'models';
  }

  return normalizedSourceTable || 'mapping_table';
}
