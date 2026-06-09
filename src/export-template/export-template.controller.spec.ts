import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ExportTemplateController } from './export-template.controller';
import { ExportTemplateExportService } from './export-template-export.service';
import { ExportTemplateValidationService } from './export-template-validation.service';

describe('ExportTemplateController', () => {
  let controller: ExportTemplateController;

  const validationService = {
    validateConfig: jest.fn(),
  };

  const exportService = {
    submitExport: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExportTemplateController],
      providers: [
        { provide: ExportTemplateValidationService, useValue: validationService },
        { provide: ExportTemplateExportService, useValue: exportService },
      ],
    }).compile();

    controller = module.get(ExportTemplateController);
  });

  describe('validateConfig', () => {
    it('returns 200 ECA success payload', async () => {
      validationService.validateConfig.mockResolvedValue({
        message: 'Configuration is valid!',
      });

      await expect(controller.validateConfig('mithacare_config')).resolves.toEqual({
        message: 'Configuration is valid!',
      });
    });

    it('throws BadRequestException when config is missing', async () => {
      await expect(controller.validateConfig('')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('propagates 422 error_messages from validation service', async () => {
      validationService.validateConfig.mockRejectedValue(
        new HttpException(
          { error_messages: ['Source Field of Category is required'] },
          HttpStatus.UNPROCESSABLE_ENTITY,
        ),
      );

      await expect(controller.validateConfig('mithacare_config')).rejects.toMatchObject({
        response: { error_messages: ['Source Field of Category is required'] },
        status: HttpStatus.UNPROCESSABLE_ENTITY,
      });
    });
  });

  describe('exportTemplate', () => {
    const validBody = {
      config_code: 'mithacare_config',
      filters: ['labels:9272'],
      emails: ['tanvd@younetgroup.com'],
      collection: ['product_item_weekly'],
      shards: ['202601'],
    };

    it('returns job_id for valid request body', async () => {
      exportService.submitExport.mockResolvedValue({ job_id: 17517 });

      await expect(controller.exportTemplate(validBody)).resolves.toEqual({ job_id: 17517 });
      expect(exportService.submitExport).toHaveBeenCalledWith(validBody);
    });

    it('throws BadRequestException when config_code is missing', async () => {
      await expect(
        controller.exportTemplate({
          ...validBody,
          config_code: '',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
