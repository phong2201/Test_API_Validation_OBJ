import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigObjectService } from '../config-object/config-object.service';
import { resolveConfigCode } from '../config-object/utils/config-code.utils';
import { validateConfigObject } from '../config-object/validators/config-object.validator';
import {
  ValidateConfigErrorResponse,
  ValidateConfigSuccessResponse,
} from './types/export-template.types';

/**
 * Validates a Drive config template and maps results to the ECA response format.
 */
@Injectable()
export class ExportTemplateValidationService {
  constructor(private readonly configObjectService: ConfigObjectService) {}

  /**
   * Builds config object from Drive then validates output fields.
   *
   * @param configCode - Full Drive config filename (e.g. `mithacare_config`)
   */
  async validateConfig(configCode: string): Promise<ValidateConfigSuccessResponse> {
    const normalizedConfigCode = resolveConfigCode(configCode);
    const result = await this.configObjectService.buildConfigObject(normalizedConfigCode);
    const validation = validateConfigObject(result.payload);

    if (!validation.valid) {
      const body: ValidateConfigErrorResponse = {
        error_messages: validation.errors.map((error) => error.message),
      };

      throw new HttpException(body, HttpStatus.UNPROCESSABLE_ENTITY);
    }

    return { message: 'Configuration is valid!' };
  }
}
