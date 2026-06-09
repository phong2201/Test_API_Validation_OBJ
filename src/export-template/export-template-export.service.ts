import { Injectable } from '@nestjs/common';
import { ConfigObjectService } from '../config-object/config-object.service';
import { resolveConfigCode } from '../config-object/utils/config-code.utils';
import { MappingLookupService } from '../mapping-lookup/mapping-lookup.service';
import { ExportTemplateRequest, ExportTemplateResponse } from './types/export-template.types';
import { ExportTemplateValidationService } from './export-template-validation.service';
import { JobService } from './job.service';

/**
 * Orchestrates export template submission: validate, build artifacts, create job.
 */
@Injectable()
export class ExportTemplateExportService {
  constructor(
    private readonly validationService: ExportTemplateValidationService,
    private readonly configObjectService: ConfigObjectService,
    private readonly mappingLookupService: MappingLookupService,
    private readonly jobService: JobService,
  ) {}

  /**
   * Validates config, builds config object + mapping lookup, then returns a job id.
   */
  async submitExport(request: ExportTemplateRequest): Promise<ExportTemplateResponse> {
    const configCode = resolveConfigCode(request.config_code);

    await this.validationService.validateConfig(configCode);
    await this.configObjectService.buildConfigObject(configCode);
    await this.mappingLookupService.getMappingLookup(configCode);

    return this.jobService.createJob({
      ...request,
      config_code: configCode,
    });
  }
}
