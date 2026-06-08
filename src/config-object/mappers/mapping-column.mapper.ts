/**
 * Mapper for mapping columns (G2 group).
 */

import { MappingColumn, ConfigObjectRawRow } from '../types/config-object.types';
import { resolveOutputField } from '../resolvers/config-field.resolver';
import { toBoolean, toSnakeCase } from '../utils/config-object.utils';

/**
 * Maps G2 rows to `MappingColumn[]`.
 *
 * Runtime resolves via mapping lookup JSON using mapping_sheet + mapping_field.
 *
 * @param rows - G2 group rows
 * @returns Mapped mapping columns
 */
export function mapMappingColumns(rows: ConfigObjectRawRow[]): MappingColumn[] {
  return rows.map((row) => {
    const outputName = String(row.output_field_name ?? '').trim();
    const rawSourceField = String(row.source_field ?? '').trim();
    const outputField = resolveOutputField(row, outputName);
    const order = Number(row.no) || 0;
    const mappingSheet = toSnakeCase(String(row.source_table ?? ''));

    let sourceField = '';
    if (mappingSheet.endsWith('_mapping')) {
      sourceField = mappingSheet.replace('_mapping', '_id');
    } else {
      sourceField = 'model_id';
    }

    return {
      order,
      output_name: outputName,
      output_field: outputField,
      output_group: 'mapping',
      source_field: sourceField,
      mapping_sheet: mappingSheet,
      mapping_field: rawSourceField,
      is_group_by: toBoolean(row.group_by_field),
    };
  });
}
