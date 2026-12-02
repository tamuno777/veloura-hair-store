import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function isLocalDatabaseTarget(target: string): boolean {
  const lower = target.toLowerCase();
  return (
    lower.startsWith('/') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('sslmode=disable')
  );
}

function buildPoolConfig(): PoolConfig {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const disableSsl =
      process.env.SQL_SSL === 'false' || isLocalDatabaseTarget(databaseUrl);
    return {
      connectionString: databaseUrl,
      ssl: disableSsl ? false : { rejectUnauthorized: false },
      max: 10,
      connectionTimeoutMillis: 15000,
    };
  }

  const host = process.env.SQL_HOST?.trim();
  const port = Number(process.env.SQL_PORT || 5432);
  const user =
    process.env.SQL_USER?.trim() || process.env.SQL_ADMIN_USER?.trim();
  const password =
    process.env.SQL_PASSWORD?.trim() || process.env.SQL_ADMIN_PASSWORD?.trim();
  const database = process.env.SQL_DB_NAME?.trim();

  const isLocal = !host || isLocalDatabaseTarget(host);
  const useSsl =
    process.env.SQL_SSL === 'true' ||
    (process.env.SQL_SSL !== 'false' && !isLocal);

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 5432,
    user,
    password,
    database,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
