/**
 * Kiểu dữ liệu mapping lookup index (tra cứu G2/G3 theo ID).
 * Type definitions for indexed mapping lookup (G2/G3 resolve by ID).
 */

/** Một sheet lookup: ID → object fields. / One lookup sheet: ID to field object. */
export type MappingLookupIndex = Record<string, Record<string, unknown>>;

/** Tất cả sheet lookup keyed snake_case. / All lookup sheets keyed by snake_case name. */
export type MappingLookupsBySheet = Record<string, MappingLookupIndex>;

/**
 * Kết quả export mapping lookup JSON.
 * Mapping lookup export result.
 *
 * @property config_name - Tên file config gốc / Source config file name
 * @property mappingLookups - Index tra cứu theo ID / ID-keyed lookup indexes
 * @property availableSheets - Sheet names trong workbook / Workbook sheet names
 */
export interface MappingLookupResult {
  config_name: string;
  mappingLookups: MappingLookupsBySheet;
  availableSheets?: string[];
}

/** Raw rows từ XLSX sheet trước khi index. / Raw XLSX rows before indexing. */
export type RawSheetRows = Record<string, unknown[]>;
