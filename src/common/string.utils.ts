/**
 * Hàm tiện ích chuỗi dùng chung giữa các module.
 * Shared string utility functions across modules.
 */

/**
 * Chuyển chuỗi sang snake_case (camelCase, ký tự đặc biệt → `_`).
 * Converts a string to snake_case (handles camelCase and special characters).
 *
 * @param value - Chuỗi đầu vào / Input string
 * @returns Chuỗi snake_case / Snake_case result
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
