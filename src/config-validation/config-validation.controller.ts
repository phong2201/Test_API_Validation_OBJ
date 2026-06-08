import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ConfigValidationService } from './config-validation.service';

/**
 * REST controller for validating the config object execution plan.
 *
 * Endpoint: `GET /api/config-validation?client_name=...`
 */
@Controller('api/config-validation')
export class ConfigValidationController {
  constructor(private readonly configValidationService: ConfigValidationService) {}

  /**
   * Builds config object and returns validation result as JSON.
   *
   * @param clientName - Client name query param
   * @throws {BadRequestException} When `client_name` is missing
   */
  @Get()
  async validateConfigObject(@Query('client_name') clientName: string) {
    if (!clientName) {
      throw new BadRequestException('Missing required query parameter: client_name');
    }

    return this.configValidationService.validateClientConfig(clientName);
  }
}
