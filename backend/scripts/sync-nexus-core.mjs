// Copie les modules purs de NOXEL NEXUS (frontend/src/nexus-core/*.ts) et les
// langues des pays dans le backend, pour le service NEXUS commun (/api/nexus/v1).
// Railway ne construit que backend/ : les copies sont donc gardées dans le dépôt.
// Relancer après une modification de nexus-core ; `npm test` échoue si elles sont périmées.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BACK = join(dirname(fileURLToPath(import.meta.url)), "..");
const FRONT = join(BACK, "..", "frontend");
const SRC = join(FRONT, "src", "nexus-core");
const OUT = join(BACK, "src", "nexus", "core");
const HEADER = "// COPIE GÉNÉRÉE de frontend/src/nexus-core par backend/scripts/sync-nexus-core.mjs — ne pas modifier ici.\n";

export function expectedFiles() {
  const files = {};
  for (const f of readdirSync(SRC).filter((f) => f.endsWith(".ts")).sort()) {
    files[join(OUT, f)] = HEADER + readFileSync(join(SRC, f), "utf8");
  }
  const countries = JSON.parse(readFileSync(join(FRONT, "src", "language", "nexus", "countryLanguages.json"), "utf8"));
  const compact = Object.fromEntries(
    countries.map((c) => [c.countryCode, (c.languages || []).filter((l) => l.isOfficial).map((l) => l.code)])
  );
  files[join(BACK, "data", "nexus-country-languages.json")] = JSON.stringify(compact) + "\n";
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(OUT, { recursive: true });
  for (const [file, content] of Object.entries(expectedFiles())) writeFileSync(file, content);
  console.log("nexus-core copié dans backend/src/nexus/core et backend/data");
}
