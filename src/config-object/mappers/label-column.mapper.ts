/**
 * Mapper cột label (nhóm G3).
 * Mapper for label columns (G3 group).
 */

import { LabelColumn, ConfigObjectRawRow } from '../types/config-object.types';
import { resolveOutputField } from '../resolvers/config-field.resolver';
import { toBoolean, toSnakeCase } from '../utils/config-object.utils';

/**
 * Map rows G3 thành `LabelColumn[]`.
 * Maps G3 rows to `LabelColumn[]`.
 *
 * Runtime tra Label_Config trong `{client}_mapping_lookup.json`.
 * Runtime resolves via Label_Config in mapping lookup JSON.
 *
 * @param rows - Rows nhóm G3 / G3 group rows
 * @returns Cột label đã map / Mapped label columns
 */
export function mapLabelColumns(rows: ConfigObjectRawRow[]): LabelColumn[] {
  return rows.map((row) => {
    const outputName = String(row.output_field_name ?? '').trim();
    const outputField = resolveOutputField(row, outputName);
    const order = Number(row.no) || 0;
    const labelSheet = toSnakeCase(String(row.source_table ?? ''));
    const mappingField = String(row.source_field ?? '').trim();

    let sourceField = '';
    if (labelSheet.startsWith('label_')) {
      sourceField = 'labels';
    }

    return {
      order,
      output_name: outputName,
      output_field: outputField,
      output_group: 'label',
      source_field: sourceField,
      mapping_sheet: labelSheet,
      mapping_field: mappingField,
      is_group_by: toBoolean(row.group_by_field),
    };
  });
}
