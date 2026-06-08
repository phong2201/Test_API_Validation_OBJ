import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigObjectService } from '../config-object/config-object.service';
import { ConfigValidationResponse } from '../config-object/types/validation.types';
import { validateConfigObject } from '../config-object/validators/config-object.validator';

/**
 * Service orchestration validate config object.
 * Orchestration service for validating the config object execution plan.
 *
 * Luồng: Build config object → Validate output fields → Trả JSON.
 * Flow: Build config object → Validate output fields → Return JSON.
 */
@Injectable()
export class ConfigValidationService {
  constructor(private readonly configObjectService: ConfigObjectService) {}

  /**
   * Build config object từ Drive rồi validate output fields.
   * Builds config object from Drive then validates output fields.
   *
   * @param clientName - Tên client (không kèm suffix) / Client name without suffix
   * @returns Kết quả validation / Validation result
   * @throws {HttpException} UNPROCESSABLE_ENTITY khi validation thất bại / When validation fails
   */
  async validateClientConfig(clientName: string): Promise<ConfigValidationResponse> {
    const result = await this.configObjectService.buildConfigObject(clientName);
    const validation = validateConfigObject(result.payload);

    if (!validation.valid) {
      throw new HttpException(
        {
          success: false,
          valid: false,
          validation,
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    return {
      success: true,
      valid: true,
      validation,
      config: {
        config_name: result.payload.config_name,
        row_count: result.payload.row_count,
        file_name: result.file_name,
      },
    };
  }
}
