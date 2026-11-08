import { Worker } from 'bullmq';
import { pool } from '../db.js';
import { runIngest } from '../ingest/pipeline.js';
import { algiersDay } from '../lib/locale.js';
import { connection, ingestQueue, maintenanceQueue, type IngestJob, type MaintenanceJob } from './queues.js';

const TZ = 'Africa/Algiers';

/** Register cron schedules: one per pull-style source, plus nightly maintenance. Safe to call on every boot. */
async function registerSchedules() {
  const { rows } = await pool.query(
    `SELECT slug, config->>'cron' AS cron FROM price_sources WHERE active AND config ? 'cron'`);
  for (const r of rows) {
    await ingestQueue.upsertJobScheduler(`ingest-${r.slug}`, { pattern: r.cron, tz: TZ }, { name: 'ingest', data: { sourceSlug: r.slug } });
  }
  // 02:30 — after late souk submissions, before the morning commute
  await maintenanceQueue.upsertJobScheduler('rollup', { pattern: '30 2 * * *', tz: TZ }, { name: 'rollup', data: { kind: 'rollup' } });
  // Every hour too, so today's index reflects morning crowd prices
  await maintenanceQueue.upsertJobScheduler('rollup-hourly', { pattern: '5 * * * *', tz: TZ }, { name: 'rollup', data: { kind: 'rollup', todayOnly: true } });
  await maintenanceQueue.upsertJobScheduler('partitions', { pattern: '0 3 20 * *', tz: TZ }, { name: 'partitions', data: { kind: 'partitions' } });
}

async function rollup(days: string[]) {
  for (const d of days) await pool.query(`SELECT refresh_price_index($1::date)`, [d]);
}

/** Create next month's partition before it's needed (otherwise rows land in DEFAULT). */
async function ensureNextPartition() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const name = `price_observations_${start.getUTCFullYear()}_${String(start.getUTCMonth() + 1).padStart(2, '0')}`;
  await pool.query(
    `CREATE TABLE IF NOT EXISTS ${name} PARTITION OF price_observations
     FOR VALUES FROM ('${ymd(start)} 00:00+01') TO ('${ymd(end)} 00:00+01')`);
}

new Worker<IngestJob>('ingest', async (job) => {
  const summary = await runIngest(job.data.sourceSlug, { input: job.data.input, triggeredBy: job.data.triggeredBy });
  if (summary.daysTouched.length) await maintenanceQueue.add('rollup', { kind: 'rollup', days: summary.daysTouched });
  return summary;
}, { connection, concurrency: 2 });

new Worker<MaintenanceJob>('maintenance', async (job) => {
  if (job.data.kind === 'partitions') return ensureNextPartition();
  const today = algiersDay();
  const yesterday = algiersDay(new Date(Date.now() - 86_400_000));
  const days = job.data.days ?? (job.data.todayOnly ? [today] : [yesterday, today]);
  return rollup(days);
}, { connection, concurrency: 1 });

await registerSchedules();
console.log('worker up');
