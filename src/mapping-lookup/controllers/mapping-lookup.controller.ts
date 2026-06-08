import { Controller, Get, Query, BadRequestException, Response } from '@nestjs/common';
import { MappingLookupService } from '../services/mapping-lookup.service';
import { Response as ExpressResponse } from 'express';
import * as path from 'path';

/**
 * REST controller for mapping lookup data.
 *
 * Endpoint: `GET /api/mapping-lookup?client_name=...`
 *
 * ID-keyed `mappingLookups` output for G2/G3 resolve during Solr export.
 */
@Controller('api/mapping-lookup')
export class MappingLookupController {
  constructor(private readonly mappingLookupService: MappingLookupService) {}

  /**
   * Downloads the mapping lookup JSON file for a client.
   *
   * @param clientName - Client name query param
   * @param res - Express response for file download
   * @throws {BadRequestException} When `client_name` is missing
   */
  @Get()
  async getMappingLookup(
    @Query('client_name') clientName: string,
    @Response() res: ExpressResponse,
  ) {
    if (!clientName) {
      throw new BadRequestException('Missing required query parameter: client_name');
    }

    await this.mappingLookupService.getMappingLookup(clientName);

    const fileName = `${clientName}_mapping_lookup.json`;
    const filePath = path.join(process.cwd(), 'exports', fileName);
    res.download(filePath, fileName);
  }
}