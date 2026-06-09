import { Injectable } from '@nestjs/common';
import { ExportJobPayload, ExportTemplateRequest, ExportTemplateResponse } from './types/export-template.types';

/**
 * In-memory job tracker for export template requests.
 *
 * Phase 1: local counter + metadata store. Can be replaced with ECA backend proxy later.
 */
@Injectable()
export class JobService {
  private nextJobId: number;
  private readonly jobs = new Map<number, ExportJobPayload>();

  constructor() {
    const start = Number(process.env.JOB_ID_START ?? '1');
    this.nextJobId = Number.isFinite(start) && start > 0 ? Math.floor(start) : 1;
  }

  createJob(request: ExportTemplateRequest): ExportTemplateResponse {
    const jobId = this.nextJobId;
    this.nextJobId += 1;

    this.jobs.set(jobId, {
      ...request,
      createdAt: new Date().toISOString(),
    });

    return { job_id: jobId };
  }

  getJob(jobId: number): ExportJobPayload | undefined {
    return this.jobs.get(jobId);
  }
}
