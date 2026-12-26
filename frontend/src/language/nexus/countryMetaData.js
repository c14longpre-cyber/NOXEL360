/**
 * Métadonnées des 250 pays de NOXEL NEXUS (ISO3, code numérique, capitale,
 * domaine, devise, région, sous-région). Table locale : aucune dépendance,
 * aucun appel extérieur.
 *
 * Sources publiques (décembre 2026) :
 *   - ISO3 et code numérique : ISO 3166-1, via i18n-iso-countries (MIT).
 *     Kosovo (XK) n'a pas de code ISO officiel : ces deux champs restent vides.
 *   - Capitale : countries-list 3.2.2 (MIT).
 *   - Devise en cours et symbole : Unicode CLDR 49 (currencyData, symbole
 *     « narrow » de la langue principale du pays).
 *   - Région et sous-région : classement M49 des Nations Unies, via
 *     territoryContainment de CLDR 49 (Amérique : Northern America,
 *     Central America, South America, Caribbean).
 *   - Domaine : liste des domaines de premier niveau de l'IANA (paquet tlds).
 *     .uk pour le Royaume-Uni ; vide quand aucun domaine n'est délégué
 *     (BL, BQ, EH, MF, UM, XK).
 * Les 59 lignes écrites à la main avant le 26 déc. 2026 sont gardées telles
 * quelles (sauf la sous-région du Mexique, ramenée au nom M49).
 * Un champ absent s'affiche « — » : on ne remplit jamais un champ au hasard.
 */
export const COUNTRY_META_BY_ISO2 = {
    AD: { iso3: "AND", numeric: "020", capital: "Andorra la Vella", domain: ".ad", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Andorra
    AE: { iso3: "ARE", numeric: "784", capital: "Abu Dhabi", domain: ".ae", currencyCode: "AED", currencySymbol: "د.إ", region: "Asia", subregion: "Western Asia" }, // United Arab Emirates
    AF: { iso3: "AFG", numeric: "004", capital: "Kabul", domain: ".af", currencyCode: "AFN", currencySymbol: "؋", region: "Asia", subregion: "Southern Asia" }, // Afghanistan
    AG: { iso3: "ATG", numeric: "028", capital: "Saint John's", domain: ".ag", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Antigua and Barbuda
    AI: { iso3: "AIA", numeric: "660", capital: "The Valley", domain: ".ai", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Anguilla
    AL: { iso3: "ALB", numeric: "008", capital: "Tirana", domain: ".al", currencyCode: "ALL", currencySymbol: "Lekë", region: "Europe", subregion: "Southern Europe" }, // Albania
    AM: { iso3: "ARM", numeric: "051", capital: "Yerevan", domain: ".am", currencyCode: "AMD", currencySymbol: "֏", region: "Asia", subregion: "Western Asia" }, // Armenia
    AO: { iso3: "AGO", numeric: "024", capital: "Luanda", domain: ".ao", currencyCode: "AOA", currencySymbol: "Kz", region: "Africa", subregion: "Middle Africa" }, // Angola
    AQ: { iso3: "ATA", numeric: "010", domain: ".aq" }, // Antarctica
    AR: { iso3: "ARG", numeric: "032", capital: "Buenos Aires", domain: ".ar", currencyCode: "ARS", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Argentina
    AS: { iso3: "ASM", numeric: "016", capital: "Pago Pago", domain: ".as", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // American Samoa
    AT: { iso3: "AUT", numeric: "040", capital: "Vienna", domain: ".at", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Austria
    AU: { iso3: "AUS", numeric: "036", capital: "Canberra", domain: ".au", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // Australia
    AW: { iso3: "ABW", numeric: "533", capital: "Oranjestad", domain: ".aw", currencyCode: "AWG", region: "Americas", subregion: "Caribbean" }, // Aruba
    AX: { iso3: "ALA", numeric: "248", capital: "Mariehamn", domain: ".ax", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Aland
    AZ: { iso3: "AZE", numeric: "031", capital: "Baku", domain: ".az", currencyCode: "AZN", currencySymbol: "₼", region: "Asia", subregion: "Western Asia" }, // Azerbaijan
    BA: { iso3: "BIH", numeric: "070", capital: "Sarajevo", domain: ".ba", currencyCode: "BAM", currencySymbol: "KM", region: "Europe", subregion: "Southern Europe" }, // Bosnia and Herzegovina
    BB: { iso3: "BRB", numeric: "052", capital: "Bridgetown", domain: ".bb", currencyCode: "BBD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Barbados
    BD: { iso3: "BGD", numeric: "050", capital: "Dhaka", domain: ".bd", currencyCode: "BDT", currencySymbol: "৳", region: "Asia", subregion: "Southern Asia" }, // Bangladesh
    BE: { iso3: "BEL", numeric: "056", capital: "Brussels", domain: ".be", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Belgium
    BF: { iso3: "BFA", numeric: "854", capital: "Ouagadougou", domain: ".bf", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Burkina Faso
    BG: { iso3: "BGR", numeric: "100", capital: "Sofia", domain: ".bg", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Eastern Europe" }, // Bulgaria
    BH: { iso3: "BHR", numeric: "048", capital: "Manama", domain: ".bh", currencyCode: "BHD", currencySymbol: "د.ب.", region: "Asia", subregion: "Western Asia" }, // Bahrain
    BI: { iso3: "BDI", numeric: "108", capital: "Gitega", domain: ".bi", currencyCode: "BIF", currencySymbol: "FBu", region: "Africa", subregion: "Eastern Africa" }, // Burundi
    BJ: { iso3: "BEN", numeric: "204", capital: "Porto-Novo", domain: ".bj", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Benin
    BL: { iso3: "BLM", numeric: "652", capital: "Gustavia", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "Caribbean" }, // Saint Barthelemy
    BM: { iso3: "BMU", numeric: "060", capital: "Hamilton", domain: ".bm", currencyCode: "BMD", currencySymbol: "$", region: "Americas", subregion: "Northern America" }, // Bermuda
    BN: { iso3: "BRN", numeric: "096", capital: "Bandar Seri Begawan", domain: ".bn", currencyCode: "BND", currencySymbol: "$", region: "Asia", subregion: "South-Eastern Asia" }, // Brunei
    BO: { iso3: "BOL", numeric: "068", capital: "Sucre", domain: ".bo", currencyCode: "BOB", currencySymbol: "Bs", region: "Americas", subregion: "South America" }, // Bolivia
    BQ: { iso3: "BES", numeric: "535", capital: "Kralendijk", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Bonaire
    BR: { iso3: "BRA", numeric: "076", capital: "Brasília", domain: ".br", currencyCode: "BRL", currencySymbol: "R$", region: "Americas", subregion: "South America" }, // Brazil
    BS: { iso3: "BHS", numeric: "044", capital: "Nassau", domain: ".bs", currencyCode: "BSD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Bahamas
    BT: { iso3: "BTN", numeric: "064", capital: "Thimphu", domain: ".bt", currencyCode: "BTN", currencySymbol: "Nu.", region: "Asia", subregion: "Southern Asia" }, // Bhutan
    BV: { iso3: "BVT", numeric: "074", domain: ".bv", currencyCode: "NOK", currencySymbol: "kr", region: "Americas", subregion: "South America" }, // Bouvet Island
    BW: { iso3: "BWA", numeric: "072", capital: "Gaborone", domain: ".bw", currencyCode: "BWP", currencySymbol: "P", region: "Africa", subregion: "Southern Africa" }, // Botswana
    BY: { iso3: "BLR", numeric: "112", capital: "Minsk", domain: ".by", currencyCode: "BYN", currencySymbol: "р.", region: "Europe", subregion: "Eastern Europe" }, // Belarus
    BZ: { iso3: "BLZ", numeric: "084", capital: "Belmopan", domain: ".bz", currencyCode: "BZD", currencySymbol: "$", region: "Americas", subregion: "Central America" }, // Belize
    CA: { iso3: "CAN", numeric: "124", capital: "Ottawa", domain: ".ca", currencyCode: "CAD", currencySymbol: "$", region: "Americas", subregion: "Northern America" }, // Canada
    CC: { iso3: "CCK", numeric: "166", capital: "West Island", domain: ".cc", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // Cocos (Keeling) Islands
    CD: { iso3: "COD", numeric: "180", capital: "Kinshasa", domain: ".cd", currencyCode: "CDF", region: "Africa", subregion: "Middle Africa" }, // Democratic Republic of the Congo
    CF: { iso3: "CAF", numeric: "140", capital: "Bangui", domain: ".cf", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Central African Republic
    CG: { iso3: "COG", numeric: "178", capital: "Brazzaville", domain: ".cg", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Republic of the Congo
    CH: { iso3: "CHE", numeric: "756", capital: "Bern", domain: ".ch", currencyCode: "CHF", currencySymbol: "Fr.", region: "Europe", subregion: "Western Europe" }, // Switzerland
    CI: { iso3: "CIV", numeric: "384", capital: "Yamoussoukro", domain: ".ci", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Ivory Coast
    CK: { iso3: "COK", numeric: "184", capital: "Avarua", domain: ".ck", currencyCode: "NZD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // Cook Islands
    CL: { iso3: "CHL", numeric: "152", capital: "Santiago", domain: ".cl", currencyCode: "CLP", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Chile
    CM: { iso3: "CMR", numeric: "120", capital: "Yaoundé", domain: ".cm", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Cameroon
    CN: { iso3: "CHN", numeric: "156", capital: "Beijing", domain: ".cn", currencyCode: "CNY", currencySymbol: "¥", region: "Asia", subregion: "Eastern Asia" }, // China
    CO: { iso3: "COL", numeric: "170", capital: "Bogotá", domain: ".co", currencyCode: "COP", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Colombia
    CR: { iso3: "CRI", numeric: "188", capital: "San José", domain: ".cr", currencyCode: "CRC", currencySymbol: "₡", region: "Americas", subregion: "Central America" }, // Costa Rica
    CU: { iso3: "CUB", numeric: "192", capital: "Havana", domain: ".cu", currencyCode: "CUP", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Cuba
    CV: { iso3: "CPV", numeric: "132", capital: "Praia", domain: ".cv", currencyCode: "CVE", region: "Africa", subregion: "Western Africa" }, // Cape Verde
    CW: { iso3: "CUW", numeric: "531", capital: "Willemstad", domain: ".cw", currencyCode: "XCG", currencySymbol: "Cg.", region: "Americas", subregion: "Caribbean" }, // Curacao
    CX: { iso3: "CXR", numeric: "162", capital: "Flying Fish Cove", domain: ".cx", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // Christmas Island
    CY: { iso3: "CYP", numeric: "196", capital: "Nicosia", domain: ".cy", currencyCode: "EUR", currencySymbol: "€", region: "Asia", subregion: "Western Asia" }, // Cyprus
    CZ: { iso3: "CZE", numeric: "203", capital: "Prague", domain: ".cz", currencyCode: "CZK", currencySymbol: "Kč", region: "Europe", subregion: "Eastern Europe" }, // Czech Republic
    DE: { iso3: "DEU", numeric: "276", capital: "Berlin", domain: ".de", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Germany
    DJ: { iso3: "DJI", numeric: "262", capital: "Djibouti", domain: ".dj", currencyCode: "DJF", region: "Africa", subregion: "Eastern Africa" }, // Djibouti
    DK: { iso3: "DNK", numeric: "208", capital: "Copenhagen", domain: ".dk", currencyCode: "DKK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Denmark
    DM: { iso3: "DMA", numeric: "212", capital: "Roseau", domain: ".dm", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Dominica
    DO: { iso3: "DOM", numeric: "214", capital: "Santo Domingo", domain: ".do", currencyCode: "DOP", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Dominican Republic
    DZ: { iso3: "DZA", numeric: "012", capital: "Algiers", domain: ".dz", currencyCode: "DZD", currencySymbol: "د.ج", region: "Africa", subregion: "Northern Africa" }, // Algeria
    EC: { iso3: "ECU", numeric: "218", capital: "Quito", domain: ".ec", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Ecuador
    EE: { iso3: "EST", numeric: "233", capital: "Tallinn", domain: ".ee", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Estonia
    EG: { iso3: "EGY", numeric: "818", capital: "Cairo", domain: ".eg", currencyCode: "EGP", currencySymbol: "£", region: "Africa", subregion: "Northern Africa" }, // Egypt
    EH: { iso3: "ESH", numeric: "732", capital: "El Aaiún", currencyCode: "MAD", currencySymbol: "د.م.", region: "Africa", subregion: "Northern Africa" }, // Western Sahara
    ER: { iso3: "ERI", numeric: "232", capital: "Asmara", domain: ".er", currencyCode: "ERN", region: "Africa", subregion: "Eastern Africa" }, // Eritrea
    ES: { iso3: "ESP", numeric: "724", capital: "Madrid", domain: ".es", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Spain
    ET: { iso3: "ETH", numeric: "231", capital: "Addis Ababa", domain: ".et", currencyCode: "ETB", currencySymbol: "Br", region: "Africa", subregion: "Eastern Africa" }, // Ethiopia
    FI: { iso3: "FIN", numeric: "246", capital: "Helsinki", domain: ".fi", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Finland
    FJ: { iso3: "FJI", numeric: "242", capital: "Suva", domain: ".fj", currencyCode: "FJD", currencySymbol: "$", region: "Oceania", subregion: "Melanesia" }, // Fiji
    FK: { iso3: "FLK", numeric: "238", capital: "Stanley", domain: ".fk", currencyCode: "FKP", currencySymbol: "£", region: "Americas", subregion: "South America" }, // Falkland Islands
    FM: { iso3: "FSM", numeric: "583", capital: "Palikir", domain: ".fm", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Micronesia
    FO: { iso3: "FRO", numeric: "234", capital: "Tórshavn", domain: ".fo", currencyCode: "DKK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Faroe Islands
    FR: { iso3: "FRA", numeric: "250", capital: "Paris", domain: ".fr", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // France
    GA: { iso3: "GAB", numeric: "266", capital: "Libreville", domain: ".ga", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Gabon
    GB: { iso3: "GBR", numeric: "826", capital: "London", domain: ".uk", currencyCode: "GBP", currencySymbol: "£", region: "Europe", subregion: "Northern Europe" }, // United Kingdom
    GD: { iso3: "GRD", numeric: "308", capital: "St. George's", domain: ".gd", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Grenada
    GE: { iso3: "GEO", numeric: "268", capital: "Tbilisi", domain: ".ge", currencyCode: "GEL", currencySymbol: "₾", region: "Asia", subregion: "Western Asia" }, // Georgia
    GF: { iso3: "GUF", numeric: "254", capital: "Cayenne", domain: ".gf", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "South America" }, // French Guiana
    GG: { iso3: "GGY", numeric: "831", capital: "St. Peter Port", domain: ".gg", currencyCode: "GBP", currencySymbol: "£", region: "Europe", subregion: "Northern Europe" }, // Guernsey
    GH: { iso3: "GHA", numeric: "288", capital: "Accra", domain: ".gh", currencyCode: "GHS", currencySymbol: "GH₵", region: "Africa", subregion: "Western Africa" }, // Ghana
    GI: { iso3: "GIB", numeric: "292", capital: "Gibraltar", domain: ".gi", currencyCode: "GIP", currencySymbol: "£", region: "Europe", subregion: "Southern Europe" }, // Gibraltar
    GL: { iso3: "GRL", numeric: "304", capital: "Nuuk", domain: ".gl", currencyCode: "DKK", currencySymbol: "kr", region: "Americas", subregion: "Northern America" }, // Greenland
    GM: { iso3: "GMB", numeric: "270", capital: "Banjul", domain: ".gm", currencyCode: "GMD", region: "Africa", subregion: "Western Africa" }, // Gambia
    GN: { iso3: "GIN", numeric: "324", capital: "Conakry", domain: ".gn", currencyCode: "GNF", currencySymbol: "FG", region: "Africa", subregion: "Western Africa" }, // Guinea
    GP: { iso3: "GLP", numeric: "312", capital: "Basse-Terre", domain: ".gp", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "Caribbean" }, // Guadeloupe
    GQ: { iso3: "GNQ", numeric: "226", capital: "Malabo", domain: ".gq", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Equatorial Guinea
    GR: { iso3: "GRC", numeric: "300", capital: "Athens", domain: ".gr", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Greece
    GS: { iso3: "SGS", numeric: "239", capital: "King Edward Point", domain: ".gs", currencyCode: "GBP", currencySymbol: "£", region: "Americas", subregion: "South America" }, // South Georgia and the South Sandwich Islands
    GT: { iso3: "GTM", numeric: "320", capital: "Guatemala City", domain: ".gt", currencyCode: "GTQ", currencySymbol: "Q", region: "Americas", subregion: "Central America" }, // Guatemala
    GU: { iso3: "GUM", numeric: "316", capital: "Hagåtña", domain: ".gu", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Guam
    GW: { iso3: "GNB", numeric: "624", capital: "Bissau", domain: ".gw", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Guinea-Bissau
    GY: { iso3: "GUY", numeric: "328", capital: "Georgetown", domain: ".gy", currencyCode: "GYD", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Guyana
    HK: { iso3: "HKG", numeric: "344", capital: "City of Victoria", domain: ".hk", currencyCode: "HKD", currencySymbol: "$", region: "Asia", subregion: "Eastern Asia" }, // Hong Kong
    HM: { iso3: "HMD", numeric: "334", domain: ".hm", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // Heard Island and McDonald Islands
    HN: { iso3: "HND", numeric: "340", capital: "Tegucigalpa", domain: ".hn", currencyCode: "HNL", currencySymbol: "L", region: "Americas", subregion: "Central America" }, // Honduras
    HR: { iso3: "HRV", numeric: "191", capital: "Zagreb", domain: ".hr", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Croatia
    HT: { iso3: "HTI", numeric: "332", capital: "Port-au-Prince", domain: ".ht", currencyCode: "HTG", region: "Americas", subregion: "Caribbean" }, // Haiti
    HU: { iso3: "HUN", numeric: "348", capital: "Budapest", domain: ".hu", currencyCode: "HUF", currencySymbol: "Ft", region: "Europe", subregion: "Eastern Europe" }, // Hungary
    ID: { iso3: "IDN", numeric: "360", capital: "Jakarta", domain: ".id", currencyCode: "IDR", currencySymbol: "Rp", region: "Asia", subregion: "South-Eastern Asia" }, // Indonesia
    IE: { iso3: "IRL", numeric: "372", capital: "Dublin", domain: ".ie", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Ireland
    IL: { iso3: "ISR", numeric: "376", capital: "Jerusalem", domain: ".il", currencyCode: "ILS", currencySymbol: "₪", region: "Asia", subregion: "Western Asia" }, // Israel
    IM: { iso3: "IMN", numeric: "833", capital: "Douglas", domain: ".im", currencyCode: "GBP", currencySymbol: "£", region: "Europe", subregion: "Northern Europe" }, // Isle of Man
    IN: { iso3: "IND", numeric: "356", capital: "New Delhi", domain: ".in", currencyCode: "INR", currencySymbol: "₹", region: "Asia", subregion: "Southern Asia" }, // India
    IO: { iso3: "IOT", numeric: "086", capital: "Diego Garcia", domain: ".io", currencyCode: "USD", currencySymbol: "$", region: "Africa", subregion: "Eastern Africa" }, // British Indian Ocean Territory
    IQ: { iso3: "IRQ", numeric: "368", capital: "Baghdad", domain: ".iq", currencyCode: "IQD", currencySymbol: "د.ع.", region: "Asia", subregion: "Western Asia" }, // Iraq
    IR: { iso3: "IRN", numeric: "364", capital: "Tehran", domain: ".ir", currencyCode: "IRR", currencySymbol: "﷼", region: "Asia", subregion: "Southern Asia" }, // Iran
    IS: { iso3: "ISL", numeric: "352", capital: "Reykjavík", domain: ".is", currencyCode: "ISK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Iceland
    IT: { iso3: "ITA", numeric: "380", capital: "Rome", domain: ".it", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Italy
    JE: { iso3: "JEY", numeric: "832", capital: "Saint Helier", domain: ".je", currencyCode: "GBP", currencySymbol: "£", region: "Europe", subregion: "Northern Europe" }, // Jersey
    JM: { iso3: "JAM", numeric: "388", capital: "Kingston", domain: ".jm", currencyCode: "JMD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Jamaica
    JO: { iso3: "JOR", numeric: "400", capital: "Amman", domain: ".jo", currencyCode: "JOD", currencySymbol: "د.أ.", region: "Asia", subregion: "Western Asia" }, // Jordan
    JP: { iso3: "JPN", numeric: "392", capital: "Tokyo", domain: ".jp", currencyCode: "JPY", currencySymbol: "¥", region: "Asia", subregion: "Eastern Asia" }, // Japan
    KE: { iso3: "KEN", numeric: "404", capital: "Nairobi", domain: ".ke", currencyCode: "KES", currencySymbol: "KSh", region: "Africa", subregion: "Eastern Africa" }, // Kenya
    KG: { iso3: "KGZ", numeric: "417", capital: "Bishkek", domain: ".kg", currencyCode: "KGS", currencySymbol: "⃀", region: "Asia", subregion: "Central Asia" }, // Kyrgyzstan
    KH: { iso3: "KHM", numeric: "116", capital: "Phnom Penh", domain: ".kh", currencyCode: "KHR", currencySymbol: "៛", region: "Asia", subregion: "South-Eastern Asia" }, // Cambodia
    KI: { iso3: "KIR", numeric: "296", capital: "South Tarawa", domain: ".ki", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Kiribati
    KM: { iso3: "COM", numeric: "174", capital: "Moroni", domain: ".km", currencyCode: "KMF", currencySymbol: "CF", region: "Africa", subregion: "Eastern Africa" }, // Comoros
    KN: { iso3: "KNA", numeric: "659", capital: "Basseterre", domain: ".kn", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Saint Kitts and Nevis
    KP: { iso3: "PRK", numeric: "408", capital: "Pyongyang", domain: ".kp", currencyCode: "KPW", currencySymbol: "₩", region: "Asia", subregion: "Eastern Asia" }, // North Korea
    KR: { iso3: "KOR", numeric: "410", capital: "Seoul", domain: ".kr", currencyCode: "KRW", currencySymbol: "₩", region: "Asia", subregion: "Eastern Asia" }, // South Korea
    KW: { iso3: "KWT", numeric: "414", capital: "Kuwait City", domain: ".kw", currencyCode: "KWD", currencySymbol: "د.ك.", region: "Asia", subregion: "Western Asia" }, // Kuwait
    KY: { iso3: "CYM", numeric: "136", capital: "George Town", domain: ".ky", currencyCode: "KYD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Cayman Islands
    KZ: { iso3: "KAZ", numeric: "398", capital: "Astana", domain: ".kz", currencyCode: "KZT", currencySymbol: "₸", region: "Asia", subregion: "Central Asia" }, // Kazakhstan
    LA: { iso3: "LAO", numeric: "418", capital: "Vientiane", domain: ".la", currencyCode: "LAK", currencySymbol: "₭", region: "Asia", subregion: "South-Eastern Asia" }, // Laos
    LB: { iso3: "LBN", numeric: "422", capital: "Beirut", domain: ".lb", currencyCode: "LBP", currencySymbol: "L£", region: "Asia", subregion: "Western Asia" }, // Lebanon
    LC: { iso3: "LCA", numeric: "662", capital: "Castries", domain: ".lc", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Saint Lucia
    LI: { iso3: "LIE", numeric: "438", capital: "Vaduz", domain: ".li", currencyCode: "CHF", region: "Europe", subregion: "Western Europe" }, // Liechtenstein
    LK: { iso3: "LKA", numeric: "144", capital: "Colombo", domain: ".lk", currencyCode: "LKR", currencySymbol: "රු.", region: "Asia", subregion: "Southern Asia" }, // Sri Lanka
    LR: { iso3: "LBR", numeric: "430", capital: "Monrovia", domain: ".lr", currencyCode: "LRD", currencySymbol: "$", region: "Africa", subregion: "Western Africa" }, // Liberia
    LS: { iso3: "LSO", numeric: "426", capital: "Maseru", domain: ".ls", currencyCode: "ZAR", currencySymbol: "R", region: "Africa", subregion: "Southern Africa" }, // Lesotho
    LT: { iso3: "LTU", numeric: "440", capital: "Vilnius", domain: ".lt", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Lithuania
    LU: { iso3: "LUX", numeric: "442", capital: "Luxembourg", domain: ".lu", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Luxembourg
    LV: { iso3: "LVA", numeric: "428", capital: "Riga", domain: ".lv", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Northern Europe" }, // Latvia
    LY: { iso3: "LBY", numeric: "434", capital: "Tripoli", domain: ".ly", currencyCode: "LYD", currencySymbol: "د.ل.", region: "Africa", subregion: "Northern Africa" }, // Libya
    MA: { iso3: "MAR", numeric: "504", capital: "Rabat", domain: ".ma", currencyCode: "MAD", currencySymbol: "د.م.", region: "Africa", subregion: "Northern Africa" }, // Morocco
    MC: { iso3: "MCO", numeric: "492", capital: "Monaco", domain: ".mc", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Monaco
    MD: { iso3: "MDA", numeric: "498", capital: "Chișinău", domain: ".md", currencyCode: "MDL", region: "Europe", subregion: "Eastern Europe" }, // Moldova
    ME: { iso3: "MNE", numeric: "499", capital: "Podgorica", domain: ".me", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Montenegro
    MF: { iso3: "MAF", numeric: "663", capital: "Marigot", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "Caribbean" }, // Saint Martin
    MG: { iso3: "MDG", numeric: "450", capital: "Antananarivo", domain: ".mg", currencyCode: "MGA", currencySymbol: "Ar", region: "Africa", subregion: "Eastern Africa" }, // Madagascar
    MH: { iso3: "MHL", numeric: "584", capital: "Majuro", domain: ".mh", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Marshall Islands
    MK: { iso3: "MKD", numeric: "807", capital: "Skopje", domain: ".mk", currencyCode: "MKD", currencySymbol: "ден.", region: "Europe", subregion: "Southern Europe" }, // North Macedonia
    ML: { iso3: "MLI", numeric: "466", capital: "Bamako", domain: ".ml", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Mali
    MM: { iso3: "MMR", numeric: "104", capital: "Naypyidaw", domain: ".mm", currencyCode: "MMK", currencySymbol: "K", region: "Asia", subregion: "South-Eastern Asia" }, // Myanmar (Burma)
    MN: { iso3: "MNG", numeric: "496", capital: "Ulan Bator", domain: ".mn", currencyCode: "MNT", currencySymbol: "₮", region: "Asia", subregion: "Eastern Asia" }, // Mongolia
    MO: { iso3: "MAC", numeric: "446", domain: ".mo", currencyCode: "MOP", currencySymbol: "MOP$", region: "Asia", subregion: "Eastern Asia" }, // Macao
    MP: { iso3: "MNP", numeric: "580", capital: "Saipan", domain: ".mp", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Northern Mariana Islands
    MQ: { iso3: "MTQ", numeric: "474", capital: "Fort-de-France", domain: ".mq", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "Caribbean" }, // Martinique
    MR: { iso3: "MRT", numeric: "478", capital: "Nouakchott", domain: ".mr", currencyCode: "MRU", currencySymbol: "أ.م.", region: "Africa", subregion: "Western Africa" }, // Mauritania
    MS: { iso3: "MSR", numeric: "500", capital: "Plymouth", domain: ".ms", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Montserrat
    MT: { iso3: "MLT", numeric: "470", capital: "Valletta", domain: ".mt", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Malta
    MU: { iso3: "MUS", numeric: "480", capital: "Port Louis", domain: ".mu", currencyCode: "MUR", currencySymbol: "Rs", region: "Africa", subregion: "Eastern Africa" }, // Mauritius
    MV: { iso3: "MDV", numeric: "462", capital: "Malé", domain: ".mv", currencyCode: "MVR", region: "Asia", subregion: "Southern Asia" }, // Maldives
    MW: { iso3: "MWI", numeric: "454", capital: "Lilongwe", domain: ".mw", currencyCode: "MWK", region: "Africa", subregion: "Eastern Africa" }, // Malawi
    MX: { iso3: "MEX", numeric: "484", capital: "Mexico City", domain: ".mx", currencyCode: "MXN", currencySymbol: "$", region: "Americas", subregion: "Central America" }, // Mexico
    MY: { iso3: "MYS", numeric: "458", capital: "Kuala Lumpur", domain: ".my", currencyCode: "MYR", currencySymbol: "RM", region: "Asia", subregion: "South-Eastern Asia" }, // Malaysia
    MZ: { iso3: "MOZ", numeric: "508", capital: "Maputo", domain: ".mz", currencyCode: "MZN", region: "Africa", subregion: "Eastern Africa" }, // Mozambique
    NA: { iso3: "NAM", numeric: "516", capital: "Windhoek", domain: ".na", currencyCode: "NAD", currencySymbol: "$", region: "Africa", subregion: "Southern Africa" }, // Namibia
    NC: { iso3: "NCL", numeric: "540", capital: "Nouméa", domain: ".nc", currencyCode: "XPF", currencySymbol: "FCFP", region: "Oceania", subregion: "Melanesia" }, // New Caledonia
    NE: { iso3: "NER", numeric: "562", capital: "Niamey", domain: ".ne", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Niger
    NF: { iso3: "NFK", numeric: "574", capital: "Kingston", domain: ".nf", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // Norfolk Island
    NG: { iso3: "NGA", numeric: "566", capital: "Abuja", domain: ".ng", currencyCode: "NGN", currencySymbol: "₦", region: "Africa", subregion: "Western Africa" }, // Nigeria
    NI: { iso3: "NIC", numeric: "558", capital: "Managua", domain: ".ni", currencyCode: "NIO", currencySymbol: "C$", region: "Americas", subregion: "Central America" }, // Nicaragua
    NL: { iso3: "NLD", numeric: "528", capital: "Amsterdam", domain: ".nl", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Western Europe" }, // Netherlands
    NO: { iso3: "NOR", numeric: "578", capital: "Oslo", domain: ".no", currencyCode: "NOK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Norway
    NP: { iso3: "NPL", numeric: "524", capital: "Kathmandu", domain: ".np", currencyCode: "NPR", currencySymbol: "रू", region: "Asia", subregion: "Southern Asia" }, // Nepal
    NR: { iso3: "NRU", numeric: "520", capital: "Yaren", domain: ".nr", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Nauru
    NU: { iso3: "NIU", numeric: "570", capital: "Alofi", domain: ".nu", currencyCode: "NZD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // Niue
    NZ: { iso3: "NZL", numeric: "554", capital: "Wellington", domain: ".nz", currencyCode: "NZD", currencySymbol: "$", region: "Oceania", subregion: "Australia and New Zealand" }, // New Zealand
    OM: { iso3: "OMN", numeric: "512", capital: "Muscat", domain: ".om", currencyCode: "OMR", currencySymbol: "ر.ع.", region: "Asia", subregion: "Western Asia" }, // Oman
    PA: { iso3: "PAN", numeric: "591", capital: "Panama City", domain: ".pa", currencyCode: "PAB", region: "Americas", subregion: "Central America" }, // Panama
    PE: { iso3: "PER", numeric: "604", capital: "Lima", domain: ".pe", currencyCode: "PEN", currencySymbol: "S/.", region: "Americas", subregion: "South America" }, // Peru
    PF: { iso3: "PYF", numeric: "258", capital: "Papeetē", domain: ".pf", currencyCode: "XPF", currencySymbol: "FCFP", region: "Oceania", subregion: "Polynesia" }, // French Polynesia
    PG: { iso3: "PNG", numeric: "598", capital: "Port Moresby", domain: ".pg", currencyCode: "PGK", region: "Oceania", subregion: "Melanesia" }, // Papua New Guinea
    PH: { iso3: "PHL", numeric: "608", capital: "Manila", domain: ".ph", currencyCode: "PHP", currencySymbol: "₱", region: "Asia", subregion: "South-Eastern Asia" }, // Philippines
    PK: { iso3: "PAK", numeric: "586", capital: "Islamabad", domain: ".pk", currencyCode: "PKR", currencySymbol: "₨", region: "Asia", subregion: "Southern Asia" }, // Pakistan
    PL: { iso3: "POL", numeric: "616", capital: "Warsaw", domain: ".pl", currencyCode: "PLN", currencySymbol: "zł", region: "Europe", subregion: "Eastern Europe" }, // Poland
    PM: { iso3: "SPM", numeric: "666", capital: "Saint-Pierre", domain: ".pm", currencyCode: "EUR", currencySymbol: "€", region: "Americas", subregion: "Northern America" }, // Saint Pierre and Miquelon
    PN: { iso3: "PCN", numeric: "612", capital: "Adamstown", domain: ".pn", currencyCode: "NZD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // Pitcairn Islands
    PR: { iso3: "PRI", numeric: "630", capital: "San Juan", domain: ".pr", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Puerto Rico
    PS: { iso3: "PSE", numeric: "275", capital: "Ramallah", domain: ".ps", currencyCode: "ILS", currencySymbol: "₪", region: "Asia", subregion: "Western Asia" }, // Palestine
    PT: { iso3: "PRT", numeric: "620", capital: "Lisbon", domain: ".pt", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Portugal
    PW: { iso3: "PLW", numeric: "585", capital: "Ngerulmud", domain: ".pw", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // Palau
    PY: { iso3: "PRY", numeric: "600", capital: "Asunción", domain: ".py", currencyCode: "PYG", currencySymbol: "₲", region: "Americas", subregion: "South America" }, // Paraguay
    QA: { iso3: "QAT", numeric: "634", capital: "Doha", domain: ".qa", currencyCode: "QAR", currencySymbol: "ر.ق.", region: "Asia", subregion: "Western Asia" }, // Qatar
    RE: { iso3: "REU", numeric: "638", capital: "Saint-Denis", domain: ".re", currencyCode: "EUR", currencySymbol: "€", region: "Africa", subregion: "Eastern Africa" }, // Reunion
    RO: { iso3: "ROU", numeric: "642", capital: "Bucharest", domain: ".ro", currencyCode: "RON", currencySymbol: "lei", region: "Europe", subregion: "Eastern Europe" }, // Romania
    RS: { iso3: "SRB", numeric: "688", capital: "Belgrade", domain: ".rs", currencyCode: "RSD", region: "Europe", subregion: "Southern Europe" }, // Serbia
    RU: { iso3: "RUS", numeric: "643", capital: "Moscow", domain: ".ru", currencyCode: "RUB", currencySymbol: "₽", region: "Europe", subregion: "Eastern Europe" }, // Russia
    RW: { iso3: "RWA", numeric: "646", capital: "Kigali", domain: ".rw", currencyCode: "RWF", currencySymbol: "RF", region: "Africa", subregion: "Eastern Africa" }, // Rwanda
    SA: { iso3: "SAU", numeric: "682", capital: "Riyadh", domain: ".sa", currencyCode: "SAR", currencySymbol: "﷼", region: "Asia", subregion: "Western Asia" }, // Saudi Arabia
    SB: { iso3: "SLB", numeric: "090", capital: "Honiara", domain: ".sb", currencyCode: "SBD", currencySymbol: "$", region: "Oceania", subregion: "Melanesia" }, // Solomon Islands
    SC: { iso3: "SYC", numeric: "690", capital: "Victoria", domain: ".sc", currencyCode: "SCR", region: "Africa", subregion: "Eastern Africa" }, // Seychelles
    SD: { iso3: "SDN", numeric: "729", capital: "Khartoum", domain: ".sd", currencyCode: "SDG", currencySymbol: "ج.س.", region: "Africa", subregion: "Northern Africa" }, // Sudan
    SE: { iso3: "SWE", numeric: "752", capital: "Stockholm", domain: ".se", currencyCode: "SEK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Sweden
    SG: { iso3: "SGP", numeric: "702", capital: "Singapore", domain: ".sg", currencyCode: "SGD", currencySymbol: "$", region: "Asia", subregion: "South-Eastern Asia" }, // Singapore
    SH: { iso3: "SHN", numeric: "654", capital: "Jamestown", domain: ".sh", currencyCode: "SHP", currencySymbol: "£", region: "Africa", subregion: "Western Africa" }, // Saint Helena
    SI: { iso3: "SVN", numeric: "705", capital: "Ljubljana", domain: ".si", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Slovenia
    SJ: { iso3: "SJM", numeric: "744", capital: "Longyearbyen", domain: ".sj", currencyCode: "NOK", currencySymbol: "kr", region: "Europe", subregion: "Northern Europe" }, // Svalbard and Jan Mayen
    SK: { iso3: "SVK", numeric: "703", capital: "Bratislava", domain: ".sk", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Eastern Europe" }, // Slovakia
    SL: { iso3: "SLE", numeric: "694", capital: "Freetown", domain: ".sl", currencyCode: "SLE", region: "Africa", subregion: "Western Africa" }, // Sierra Leone
    SM: { iso3: "SMR", numeric: "674", capital: "City of San Marino", domain: ".sm", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // San Marino
    SN: { iso3: "SEN", numeric: "686", capital: "Dakar", domain: ".sn", currencyCode: "XOF", currencySymbol: "CFA", region: "Africa", subregion: "Western Africa" }, // Senegal
    SO: { iso3: "SOM", numeric: "706", capital: "Mogadishu", domain: ".so", currencyCode: "SOS", currencySymbol: "S", region: "Africa", subregion: "Eastern Africa" }, // Somalia
    SR: { iso3: "SUR", numeric: "740", capital: "Paramaribo", domain: ".sr", currencyCode: "SRD", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Suriname
    SS: { iso3: "SSD", numeric: "728", capital: "Juba", domain: ".ss", currencyCode: "SSP", currencySymbol: "£", region: "Africa", subregion: "Eastern Africa" }, // South Sudan
    ST: { iso3: "STP", numeric: "678", capital: "São Tomé", domain: ".st", currencyCode: "STN", currencySymbol: "Db", region: "Africa", subregion: "Middle Africa" }, // Sao Tome and Principe
    SV: { iso3: "SLV", numeric: "222", capital: "San Salvador", domain: ".sv", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Central America" }, // El Salvador
    SX: { iso3: "SXM", numeric: "534", capital: "Philipsburg", domain: ".sx", currencyCode: "XCG", currencySymbol: "Cg.", region: "Americas", subregion: "Caribbean" }, // Sint Maarten
    SY: { iso3: "SYR", numeric: "760", capital: "Damascus", domain: ".sy", currencyCode: "SYP", currencySymbol: "£", region: "Asia", subregion: "Western Asia" }, // Syria
    SZ: { iso3: "SWZ", numeric: "748", capital: "Lobamba", domain: ".sz", currencyCode: "SZL", region: "Africa", subregion: "Southern Africa" }, // Eswatini
    TC: { iso3: "TCA", numeric: "796", capital: "Cockburn Town", domain: ".tc", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Turks and Caicos Islands
    TD: { iso3: "TCD", numeric: "148", capital: "N'Djamena", domain: ".td", currencyCode: "XAF", currencySymbol: "FCFA", region: "Africa", subregion: "Middle Africa" }, // Chad
    TF: { iso3: "ATF", numeric: "260", capital: "Port-aux-Français", domain: ".tf", currencyCode: "EUR", currencySymbol: "€", region: "Africa", subregion: "Eastern Africa" }, // French Southern Territories
    TG: { iso3: "TGO", numeric: "768", capital: "Lomé", domain: ".tg", currencyCode: "XOF", currencySymbol: "F CFA", region: "Africa", subregion: "Western Africa" }, // Togo
    TH: { iso3: "THA", numeric: "764", capital: "Bangkok", domain: ".th", currencyCode: "THB", currencySymbol: "฿", region: "Asia", subregion: "South-Eastern Asia" }, // Thailand
    TJ: { iso3: "TJK", numeric: "762", capital: "Dushanbe", domain: ".tj", currencyCode: "TJS", currencySymbol: "сом.", region: "Asia", subregion: "Central Asia" }, // Tajikistan
    TK: { iso3: "TKL", numeric: "772", capital: "Fakaofo", domain: ".tk", currencyCode: "NZD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // Tokelau
    TL: { iso3: "TLS", numeric: "626", capital: "Dili", domain: ".tl", currencyCode: "USD", currencySymbol: "$", region: "Asia", subregion: "South-Eastern Asia" }, // East Timor
    TM: { iso3: "TKM", numeric: "795", capital: "Ashgabat", domain: ".tm", currencyCode: "TMT", region: "Asia", subregion: "Central Asia" }, // Turkmenistan
    TN: { iso3: "TUN", numeric: "788", capital: "Tunis", domain: ".tn", currencyCode: "TND", currencySymbol: "د.ت", region: "Africa", subregion: "Northern Africa" }, // Tunisia
    TO: { iso3: "TON", numeric: "776", capital: "Nuku'alofa", domain: ".to", currencyCode: "TOP", currencySymbol: "T$", region: "Oceania", subregion: "Polynesia" }, // Tonga
    TR: { iso3: "TUR", numeric: "792", capital: "Ankara", domain: ".tr", currencyCode: "TRY", currencySymbol: "₺", region: "Asia", subregion: "Western Asia" }, // Turkey
    TT: { iso3: "TTO", numeric: "780", capital: "Port of Spain", domain: ".tt", currencyCode: "TTD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Trinidad and Tobago
    TV: { iso3: "TUV", numeric: "798", capital: "Funafuti", domain: ".tv", currencyCode: "AUD", currencySymbol: "$", region: "Oceania", subregion: "Polynesia" }, // Tuvalu
    TW: { iso3: "TWN", numeric: "158", capital: "Taipei", domain: ".tw", currencyCode: "TWD", currencySymbol: "$", region: "Asia", subregion: "Eastern Asia" }, // Taiwan
    TZ: { iso3: "TZA", numeric: "834", capital: "Dodoma", domain: ".tz", currencyCode: "TZS", currencySymbol: "TSh", region: "Africa", subregion: "Eastern Africa" }, // Tanzania
    UA: { iso3: "UKR", numeric: "804", capital: "Kyiv", domain: ".ua", currencyCode: "UAH", currencySymbol: "₴", region: "Europe", subregion: "Eastern Europe" }, // Ukraine
    UG: { iso3: "UGA", numeric: "800", capital: "Kampala", domain: ".ug", currencyCode: "UGX", region: "Africa", subregion: "Eastern Africa" }, // Uganda
    UM: { iso3: "UMI", numeric: "581", currencyCode: "USD", currencySymbol: "$", region: "Oceania", subregion: "Micronesia" }, // U.S. Minor Outlying Islands
    US: { iso3: "USA", numeric: "840", capital: "Washington, D.C.", domain: ".us", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Northern America" }, // United States
    UY: { iso3: "URY", numeric: "858", capital: "Montevideo", domain: ".uy", currencyCode: "UYU", currencySymbol: "$", region: "Americas", subregion: "South America" }, // Uruguay
    UZ: { iso3: "UZB", numeric: "860", capital: "Tashkent", domain: ".uz", currencyCode: "UZS", currencySymbol: "soʻm", region: "Asia", subregion: "Central Asia" }, // Uzbekistan
    VA: { iso3: "VAT", numeric: "336", capital: "Vatican City", domain: ".va", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Vatican City
    VC: { iso3: "VCT", numeric: "670", capital: "Kingstown", domain: ".vc", currencyCode: "XCD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // Saint Vincent and the Grenadines
    VE: { iso3: "VEN", numeric: "862", capital: "Caracas", domain: ".ve", currencyCode: "VES", region: "Americas", subregion: "South America" }, // Venezuela
    VG: { iso3: "VGB", numeric: "092", capital: "Road Town", domain: ".vg", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // British Virgin Islands
    VI: { iso3: "VIR", numeric: "850", capital: "Charlotte Amalie", domain: ".vi", currencyCode: "USD", currencySymbol: "$", region: "Americas", subregion: "Caribbean" }, // U.S. Virgin Islands
    VN: { iso3: "VNM", numeric: "704", capital: "Hanoi", domain: ".vn", currencyCode: "VND", currencySymbol: "₫", region: "Asia", subregion: "South-Eastern Asia" }, // Vietnam
    VU: { iso3: "VUT", numeric: "548", capital: "Port Vila", domain: ".vu", currencyCode: "VUV", region: "Oceania", subregion: "Melanesia" }, // Vanuatu
    WF: { iso3: "WLF", numeric: "876", capital: "Mata-Utu", domain: ".wf", currencyCode: "XPF", currencySymbol: "FCFP", region: "Oceania", subregion: "Polynesia" }, // Wallis and Futuna
    WS: { iso3: "WSM", numeric: "882", capital: "Apia", domain: ".ws", currencyCode: "WST", region: "Oceania", subregion: "Polynesia" }, // Samoa
    XK: { capital: "Pristina", currencyCode: "EUR", currencySymbol: "€", region: "Europe", subregion: "Southern Europe" }, // Kosovo
    YE: { iso3: "YEM", numeric: "887", capital: "Sana'a", domain: ".ye", currencyCode: "YER", currencySymbol: "ر.ي.", region: "Asia", subregion: "Western Asia" }, // Yemen
    YT: { iso3: "MYT", numeric: "175", capital: "Mamoudzou", domain: ".yt", currencyCode: "EUR", currencySymbol: "€", region: "Africa", subregion: "Eastern Africa" }, // Mayotte
    ZA: { iso3: "ZAF", numeric: "710", capital: "Pretoria", domain: ".za", currencyCode: "ZAR", currencySymbol: "R", region: "Africa", subregion: "Southern Africa" }, // South Africa
    ZM: { iso3: "ZMB", numeric: "894", capital: "Lusaka", domain: ".zm", currencyCode: "ZMW", currencySymbol: "ZK", region: "Africa", subregion: "Eastern Africa" }, // Zambia
    ZW: { iso3: "ZWE", numeric: "716", capital: "Harare", domain: ".zw", currencyCode: "ZWG", region: "Africa", subregion: "Eastern Africa" }, // Zimbabwe
};
