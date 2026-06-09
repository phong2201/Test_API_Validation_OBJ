import { BadRequestException } from '@nestjs/common';
import { ExportTemplateRequest } from '../types/export-template.types';

function assertNonEmptyStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new BadRequestException(`${field} must be a non-empty array`);
  }

  const strings = value.map((item) => String(item).trim());
  if (strings.some((item) => item === '')) {
    throw new BadRequestException(`${field} must not contain empty values`);
  }

  return strings;
}

/**
 * Validates and normalizes the POST export request body.
 */
export function parseExportTemplateRequest(body: unknown): ExportTemplateRequest {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  const configCode = String(record.config_code ?? '').trim();

  if (!configCode) {
    throw new BadRequestException('config_code is required');
  }

  return {
    config_code: configCode,
    filters: assertNonEmptyStringArray(record.filters, 'filters'),
    emails: assertNonEmptyStringArray(record.emails, 'emails'),
    collection: assertNonEmptyStringArray(record.collection, 'collection'),
    shards: assertNonEmptyStringArray(record.shards, 'shards'),
  };
}
