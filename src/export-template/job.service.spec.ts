import { JobService } from './job.service';

describe('JobService', () => {
  it('createJob returns incrementing numeric job_id', () => {
    const service = new JobService();

    const first = service.createJob({
      config_code: 'mithacare_config',
      filters: ['labels:1'],
      emails: ['test@example.com'],
      collection: ['product_item_weekly'],
      shards: ['202601'],
    });

    const second = service.createJob({
      config_code: 'mithacare_config',
      filters: ['labels:1'],
      emails: ['test@example.com'],
      collection: ['product_item_weekly'],
      shards: ['202601'],
    });

    expect(typeof first.job_id).toBe('number');
    expect(second.job_id).toBe(first.job_id + 1);
    expect(service.getJob(first.job_id)?.config_code).toBe('mithacare_config');
  });
});
