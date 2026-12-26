import { useMemo } from "react";
import { NEXUS_ENABLED } from "./features";

export type ModuleStatus = "ready" | "beta" | "core" | "pro" | "soon" | "missing";

export type ModuleIndexItem = {
  key: string;
  name: string;
  route: string;
  promise: string;
  /** Same promise in French (shown when the interface is in French). */
  promiseFr?: string;
  status: ModuleStatus;
  /** True if this module lives on its own domain (opens in a new tab, not an internal route). */
  external?: boolean;
};

/**
 * NOXEL360 — Module Index
 *
 * Simplified on purpose: NOXEL360 now links out to the real, live products
 * (NOXEL SEO, NOXEL FORGE) instead of hosting internal duplicate clones.
 * NOXEL NEXUS is the only module with real functional code still living
 * inside this app, so it stays as an internal route.
 *
 * To add a future internal module: add an entry with external:false and a
 * real internal route. To add a future external product: external:true and
 * the full https:// URL as the route.
 */
const MODULE_ITEMS: ModuleIndexItem[] = [
  {
    key: "seo",
    name: "NOXEL SEO",
    route: "https://noxelseo.com",
    promise: "Search visibility, audits, and optimization intelligence.",
    promiseFr: "Visibilité dans la recherche, audits et pistes d'optimisation.",
    status: "ready",
    external: true,
  },
  {
    key: "forge",
    name: "NOXEL FORGE",
    route: "https://noxelforge.com",
    promise: "Verified backlink exchange network for real, trusted sites.",
    promiseFr: "Réseau d'échange de liens vérifiés entre vrais sites de confiance.",
    status: "ready",
    external: true,
  },
  {
    key: "nexus",
    name: "NOXEL NEXUS",
    route: "/nexus",
    promise: "Language, region, and cultural intelligence engine.",
    promiseFr: "Moteur d'intelligence des langues, des régions et des cultures.",
    status: "core",
    external: false,
  },
  {
    key: "spectra",
    name: "NOXEL SPECTRA",
    route: "https://noxelspectra.com",
    promise: "Image conversion, compression, and vectorization toolkit.",
    promiseFr: "Outils de conversion, de compression et de vectorisation d'images.",
    status: "ready",
    external: true,
  },
  {
    key: "marketing",
    name: "NOXEL MARKETING",
    route: "https://noxelmarketing.com",
    promise: "A practical 30-day marketing plan built from your real website.",
    promiseFr: "Un plan marketing pratique de 30 jours, bâti à partir de votre vrai site.",
    status: "ready",
    external: true,
  },
];

export function useModulesIndex(): ModuleIndexItem[] {
  // NOXEL NEXUS est caché tant que NEXUS_ENABLED est false (voir features.ts).
  return useMemo(() => MODULE_ITEMS.filter((m) => m.key !== "nexus" || NEXUS_ENABLED), []);
}
