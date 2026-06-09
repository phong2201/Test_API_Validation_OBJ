/**
 * ECA Export Template API request/response types.
 */

export interface ValidateConfigSuccessResponse {
  message: string;
}

export interface ValidateConfigErrorResponse {
  error_messages: string[];
}

export interface ExportTemplateRequest {
  config_code: string;
  filters: string[];
  emails: string[];
  collection: string[];
  shards: string[];
}

export interface ExportTemplateResponse {
  job_id: number;
}

export interface ExportJobPayload extends ExportTemplateRequest {
  createdAt: string;
}
