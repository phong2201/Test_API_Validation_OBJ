import { Module } from '@nestjs/common';
import { ConfigObjectModule } from '../config-object/config-object.module';
import { MappingLookupModule } from '../mapping-lookup/mapping-lookup.module';
import { ExportTemplateController } from './export-template.controller';
import { ExportTemplateExportService } from './export-template-export.service';
import { ExportTemplateValidationService } from './export-template-validation.service';
import { JobService } from './job.service';

@Module({
  imports: [ConfigObjectModule, MappingLookupModule],
  controllers: [ExportTemplateController],
  providers: [ExportTemplateValidationService, ExportTemplateExportService, JobService],
  exports: [ExportTemplateValidationService, ExportTemplateExportService, JobService],
})
export class ExportTemplateModule {}
