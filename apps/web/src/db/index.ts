import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  __psicoSql?: ReturnType<typeof postgres>;
};

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required when STORAGE_MODE=supabase');
  }

  const client =
    globalForDb.__psicoSql ??
    postgres(url, {
      prepare: false, // Required for Supabase PgBouncer Transaction Pooler
      max: 10,
    });

  if (process.env.NODE_ENV !== 'production') {
    globalForDb.__psicoSql = client;
  }

  return drizzle(client, { schema });
}
