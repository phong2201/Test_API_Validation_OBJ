/**
 * NestJS module cung cấp mapping lookup (Model/Shop/Label sheets).
 * NestJS module for mapping lookup data (Model/Shop/Label sheets).
 *
 * Providers: `MappingLookupService`
 * Controllers: `MappingLookupController`
 */

import { Module } from '@nestjs/common';
import { MappingLookupService } from './mapping-lookup.service';
import { MappingLookupController } from './mapping-lookup.controller';

@Module({
  providers: [MappingLookupService],
  controllers: [MappingLookupController],
  exports: [MappingLookupService],
})
export class MappingLookupModule {}
