/**
 * Mapper cột direct (nhóm G1).
 * Mapper for direct columns (G1 group).
 */

import { DirectColumn, ConfigObjectRawRow } from '../types/config-object.types';
import { resolveDirectType, resolveMappingTable, resolveOutputField } from '../resolvers/config-field.resolver';
import { toBoolean } from '../utils/config-object.utils';

/**
 * Map rows G1 thành `DirectColumn[]` theo loại 1/2/3.
 * Maps G1 rows to `DirectColumn[]` based on direct type 1/2/3.
 *
 * Runtime: map thẳng Solr, `transform`, hoặc `mapping_table` + `mapping_field`.
 * Runtime: direct Solr map, transform, or mapping_table + mapping_field resolve.
 *
 * @param rows - Rows nhóm G1 / G1 group rows
 * @returns Cột direct đã map / Mapped direct columns
 */
export function mapDirectColumns(rows: ConfigObjectRawRow[]): DirectColumn[] {
  return rows.map((row) => {
    const outputName = String(row.output_field_name ?? '').trim();
    const sourceField = String(row.source_field ?? '').trim();
    const outputField = resolveOutputField(row, outputName);
    const type = resolveDirectType(row, outputField, outputName);
    const order = Number(row.no) || 0;
    const baseColumn: DirectColumn = {
      order,
      output_name: outputName,
      output_field: outputField,
      output_group: 'direct',
      source_field: sourceField,
      is_group_by: toBoolean(row.group_by_field),
    };

    if (type === 2) {
      return {
        ...baseColumn,
        source_field: sourceField || 'shard',
        transform: 'format_month',
        is_group_by: toBoolean(row.group_by_field),
      };
    }

    if (type === 3) {
      return {
        ...baseColumn,
        mapping_table: resolveMappingTable(row.source_table, outputName),
        mapping_field: sourceField,
      };
    }

    return baseColumn;
  });
}
