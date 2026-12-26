/**
 * NOXEL NEXUS v3 — calendrier marketing par marché (idée 9). À partir des fêtes et dates
 * commerciales (nexus-core/holidays.ts) : dates à éviter, dates de campagne avec les jours où
 * publier, journées culturelles, idées de campagne, différences entre régions, export CSV / JSON.
 * Fonctions pures, testées par test/nexus-calendar.test.mjs.
 */
import { HOLIDAY_REGIONS, holidaysFor, type Holiday, type HolidayKind } from "../../nexus-core/holidays.js";

type T2 = { fr: string; en: string };
export type Role = "avoid" | "campaign" | "cultural";

export type CalendarItem = {
  region: string;
  date: string;
  kind: HolidayKind;
  name: T2;
  role: Role;
  /** Jours où publier (AAAA-MM-JJ), du plus tôt au plus tard. */
  publishOn: string[];
  idea: T2;
};

const shift = (date: string, days: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

/** Fêtes souvent soulignées par les entreprises (souhaits) en plus de la fermeture. */
const GREETING = /(no[eë]l|christmas|jour de l'an|new year|fête nationale|national|canada day|fête du canada|independence|action de grâce|thanksgiving)/i;

function ideaFor(h: Holiday, role: Role): T2 {
  const n = `${h.name.fr} ${h.name.en}`.toLowerCase();
  if (role === "campaign") {
    if (/valentin/.test(n)) return { fr: "Offre ou idée cadeau pour les couples, à annoncer 2 semaines avant.", en: "Gift idea or offer for couples, announced 2 weeks before." };
    if (/mères|mother/.test(n)) return { fr: "Idées cadeaux pour les mères ; rappel la semaine d'avant.", en: "Gift ideas for mothers; reminder the week before." };
    if (/pères|father/.test(n)) return { fr: "Idées cadeaux pour les pères ; rappel la semaine d'avant.", en: "Gift ideas for fathers; reminder the week before." };
    if (/black friday|vendredi fou|cyber/.test(n)) return { fr: "Offre à durée limitée, annoncée une semaine avant ; prévoir le stock et le service.", en: "Limited-time offer announced a week before; plan stock and support." };
    if (/halloween/.test(n)) return { fr: "Contenu thématique ou petite promotion familiale.", en: "Themed content or a small family promotion." };
    if (/déménagement|moving/.test(n)) return { fr: "Services liés au déménagement : nettoyage, peinture, Internet, entreposage.", en: "Moving-related services: cleaning, painting, Internet, storage." };
    return { fr: "Campagne de saison si elle colle à votre offre.", en: "Seasonal campaign if it fits your offer." };
  }
  if (role === "avoid")
    return GREETING.test(n)
      ? { fr: "Annoncez vos heures d'ouverture quelques jours avant ; message de souhaits le jour même. Pas de lancement ni de publicité payée ce jour-là.", en: "Announce your opening hours a few days before; a greeting post on the day. No launch or paid ads that day." }
      : { fr: "Annoncez vos heures d'ouverture quelques jours avant. Pas de lancement ni de publicité payée ce jour-là.", en: "Announce your opening hours a few days before. No launch or paid ads that day." };
  return { fr: "Publication de circonstance seulement si elle colle à votre entreprise.", en: "A post for the occasion only if it fits your business." };
}

/** Calendrier d'une région entre deux dates (incluses). */
export function marketingCalendar(region: string, from: string, to: string): CalendarItem[] {
  const years = new Set([Number(from.slice(0, 4)), Number(to.slice(0, 4))]);
  const all: Holiday[] = [];
  for (const y of years) all.push(...holidaysFor(region, y));
  return all
    .filter((h) => h.date >= from && h.date <= to)
    .map((h) => {
      const role: Role = h.kind === "statutory" ? "avoid" : h.kind === "commercial" ? "campaign" : "cultural";
      const publishOn =
        role === "campaign" ? [shift(h.date, -14), shift(h.date, -7), shift(h.date, -1)] : role === "avoid" ? [shift(h.date, -3), ...(GREETING.test(`${h.name.fr} ${h.name.en}`) ? [h.date] : [])] : [h.date];
      return { region, date: h.date, kind: h.kind, name: h.name, role, publishOn, idea: ideaFor(h, role) };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export type Difference = { date: string; name: T2; byRegion: Record<string, HolidayKind | null> };

/** Les dates qui ne sont pas les mêmes partout entre plusieurs régions. */
export function marketDifferences(regions: string[], from: string, to: string): Difference[] {
  const map = new Map<string, Difference>();
  for (const r of regions) {
    for (const item of marketingCalendar(r, from, to)) {
      // Même fête, orthographe différente (Labor / Labour) : même clé
      const key = `${item.date}|${item.name.en.replace(/\s*\(.*\)$/, "").toLowerCase().replace("labor", "labour")}`;
      const d = map.get(key) ?? { date: item.date, name: item.name, byRegion: Object.fromEntries(regions.map((x) => [x, null])) };
      d.byRegion[r] = item.kind;
      map.set(key, d);
    }
  }
  return [...map.values()]
    .filter((d) => new Set(Object.values(d.byRegion)).size > 1)
    .sort((a, b) => a.date.localeCompare(b.date));
}

const ROLE_NAME: Record<Role, T2> = {
  avoid: { fr: "À éviter", en: "Avoid" },
  campaign: { fr: "Campagne", en: "Campaign" },
  cultural: { fr: "Culturelle", en: "Cultural" },
};
export const roleName = (r: Role, lang: "fr" | "en") => ROLE_NAME[r][lang];

/** Export CSV (séparateur « ; » pour Excel en français, « , » en anglais). */
export function calendarCsv(items: CalendarItem[], lang: "fr" | "en"): string {
  const sep = lang === "fr" ? ";" : ",";
  const q = (v: string) => (/[";,\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const head = lang === "fr" ? ["date", "région", "type", "nom", "rôle", "publier le", "idée"] : ["date", "region", "type", "name", "role", "publish on", "idea"];
  const rows = items.map((i) => [i.date, i.region, i.kind, i.name[lang], roleName(i.role, lang), i.publishOn.join(" "), i.idea[lang]].map(q).join(sep));
  return [head.join(sep), ...rows].join("\n");
}

export const CALENDAR_REGIONS = HOLIDAY_REGIONS.map((r) => r.code);
