/**
 * NOXEL NEXUS — onglet « Profil international » (idées 4 et 5 de la v3).
 * L'utilisateur choisit ses marchés et la forme des adresses ; NEXUS génère les versions du site,
 * les balises hreflang (HTML, sitemap, en-tête HTTP), les formats, le ton, les mots à privilégier,
 * les points à vérifier et les pages à créer, en un document à remettre à un développeur ou
 * un rédacteur (Markdown à copier ou télécharger). Tout se calcule dans le navigateur.
 */
import { useState } from "react";
import { MARKETS } from "../../nexus-core/markets";
import { Card, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import { internationalProfile, profileToMarkdown, type UrlStructure } from "./international";

function Code({ children }: { children: string }) {
  return (
    <pre style={{ margin: "8px 0 0", padding: 12, borderRadius: 10, background: "rgba(0,0,0,0.45)", border: "1px solid rgba(255,255,255,0.1)", overflowX: "auto", fontSize: 12, whiteSpace: "pre" }}>
      <code>{children}</code>
    </pre>
  );
}

export default function NexusProfilePanel() {
  const lang = isFrench() ? "fr" : "en";
  const [site, setSite] = useState("");
  const [codes, setCodes] = useState<string[]>(["CA-QC", "CA-EN"]);
  const [structure, setStructure] = useState<UrlStructure>("folders");
  const [format, setFormat] = useState<"html" | "sitemap" | "header">("html");
  const [notice, setNotice] = useState<string | null>(null);

  const toggle = (c: string) => setCodes((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  const profile = internationalProfile(site || "exemple.ca", codes, structure, lang);
  const md = profile ? profileToMarkdown(profile, lang) : "";

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice(tr("Copy failed. Your browser blocked it.", "La copie n'a pas marché : votre navigateur l'a bloquée."));
    }
  }

  function download() {
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexus-profil-${(profile?.site ?? "site").replace(/^https:\/\//, "")}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("International profile generator", "Générateur de profil international")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 780 }}>
          {tr(
            "Pick your markets. NEXUS lists the site versions, the hreflang tags, formats, tone, words to use, rules to check and pages to create, in one document for your developer or writer.",
            "Choisissez vos marchés. NEXUS donne les versions du site, les balises hreflang, les formats, le ton, les mots à privilégier, les règles à vérifier et les pages à créer, en un document pour votre développeur ou votre rédacteur."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="text"
            inputMode="url"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            placeholder={tr("example.com", "exemple.ca")}
            aria-label={tr("Website address", "Adresse du site")}
            style={{ ...inputStyle, flex: "1 1 240px" }}
          />
          <Pill active={structure === "folders"} onClick={() => setStructure("folders")}>{tr("Folders (/fr-ca/)", "Dossiers (/fr-ca/)")}</Pill>
          <Pill active={structure === "subdomains"} onClick={() => setStructure("subdomains")}>{tr("Subdomains (fr-ca.)", "Sous-domaines (fr-ca.)")}</Pill>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {MARKETS.map((m) => (
            <Pill key={m.code} active={codes.includes(m.code)} onClick={() => toggle(m.code)}>
              {m.name[lang]}
            </Pill>
          ))}
        </div>
      </Card>

      {!profile && <p style={{ margin: 0 }}>{tr("Pick at least one market and a valid address.", "Choisissez au moins un marché et une adresse valide.")}</p>}

      {profile && (
        <>
          <Card title={tr("Site versions", "Versions du site")}>
            <div style={{ display: "grid", gap: 6 }}>
              {profile.versions.map((v) => (
                <Row key={v.locale} label={<span>{v.locale} · lang="{v.locale}"</span>} value={<span style={{ wordBreak: "break-all" }}>{v.url}</span>} />
              ))}
              <Row label="x-default" value={profile.xDefault} />
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
              <Pill active={format === "html"} onClick={() => setFormat("html")}>HTML</Pill>
              <Pill active={format === "sitemap"} onClick={() => setFormat("sitemap")}>{tr("XML sitemap", "Sitemap XML")}</Pill>
              <Pill active={format === "header"} onClick={() => setFormat("header")}>{tr("HTTP header", "En-tête HTTP")}</Pill>
            </div>
            <Code>{profile.tags[format]}</Code>
            <div style={{ marginTop: 8 }}>
              <Pill onClick={() => void copy(profile.tags[format], tr("Tags copied.", "Balises copiées."))}>{tr("Copy the tags", "Copier les balises")}</Pill>
            </div>
          </Card>

          <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
            {profile.markets.map((m) => (
              <Card key={m.code} title={m.name}>
                <div style={{ display: "grid", gap: 6 }}>
                  <Row label={tr("Languages", "Langues")} value={m.languages.join(", ")} />
                  <Row label={tr("Currency", "Devise")} value={m.currency} />
                  <Row label={tr("Price", "Prix")} value={m.formats.price} />
                  <Row label={tr("Date", "Date")} value={m.formats.date} />
                  <Row label={tr("Phone", "Téléphone")} value={m.formats.phone} />
                </div>
                <p style={{ fontSize: 13, opacity: 0.85, margin: "10px 0 4px" }}>{m.tone}</p>
                <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 13, opacity: 0.85 }}>
                  {m.vocabulary.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                  {m.legal.map((l) => (
                    <li key={l} style={{ color: "#ffc83c" }}>{tr("To check: ", "À vérifier : ")}{l}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>

          <Card title={tr("Pages to create and checks by a person", "Pages à créer et vérifications par une personne")}>
            <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 14, display: "grid", gap: 4 }}>
              {profile.pagesToCreate.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <ul style={{ margin: "10px 0 0", paddingInlineStart: 18, fontSize: 13, opacity: 0.8, display: "grid", gap: 4 }}>
              {profile.humanChecks.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              <Pill onClick={() => void copy(md, tr("Profile copied.", "Profil copié."))}>{tr("Copy the whole profile", "Copier tout le profil")}</Pill>
              <Pill onClick={download}>{tr("Download (.md)", "Télécharger (.md)")}</Pill>
            </div>
            {notice && <p style={{ margin: "8px 0 0", fontSize: 13 }}>{notice}</p>}
          </Card>
        </>
      )}
    </div>
  );
}
