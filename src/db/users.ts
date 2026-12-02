import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const DEFAULT_OWNER_EMAIL = 'davisbeulah07@gmail.com';

export function isConfiguredAdminEmail(email: string): boolean {
  const configured = (process.env.ADMIN_EMAIL || DEFAULT_OWNER_EMAIL)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return configured.includes(email.toLowerCase());
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string
) {
  try {
    const existingAdminCountResult = await db
      .select({ total: count() })
      .from(users)
      .where(eq(users.role, 'ADMIN'));
    const hasAdmin = Number(existingAdminCountResult[0]?.total || 0) > 0;

    const shouldBeAdmin = isConfiguredAdminEmail(email) || !hasAdmin;

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    const role = existing[0]
      ? existing[0].role === 'ADMIN' || isConfiguredAdminEmail(email)
        ? 'ADMIN'
        : existing[0].role
      : shouldBeAdmin
        ? 'ADMIN'
        : 'CUSTOMER';

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || email.split('@')[0],
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(name ? { name } : {}),
          role,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}
