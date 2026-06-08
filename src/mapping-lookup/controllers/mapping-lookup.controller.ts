import { Controller, Get, Query, BadRequestException, Response } from '@nestjs/common';
import { MappingLookupService } from '../services/mapping-lookup.service';
import { Response as ExpressResponse } from 'express';
import * as path from 'path';

/**
 * Controller API mapping lookup (Model/Shop/Label sheets).
 * REST controller for mapping lookup data.
 *
 * Endpoint: `GET /api/mapping-lookup?client_name=...`
 *
 * Output `mappingLookups` index keyed by ID — dùng resolve G2/G3.
 * ID-keyed `mappingLookups` output for G2/G3 resolve during Solr export.
 */
@Controller('api/mapping-lookup')
export class MappingLookupController {
  constructor(private readonly mappingLookupService: MappingLookupService) {}

  /**
   * Tải file JSON mapping lookup cho client.
   * Downloads the mapping lookup JSON file for a client.
   *
   * @param clientName - Query param tên client / Client name query param
   * @param res - Express response để stream file / Express response for file download
   * @throws {BadRequestException} Khi thiếu `client_name` / When `client_name` is missing
   */
  @Get()
  async getMappingLookup(
    @Query('client_name') clientName: string,
    @Response() res: ExpressResponse,
  ) {
    if (!clientName) {
      throw new BadRequestException('Vui lòng cung cấp tham số client_name trên URL');
    }

    await this.mappingLookupService.getMappingLookup(clientName);

    const fileName = `${clientName}_mapping_lookup.json`;
    const filePath = path.join(process.cwd(), 'exports', fileName);
    res.download(filePath, fileName);
  }
}
