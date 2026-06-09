import { Test, TestingModule } from '@nestjs/testing';
import { ConfigObjectService } from '../config-object/config-object.service';
import { MappingLookupService } from '../mapping-lookup/mapping-lookup.service';
import { ExportTemplateExportService } from './export-template-export.service';
import { ExportTemplateValidationService } from './export-template-validation.service';
import { JobService } from './job.service';

describe('ExportTemplateExportService', () => {
  let service: ExportTemplateExportService;

  const validationService = {
    validateConfig: jest.fn(),
  };

  const configObjectService = {
    buildConfigObject: jest.fn(),
  };

  const mappingLookupService = {
    getMappingLookup: jest.fn(),
  };

  const jobService = {
    createJob: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportTemplateExportService,
        { provide: ExportTemplateValidationService, useValue: validationService },
        { provide: ConfigObjectService, useValue: configObjectService },
        { provide: MappingLookupService, useValue: mappingLookupService },
        { provide: JobService, useValue: jobService },
      ],
    }).compile();

    service = module.get(ExportTemplateExportService);
  });

  it('validates, builds artifacts, and returns job_id', async () => {
    const request = {
      config_code: 'mithacare_config',
      filters: ['labels:9272'],
      emails: ['tanvd@younetgroup.com'],
      collection: ['product_item_weekly'],
      shards: ['202601'],
    };

    validationService.validateConfig.mockResolvedValue({ message: 'Configuration is valid!' });
    configObjectService.buildConfigObject.mockResolvedValue({});
    mappingLookupService.getMappingLookup.mockResolvedValue({});
    jobService.createJob.mockReturnValue({ job_id: 17517 });

    await expect(service.submitExport(request)).resolves.toEqual({ job_id: 17517 });

    expect(validationService.validateConfig).toHaveBeenCalledWith('mithacare_config');
    expect(configObjectService.buildConfigObject).toHaveBeenCalledWith('mithacare_config');
    expect(mappingLookupService.getMappingLookup).toHaveBeenCalledWith('mithacare_config');
    expect(jobService.createJob).toHaveBeenCalledWith(request);
  });
});
