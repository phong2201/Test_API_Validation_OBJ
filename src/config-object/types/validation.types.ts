/**
 * Kiểu dữ liệu kết quả validation Config Object.
 * Type definitions for Config Object validation results.
 */

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationError {
  field: string;
  message: string;
  severity: ValidationSeverity;
}

export interface ValidationResult {
  valid: boolean;
  errorCount: number;
  warningCount: number;
  errors: ValidationError[];
  warnings: ValidationError[];
}

export interface ConfigValidationResponse {
  success: boolean;
  jobId?: string;
  valid: boolean;
  config?: unknown;
  validation?: ValidationResult;
  errors?: ValidationError[];
}
