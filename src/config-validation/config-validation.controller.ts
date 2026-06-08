import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ConfigValidationService } from './config-validation.service';

/**
 * Controller API validate config object.
 * REST controller for validating the config object execution plan.
 *
 * Endpoint: `GET /api/config-validation?client_name=...`
 */
@Controller('api/config-validation')
export class ConfigValidationController {
  constructor(private readonly configValidationService: ConfigValidationService) {}

  /**
   * Build config object và trả JSON kết quả validation.
   * Builds config object and returns validation result as JSON.
   *
   * @param clientName - Query param tên client / Client name query param
   * @throws {BadRequestException} Khi thiếu `client_name` / When `client_name` is missing
   */
  @Get()
  async validateConfigObject(@Query('client_name') clientName: string) {
    if (!clientName) {
      throw new BadRequestException('Vui lòng cung cấp tham số client_name trên URL');
    }

    return this.configValidationService.validateClientConfig(clientName);
  }
}
