import { env } from './env';
import type { PrismaClient as Client } from '@prisma/client';

function createLocalClient(): Client {
  // Validate the profile before even loading Prisma. D.3B must establish
  // instance identity and grants before this worktree may use a database.
  if (!env.DATABASE_URL) throw new Error('E_DB_URL_EMPTY');
  throw new Error('E_DB_PROVISIONING_PENDING');
}

export const prisma = createLocalClient();
