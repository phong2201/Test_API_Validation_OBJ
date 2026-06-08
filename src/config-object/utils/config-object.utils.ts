/**
 * Shared utility functions for the Config Object module.
 */

import { Readable } from 'stream';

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

/**
 * Parses a sheet cell value to boolean (`Y`/`y` → `true`).
 *
 * @param value - Cell value or boolean
 * @returns Whether value represents true
 */
export function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  return String(value ?? '').trim().toLowerCase() === 'y';
}

/**
 * Normalizes header row to snake_case with duplicate suffixes.
 *
 * @param headers - Raw header array
 * @returns Unique snake_case headers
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
 * Finds a sheet name case-insensitively.
 *
 * @param sheetNames - Workbook sheet names
 * @param targetSheetName - Target sheet name
 * @returns Actual sheet name or undefined
 */
export function findSheetName(sheetNames: string[], targetSheetName: string): string | undefined {
  return sheetNames.find((name) => name.toLowerCase() === targetSheetName.toLowerCase());
}

/**
 * Aggregates a Drive API response stream into a Buffer.
 *
 * @param stream - Drive response stream
 * @returns Complete buffer
 */
export function readStreamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}
