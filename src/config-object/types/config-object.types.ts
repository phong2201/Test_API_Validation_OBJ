/**
 * Kiểu dữ liệu execution plan (sheet Overview → JSON config object).
 * Type definitions for the config object execution plan pipeline.
 *
 * Runtime export Solr dùng plan này kết hợp mapping lookup (G2/G3) và Solr data (G1/G4).
 * Solr export runtime uses this plan with mapping lookup (G2/G3) and Solr data (G1/G4).
 */

/**
 * Execution plan JSON ghi ra file `{client}_config_object.json`.
 * Execution plan written to `{client}_config_object.json`.
 *
 * @property config_name - Tên file config gốc trên Drive / Source config file name
 * @property sheet_name - Tên sheet Overview thực tế / Actual Overview sheet name
 * @property row_count - Tổng số cột đã map / Total mapped column count
 * @property direct_columns - Cột nhóm G1 — resolve trực tiếp/transform/DB / G1 direct columns
 * @property mapping_columns - Cột nhóm G2 — tra mapping-lookup JSON / G2 mapping columns
 * @property label_columns - Cột nhóm G3 — tra Label_Config lookup / G3 label columns
 * @property computing_columns - Cột nhóm G4 — công thức sau G1–G3 / G4 computing columns
 * @property available_sheets - Danh sách sheet trong workbook / All workbook sheet names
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
 * Cột mapping (nhóm G2) — runtime tra `{client}_mapping_lookup.json`.
 * Mapping column (G2) resolved at runtime via mapping lookup JSON.
 *
 * @property output_group - Luôn `'mapping'` / Always `'mapping'`
 * @property source_field - FK từ Solr (vd. `model_id`) / FK from Solr record
 * @property mapping_sheet - Sheet lookup snake_case / Lookup sheet name
 * @property mapping_field - Cột tra trong lookup / Field to read from lookup row
 * @property is_group_by - Có group-by không (`Y`/`y`) / Whether column is a group-by field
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
 * Cột label (nhóm G3) — runtime tra Label_Config trong mapping lookup.
 * Label column (G3) resolved via Label_Config in mapping lookup.
 *
 * @property output_group - Luôn `'label'` / Always `'label'`
 * @property source_field - `'labels'` khi sheet bắt đầu `label_` / `'labels'` when sheet prefix matches
 * @property mapping_sheet - Sheet label snake_case / Label sheet name
 * @property mapping_field - Cột nguồn trong sheet label / Source field in label sheet
 * @property is_group_by - Có group-by không (`Y`/`y`) / Whether column is a group-by field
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
 * Cột direct (nhóm G1) — map thẳng, transform, hoặc mapping_table.
 * Direct column (G1) with direct map, transform, or mapping_table resolve.
 *
 * @property output_group - Luôn `'direct'` / Always `'direct'`
 * @property source_field - Trường nguồn Solr / Source Solr field
 * @property transform - Runtime transform (vd. `format_month`) / Runtime transform name
 * @property mapping_table - Bảng tra DB/lookup / Lookup table for type-3 columns
 * @property mapping_field - Cột tra trong bảng / Field to read from lookup table
 * @property is_group_by - Có group-by không (`Y`/`y`) / Whether column is a group-by field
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
 * Tham số công thức computing sau khi resolve biến.
 * Resolved formula parameters for computing columns.
 *
 * @property fields - Danh sách field đã resolve / Resolved field names
 * @property formula - Công thức sau thay thế biến / Formula with variables substituted
 */
export interface FormulaParams {
  fields: string[];
  formula: string;
}

/**
 * Cột computing (nhóm G4) — resolve sau G1–G3.
 * Computing column (G4) resolved after G1–G3.
 *
 * @property output_group - Luôn `'computing'` / Always `'computing'`
 * @property formula_params - Biến và công thức đã chuẩn hóa / Normalized formula parameters
 * @property is_group_by - Có group-by không (`Y`/`y`) / Whether column is a group-by field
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
 * Kết quả trả về từ service sau khi ghi file export.
 * Service result after writing the export file.
 *
 * @property file_name - Tên file JSON / Output JSON file name
 * @property file_path - Đường dẫn tuyệt đối file / Absolute file path
 * @property payload - Execution plan / Config object payload
 */
export interface ConfigObjectBuildResult {
  file_name: string;
  file_path: string;
  payload: ConfigObject;
}

/** Một dòng sheet Overview sau parse, key đã snake_case. / Parsed Overview sheet row with snake_case keys. */
export type ConfigObjectRawRow = Record<string, unknown>;

/**
 * Các nhóm hàng sau khi phân loại G1–G4.
 * Rows grouped by Overview sheet group codes G1–G4.
 *
 * @property direct_columns - Hàng G1 / G1 rows
 * @property mapping_columns - Hàng G2 / G2 rows
 * @property label_columns - Hàng G3 / G3 rows
 * @property computing_columns - Hàng G4 / G4 rows
 */
export interface GroupedConfigRows {
  direct_columns: ConfigObjectRawRow[];
  mapping_columns: ConfigObjectRawRow[];
  label_columns: ConfigObjectRawRow[];
  computing_columns: ConfigObjectRawRow[];
}
