import { deriveClientSlug, resolveConfigCode } from './config-code.utils';

describe('config-code utils', () => {
  it('resolveConfigCode appends _config when missing', () => {
    expect(resolveConfigCode('danone')).toBe('danone_config');
    expect(resolveConfigCode('mithacare_config')).toBe('mithacare_config');
  });

  it('deriveClientSlug strips _config suffix', () => {
    expect(deriveClientSlug('mithacare_config')).toBe('mithacare');
    expect(deriveClientSlug('danone')).toBe('danone');
  });
});
