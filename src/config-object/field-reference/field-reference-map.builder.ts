/**
 * Xây từ điển tham chiếu field cho cột computing (G4).
 * Builds a field reference map for computing columns (G4).
 */

import { ConfigObjectRawRow } from '../types/config-object.types';
import { resolveOutputField } from '../resolvers/config-field.resolver';
import { toSnakeCase } from '../utils/config-object.utils';

/**
 * Tạo map `output_field_name` (lowercase) → field đã resolve.
 * Builds a map of lowercase `output_field_name` → resolved field.
 *
 * @param normalizedRows - Toàn bộ rows Overview / All Overview rows
 * @returns Map tra cứu biến công thức / Formula variable lookup map
 */
export function buildFieldReferenceMap(normalizedRows: ConfigObjectRawRow[]): Map<string, string> {
  const fieldReferenceMap = new Map<string, string>();

  for (const row of normalizedRows) {
    const outName = String(row.output_field_name ?? '').trim();

    if (outName) {
      let mappedValue = '';
      const sourceField = String(row.source_field ?? '').trim();

      if (sourceField && sourceField !== '-') {
        mappedValue = toSnakeCase(sourceField);
      } else {
        mappedValue = resolveOutputField(row, outName);
      }

      fieldReferenceMap.set(outName.toLowerCase(), mappedValue);
    }
  }

  return fieldReferenceMap;
}
