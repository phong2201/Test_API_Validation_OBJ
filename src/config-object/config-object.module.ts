/**
 * NestJS module build execution plan (config object) từ sheet Overview.
 * NestJS module for building the config object execution plan from Overview sheet.
 *
 * Providers: `ConfigObjectService`
 * Controllers: `ConfigObjectController`
 */

import { Module } from '@nestjs/common';
import { ConfigObjectController } from './config-object.controller';
import { ConfigObjectService } from './config-object.service';

@Module({
  controllers: [ConfigObjectController],
  providers: [ConfigObjectService],
  exports: [ConfigObjectService],
})
export class ConfigObjectModule {}
