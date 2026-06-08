/**
 * Shared string utility functions across modules.
 */

/**
 * Converts a string to snake_case (handles camelCase and special characters).
 *
 * @param value - Input string
 * @returns Snake_case result
 */
export function toSnakeCase(value: string): string {
  return value
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
    .toLowerCase();
}
