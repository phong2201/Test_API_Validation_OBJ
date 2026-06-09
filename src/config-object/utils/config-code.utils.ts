/**
 * Helpers for normalizing ECA config_code and client slug used in export filenames.
 */

/**
 * Ensures the value is a full Drive config filename (appends `_config` when missing).
 */
export function resolveConfigCode(input: string): string {
  const trimmed = input.trim();
  return trimmed.endsWith('_config') ? trimmed : `${trimmed}_config`;
}

/**
 * Derives the client slug from a config code for export filenames.
 *
 * @example deriveClientSlug('mithacare_config') → 'mithacare'
 */
export function deriveClientSlug(configCode: string): string {
  const normalized = resolveConfigCode(configCode);
  return normalized.slice(0, -'_config'.length);
}
