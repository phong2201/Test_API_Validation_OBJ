/**
 * Type definitions for the config object execution plan pipeline.
 *
 * Solr export runtime uses this plan with mapping lookup (G2/G3) and Solr data (G1/G4).
 */

/**
 * Execution plan written to `{client}_config_object.json`.
 *
 * @property config_name - Source config file name
 * @property sheet_name - Actual Overview sheet name
 * @property row_count - Total mapped column count
 * @property direct_columns - G1 direct columns
 * @property mapping_columns - G2 mapping columns
 * @property label_columns - G3 label columns
 * @property computing_columns - G4 computing columns
 * @property available_sheets - All workbook sheet names
 */
export interface ConfigObject {
  config_name: string;
  sheet_name: string;
  row_count: number;
  direct_columns: DirectColumn[];
  mapping_columns: MappingColumn[];
  label_columns: LabelColumn[];
  computing_columns: ComputingColumn[];
  available_sheets: string[];
}

/**
 * Mapping column (G2) resolved at runtime via mapping lookup JSON.
 *
 * @property output_group - Always `'mapping'`
 * @property source_field - FK from Solr record
 * @property mapping_sheet - Lookup sheet name
 * @property mapping_field - Field to read from lookup row
 * @property is_group_by - Whether column is a group-by field
 */
export interface MappingColumn {
  order: number;
  output_name: string;
  output_field: string;
  output_group: 'mapping';
  source_field: string;
  mapping_sheet: string;
  mapping_field: string;
  is_group_by: boolean;
}

/**
 * Label column (G3) resolved via Label_Config in mapping lookup.
 *
 * @property output_group - Always `'label'`
 * @property source_field - `'labels'` when sheet prefix matches
 * @property mapping_sheet - Label sheet name
 * @property mapping_field - Source field in label sheet
 * @property is_group_by - Whether column is a group-by field
 */
export interface LabelColumn {
  order: number;
  output_name: string;
  output_field: string;
  output_group: 'label';
  source_field: string;
  mapping_sheet: string;
  mapping_field: string;
  is_group_by: boolean;
}

/**
 * Direct column (G1) with direct map, transform, or mapping_table resolve.
 *
 * @property output_group - Always `'direct'`
 * @property source_field - Source Solr field
 * @property transform - Runtime transform name
 * @property mapping_table - Lookup table for type-3 columns
 * @property mapping_field - Field to read from lookup table
 * @property is_group_by - Whether column is a group-by field
 */
export interface DirectColumn {
  order: number;
  output_name: string;
  output_field: string;
  output_group: 'direct';
  source_field: string;
  transform?: string;
  is_group_by: boolean;
  mapping_table?: string;
  mapping_field?: string;
}

/**
 * Resolved formula parameters for computing columns.
 *
 * @property fields - Resolved field names
 * @property formula - Formula with variables substituted
 */
export interface FormulaParams {
  fields: string[];
  formula: string;
}

/**
 * Computing column (G4) resolved after G1–G3.
 *
 * @property output_group - Always `'computing'`
 * @property formula_params - Normalized formula parameters
 * @property is_group_by - Whether column is a group-by field
 */
export interface ComputingColumn {
  order: number;
  output_name: string;
  output_field: string;
  output_group: 'computing';
  formula_params: FormulaParams;
  is_group_by: boolean;
}

/**
 * Service result after writing the export file.
 *
 * @property file_name - Output JSON file name
 * @property file_path - Absolute file path
 * @property payload - Config object payload
 */
export interface ConfigObjectBuildResult {
  file_name: string;
  file_path: string;
  payload: ConfigObject;
}

/** Parsed Overview sheet row with snake_case keys. */
export type ConfigObjectRawRow = Record<string, unknown>;

/**
 * Rows grouped by Overview sheet group codes G1–G4.
 *
 * @property direct_columns - G1 rows
 * @property mapping_columns - G2 rows
 * @property label_columns - G3 rows
 * @property computing_columns - G4 rows
 */
export interface GroupedConfigRows {
  direct_columns: ConfigObjectRawRow[];
  mapping_columns: ConfigObjectRawRow[];
  label_columns: ConfigObjectRawRow[];
  computing_columns: ConfigObjectRawRow[];
}
