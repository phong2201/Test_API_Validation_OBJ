/**
 * Hàm tiện ích dùng chung cho module Config Object.
 * Shared utility functions for the Config Object module.
 */

import { Readable } from 'stream';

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

/**
 * Parse giá trị boolean từ sheet (`Y`/`y` → `true`).
 * Parses a sheet cell value to boolean (`Y`/`y` → `true`).
 *
 * @param value - Giá trị ô hoặc boolean / Cell value or boolean
 * @returns `true` nếu `Y`/`y` hoặc boolean true / Whether value represents true
 */
export function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  return String(value ?? '').trim().toLowerCase() === 'y';
}

/**
 * Chuẩn hóa header row sang snake_case, dedup bằng suffix `_2`, `_3`.
 * Normalizes header row to snake_case with duplicate suffixes.
 *
 * @param headers - Mảng header thô / Raw header array
 * @returns Header snake_case duy nhất / Unique snake_case headers
 */
export function normalizeHeaders(headers: unknown[]): string[] {
  const seen = new Map<string, number>();

  return headers.map((header, index) => {
    const normalized = toSnakeCase(String(header ?? '')) || `column_${index + 1}`;
    const currentCount = seen.get(normalized) ?? 0;
    seen.set(normalized, currentCount + 1);

    return currentCount === 0 ? normalized : `${normalized}_${currentCount + 1}`;
  });
}

/**
 * Tìm tên sheet không phân biệt hoa thường.
 * Finds a sheet name case-insensitively.
 *
 * @param sheetNames - Danh sách sheet trong workbook / Workbook sheet names
 * @param targetSheetName - Tên sheet cần tìm / Target sheet name
 * @returns Tên sheet thực tế hoặc `undefined` / Actual sheet name or undefined
 */
export function findSheetName(sheetNames: string[], targetSheetName: string): string | undefined {
  return sheetNames.find((name) => name.toLowerCase() === targetSheetName.toLowerCase());
}

/**
 * Gom stream response từ Drive API thành Buffer.
 * Aggregates a Drive API response stream into a Buffer.
 *
 * @param stream - Readable stream từ Drive / Drive response stream
 * @returns Buffer đầy đủ / Complete buffer
 */
export function readStreamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}
