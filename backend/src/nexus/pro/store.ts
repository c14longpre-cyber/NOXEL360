/**
 * NOXEL NEXUS pro — stockage : compteur de l'IA par jour, projets clients, historique.
 * Postgres en production ; en mémoire sans DATABASE_URL (local), comme les comptes.
 */
import { randomBytes } from "crypto";
import { db, toIso } from "../../db/pool";
import type { Snapshot, SnapshotSummary } from "./history";

export const MAX_PROJECTS = 50;
export const MAX_SNAPSHOTS = 50;
const newId = (prefix: string) => `${prefix}_${randomBytes(12).toString("hex")}`;

/** Jour courant à Toronto (AAAA-MM-JJ), pour le compteur quotidien. */
export function torontoDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// ---------- Compteur de l'IA ----------
const memUsage = new Map<string, number>();

export async function aiUsedToday(userId: string): Promise<{ mine: number; all: number }> {
  const day = torontoDay();
  if (!db) {
    let all = 0;
    for (const [k, v] of memUsage) if (k.endsWith(`|${day}`)) all += v;
    return { mine: memUsage.get(`${userId}|${day}`) ?? 0, all };
  }
  const r = await db.query(
    `SELECT COALESCE(SUM(count) FILTER (WHERE user_id = $1), 0)::int AS mine, COALESCE(SUM(count), 0)::int AS all
       FROM nexus_ai_usage WHERE day = $2::date`,
    [userId, day]
  );
  return { mine: r.rows[0]?.mine ?? 0, all: r.rows[0]?.all ?? 0 };
}

/** Réserve n textes ; false si la limite du compte ou la limite globale serait dépassée. */
export async function reserveAi(userId: string, n: number, perUser: number, global: number): Promise<boolean> {
  if (n <= 0 || n > perUser) return false;
  const day = torontoDay();
  if (!db) {
    const used = await aiUsedToday(userId);
    if (used.mine + n > perUser || used.all + n > global) return false;
    memUsage.set(`${userId}|${day}`, used.mine + n);
    return true;
  }
  const used = await aiUsedToday(userId);
  if (used.all + n > global) return false;
  const r = await db.query(
    `INSERT INTO nexus_ai_usage (user_id, day, count) VALUES ($1, $2::date, $3)
     ON CONFLICT (user_id, day) DO UPDATE SET count = nexus_ai_usage.count + EXCLUDED.count
       WHERE nexus_ai_usage.count + EXCLUDED.count <= $4
     RETURNING count`,
    [userId, day, n, perUser]
  );
  return (r.rowCount ?? 0) > 0;
}

/** Rend les textes qui n'ont pas pu être produits. */
export async function refundAi(userId: string, n: number): Promise<void> {
  if (n <= 0) return;
  const day = torontoDay();
  if (!db) {
    const k = `${userId}|${day}`;
    memUsage.set(k, Math.max(0, (memUsage.get(k) ?? 0) - n));
    return;
  }
  await db.query(`UPDATE nexus_ai_usage SET count = GREATEST(0, count - $3) WHERE user_id = $1 AND day = $2::date`, [userId, day, n]);
}

// ---------- Projets clients ----------
export type Project = {
  id: string;
  name: string;
  siteUrl: string;
  markets: string[];
  notes: string | null;
  /** Styles d'écriture choisis pour ce client (contenu régionalisé). */
  writingStyles: string[];
  /** Public du client, en quelques mots (ex. « vêtements pour adolescents »). */
  audience: string | null;
  createdAt: string;
  updatedAt: string;
};
type ProjectRow = Project & { userId: string };
const memProjects = new Map<string, ProjectRow>();
const memSnapshots: (Snapshot & { userId: string })[] = [];

const fromRow = (r: Record<string, unknown>): Project => ({
  id: String(r.id),
  name: String(r.name),
  siteUrl: String(r.site_url),
  markets: (r.markets as string[]) ?? [],
  notes: (r.notes as string | null) ?? null,
  writingStyles: (r.writing_styles as string[]) ?? [],
  audience: (r.audience as string | null) ?? null,
  createdAt: toIso(r.created_at as Date)!,
  updatedAt: toIso(r.updated_at as Date)!,
});
const strip = ({ userId: _u, ...p }: ProjectRow): Project => p;

export async function listProjects(userId: string): Promise<Project[]> {
  if (!db) return [...memProjects.values()].filter((p) => p.userId === userId).map(strip).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const r = await db.query("SELECT * FROM nexus_projects WHERE user_id = $1 ORDER BY updated_at DESC", [userId]);
  return r.rows.map(fromRow);
}

export async function getProject(userId: string, id: string): Promise<Project | null> {
  if (!db) {
    const p = memProjects.get(id);
    return p && p.userId === userId ? strip(p) : null;
  }
  const r = await db.query("SELECT * FROM nexus_projects WHERE id = $1 AND user_id = $2", [id, userId]);
  return r.rows[0] ? fromRow(r.rows[0]) : null;
}

export async function countProjects(userId: string): Promise<number> {
  if (!db) return [...memProjects.values()].filter((p) => p.userId === userId).length;
  const r = await db.query("SELECT COUNT(*)::int AS n FROM nexus_projects WHERE user_id = $1", [userId]);
  return r.rows[0]?.n ?? 0;
}

export type ProjectInput = { name: string; siteUrl: string; markets: string[]; notes: string | null; writingStyles: string[]; audience: string | null };

export async function createProject(userId: string, input: ProjectInput): Promise<Project> {
  const now = new Date().toISOString();
  const p: ProjectRow = { id: newId("nxp"), userId, ...input, createdAt: now, updatedAt: now };
  if (!db) {
    memProjects.set(p.id, p);
    return strip(p);
  }
  const r = await db.query(
    `INSERT INTO nexus_projects (id, user_id, name, site_url, markets, notes, writing_styles, audience, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9) RETURNING *`,
    [p.id, userId, p.name, p.siteUrl, p.markets, p.notes, p.writingStyles, p.audience, now]
  );
  return fromRow(r.rows[0]);
}

export async function updateProject(
  userId: string,
  id: string,
  patch: Partial<ProjectInput>
): Promise<Project | null> {
  const current = await getProject(userId, id);
  if (!current) return null;
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  if (!db) {
    memProjects.set(id, { ...next, userId });
    return next;
  }
  const r = await db.query(
    `UPDATE nexus_projects SET name = $3, site_url = $4, markets = $5, notes = $6, writing_styles = $7, audience = $8, updated_at = $9
      WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, userId, next.name, next.siteUrl, next.markets, next.notes, next.writingStyles, next.audience, next.updatedAt]
  );
  return r.rows[0] ? fromRow(r.rows[0]) : null;
}

export async function deleteProject(userId: string, id: string): Promise<boolean> {
  if (!db) {
    const p = memProjects.get(id);
    if (!p || p.userId !== userId) return false;
    memProjects.delete(id);
    for (let i = memSnapshots.length - 1; i >= 0; i--) if (memSnapshots[i].projectId === id) memSnapshots.splice(i, 1);
    return true;
  }
  const r = await db.query("DELETE FROM nexus_projects WHERE id = $1 AND user_id = $2", [id, userId]);
  return (r.rowCount ?? 0) > 0;
}

// ---------- Historique ----------
export async function listSnapshots(userId: string, projectId: string): Promise<Snapshot[]> {
  if (!db) {
    return memSnapshots
      .filter((s) => s.userId === userId && s.projectId === projectId)
      .map(({ userId: _u, ...s }) => s)
      .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
  }
  const r = await db.query(
    "SELECT * FROM nexus_snapshots WHERE user_id = $1 AND project_id = $2 ORDER BY checked_at DESC LIMIT $3",
    [userId, projectId, MAX_SNAPSHOTS]
  );
  return r.rows.map((row) => ({
    id: row.id,
    projectId: row.project_id,
    checkedAt: toIso(row.checked_at)!,
    score: row.score,
    aiScore: row.ai_score,
    summary: row.summary as SnapshotSummary,
  }));
}

/** Ajoute une analyse et garde les 50 plus récentes du projet. */
export async function addSnapshot(userId: string, projectId: string, score: number, aiScore: number | null, summary: SnapshotSummary): Promise<Snapshot> {
  const s: Snapshot = { id: newId("nxs"), projectId, checkedAt: new Date().toISOString(), score, aiScore, summary };
  if (!db) {
    memSnapshots.push({ ...s, userId });
    const mine = memSnapshots.filter((x) => x.projectId === projectId).sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
    for (const old of mine.slice(MAX_SNAPSHOTS)) memSnapshots.splice(memSnapshots.indexOf(old), 1);
    return s;
  }
  await db.query(
    `INSERT INTO nexus_snapshots (id, project_id, user_id, checked_at, score, ai_score, summary) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [s.id, projectId, userId, s.checkedAt, score, aiScore, JSON.stringify(summary)]
  );
  await db.query(
    `DELETE FROM nexus_snapshots WHERE project_id = $1 AND id NOT IN
       (SELECT id FROM nexus_snapshots WHERE project_id = $1 ORDER BY checked_at DESC LIMIT $2)`,
    [projectId, MAX_SNAPSHOTS]
  );
  await db.query("UPDATE nexus_projects SET updated_at = $2 WHERE id = $1", [projectId, s.checkedAt]);
  return s;
}
