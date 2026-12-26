import { randomBytes } from "crypto";
import { db, toIso } from "../../db/pool";

export type UserRecord = {
  id: string;
  emailPrimary: string | null;
  emailNormalized: string | null;
  emailVerified: boolean;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  /** Langue de l'interface choisie (NOXEL NEXUS), ex. "fr", ou null. */
  preferredLanguage: string | null;
  /** Région choisie (ISO 3166-1 alpha-2, ex. "CA"), ou null. */
  preferredRegion: string | null;
};

// Repli en mémoire quand DATABASE_URL est absent (développement local).
const users = new Map<string, UserRecord>();

function randomId(prefix: string): string {
  return `${prefix}_${randomBytes(16).toString("base64url")}`;
}

function normalizeEmail(email: string | null | undefined): string | null {
  const value = String(email || "").trim().toLowerCase();
  return value || null;
}

function fromRow(row: any): UserRecord {
  return {
    id: row.id,
    emailPrimary: row.email_primary,
    emailNormalized: row.email_normalized,
    emailVerified: row.email_verified,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    createdAt: toIso(row.created_at) as string,
    updatedAt: toIso(row.updated_at) as string,
    lastLoginAt: toIso(row.last_login_at),
    preferredLanguage: row.preferred_language ?? null,
    preferredRegion: row.preferred_region ?? null,
  };
}

async function save(user: UserRecord): Promise<void> {
  if (!db) {
    users.set(user.id, user);
    return;
  }
  await db.query(
    `INSERT INTO users (id, email_primary, email_normalized, email_verified, display_name,
                        avatar_url, created_at, updated_at, last_login_at,
                        preferred_language, preferred_region)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (id) DO UPDATE SET
       email_primary = EXCLUDED.email_primary,
       email_normalized = EXCLUDED.email_normalized,
       email_verified = EXCLUDED.email_verified,
       display_name = EXCLUDED.display_name,
       avatar_url = EXCLUDED.avatar_url,
       updated_at = EXCLUDED.updated_at,
       last_login_at = EXCLUDED.last_login_at,
       preferred_language = EXCLUDED.preferred_language,
       preferred_region = EXCLUDED.preferred_region`,
    [
      user.id,
      user.emailPrimary,
      user.emailNormalized,
      user.emailVerified,
      user.displayName,
      user.avatarUrl,
      user.createdAt,
      user.updatedAt,
      user.lastLoginAt,
      user.preferredLanguage,
      user.preferredRegion,
    ]
  );
}

export async function findUserById(userId: string): Promise<UserRecord | null> {
  if (!db) return users.get(userId) || null;

  const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [userId]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function findUserByEmail(email: string | null | undefined): Promise<UserRecord | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  if (!db) {
    for (const user of users.values()) {
      if (user.emailNormalized === normalized && user.emailVerified) {
        return user;
      }
    }
    return null;
  }

  const { rows } = await db.query(
    "SELECT * FROM users WHERE email_normalized = $1 AND email_verified = TRUE ORDER BY created_at LIMIT 1",
    [normalized]
  );
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function createUser(input: {
  emailPrimary?: string | null;
  emailVerified?: boolean;
  displayName?: string | null;
  avatarUrl?: string | null;
}): Promise<UserRecord> {
  const now = new Date().toISOString();

  const user: UserRecord = {
    id: randomId("usr"),
    emailPrimary: input.emailPrimary || null,
    emailNormalized: normalizeEmail(input.emailPrimary),
    emailVerified: Boolean(input.emailVerified),
    displayName: input.displayName || null,
    avatarUrl: input.avatarUrl || null,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
    preferredLanguage: null,
    preferredRegion: null,
  };

  await save(user);
  return user;
}

export async function updateUser(userId: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
  const current = await findUserById(userId);
  if (!current) return null;

  const next: UserRecord = {
    ...current,
    ...patch,
    id: current.id,
    createdAt: current.createdAt,
    emailNormalized:
      patch.emailPrimary !== undefined
        ? normalizeEmail(patch.emailPrimary)
        : current.emailNormalized,
    updatedAt: new Date().toISOString(),
  };

  await save(next);
  return next;
}

export async function touchUserLastLogin(userId: string): Promise<void> {
  const now = new Date().toISOString();

  if (!db) {
    const current = users.get(userId);
    if (!current) return;
    users.set(userId, { ...current, lastLoginAt: now, updatedAt: now });
    return;
  }

  await db.query("UPDATE users SET last_login_at = $2, updated_at = $2 WHERE id = $1", [userId, now]);
}

/** Codes acceptés : langue "fr", "iu", "pt-br" ; région "CA". */
const LANGUAGE_RE = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/;
const REGION_RE = /^[A-Z]{2}$/;

export function normalizePreferredLanguage(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const v = String(value).trim().toLowerCase();
  return LANGUAGE_RE.test(v) ? v : undefined;
}

export function normalizePreferredRegion(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const v = String(value).trim().toUpperCase();
  return REGION_RE.test(v) ? v : undefined;
}

/**
 * NOXEL NEXUS : garde la langue et la région choisies avec le compte.
 * `undefined` = ne pas toucher ; `null` = effacer.
 */
export async function setUserPreferences(
  userId: string,
  prefs: { language?: string | null; region?: string | null }
): Promise<UserRecord | null> {
  const current = await findUserById(userId);
  if (!current) return null;
  const now = new Date().toISOString();
  const next: UserRecord = {
    ...current,
    preferredLanguage: prefs.language !== undefined ? prefs.language : current.preferredLanguage,
    preferredRegion: prefs.region !== undefined ? prefs.region : current.preferredRegion,
    updatedAt: now,
  };

  if (!db) {
    users.set(userId, next);
    return next;
  }

  await db.query(
    "UPDATE users SET preferred_language = $2, preferred_region = $3, updated_at = $4 WHERE id = $1",
    [userId, next.preferredLanguage, next.preferredRegion, now]
  );
  return next;
}
