import { BadRequestException, Controller, Get, Query, Response } from '@nestjs/common';
import { Response as ExpressResponse } from 'express';
import { ConfigObjectService } from './config-object.service';

/**
 * REST controller for building the config object execution plan.
 *
 * Endpoint: `GET /api/config-object?client_name=...`
 *
 * This plan is combined with mapping-lookup to resolve G1–G4 during Solr export.
 */
@Controller('api/config-object')
export class ConfigObjectController {
  constructor(private readonly configObjectService: ConfigObjectService) {}

  /**
   * Builds the execution plan from the Overview sheet and downloads the JSON file.
   *
   * @param clientName - Client name query param
   * @param res - Express response for file download
   * @throws {BadRequestException} When `client_name` is missing
   */
  @Get()
  async buildConfigObject(
    @Query('client_name') clientName: string,
    @Response() res: ExpressResponse,
  ) {
    if (!clientName) {
      throw new BadRequestException('Missing required query parameter: client_name');
    }

    const result = await this.configObjectService.buildConfigObject(clientName);
    return res.download(result.file_path, result.file_name);
  }
}
