import { getStorageMode } from '@/lib/env';
import { LocalFileRepository } from './local-repository';
import { PostgresRepository } from './postgres-repository';
import type { AppRepository } from './types';

let _postgresRepo: PostgresRepository | null = null;
let _localRepo: LocalFileRepository | null = null;

export function getRepository(): AppRepository {
  if (getStorageMode() === 'supabase') {
    _postgresRepo ??= new PostgresRepository();
    return _postgresRepo;
  }
  _localRepo ??= new LocalFileRepository();
  return _localRepo;
}

export function getLocalRepository(): LocalFileRepository {
  _localRepo ??= new LocalFileRepository();
  return _localRepo;
}

export * from './types';
