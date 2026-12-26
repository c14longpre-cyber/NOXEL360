// COPIE GÉNÉRÉE de frontend/src/nexus-core par backend/scripts/sync-nexus-core.mjs — ne pas modifier ici.
/**
 * NOXEL NEXUS — fêtes, congés et dates commerciales par région (idée 10).
 * Calcul local, sans appel réseau, pour planifier promotions, publications
 * et heures d'ouverture.
 *
 * « statutory » = jour férié prévu par la loi (fermeture ou salaire majoré
 * possible) ; « observance » = journée soulignée mais pas fériée partout ;
 * « commercial » = date de vente ou de marketing.
 * Les règles suivent les lois en vigueur à la fin de 2026. Un employeur doit
 * vérifier les siennes (CNESST, ministère du Travail de sa province).
 *
 * Fichier pur (aucun import) : copié tel quel dans backend/src/nexus/core/.
 */

export type HolidayKind = "statutory" | "observance" | "commercial";

export type Holiday = {
  /** AAAA-MM-JJ */
  date: string;
  kind: HolidayKind;
  name: { fr: string; en: string };
  note?: { fr: string; en: string };
};

/**
 * Niveau de confiance d'une date (v3, idée 14) : « official » = jour prévu par la loi de la
 * source officielle de la région ; « rule » = journée soulignée ou jour observé, à vérifier
 * avec l'employeur ; « commercial » = date de vente, sans obligation.
 */
export type Confidence = "official" | "rule" | "commercial";
export const CONFIDENCE_OF: Record<HolidayKind, Confidence> = { statutory: "official", observance: "rule", commercial: "commercial" };

/** Source officielle de chaque région, avec la date de la dernière vérification par NOXEL. */
export type HolidaySource = { url: string; name: { fr: string; en: string }; verified: string };

export const HOLIDAY_SOURCES: Record<string, HolidaySource> = {
  "CA-QC": {
    url: "https://www.cnesst.gouv.qc.ca/fr/conditions-travail/conges/jours-feries/liste-jours-feries",
    name: { fr: "CNESST — Jours fériés au Québec", en: "CNESST — Statutory holidays in Quebec" },
    verified: "2026-12-26",
  },
  "CA-ON": {
    url: "https://www.ontario.ca/document/your-guide-employment-standards-act-0/public-holidays",
    name: { fr: "Gouvernement de l'Ontario — Jours fériés (LNE)", en: "Government of Ontario — Public holidays (ESA)" },
    verified: "2026-12-26",
  },
  "CA-NB": {
    url: "https://www.gnb.ca/en/topic/your-gov/work/policies-guidelines/statutory-public-holidays.html",
    name: { fr: "Gouvernement du Nouveau-Brunswick — Jours fériés", en: "Government of New Brunswick — Statutory and public holidays" },
    verified: "2026-12-26",
  },
  "CA-BC": {
    url: "https://www2.gov.bc.ca/gov/content/employment-business/employment-standards-advice/employment-standards/statutory-holidays",
    name: { fr: "Gouvernement de la C.-B. — Jours fériés", en: "Government of B.C. — Statutory holidays" },
    verified: "2026-12-26",
  },
  "CA-AB": {
    url: "https://www.alberta.ca/alberta-general-holidays",
    name: { fr: "Gouvernement de l'Alberta — Jours fériés", en: "Government of Alberta — General holidays" },
    verified: "2026-12-26",
  },
  CA: {
    url: "https://www.canada.ca/en/services/jobs/workplace/federal-labour-standards/vacations-holidays.html",
    name: { fr: "Canada.ca — Jours fériés (Code canadien du travail)", en: "Canada.ca — General holidays (Canada Labour Code)" },
    verified: "2026-12-26",
  },
  FR: {
    url: "https://www.service-public.gouv.fr/entreprendre/vosdroits/F2405",
    name: { fr: "Service-Public.fr — Jours fériés et ponts dans le secteur privé", en: "Service-Public.fr — Public holidays in the private sector" },
    verified: "2026-12-26",
  },
  BE: {
    url: "https://emploi.belgique.be/fr/themes/jours-feries-et-conges/jours-feries",
    name: { fr: "SPF Emploi — Jours fériés", en: "FPS Employment — Public holidays" },
    verified: "2026-12-26",
  },
  US: {
    url: "https://www.opm.gov/policy-data-oversight/snow-dismissal-procedures/federal-holidays",
    name: { fr: "OPM — Jours fériés fédéraux", en: "OPM — Federal holidays" },
    verified: "2026-12-26",
  },
};

/** Ce que veulent dire les 3 types de dates, et la limite de l'outil. */
export const HOLIDAY_NOTICE = {
  fr: "Férié = prévu par la loi de la région (source officielle ci-dessous). Soulignée ou observé = journée marquée ou reportée, pas toujours chômée : à vérifier avec l'employeur. Commerciale = date de vente, sans obligation. Une convention collective ou un contrat peut ajouter des congés.",
  en: "Public holiday = set by the region's law (official source below). Observed = a day marked or moved, not always a day off: check with the employer. Sales date = a marketing date, with no obligation. A collective agreement or contract can add days off.",
};

export type HolidayRegion = {
  code: string;
  name: { fr: string; en: string };
};

export const HOLIDAY_REGIONS: HolidayRegion[] = [
  { code: "CA-QC", name: { fr: "Québec", en: "Quebec" } },
  { code: "CA-ON", name: { fr: "Ontario", en: "Ontario" } },
  { code: "CA-NB", name: { fr: "Nouveau-Brunswick", en: "New Brunswick" } },
  { code: "CA-BC", name: { fr: "Colombie-Britannique", en: "British Columbia" } },
  { code: "CA-AB", name: { fr: "Alberta", en: "Alberta" } },
  { code: "CA", name: { fr: "Canada (fédéral)", en: "Canada (federal)" } },
  { code: "FR", name: { fr: "France", en: "France" } },
  { code: "BE", name: { fr: "Belgique", en: "Belgium" } },
  { code: "US", name: { fr: "États-Unis (fédéral)", en: "United States (federal)" } },
];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function fromDate(d: Date): string {
  return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

function addDays(y: number, m: number, d: number, days: number): string {
  return fromDate(new Date(Date.UTC(y, m - 1, d + days)));
}

/** Dimanche de Pâques (calendrier grégorien, algorithme de Meeus). */
export function easterSunday(year: number): { m: number; d: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { m: month, d: day };
}

/** n-ième jour de semaine (0 = dimanche) d'un mois ; n = -1 pour le dernier. */
export function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  if (n > 0) {
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
    return iso(year, month, day);
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const last = new Date(Date.UTC(year, month - 1, lastDay)).getUTCDay();
  return iso(year, month, lastDay - ((last - weekday + 7) % 7));
}

/** Lundi qui précède le 25 mai (fête de la Reine / Journée nationale des patriotes). */
export function mondayBeforeMay25(year: number): string {
  const wd = new Date(Date.UTC(year, 4, 24)).getUTCDay(); // 24 mai
  const back = (wd - 1 + 7) % 7;
  return iso(year, 5, 24 - back);
}

type Def = (y: number) => Holiday | Holiday[] | null;

const S = (date: string, fr: string, en: string, note?: { fr: string; en: string }): Holiday => ({
  date, kind: "statutory", name: { fr, en }, ...(note ? { note } : {}),
});
const O = (date: string, fr: string, en: string): Holiday => ({ date, kind: "observance", name: { fr, en } });
const C = (date: string, fr: string, en: string): Holiday => ({ date, kind: "commercial", name: { fr, en } });

const easter = (y: number, offset: number) => {
  const e = easterSunday(y);
  return addDays(y, e.m, e.d, offset);
};

// Jours communs au Canada
const caNewYear: Def = (y) => S(iso(y, 1, 1), "Jour de l'An", "New Year's Day");
const caGoodFriday: Def = (y) => S(easter(y, -2), "Vendredi saint", "Good Friday");
const caVictoria: Def = (y) => S(mondayBeforeMay25(y), "Fête de Victoria", "Victoria Day");
const caCanadaDay: Def = (y) => S(iso(y, 7, 1), "Fête du Canada", "Canada Day");
const caLabour: Def = (y) => S(nthWeekday(y, 9, 1, 1), "Fête du Travail", "Labour Day");
const caThanksgiving: Def = (y) => S(nthWeekday(y, 10, 1, 2), "Action de grâce", "Thanksgiving");
const caChristmas: Def = (y) => S(iso(y, 12, 25), "Noël", "Christmas Day");
const caBoxing: Def = (y) => S(iso(y, 12, 26), "Lendemain de Noël", "Boxing Day");
const caRemembrance: Def = (y) => S(iso(y, 11, 11), "Jour du Souvenir", "Remembrance Day");
const caTruth: Def = (y) =>
  S(iso(y, 9, 30), "Journée nationale de la vérité et de la réconciliation", "National Day for Truth and Reconciliation");
const caFamily: Def = (y) => S(nthWeekday(y, 2, 1, 3), "Jour de la Famille", "Family Day");

// Dates commerciales nord-américaines
const naCommercial: Def = (y) => {
  const thanksgivingUS = nthWeekday(y, 11, 4, 4);
  const [ty, tm, td] = thanksgivingUS.split("-").map(Number);
  return [
    C(iso(y, 2, 14), "Saint-Valentin", "Valentine's Day"),
    C(nthWeekday(y, 5, 0, 2), "Fête des Mères", "Mother's Day"),
    C(nthWeekday(y, 6, 0, 3), "Fête des Pères", "Father's Day"),
    C(iso(y, 10, 31), "Halloween", "Halloween"),
    C(addDays(ty, tm, td, 1), "Vendredi fou (Black Friday)", "Black Friday"),
    C(addDays(ty, tm, td, 4), "Cyberlundi", "Cyber Monday"),
  ];
};

const RULES: Record<string, Def[]> = {
  CA: [
    caNewYear, caGoodFriday,
    (y) => S(easter(y, 1), "Lundi de Pâques", "Easter Monday", { fr: "Entreprises sous compétence fédérale.", en: "Federally regulated businesses." }),
    caVictoria, caCanadaDay, caLabour, caTruth, caThanksgiving, caRemembrance, caChristmas, caBoxing,
    naCommercial,
  ],
  "CA-QC": [
    caNewYear,
    (y) =>
      S(easter(y, -2), "Vendredi saint ou lundi de Pâques", "Good Friday or Easter Monday", {
        fr: "Au choix de l'employeur : le Vendredi saint ou le lundi de Pâques.",
        en: "Employer's choice: Good Friday or Easter Monday.",
      }),
    (y) => O(easter(y, 1), "Lundi de Pâques (si choisi)", "Easter Monday (if chosen)"),
    (y) => S(mondayBeforeMay25(y), "Journée nationale des patriotes", "National Patriots' Day"),
    (y) => S(iso(y, 6, 24), "Fête nationale du Québec (Saint-Jean-Baptiste)", "Quebec's National Holiday (Saint-Jean-Baptiste)"),
    // Au Québec, la fête du Canada est reportée au 2 juillet quand le 1er tombe un dimanche (CNESST).
    (y) =>
      new Date(Date.UTC(y, 6, 1)).getUTCDay() === 0
        ? S(iso(y, 7, 2), "Fête du Canada (reportée au 2 juillet)", "Canada Day (moved to July 2)", {
            fr: "Le 1er juillet tombe un dimanche : le congé est le 2 juillet au Québec.",
            en: "July 1 falls on a Sunday: the holiday is July 2 in Quebec.",
          })
        : caCanadaDay(y),
    (y) => C(iso(y, 7, 1), "Jour du déménagement", "Moving Day"),
    caLabour, caThanksgiving, caChristmas,
    (y) => O(iso(y, 12, 26), "Lendemain de Noël (pas férié au Québec)", "Boxing Day (not a holiday in Quebec)"),
    naCommercial,
  ],
  "CA-ON": [
    caNewYear, caFamily, caGoodFriday, caVictoria, caCanadaDay,
    (y) => O(nthWeekday(y, 8, 1, 1), "Congé civique (non obligatoire)", "Civic Holiday (not statutory)"),
    caLabour, caThanksgiving, caChristmas, caBoxing,
    naCommercial,
  ],
  "CA-NB": [
    caNewYear, caFamily, caGoodFriday, caCanadaDay,
    (y) => S(nthWeekday(y, 8, 1, 1), "Jour du Nouveau-Brunswick", "New Brunswick Day"),
    caLabour, caRemembrance, caChristmas,
    (y) => O(mondayBeforeMay25(y), "Fête de Victoria (souvent fermé)", "Victoria Day (often closed)"),
    (y) => O(nthWeekday(y, 10, 1, 2), "Action de grâce (souvent fermé)", "Thanksgiving (often closed)"),
    naCommercial,
  ],
  "CA-BC": [
    caNewYear, caFamily, caGoodFriday, caVictoria, caCanadaDay,
    (y) => S(nthWeekday(y, 8, 1, 1), "Jour de la Colombie-Britannique", "British Columbia Day"),
    caLabour, caTruth, caThanksgiving, caRemembrance, caChristmas,
    naCommercial,
  ],
  "CA-AB": [
    caNewYear, caFamily, caGoodFriday, caVictoria, caCanadaDay,
    (y) => O(nthWeekday(y, 8, 1, 1), "Jour du patrimoine (facultatif)", "Heritage Day (optional)"),
    caLabour, caThanksgiving, caRemembrance, caChristmas,
    naCommercial,
  ],
  FR: [
    (y) => S(iso(y, 1, 1), "Jour de l'An", "New Year's Day"),
    (y) => S(easter(y, 1), "Lundi de Pâques", "Easter Monday"),
    (y) => S(iso(y, 5, 1), "Fête du Travail", "Labour Day"),
    (y) => S(iso(y, 5, 8), "Victoire 1945", "Victory in Europe Day"),
    (y) => S(easter(y, 39), "Ascension", "Ascension Day"),
    (y) =>
      S(easter(y, 50), "Lundi de Pentecôte", "Whit Monday", {
        fr: "Souvent journée de solidarité : travaillée dans certaines entreprises.",
        en: "Often a solidarity day: worked in some companies.",
      }),
    (y) => S(iso(y, 7, 14), "Fête nationale", "Bastille Day"),
    (y) => S(iso(y, 8, 15), "Assomption", "Assumption Day"),
    (y) => S(iso(y, 11, 1), "Toussaint", "All Saints' Day"),
    (y) => S(iso(y, 11, 11), "Armistice 1918", "Armistice Day"),
    (y) => S(iso(y, 12, 25), "Noël", "Christmas Day"),
    (y) => C(iso(y, 2, 14), "Saint-Valentin", "Valentine's Day"),
    (y) => {
      // Fête des Mères : dernier dimanche de mai, ou premier dimanche de juin si c'est la Pentecôte.
      const last = nthWeekday(y, 5, 0, -1);
      return C(last === easter(y, 49) ? nthWeekday(y, 6, 0, 1) : last, "Fête des Mères", "Mother's Day");
    },
    (y) => C(nthWeekday(y, 6, 0, 3), "Fête des Pères", "Father's Day"),
    (y) => C(nthWeekday(y, 11, 5, 4), "Black Friday", "Black Friday"),
  ],
  BE: [
    (y) => S(iso(y, 1, 1), "Nouvel An", "New Year's Day"),
    (y) => S(easter(y, 1), "Lundi de Pâques", "Easter Monday"),
    (y) => S(iso(y, 5, 1), "Fête du Travail", "Labour Day"),
    (y) => S(easter(y, 39), "Ascension", "Ascension Day"),
    (y) => S(easter(y, 50), "Lundi de Pentecôte", "Whit Monday"),
    (y) => S(iso(y, 7, 21), "Fête nationale", "National Day"),
    (y) => S(iso(y, 8, 15), "Assomption", "Assumption Day"),
    (y) => S(iso(y, 11, 1), "Toussaint", "All Saints' Day"),
    (y) => S(iso(y, 11, 11), "Armistice", "Armistice Day"),
    (y) => S(iso(y, 12, 25), "Noël", "Christmas Day"),
    (y) => C(iso(y, 2, 14), "Saint-Valentin", "Valentine's Day"),
    (y) => C(nthWeekday(y, 5, 0, 2), "Fête des Mères (Bruxelles et Wallonie)", "Mother's Day (Brussels and Wallonia)"),
    (y) => C(nthWeekday(y, 6, 0, 2), "Fête des Pères", "Father's Day"),
  ],
  US: [
    (y) => S(iso(y, 1, 1), "Jour de l'An", "New Year's Day"),
    (y) => S(nthWeekday(y, 1, 1, 3), "Journée Martin Luther King Jr.", "Martin Luther King Jr. Day"),
    (y) => S(nthWeekday(y, 2, 1, 3), "Jour des Présidents", "Presidents' Day"),
    (y) => S(nthWeekday(y, 5, 1, -1), "Memorial Day", "Memorial Day"),
    (y) => S(iso(y, 6, 19), "Juneteenth", "Juneteenth"),
    (y) => S(iso(y, 7, 4), "Fête de l'Indépendance", "Independence Day"),
    (y) => S(nthWeekday(y, 9, 1, 1), "Fête du Travail", "Labor Day"),
    (y) => S(nthWeekday(y, 10, 1, 2), "Columbus Day / Journée des peuples autochtones", "Columbus Day / Indigenous Peoples' Day"),
    (y) => S(iso(y, 11, 11), "Jour des anciens combattants", "Veterans Day"),
    (y) => S(nthWeekday(y, 11, 4, 4), "Action de grâce", "Thanksgiving"),
    (y) => S(iso(y, 12, 25), "Noël", "Christmas Day"),
    naCommercial,
  ],
};

/** Jour observé aux États-Unis : un férié du samedi est pris le vendredi, celui du dimanche le lundi. */
function usObserved(h: Holiday): Holiday | null {
  if (h.kind !== "statutory") return null;
  const [y, m, d] = h.date.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (wd !== 6 && wd !== 0) return null;
  return {
    date: addDays(y, m, d, wd === 6 ? -1 : 1),
    kind: "observance",
    name: { fr: `${h.name.fr} (jour observé)`, en: `${h.name.en} (observed)` },
    note: { fr: "Le férié tombe un week-end : congé pris ce jour-là par le gouvernement fédéral.", en: "The holiday falls on a weekend: the federal government takes this day off." },
  };
}

/** Toutes les dates d'une région pour une année, triées. */
export function holidaysFor(region: string, year: number): Holiday[] {
  const defs = RULES[region] ?? RULES[region.split("-")[0]] ?? [];
  const out: Holiday[] = [];
  for (const def of defs) {
    const r = def(year);
    if (!r) continue;
    if (Array.isArray(r)) out.push(...r);
    else out.push(r);
  }
  if (region === "US") for (const h of [...out]) {
    const o = usObserved(h);
    if (o && o.date.startsWith(String(year))) out.push(o);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
}

/** Fichier iCalendar (.ics) à importer dans Google Agenda, Outlook ou Apple. */
export function holidaysToIcs(region: string, year: number, lang: "fr" | "en"): string {
  const stamp = `${year}0101T000000Z`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOXEL360//NOXEL NEXUS//FR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:NOXEL NEXUS ${region} ${year}`,
  ];
  for (const h of holidaysFor(region, year)) {
    const day = h.date.replace(/-/g, "");
    const [y, m, d] = h.date.split("-").map(Number);
    const next = addDays(y, m, d, 1).replace(/-/g, "");
    const summary = h.name[lang].replace(/([,;\\])/g, "\\$1");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${day}-${h.kind}-${summary.replace(/[^A-Za-z0-9]/g, "").slice(0, 24)}@nexus.noxel360.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${summary}`,
      `CATEGORIES:${h.kind}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
