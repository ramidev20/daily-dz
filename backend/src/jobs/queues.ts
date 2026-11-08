import { Queue } from 'bullmq';
import { Redis } from 'ioredis';

export const connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { maxRetriesPerRequest: null });

export type IngestJob = { sourceSlug: string; input?: string; triggeredBy?: string };
export type MaintenanceJob =
  | { kind: 'rollup'; days?: string[]; todayOnly?: boolean }   // default: yesterday + today (Algiers)
  | { kind: 'partitions' };

export const ingestQueue = new Queue<IngestJob>('ingest', {
  connection,
  defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 60_000 }, removeOnComplete: 500, removeOnFail: 1000 },
});

export const maintenanceQueue = new Queue<MaintenanceJob>('maintenance', {
  connection,
  defaultJobOptions: { attempts: 2, removeOnComplete: 100, removeOnFail: 500 },
});
