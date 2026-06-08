import { BadRequestException, Controller, Get, Query, Response } from '@nestjs/common';
import { Response as ExpressResponse } from 'express';
import { ConfigObjectService } from './config-object.service';

/**
 * Controller API build config object (execution plan).
 * REST controller for building the config object execution plan.
 *
 * Endpoint: `GET /api/config-object?client_name=...`
 *
 * Plan này kết hợp với mapping-lookup để resolve G1–G4 khi export Solr.
 * This plan is combined with mapping-lookup to resolve G1–G4 during Solr export.
 */
@Controller('api/config-object')
export class ConfigObjectController {
  constructor(private readonly configObjectService: ConfigObjectService) {}

  /**
   * Build execution plan từ sheet Overview và tải file JSON.
   * Builds the execution plan from the Overview sheet and downloads the JSON file.
   *
   * @param clientName - Query param tên client / Client name query param
   * @param res - Express response để stream file / Express response for file download
   * @throws {BadRequestException} Khi thiếu `client_name` / When `client_name` is missing
   */
  @Get()
  async buildConfigObject(
    @Query('client_name') clientName: string,
    @Response() res: ExpressResponse,
  ) {
    if (!clientName) {
      throw new BadRequestException('Vui lòng cung cấp tham số client_name trên URL');
    }

    const result = await this.configObjectService.buildConfigObject(clientName);
    return res.download(result.file_path, result.file_name);
  }
}
