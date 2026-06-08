/**
 * NestJS module validate config object execution plan.
 * NestJS module for validating the config object execution plan.
 *
 * Providers: `ConfigValidationService`
 * Controllers: `ConfigValidationController`
 */

import { Module } from '@nestjs/common';
import { ConfigObjectModule } from '../config-object/config-object.module';
import { ConfigValidationController } from './config-validation.controller';
import { ConfigValidationService } from './config-validation.service';

@Module({
  imports: [ConfigObjectModule],
  controllers: [ConfigValidationController],
  providers: [ConfigValidationService],
})
export class ConfigValidationModule {}
