/**
 * Phân nhóm hàng sheet Overview theo mã G1–G4.
 * Groups Overview sheet rows by G1–G4 codes.
 */

import { GroupedConfigRows, ConfigObjectRawRow } from '../types/config-object.types';

/**
 * Parse mã nhóm từ cột `group` (regex `^G([1-4])`).
 * Parses a group code from the `group` column (regex `^G([1-4])`).
 *
 * @param groupValue - Giá trị cột group / Group column value
 * @returns `G1`–`G4` hoặc `null` nếu không khớp / Group key or null
 */
export function getConfigGroupKey(groupValue: unknown): 'G1' | 'G2' | 'G3' | 'G4' | null {
  const normalizedGroup = String(groupValue ?? '').trim().toUpperCase();
  const match = normalizedGroup.match(/^G([1-4])/);

  if (!match) {
    return null;
  }

  return `G${match[1]}` as 'G1' | 'G2' | 'G3' | 'G4';
}

/**
 * Phân loại rows theo nhóm execution plan.
 * Splits rows into execution plan group buckets.
 *
 * | Mã | Nhóm output |
 * |----|-------------|
 * | G1 | direct_columns |
 * | G2 | mapping_columns |
 * | G3 | label_columns |
 * | G4 | computing_columns |
 *
 * @param rows - Rows đã parse snake_case / Parsed snake_case rows
 * @returns Rows đã phân nhóm / Grouped rows
 */
export function groupConfigRows(rows: ConfigObjectRawRow[]): GroupedConfigRows {
  const grouped: GroupedConfigRows = {
    direct_columns: [],
    mapping_columns: [],
    label_columns: [],
    computing_columns: [],
  };

  for (const row of rows) {
    const groupKey = getConfigGroupKey(row.group);

    if (groupKey === 'G1') {
      grouped.direct_columns.push(row);
    } else if (groupKey === 'G2') {
      grouped.mapping_columns.push(row);
    } else if (groupKey === 'G3') {
      grouped.label_columns.push(row);
    } else if (groupKey === 'G4') {
      grouped.computing_columns.push(row);
    }
  }

  return grouped;
}
