import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const sqlHost = process.env.SQL_HOST?.trim();
const sqlPort = Number(process.env.SQL_PORT || 5432);
const sqlDbName = process.env.SQL_DB_NAME?.trim();
const user =
  process.env.SQL_ADMIN_USER?.trim() || process.env.SQL_USER?.trim();
const password =
  process.env.SQL_ADMIN_PASSWORD?.trim() || process.env.SQL_PASSWORD?.trim();

function buildDbCredentials() {
  if (databaseUrl) {
    const hasSslOrLocal =
      databaseUrl.includes('localhost') ||
      databaseUrl.includes('127.0.0.1') ||
      databaseUrl.includes('sslmode=');
    return {
      url: hasSslOrLocal
        ? databaseUrl
        : `${databaseUrl}${databaseUrl.includes('?') ? '&' : '?'}sslmode=require`,
    };
  }

  if (!sqlHost) {
    throw new Error(
      'Either DATABASE_URL or SQL_HOST must be set in environment variables.'
    );
  }
  if (!sqlDbName) {
    throw new Error(
      'SQL_DB_NAME must be set in environment variables when DATABASE_URL is omitted.'
    );
  }
  if (!user) {
    throw new Error(
      'SQL_ADMIN_USER (or SQL_USER) must be set in environment variables.'
    );
  }
  if (!password) {
    throw new Error(
      'SQL_ADMIN_PASSWORD (or SQL_PASSWORD) must be set in environment variables.'
    );
  }

  const isLocal =
    sqlHost.startsWith('/') ||
    sqlHost === 'localhost' ||
    sqlHost === '127.0.0.1';

  return {
    host: sqlHost,
    port: Number.isFinite(sqlPort) && sqlPort > 0 ? sqlPort : 5432,
    user,
    password,
    database: sqlDbName,
    ssl:
      isLocal && process.env.SQL_SSL !== 'true' ? false : ('require' as const),
  };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: buildDbCredentials(),
  verbose: true,
});
