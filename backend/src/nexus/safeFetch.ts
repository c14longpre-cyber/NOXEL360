/**
 * NOXEL NEXUS — lecture d'une page web publique, sans risque pour le serveur.
 *
 * Le vérificateur bilingue lit le site d'un client. Pour qu'un visiteur ne
 * puisse pas s'en servir pour atteindre le réseau interne de Railway :
 *   - http/https seulement, ports 80 et 443 ;
 *   - chaque adresse IP est vérifiée au moment de la connexion (lookup),
 *     y compris après une redirection : réseaux privés, boucle locale,
 *     adresses réservées et métadonnées cloud refusés ;
 *   - 5 redirections au plus, 8 s par page, 1,5 Mo au plus.
 * Aucun témoin n'est envoyé ni gardé.
 */
import http from "http";
import https from "https";
import dns from "dns";
import net from "net";
import zlib from "zlib";

export class FetchRefused extends Error {}

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 5;
export const NEXUS_USER_AGENT = "NOXEL-NEXUS-BilingualCheck/1.0 (+https://noxel360.com/nexus)";

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

function inRange(ip: string, cidr: string): boolean {
  const [base, bitsRaw] = cidr.split("/");
  const bits = Number(bitsRaw);
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

const BLOCKED_V4 = [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16",
  "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.168.0.0/16", "198.18.0.0/15",
  "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/4", "240.0.0.0/4",
];

/** true si l'adresse est publique (joignable sur Internet). */
export function isPublicAddress(ip: string): boolean {
  if (net.isIPv4(ip)) return !BLOCKED_V4.some((cidr) => inRange(ip, cidr));
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return false;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    if (/^(fc|fd)/.test(v)) return false; // adresses locales uniques
    if (/^fe[89ab]/.test(v)) return false; // lien local
    if (/^ff/.test(v)) return false; // multidiffusion
    if (v.startsWith("2001:db8")) return false; // documentation
    if (v.startsWith("64:ff9b")) return false; // traduction NAT64
    return true;
  }
  return false;
}

function safeLookup(
  hostname: string,
  options: dns.LookupOneOptions | dns.LookupAllOptions | number | undefined,
  callback: (err: NodeJS.ErrnoException | null, address: any, family?: number) => void
) {
  dns.lookup(hostname, { all: true }, (err, addresses) => {
    if (err) return callback(err, undefined);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (!list.length || bad) {
      return callback(Object.assign(new FetchRefused("Address not allowed"), { code: "EBLOCKED" }), undefined);
    }
    const wantsAll = typeof options === "object" && options !== null && (options as dns.LookupAllOptions).all;
    if (wantsAll) return callback(null, list);
    return callback(null, list[0].address, list[0].family);
  });
}

export function checkUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchRefused("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new FetchRefused("Only http and https are allowed");
  if (url.username || url.password) throw new FetchRefused("URLs with credentials are not allowed");
  if (url.port && url.port !== "80" && url.port !== "443") throw new FetchRefused("Only ports 80 and 443 are allowed");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !isPublicAddress(host)) throw new FetchRefused("Address not allowed");
  if (/^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i.test(host)) throw new FetchRefused("Address not allowed");
  url.hash = "";
  return url;
}

export type FetchedPage = {
  /** Adresse finale, après les redirections. */
  url: string;
  status: number;
  contentType: string;
  body: string;
  /** En-têtes de la réponse finale (noms en minuscules). */
  headers: http.IncomingHttpHeaders;
  /** Redirections suivies, dans l'ordre : adresse demandée et code reçu. */
  redirects: { url: string; status: number }[];
};

export class RedirectLoop extends FetchRefused {
  constructor(public chain: { url: string; status: number }[]) {
    super("Redirect loop");
  }
}

function requestOnce(url: URL, acceptLanguage?: string): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      {
        method: "GET",
        lookup: safeLookup as any,
        timeout: TIMEOUT_MS,
        headers: {
          "User-Agent": NEXUS_USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
          ...(acceptLanguage ? { "Accept-Language": acceptLanguage } : {}),
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, headers: res.headers, body: "" });
          return;
        }
        const encoding = String(res.headers["content-encoding"] || "").toLowerCase();
        let stream: NodeJS.ReadableStream = res;
        if (encoding === "gzip") stream = res.pipe(zlib.createGunzip());
        else if (encoding === "deflate") stream = res.pipe(zlib.createInflate());
        else if (encoding === "br") stream = res.pipe(zlib.createBrotliDecompress());

        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            req.destroy();
            resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") });
            return;
          }
          chunks.push(chunk);
        });
        stream.on("end", () => resolve({ status, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") }));
        stream.on("error", reject);
      }
    );
    req.on("timeout", () => req.destroy(new FetchRefused("Timeout")));
    req.on("error", reject);
    req.end();
  });
}

/** Lit une page publique en suivant au plus 5 redirections, chacune revérifiée. */
export async function safeFetch(raw: string, opts: { acceptLanguage?: string } = {}): Promise<FetchedPage> {
  let url = checkUrl(raw);
  const redirects: { url: string; status: number }[] = [];
  const seen = new Set<string>();
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    seen.add(url.toString());
    const res = await requestOnce(url, opts.acceptLanguage);
    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      redirects.push({ url: url.toString(), status: res.status });
      url = checkUrl(new URL(String(res.headers.location), url).toString());
      if (seen.has(url.toString())) throw new RedirectLoop([...redirects, { url: url.toString(), status: 0 }]);
      continue;
    }
    return {
      url: url.toString(),
      status: res.status,
      contentType: String(res.headers["content-type"] || ""),
      body: res.body,
      headers: res.headers,
      redirects,
    };
  }
  throw new RedirectLoop(redirects);
}
