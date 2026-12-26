/**
 * NOXEL NEXUS — export du rapport de diagnostic (idée 1 de la v2).
 *
 * Lien de partage temporaire SANS stockage : le rapport, compressé, est mis
 * dans l'ancre de l'adresse (#r=…), que le navigateur n'envoie jamais au
 * serveur. La page /nexus/rapport/ le décode et l'affiche ; elle refuse le
 * lien après sa date d'expiration. Le même lecteur sert à l'export PDF
 * (impression du navigateur).
 */

export const SHARE_DAYS = 14;
const VIEWER = "https://noxel360.com/nexus/rapport/";

function bytesToB64url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export type ClientInfo = { name?: string };

export async function encodeReport(report: unknown, client: ClientInfo = {}, days = SHARE_DAYS): Promise<string> {
  const exp = new Date(Date.now() + days * 86_400_000).toISOString();
  const json = JSON.stringify({ v: 1, exp, client, report });
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return bytesToB64url(new Uint8Array(await new Response(stream).arrayBuffer()));
}

export async function shareLink(report: unknown, lang: "fr" | "en", client: ClientInfo = {}, print = false): Promise<string> {
  const token = await encodeReport(report, client);
  const params = new URLSearchParams({ lang });
  if (print) params.set("print", "1");
  return `${VIEWER}?${params.toString()}#r=${token}`;
}

export function downloadJson(report: unknown, site: string) {
  const host = (() => {
    try {
      return new URL(site).hostname.replace(/[^a-z0-9.-]/gi, "");
    } catch {
      return "site";
    }
  })();
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nexus-${host}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
