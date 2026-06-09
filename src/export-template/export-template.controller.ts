import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { parseExportTemplateRequest } from './dto/export-template-export.dto';
import { ExportTemplateExportService } from './export-template-export.service';
import { ExportTemplateValidationService } from './export-template-validation.service';

/**
 * ECA Export Template API facade.
 *
 * - `GET eca/export-template/validate-config?config=...`
 * - `POST eca/export-template/export`
 */
@Controller('eca/export-template')
export class ExportTemplateController {
  constructor(
    private readonly validationService: ExportTemplateValidationService,
    private readonly exportService: ExportTemplateExportService,
  ) {}

  /**
   * Checks whether a template config on Drive is valid.
   */
  @Get('validate-config')
  async validateConfig(@Query('config') config: string) {
    if (!config?.trim()) {
      throw new BadRequestException('Missing required query parameter: config');
    }

    return this.validationService.validateConfig(config.trim());
  }

  /**
   * Submits an export job for a validated template config.
   */
  @Post('export')
  async exportTemplate(@Body() body: unknown) {
    const request = parseExportTemplateRequest(body);
    return this.exportService.submitExport(request);
  }
}
