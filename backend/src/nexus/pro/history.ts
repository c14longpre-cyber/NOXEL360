/**
 * NOXEL NEXUS — historique avant/après d'un projet client (idée 12 de la v3).
 * Pur : résumé d'une analyse et comparaison de deux analyses.
 */
import type { BilingualReport } from "../bilingualCheck";
import type { AiVisibility } from "./aiVisibility";

export type SnapshotSummary = {
  byLevel: BilingualReport["summary"]["byLevel"];
  /** Nombre d'occurrences de chaque problème (code → nombre). */
  codes: Record<string, number>;
  /** Titre court de chaque problème (première occurrence), pour l'affichage avant/après. */
  titles?: Record<string, { fr: string; en: string }>;
  pages: number;
  frenchPages: number;
  englishPages: number;
  /** Vérifications de visibilité IA qui échouent. */
  aiFailed: string[];
};

export type Snapshot = {
  id: string;
  projectId: string;
  checkedAt: string;
  score: number;
  aiScore: number | null;
  summary: SnapshotSummary;
};

/** Résumé gardé sur le serveur : des codes et des nombres, jamais le texte des pages. */
export function summarize(report: BilingualReport, ai: AiVisibility | null): SnapshotSummary {
  const codes: Record<string, number> = {};
  const titles: Record<string, { fr: string; en: string }> = {};
  for (const i of report.issues) {
    if (i.level === "info") continue;
    codes[i.code] = (codes[i.code] ?? 0) + 1;
    titles[i.code] ??= { fr: i.problem.fr.slice(0, 200), en: i.problem.en.slice(0, 200) };
  }
  return {
    byLevel: report.summary.byLevel,
    codes,
    titles,
    pages: report.pages.length,
    frenchPages: report.summary.frenchPages,
    englishPages: report.summary.englishPages,
    aiFailed: ai ? ai.checks.filter((c) => !c.ok).map((c) => c.code) : [],
  };
}

export type Comparison = {
  scoreDelta: number;
  aiDelta: number | null;
  /** Problèmes réglés depuis l'analyse précédente. */
  fixed: string[];
  /** Problèmes nouveaux. */
  added: string[];
  /** Problèmes encore là. */
  remaining: string[];
  aiFixed: string[];
  aiAdded: string[];
};

export function compareSnapshots(before: Pick<Snapshot, "score" | "aiScore" | "summary">, after: Pick<Snapshot, "score" | "aiScore" | "summary">): Comparison {
  const b = new Set(Object.keys(before.summary.codes));
  const a = new Set(Object.keys(after.summary.codes));
  const ba = new Set(before.summary.aiFailed);
  const aa = new Set(after.summary.aiFailed);
  return {
    scoreDelta: after.score - before.score,
    aiDelta: before.aiScore == null || after.aiScore == null ? null : after.aiScore - before.aiScore,
    fixed: [...b].filter((c) => !a.has(c)).sort(),
    added: [...a].filter((c) => !b.has(c)).sort(),
    remaining: [...a].filter((c) => b.has(c)).sort(),
    aiFixed: [...ba].filter((c) => !aa.has(c)).sort(),
    aiAdded: [...aa].filter((c) => !ba.has(c)).sort(),
  };
}
