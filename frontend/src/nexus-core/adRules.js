const D = "2026-12-26";
export const AD_REGIONS = [
    {
        code: "CA-QC",
        name: { fr: "Québec", en: "Quebec" },
        rules: [
            {
                id: "qc_french",
                topic: { fr: "Langue française (Charte, Loi 96)", en: "French language (Charter, Bill 96)" },
                rule: {
                    fr: "Les publicités, catalogues et sites Web doivent être accessibles en français. L'affichage commercial doit être en français ou présenter une nette prédominance du français.",
                    en: "Ads, catalogues and websites must be available in French. Commercial signage must be in French or show a clear predominance of French.",
                },
                correction: {
                    fr: "La « nette prédominance » vise l'affichage commercial (enseignes, affiches). Pour le Web et les réseaux sociaux, la règle est d'offrir la publicité en français ; une autre langue peut l'accompagner.",
                    en: "« Clear predominance » applies to commercial signage. For the web and social media, the rule is to offer the ad in French; another language may accompany it.",
                },
                checks: ["language_missing_french"],
                source: { url: "https://www.quebec.ca/culture/langue-francaise/exercer-droits-langue-francaise/obligations", name: "Québec.ca" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "qc_children",
                topic: { fr: "Publicité destinée aux enfants de moins de 13 ans", en: "Advertising to children under 13" },
                rule: {
                    fr: "La Loi sur la protection du consommateur encadre la publicité qui s'adresse aux enfants de moins de 13 ans (art. 248 et 249) : elle est interdite, sauf les exceptions prévues au règlement. L'Office regarde le produit, la façon de le présenter, le moment et le lieu de diffusion.",
                    en: "Quebec's Consumer Protection Act regulates advertising aimed at children under 13 (s. 248 and 249): it is prohibited, except for the exceptions set by regulation. The Office looks at the product, how it is presented, and when and where it runs.",
                },
                checks: ["children"],
                source: { url: "https://www.opc.gouv.qc.ca/en/commercant/pratique-commerce/publicite-loi/publicite-enfant/", name: "Office de la protection du consommateur" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "qc_law25",
                topic: { fr: "Témoins et ciblage (Loi 25)", en: "Cookies and targeting (Law 25)" },
                rule: {
                    fr: "Les fonctions qui permettent d'identifier, de localiser ou de profiler une personne doivent être désactivées par défaut ; la personne doit les activer elle-même. Pour les entreprises, c'est l'article 8.1 de la loi sur le secteur privé.",
                    en: "Features that identify, locate or profile a person must be off by default; the person turns them on. For businesses, this is section 8.1 of the private-sector act.",
                },
                checks: [],
                source: {
                    url: "https://www.quebec.ca/gouvernement/travailler-gouvernement/normes-gouvernance-pratiques-internes/protection-des-renseignements-personnels/technologie-et-droit-a-la-protection-des-renseignements-personnels/identification-localisation-profilage",
                    name: "Québec.ca (organismes publics, même règle)",
                },
                checked: D,
                confidence: "secondary",
                risk: "high",
            },
        ],
    },
    {
        code: "CA",
        name: { fr: "Canada (fédéral, Québec compris)", en: "Canada (federal, Quebec included)" },
        rules: [
            {
                id: "ca_green",
                topic: { fr: "Allégations environnementales (Loi sur la concurrence)", en: "Environmental claims (Competition Act)" },
                rule: {
                    fr: "Une allégation verte sur un produit doit reposer sur une épreuve suffisante et appropriée ; sur une entreprise ou ses activités, sur une justification suffisante et appropriée. Toute indication fausse ou trompeuse reste interdite.",
                    en: "A green claim about a product must rest on adequate and proper testing; about a business or its activities, on adequate and proper substantiation. Any false or misleading claim remains prohibited.",
                },
                correction: {
                    fr: "La loi C-15 (sanction royale le 26 mars 2026) a retiré l'exigence d'une « méthode reconnue à l'échelle internationale » pour les allégations sur l'entreprise, ainsi que les recours privés directs sur ces allégations.",
                    en: "Bill C-15 (royal assent March 26, 2026) removed the « internationally recognized methodology » requirement for business claims, and direct private actions on those claims.",
                },
                checks: ["green_claim"],
                source: { url: "https://www.canada.ca/en/competition-bureau/news/2025/06/competition-bureau-issues-final-guidelines-regarding-environmental-claims.html", name: "Bureau de la concurrence" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "ca_misleading",
                topic: { fr: "Publicité trompeuse", en: "Misleading advertising" },
                rule: {
                    fr: "Les indications fausses ou trompeuses sont interdites, y compris l'impression générale qu'elles donnent. Un superlatif (« le meilleur », « no 1 ») doit pouvoir être prouvé.",
                    en: "False or misleading representations are prohibited, including the general impression they give. A superlative (« the best », « #1 ») must be provable.",
                },
                checks: ["superlative", "health_claim", "guarantee"],
                source: { url: "https://www.canada.ca/en/competition-bureau/news/2025/06/competition-bureau-issues-final-guidelines-regarding-environmental-claims.html", name: "Bureau de la concurrence" },
                checked: D,
                confidence: "official",
                risk: "medium",
            },
            {
                id: "ca_casl",
                topic: { fr: "Courriels et textos commerciaux (LCAP)", en: "Commercial emails and texts (CASL)" },
                rule: {
                    fr: "Consentement avant d'envoyer, nom de l'expéditeur et lien de désabonnement dans chaque message.",
                    en: "Consent before sending, sender identification and an unsubscribe link in every message.",
                },
                checks: [],
                source: { url: "https://crtc.gc.ca/eng/com500/faq500.htm", name: "CRTC" },
                checked: D,
                confidence: "official",
                risk: "medium",
            },
        ],
    },
    {
        code: "US",
        name: { fr: "États-Unis", en: "United States" },
        rules: [
            {
                id: "us_endorsements",
                topic: { fr: "Partenariats rémunérés et avis (FTC)", en: "Paid endorsements and reviews (FTC)" },
                rule: {
                    fr: "Un lien important entre un influenceur et la marque (paiement, produit gratuit) doit être dit de façon claire et impossible à manquer ; caché derrière « plus », ce n'est pas suffisant. Faux avis, avis filtrés ou achetés : trompeurs.",
                    en: "A material connection between an endorser and the brand (payment, free product) must be disclosed clearly and unavoidably; hidden behind « more » is not enough. Fake, filtered or bought reviews are deceptive.",
                },
                checks: ["paid_disclosure", "reviews"],
                source: { url: "https://www.federalregister.gov/documents/2023/07/26/2023-14795/guides-concerning-the-use-of-endorsements-and-testimonials-in-advertising", name: "FTC, Endorsement Guides (2023)" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "us_green",
                topic: { fr: "Allégations vertes (Green Guides)", en: "Green claims (Green Guides)" },
                rule: {
                    fr: "Pas d'allégation générale non qualifiée comme « green » ou « eco-friendly » ; préciser l'avantage réel. Compensation carbone : preuve scientifique fiable.",
                    en: "No broad, unqualified claims like « green » or « eco-friendly »; state the specific benefit. Carbon offsets need competent and reliable scientific evidence.",
                },
                checks: ["green_claim"],
                source: { url: "https://ftc.gov/business-guidance/resources/environmental-claims-summary-green-guides", name: "FTC" },
                checked: D,
                confidence: "official",
                risk: "medium",
            },
            {
                id: "us_ccpa",
                topic: { fr: "Données en Californie (CCPA)", en: "Data in California (CCPA)" },
                rule: {
                    fr: "Pas de loi fédérale unique : la Californie (CCPA) donne le droit de refuser la vente ou le partage de ses données, y compris pour la publicité ciblée.",
                    en: "No single federal law: California (CCPA) gives the right to opt out of the sale or sharing of data, including for targeted ads.",
                },
                checks: [],
                source: { url: "https://oag.ca.gov/privacy/ccpa", name: "California Attorney General" },
                checked: D,
                confidence: "official",
                risk: "medium",
            },
        ],
    },
    {
        code: "EU",
        name: { fr: "Union européenne", en: "European Union" },
        rules: [
            {
                id: "eu_green",
                topic: { fr: "Allégations environnementales (directive 2024/825)", en: "Environmental claims (Directive 2024/825)" },
                rule: {
                    fr: "Depuis le 27 septembre 2026 : interdit d'utiliser une allégation générique (« écologique », « respectueux de l'environnement ») sans performance environnementale reconnue, ni de dire qu'un produit a un impact réduit ou neutre grâce à la compensation carbone ; labels seulement s'ils sont certifiés ou publics.",
                    en: "Since September 27, 2026: no generic claim (« eco-friendly », « environmentally friendly ») without recognized environmental performance, no reduced or neutral impact claim based on offsetting; labels only if certified or public.",
                },
                correction: {
                    fr: "Le texte en vigueur est la directive 2024/825 (« donner aux consommateurs les moyens d'agir pour la transition verte »), appliquée depuis le 27 septembre 2026.",
                    en: "The rule in force is Directive 2024/825 (« empowering consumers for the green transition »), applied since September 27, 2026.",
                },
                checks: ["green_claim"],
                source: { url: "https://transition-pathways.europa.eu/legislation/directive-eu-2024825-empowering-consumer-green-transition", name: "Commission européenne" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "eu_dsa",
                topic: { fr: "Ciblage sur les plateformes (DSA)", en: "Targeting on platforms (DSA)" },
                rule: {
                    fr: "Sur les plateformes en ligne : pas de publicité fondée sur un profilage avec des données sensibles (religion, orientation sexuelle, origine…), ni de publicité fondée sur le profilage quand la plateforme sait que l'utilisateur est mineur. Le consentement ne lève pas ces interdits.",
                    en: "On online platforms: no ads based on profiling with sensitive data (religion, sexual orientation, origin…), and no profiling-based ads when the platform knows the user is a minor. Consent does not lift these bans.",
                },
                correction: {
                    fr: "L'interdit vise la publicité fondée sur le profilage, et il s'applique aux plateformes ; la publicité non ciblée reste permise.",
                    en: "The ban covers profiling-based ads and applies to platforms; non-targeted advertising remains allowed.",
                },
                checks: ["children"],
                source: { url: "https://dsa-observatory.eu/?p=2231", name: "DSA Observatory" },
                checked: D,
                confidence: "secondary",
                risk: "medium",
            },
        ],
    },
    {
        code: "FR",
        name: { fr: "France", en: "France" },
        rules: [
            {
                id: "fr_influence",
                topic: { fr: "Loi influenceurs (2023-451)", en: "Influencer law (2023-451)" },
                rule: {
                    fr: "Mention « Publicité » ou « Collaboration commerciale » sur tout contenu promotionnel ; « Image retouchée » ou « Image virtuelle » sur un visage ou une silhouette modifiés ou créés par IA. Interdits : chirurgie esthétique, certains produits financiers (dont crypto-actifs), abstention thérapeutique, sachets de nicotine, abonnements de pronostics sportifs.",
                    en: "« Publicité » or « Collaboration commerciale » on any promotional content; « Image retouchée » or « Image virtuelle » on an edited or AI face or body. Banned: cosmetic surgery, some financial products (incl. crypto-assets), therapeutic abstention, nicotine pouches, sports-tip subscriptions.",
                },
                checks: ["paid_disclosure", "retouched_image", "banned_influence"],
                source: { url: "https://www.vie-publique.fr/loi/288793-loi-influenceurs-proposition-de-loi-delaporte-vojetta", name: "Vie-publique.fr" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "fr_evin",
                topic: { fr: "Alcool (loi Évin)", en: "Alcohol (Évin law)" },
                rule: {
                    fr: "Publicité limitée à des informations objectives (degré, origine, composition, goût…), sur une liste de médias permis (dont Internet depuis 2009), avec la mention « L'abus d'alcool est dangereux pour la santé ». Le parrainage est interdit.",
                    en: "Ads limited to objective facts (strength, origin, composition, taste…), on a list of allowed media (including the internet since 2009), with « L'abus d'alcool est dangereux pour la santé ». Sponsorship is banned.",
                },
                checks: ["alcohol"],
                source: { url: "https://addictions-france.org/datafolder/uploads/2026/02/Decryptages-N-2-La-loi-Evin-sur-les-boissons-alcooliques.pdf", name: "Addictions France" },
                checked: D,
                confidence: "secondary",
                risk: "high",
            },
            {
                id: "fr_toubon",
                topic: { fr: "Langue française (loi Toubon)", en: "French language (Toubon law)" },
                rule: { fr: "La publicité diffusée en France doit être en français ; une traduction peut l'accompagner.", en: "Advertising in France must be in French; a translation may accompany it." },
                checks: ["language_missing_french"],
                source: { url: "https://www.culture.gouv.fr/thematiques/langue-francaise-et-langues-de-france/agir-pour-les-langues/garantir-l-emploi-du-francais", name: "Ministère de la Culture" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
        ],
    },
    {
        code: "CN",
        name: { fr: "Chine", en: "China" },
        rules: [
            {
                id: "cn_superlatives",
                topic: { fr: "Superlatifs interdits (loi sur la publicité, art. 9)", en: "Banned superlatives (Advertising Law, art. 9)" },
                rule: { fr: "Interdit d'employer « de niveau national », « le plus », « le meilleur » et termes semblables. Interdit de dénigrer un concurrent (art. 13).", en: "No « national-level », « the most », « the best » and similar words. No disparaging competitors (art. 13)." },
                checks: ["superlative"],
                source: { url: "https://www.wipo.int/wipolex/en/text/475485", name: "WIPO Lex (texte de 2015)" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "cn_review",
                topic: { fr: "Approbation avant diffusion (art. 46)", en: "Approval before publication (art. 46)" },
                rule: {
                    fr: "Publicités médicales, de médicaments, d'appareils médicaux, de pesticides, de médicaments vétérinaires et d'aliments fonctionnels : approuvées avant diffusion. Pas de garantie d'efficacité ni de comparaison pour la santé (art. 16).",
                    en: "Medical, drug, medical device, pesticide, veterinary drug and functional food ads: approved before publication. No efficacy guarantee or comparison for health ads (art. 16).",
                },
                correction: {
                    fr: "La liste de l'article 46 vise la santé, les pesticides et les médicaments vétérinaires ; la finance et l'éducation n'y figurent pas comme telles.",
                    en: "Article 46 lists health, pesticides and veterinary drugs; finance and education are not listed as such.",
                },
                checks: ["health_claim"],
                source: { url: "https://www.wipo.int/wipolex/en/text/475485", name: "WIPO Lex (texte de 2015)" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
            {
                id: "cn_minors",
                topic: { fr: "Mineurs (art. 40)", en: "Minors (art. 40)" },
                rule: { fr: "Pas de publicité de santé, cosmétique, alcool ou soins esthétiques dans les médias destinés aux mineurs.", en: "No health, cosmetics, alcohol or beauty treatment ads in media aimed at minors." },
                checks: ["children", "alcohol"],
                source: { url: "https://www.wipo.int/wipolex/en/text/475485", name: "WIPO Lex (texte de 2015)" },
                checked: D,
                confidence: "official",
                risk: "high",
            },
        ],
    },
    {
        code: "JP",
        name: { fr: "Japon", en: "Japan" },
        rules: [
            {
                id: "jp_misleading",
                topic: { fr: "Représentations trompeuses (loi sur les primes)", en: "Misleading representations (Premiums Act)" },
                rule: {
                    fr: "La loi contre les primes injustifiables et les représentations trompeuses interdit les représentations qui exagèrent la qualité ou l'avantage d'un produit. Depuis le 1er octobre 2023, le marketing furtif (publicité présentée comme un avis spontané) est une représentation trompeuse : la mention publicitaire (« 広告 », « PR ») est attendue.",
                    en: "The Act against Unjustifiable Premiums and Misleading Representations bans representations that overstate quality or advantage. Since October 1, 2023, stealth marketing (ads disguised as spontaneous opinion) is a misleading representation: an ad label (« 広告 », « PR ») is expected.",
                },
                correction: {
                    fr: "La rareté des publicités comparatives au Japon relève de l'usage ; NOXEL n'a pas trouvé d'interdit légal général.",
                    en: "Comparative ads being rare in Japan is a matter of practice; NOXEL found no general legal ban.",
                },
                checks: ["superlative", "paid_disclosure"],
                source: { url: "https://www.caa.go.jp/en/policy/representation/", name: "Consumer Affairs Agency" },
                checked: D,
                confidence: "secondary",
                risk: "medium",
            },
        ],
    },
    {
        code: "AU",
        name: { fr: "Australie", en: "Australia" },
        rules: [
            {
                id: "au_green",
                topic: { fr: "Allégations environnementales (ACCC)", en: "Environmental claims (ACCC)" },
                rule: {
                    fr: "La loi australienne sur la consommation interdit les représentations trompeuses ; l'ACCC publie 8 principes pour les allégations vertes (preuves, termes précis, pas d'omission).",
                    en: "Australian Consumer Law bans misleading representations; the ACCC publishes 8 principles for green claims (evidence, precise terms, no omission).",
                },
                checks: ["green_claim", "superlative"],
                source: { url: "https://www.accc.gov.au/business/advertising-and-promotions/environmental-and-sustainability-claims", name: "ACCC" },
                checked: D,
                confidence: "official",
                risk: "medium",
            },
        ],
    },
    {
        code: "BR",
        name: { fr: "Brésil", en: "Brazil" },
        rules: [
            {
                id: "br_children",
                topic: { fr: "Publicité destinée aux enfants (CONANDA 163)", en: "Advertising to children (CONANDA 163)" },
                rule: {
                    fr: "La résolution 163 (2014) juge abusive la publicité qui cible les enfants (moins de 12 ans) pour les pousser à consommer : langage enfantin, personnages, chansons, jouets, concours. Le CONAR (autorégulation) et la LGPD (données) s'appliquent aussi.",
                    en: "Resolution 163 (2014) treats as abusive advertising that targets children (under 12) to push consumption: childlike language, characters, songs, toys, contests. CONAR (self-regulation) and the LGPD (data) also apply.",
                },
                checks: ["children"],
                source: { url: "https://www.loc.gov/item/global-legal-monitor/2014-04-22/brazil-new-resolution-bans-advertising-to-children-under-age-12/", name: "Library of Congress" },
                checked: D,
                confidence: "secondary",
                risk: "high",
            },
        ],
    },
    {
        code: "AE",
        name: { fr: "Émirats arabes unis", en: "United Arab Emirates" },
        rules: [
            {
                id: "ae_permit",
                topic: { fr: "Permis d'annonceur (Conseil des médias)", en: "Advertiser permit (Media Council)" },
                rule: {
                    fr: "Quiconque publie du contenu promotionnel sur les réseaux sociaux doit avoir le permis d'annonceur du Conseil des médias (annoncé le 30 juillet 2025), payé ou non. Exception : sa propre entreprise sur son compte personnel. Respect des valeurs locales : pas de promotion d'alcool ni de jeux d'argent.",
                    en: "Anyone publishing promotional content on social media needs the Media Council's advertiser permit (announced July 30, 2025), paid or not. Exception: promoting your own business on your personal account. Local values apply: no alcohol or gambling promotion.",
                },
                checks: ["paid_disclosure", "alcohol", "gambling"],
                source: { url: "https://www.thenationalnews.com/news/uae/2025/07/30/uae-social-media-advertiser-permit", name: "The National" },
                checked: D,
                confidence: "secondary",
                risk: "high",
            },
        ],
    },
    {
        code: "SA",
        name: { fr: "Arabie saoudite", en: "Saudi Arabia" },
        rules: [
            {
                id: "sa_mawthooq",
                topic: { fr: "Licence Mawthooq (GCAM)", en: "Mawthooq licence (GCAM)" },
                rule: {
                    fr: "Les créateurs qui gagnent des revenus publicitaires sur les réseaux sociaux doivent avoir la licence Mawthooq de la GCAM (depuis octobre 2022, 15 000 SAR pour 3 ans). Pas de promotion contraire aux lois ou aux valeurs du Royaume (alcool, jeux d'argent).",
                    en: "Creators earning ad revenue on social media need GCAM's Mawthooq licence (since October 2022, SAR 15,000 for 3 years). No promotion against the Kingdom's laws or values (alcohol, gambling).",
                },
                checks: ["paid_disclosure", "alcohol", "gambling"],
                source: { url: "https://www.arabnews.com/node/2176661/media", name: "Arab News" },
                checked: D,
                confidence: "secondary",
                risk: "high",
            },
        ],
    },
];
/** Régions publicitaires qui s'appliquent à un marché NEXUS (nexus-core/markets.ts). */
export const MARKET_AD_REGIONS = {
    "CA-QC": ["CA-QC", "CA"],
    "CA-EN": ["CA"],
    "CA-NB": ["CA"],
    FR: ["FR", "EU"],
    BE: ["EU"],
    US: ["US"],
};
export function adRegion(code) {
    return AD_REGIONS.find((r) => r.code === code);
}
export const AD_NOTICE = {
    fr: "Vérification technique, pas un avis juridique. « Officiel » : lu sur un site public ou dans la loi. « Secondaire » : lu dans une analyse, à confirmer au texte officiel.",
    en: "Technical check, not legal advice. « Official »: read on a public site or in the law. « Secondary »: read in an analysis, to confirm against the official text.",
};
