/**
 * NOXEL NEXUS — profils de marché (idée 9 du doc NEXUS).
 *
 * Le client choisit ses marchés (Québec, Canada anglais, France…) et NEXUS
 * donne pour chacun la langue, le ton, le vocabulaire et les formats à
 * utiliser. Le profil exporté (JSON) est pensé pour le plan de 30 jours de
 * NOXEL MARKETING. Conseils d'usage, pas des règles absolues.
 *
 * Fichier pur (aucun import) : copié tel quel dans backend/src/nexus/core/.
 */
export const MARKETS = [
    {
        code: "CA-QC",
        name: { fr: "Québec", en: "Quebec" },
        locale: "fr-CA",
        languages: ["fr", "en"],
        currency: "CAD",
        holidayRegion: "CA-QC",
        tone: {
            fr: "Direct et chaleureux. Le tutoiement passe bien en commerce de détail et sur les réseaux sociaux ; le vouvoiement reste la norme en B2B et dans les services professionnels.",
            en: "Direct and warm. Informal « tu » works in retail and on social media; formal « vous » is still the norm in B2B and professional services.",
        },
        vocabulary: [
            { fr: "courriel (pas e-mail)", en: "« courriel », not « e-mail »" },
            { fr: "magasiner, magasinage (pas shopping)", en: "« magasiner », not « shopping »" },
            { fr: "fin de semaine (pas week-end)", en: "« fin de semaine », not « week-end »" },
            { fr: "infolettre (pas newsletter)", en: "« infolettre », not « newsletter »" },
            { fr: "clavarder, clavardage (chat en ligne)", en: "« clavardage » for live chat" },
        ],
        formats: { date: "26 décembre 2026 ou 2026-12-26", time: "14 h 30", price: "29,99 $", phone: "514 555-0123", postalCode: "H2X 1Y4" },
        legal: [
            {
                fr: "Charte de la langue française : le français doit être au moins aussi présent que toute autre langue (site, emballage, affichage, contrats d'adhésion).",
                en: "Charter of the French language: French must be at least as present as any other language (website, packaging, signage, standard contracts).",
            },
            {
                fr: "Loi 25 : consentement avant les témoins non essentiels et politique de confidentialité en français.",
                en: "Law 25: consent before non-essential cookies, and a privacy policy in French.",
            },
        ],
    },
    {
        code: "CA-EN",
        name: { fr: "Canada anglais (Ontario et autres provinces)", en: "English Canada (Ontario and other provinces)" },
        locale: "en-CA",
        languages: ["en", "fr"],
        currency: "CAD",
        holidayRegion: "CA-ON",
        tone: {
            fr: "Poli, simple et concret. Éviter l'exagération à l'américaine ; les preuves (avis, chiffres) convainquent mieux.",
            en: "Polite, plain and concrete. Avoid American-style hype; proof (reviews, numbers) convinces better.",
        },
        vocabulary: [
            { fr: "Orthographe canadienne : colour, centre, cheque", en: "Canadian spelling: colour, centre, cheque" },
            { fr: "« Boxing Day » est une grande journée de soldes (26 déc.)", en: "Boxing Day (Dec. 26) is a major sales day" },
            { fr: "Taxes affichées à part : préciser « + taxes » (TVH en Ontario)", en: "Taxes shown separately: say « plus tax » (HST in Ontario)" },
        ],
        formats: { date: "December 26, 2026 or 2026-12-26", time: "2:30 p.m.", price: "$29.99", phone: "416-555-0123", postalCode: "M5V 2T6" },
        legal: [
            {
                fr: "LCAP (loi anti-pourriel) : consentement avant tout courriel commercial.",
                en: "CASL (anti-spam law): consent before any commercial email.",
            },
            {
                fr: "Ontario : la LAPHO demande un site accessible (WCAG 2.0 AA) pour les organisations de 50 employés et plus.",
                en: "Ontario: AODA requires an accessible website (WCAG 2.0 AA) for organizations with 50+ employees.",
            },
        ],
    },
    {
        code: "CA-NB",
        name: { fr: "Nouveau-Brunswick", en: "New Brunswick" },
        locale: "fr-CA",
        languages: ["fr", "en"],
        currency: "CAD",
        holidayRegion: "CA-NB",
        tone: {
            fr: "Province officiellement bilingue : publier en français et en anglais, à égalité. Le français acadien a ses propres expressions.",
            en: "Officially bilingual province: publish in French and English, equally. Acadian French has its own expressions.",
        },
        vocabulary: [
            { fr: "Toujours deux versions complètes, pas un résumé dans l'autre langue", en: "Always two full versions, not a summary in the other language" },
            { fr: "TVH 15 % (« + TVH »)", en: "15% HST (« plus HST »)" },
        ],
        formats: { date: "26 décembre 2026 / December 26, 2026", time: "14 h 30 / 2:30 p.m.", price: "29,99 $ / $29.99", phone: "506 555-0123", postalCode: "E1C 4B6" },
        legal: [{ fr: "LCAP : consentement avant tout courriel commercial.", en: "CASL: consent before any commercial email." }],
    },
    {
        code: "FR",
        name: { fr: "France", en: "France" },
        locale: "fr-FR",
        languages: ["fr"],
        currency: "EUR",
        holidayRegion: "FR",
        tone: {
            fr: "Vouvoiement par défaut, ton plus formel qu'au Québec. Les anglicismes (e-mail, week-end, newsletter) sont courants et acceptés.",
            en: "Formal « vous » by default, more formal than in Quebec. Anglicisms (e-mail, week-end, newsletter) are common and accepted.",
        },
        vocabulary: [
            { fr: "e-mail ou mail (courriel se comprend mais sonne québécois)", en: "« e-mail » or « mail » (« courriel » is understood but sounds Québécois)" },
            { fr: "Prix TTC (toutes taxes comprises) obligatoire pour les particuliers", en: "Prices must include VAT (TTC) for consumers" },
            { fr: "« Soldes » seulement pendant les périodes officielles (hiver, été)", en: "« Soldes » only during official sale periods (winter, summer)" },
        ],
        formats: { date: "26/12/2026", time: "14h30", price: "29,99 €", phone: "01 23 45 67 89", postalCode: "75001" },
        legal: [
            { fr: "RGPD : consentement avant les témoins non essentiels (CNIL).", en: "GDPR: consent before non-essential cookies (CNIL)." },
            { fr: "Loi Toubon : le français est obligatoire dans la publicité.", en: "Toubon Law: French is mandatory in advertising." },
        ],
    },
    {
        code: "BE",
        name: { fr: "Belgique (francophone)", en: "Belgium (French-speaking)" },
        locale: "fr-BE",
        languages: ["fr", "nl"],
        currency: "EUR",
        holidayRegion: "BE",
        tone: {
            fr: "Proche de la France, un peu moins formel. Bruxelles est bilingue français et néerlandais.",
            en: "Close to France, slightly less formal. Brussels is bilingual French and Dutch.",
        },
        vocabulary: [
            { fr: "septante (70), nonante (90)", en: "« septante » (70), « nonante » (90)" },
            { fr: "GSM (téléphone mobile), déjeuner = repas du matin", en: "« GSM » (mobile phone), « déjeuner » = breakfast" },
        ],
        formats: { date: "26/12/2026", time: "14h30", price: "29,99 €", phone: "02 123 45 67", postalCode: "1000" },
        legal: [{ fr: "RGPD : consentement avant les témoins non essentiels.", en: "GDPR: consent before non-essential cookies." }],
    },
    {
        code: "US",
        name: { fr: "États-Unis", en: "United States" },
        locale: "en-US",
        languages: ["en", "es"],
        currency: "USD",
        holidayRegion: "US",
        tone: {
            fr: "Énergique et orienté résultat. Appels à l'action clairs. L'espagnol rejoint une large clientèle (Californie, Texas, Floride, New York).",
            en: "Upbeat and results-driven. Clear calls to action. Spanish reaches a large audience (California, Texas, Florida, New York).",
        },
        vocabulary: [
            { fr: "Orthographe américaine : color, center, check", en: "American spelling: color, center, check" },
            { fr: "Black Friday et Cyber Monday : les plus grosses journées de vente", en: "Black Friday and Cyber Monday: the biggest sales days" },
        ],
        formats: { date: "December 26, 2026 or 12/26/2026", time: "2:30 PM", price: "$29.99", phone: "(212) 555-0123", postalCode: "10001" },
        legal: [
            { fr: "CAN-SPAM : lien de désabonnement et adresse postale dans chaque courriel.", en: "CAN-SPAM: unsubscribe link and postal address in every email." },
            { fr: "Californie (CCPA) : lien « Do Not Sell or Share » si des données sont vendues ou partagées.", en: "California (CCPA): « Do Not Sell or Share » link if data is sold or shared." },
        ],
    },
];
const CHECKED = "2026-12-26";
const CASL = {
    topic: { fr: "LCAP (loi canadienne anti-pourriel)", en: "CASL (Canada's anti-spam law)" },
    technical: { fr: "NEXUS ne lit pas vos courriels : rien de vérifié automatiquement.", en: "NEXUS does not read your emails: nothing checked automatically." },
    human: {
        fr: "Consentement avant tout courriel commercial, nom de l'entreprise et lien de désabonnement dans chaque envoi.",
        en: "Consent before any commercial email, business name and unsubscribe link in every message.",
    },
    source: { url: "https://crtc.gc.ca/eng/com500/faq500.htm", name: "CRTC" },
    checked: CHECKED,
    risk: "medium",
};
export const MARKET_COMPLIANCE = {
    "CA-QC": [
        {
            topic: { fr: "Charte de la langue française (Loi 96)", en: "Charter of the French language (Bill 96)" },
            technical: {
                fr: "NEXUS vérifie qu'une version française existe, qu'elle est bien déclarée (lang, hreflang) et repère le texte resté en anglais.",
                en: "NEXUS checks that a French version exists, is declared (lang, hreflang) and spots text left in English.",
            },
            human: {
                fr: "Vérifier l'égalité de présence du français partout : emballages, affichage, contrats, marques de commerce, service à la clientèle.",
                en: "Check French is at least as present everywhere: packaging, signage, contracts, trademarks, customer service.",
            },
            source: { url: "https://www.quebec.ca/culture/langue-francaise/exercer-droits-langue-francaise/obligations", name: "Québec.ca" },
            checked: CHECKED,
            risk: "high",
        },
        {
            topic: { fr: "Loi 25 (renseignements personnels)", en: "Law 25 (personal information)" },
            technical: {
                fr: "NEXUS ne vérifie pas les témoins ; l'outil Conformité de NOXEL SEO vérifie la bannière et la politique de confidentialité.",
                en: "NEXUS does not check cookies; NOXEL SEO's Compliance tool checks the banner and the privacy policy.",
            },
            human: {
                fr: "Responsable de la protection des renseignements nommé, registre des incidents, politique en français, consentement avant les témoins non essentiels.",
                en: "A named person in charge of personal information, an incident register, a policy in French, consent before non-essential cookies.",
            },
            source: { url: "https://www.cai.gouv.qc.ca/protection-renseignements-personnels/sujets-et-domaines-dinteret/principaux-changements-loi-25", name: "Commission d'accès à l'information" },
            checked: CHECKED,
            risk: "high",
        },
        CASL,
    ],
    "CA-EN": [
        CASL,
        {
            topic: { fr: "LAPHO (accessibilité en Ontario)", en: "AODA (accessibility in Ontario)" },
            technical: {
                fr: "NEXUS vérifie la langue déclarée, le sens de lecture et le sélecteur de langue ; NOXEL ADAPT et NOXEL SEO vérifient le contraste et WCAG.",
                en: "NEXUS checks the declared language, reading direction and language switcher; NOXEL ADAPT and NOXEL SEO check contrast and WCAG.",
            },
            human: { fr: "S'applique aux organisations de 50 employés et plus : rapport de conformité et site WCAG 2.0 AA.", en: "Applies to organizations with 50+ employees: compliance report and a WCAG 2.0 AA website." },
            source: { url: "https://www.ontario.ca/page/how-make-websites-accessible", name: "Ontario.ca" },
            checked: CHECKED,
            risk: "medium",
        },
    ],
    "CA-NB": [CASL],
    FR: [
        {
            topic: { fr: "Témoins et traceurs (RGPD, CNIL)", en: "Cookies and trackers (GDPR, CNIL)" },
            technical: { fr: "NEXUS ne vérifie pas les témoins ; NOXEL SEO (Conformité, région Europe) les vérifie.", en: "NEXUS does not check cookies; NOXEL SEO (Compliance, Europe region) does." },
            human: { fr: "Refuser doit être aussi simple qu'accepter ; aucun traceur non essentiel avant le choix.", en: "Refusing must be as easy as accepting; no non-essential tracker before the choice." },
            source: { url: "https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies", name: "CNIL" },
            checked: CHECKED,
            risk: "high",
        },
        {
            topic: { fr: "Loi Toubon (emploi du français)", en: "Toubon Law (use of French)" },
            technical: { fr: "NEXUS repère le texte resté en anglais sur les pages françaises.", en: "NEXUS spots text left in English on French pages." },
            human: { fr: "Publicité, modes d'emploi, garanties et factures en français.", en: "Advertising, instructions, warranties and invoices in French." },
            source: { url: "https://www.culture.gouv.fr/thematiques/langue-francaise-et-langues-de-france/agir-pour-les-langues/garantir-l-emploi-du-francais", name: "Ministère de la Culture" },
            checked: CHECKED,
            risk: "medium",
        },
    ],
    BE: [
        {
            topic: { fr: "Témoins et traceurs (RGPD, APD)", en: "Cookies and trackers (GDPR, DPA)" },
            technical: { fr: "NEXUS ne vérifie pas les témoins ; NOXEL SEO (Conformité, région Europe) les vérifie.", en: "NEXUS does not check cookies; NOXEL SEO (Compliance, Europe region) does." },
            human: { fr: "Consentement libre et éclairé avant les témoins non essentiels, y compris de mesure d'audience.", en: "Free, informed consent before non-essential cookies, audience measurement included." },
            source: { url: "https://www.autoriteprotectiondonnees.be/professionnel/themes/internet/cookies", name: "Autorité de protection des données" },
            checked: CHECKED,
            risk: "high",
        },
    ],
    US: [
        {
            topic: { fr: "CAN-SPAM (courriels commerciaux)", en: "CAN-SPAM (commercial email)" },
            technical: { fr: "NEXUS ne lit pas vos courriels : rien de vérifié automatiquement.", en: "NEXUS does not read your emails: nothing checked automatically." },
            human: { fr: "Lien de désabonnement et adresse postale dans chaque courriel ; objet honnête.", en: "Unsubscribe link and postal address in every email; an honest subject line." },
            source: { url: "https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business", name: "FTC" },
            checked: CHECKED,
            risk: "medium",
        },
        {
            topic: { fr: "CCPA (Californie)", en: "CCPA (California)" },
            technical: { fr: "NOXEL SEO (Conformité, région États-Unis) cherche le lien « Do Not Sell or Share » et Global Privacy Control.", en: "NOXEL SEO (Compliance, United States region) looks for the « Do Not Sell or Share » link and Global Privacy Control." },
            human: { fr: "S'applique selon le chiffre d'affaires et le nombre de Californiens servis : à vérifier.", en: "Applies depending on revenue and how many Californians you serve: to be checked." },
            source: { url: "https://oag.ca.gov/privacy/ccpa", name: "California Attorney General" },
            checked: CHECKED,
            risk: "medium",
        },
    ],
};
export function marketByCode(code) {
    return MARKETS.find((m) => m.code === code);
}
/** Profil exporté pour NOXEL MARKETING : marchés choisis, dans la langue voulue. */
export function exportMarketProfile(codes, lang) {
    const pick = (t) => t[lang];
    return {
        source: "NOXEL NEXUS",
        version: 1,
        markets: codes
            .map(marketByCode)
            .filter((m) => Boolean(m))
            .map((m) => ({
            code: m.code,
            name: pick(m.name),
            locale: m.locale,
            languages: m.languages,
            currency: m.currency,
            holidayRegion: m.holidayRegion,
            tone: pick(m.tone),
            vocabulary: m.vocabulary.map(pick),
            formats: m.formats,
            legal: m.legal.map(pick),
            compliance: (MARKET_COMPLIANCE[m.code] ?? []).map((c) => ({
                topic: pick(c.topic),
                technical: pick(c.technical),
                human: pick(c.human),
                source: c.source,
                checked: c.checked,
                risk: c.risk,
            })),
        })),
    };
}
