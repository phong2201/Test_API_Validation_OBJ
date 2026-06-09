import { HttpException, HttpStatus } from '@nestjs/common';
import { ConfigObjectService } from '../config-object/config-object.service';
import { ConfigObject } from '../config-object/types/config-object.types';
import { ExportTemplateValidationService } from './export-template-validation.service';

describe('ExportTemplateValidationService', () => {
  const validPayload: ConfigObject = {
    config_name: 'danone_config',
    sheet_name: 'Overview',
    row_count: 1,
    direct_columns: [
      {
        order: 1,
        output_name: 'Product ID',
        output_field: 'product_id',
        output_group: 'direct',
        source_field: 'product_item_id',
        is_group_by: true,
      },
    ],
    mapping_columns: [],
    label_columns: [],
    computing_columns: [],
    available_sheets: ['Overview'],
  };

  const configObjectService = {
    buildConfigObject: jest.fn(),
  } as unknown as ConfigObjectService;

  const service = new ExportTemplateValidationService(configObjectService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns ECA success message when config is valid', async () => {
    (configObjectService.buildConfigObject as jest.Mock).mockResolvedValue({
      file_name: 'danone_config_object.json',
      file_path: '/tmp/danone_config_object.json',
      payload: validPayload,
    });

    await expect(service.validateConfig('danone_config')).resolves.toEqual({
      message: 'Configuration is valid!',
    });
    expect(configObjectService.buildConfigObject).toHaveBeenCalledWith('danone_config');
  });

  it('throws 422 with error_messages when config is invalid', async () => {
    (configObjectService.buildConfigObject as jest.Mock).mockResolvedValue({
      file_name: 'danone_config_object.json',
      file_path: '/tmp/danone_config_object.json',
      payload: {
        ...validPayload,
        direct_columns: [
          {
            ...validPayload.direct_columns[0],
            output_field: '',
          },
        ],
      },
    });

    await expect(service.validateConfig('danone_config')).rejects.toMatchObject({
      response: {
        error_messages: ['output_field must not be empty'],
      },
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('normalizes client slug to config code', async () => {
    (configObjectService.buildConfigObject as jest.Mock).mockResolvedValue({
      file_name: 'danone_config_object.json',
      file_path: '/tmp/danone_config_object.json',
      payload: validPayload,
    });

    await service.validateConfig('danone');

    expect(configObjectService.buildConfigObject).toHaveBeenCalledWith('danone_config');
  });
});
