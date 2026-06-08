import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigValidationModule } from './config-validation/config-validation.module';
import { MappingLookupModule } from './mapping-lookup/mapping-lookup.module';
import { ConfigObjectModule } from './config-object/config-object.module';

@Module({
  imports: [MappingLookupModule, ConfigObjectModule, ConfigValidationModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
