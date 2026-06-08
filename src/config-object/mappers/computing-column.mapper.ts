/**
 * Mapper for computing columns (G4 group).
 */

import { ComputingColumn, ConfigObjectRawRow } from '../types/config-object.types';
import { resolveOutputField } from '../resolvers/config-field.resolver';
import { toBoolean, toSnakeCase } from '../utils/config-object.utils';

/**
 * Maps G4 rows to `ComputingColumn[]` — parses and resolves formulas.
 *
 * Resolved at runtime after G1–G3 columns.
 *
 * @param rows - G4 group rows
 * @param fieldMap - Field reference map
 * @returns Mapped computing columns
 */
export function mapComputingColumns(
  rows: ConfigObjectRawRow[],
  fieldMap: Map<string, string>,
): ComputingColumn[] {
  return rows.map((row) => {
    const outputName = String(row.output_field_name ?? '').trim();
    const outputField = resolveOutputField(row, outputName);
    const order = Number(row.no) || 0;

    let rawFormula = String(row.logic_computing ?? row.logic ?? row.source_field ?? '').trim();
    let cleanFormula = rawFormula.replace(/^=/, '').trim();
    cleanFormula = cleanFormula.replace(/×/g, '*').replace(/÷/g, '/');

    const tokens = cleanFormula.split(/[\+\-\*\/\(\)\[\]\=\>\<\;\,\|]/);
    const uniqueVars = Array.from(
      new Set(
        tokens
          .map((t) => t.trim())
          .filter((t) => t !== '' && /[a-zA-Z]/.test(t)),
      ),
    );

    uniqueVars.sort((a, b) => b.length - a.length);

    const fields: string[] = [];
    let finalFormula = cleanFormula;

    for (const variable of uniqueVars) {
      const lookupKey = variable.toLowerCase();
      const resolvedField = fieldMap.get(lookupKey) || toSnakeCase(variable);

      fields.push(resolvedField);
      finalFormula = finalFormula.split(variable).join(resolvedField);
    }

    return {
      order,
      output_name: outputName,
      output_field: outputField,
      output_group: 'computing',
      formula_params: {
        fields,
        formula: finalFormula,
      },
      is_group_by: toBoolean(row.group_by_field),
    };
  });
}
