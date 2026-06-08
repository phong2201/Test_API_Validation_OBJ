/**
 * Type definitions for indexed mapping lookup (G2/G3 resolve by ID).
 */

/** One lookup sheet: ID to field object. */
export type MappingLookupIndex = Record<string, Record<string, unknown>>;

/** All lookup sheets keyed by snake_case name. */
export type MappingLookupsBySheet = Record<string, MappingLookupIndex>;

/**
 * Mapping lookup export result.
 *
 * @property config_name - Source config file name
 * @property mappingLookups - ID-keyed lookup indexes
 * @property availableSheets - Workbook sheet names
 */
export interface MappingLookupResult {
  config_name: string;
  mappingLookups: MappingLookupsBySheet;
  availableSheets?: string[];
}

/** Raw XLSX rows before indexing. */
export type RawSheetRows = Record<string, unknown[]>;
