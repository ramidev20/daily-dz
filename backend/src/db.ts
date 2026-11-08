import pg from 'pg';

// NUMERIC (DZD) comes back as string by default — keep it that way at the driver
// level and convert explicitly with toDzd() so float rounding never sneaks into money.
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export async function withTx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export const toDzd = (v: string | number | null): number | null =>
  v === null ? null : Math.round(Number(v) * 100) / 100;
