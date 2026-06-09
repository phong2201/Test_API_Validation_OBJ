import * as fs from 'fs';
import * as path from 'path';
import { ConfigObject } from '../types/config-object.types';
import { validateConfigObject } from './config-object.validator';

describe('validateConfigObject', () => {
  const fixturePath = path.join(process.cwd(), 'exports', 'danone_config_object.json');
  const validConfig = JSON.parse(fs.readFileSync(fixturePath, 'utf-8')) as ConfigObject;

  it('accepts a valid config fixture', () => {
    const result = validateConfigObject(validConfig);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects empty output_field', () => {
    const invalidConfig: ConfigObject = {
      ...validConfig,
      direct_columns: [
        {
          ...validConfig.direct_columns[0],
          output_field: '',
        },
      ],
    };

    const result = validateConfigObject(invalidConfig);

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.field.includes('output_field'))).toBe(true);
  });

  it('rejects config without output columns', () => {
    const invalidConfig: ConfigObject = {
      ...validConfig,
      row_count: 0,
      direct_columns: [],
      mapping_columns: [],
      label_columns: [],
      computing_columns: [],
    };

    const result = validateConfigObject(invalidConfig);

    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.field === 'output_columns')).toBe(true);
  });
});
