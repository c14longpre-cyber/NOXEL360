/**
 * NOXEL NEXUS — petits éléments communs aux onglets (carte, titre, bouton).
 * Textes en français ou en anglais selon la langue de l'interface : les
 * outils NEXUS visent d'abord les PME du Québec, les autres langues voient
 * l'anglais.
 */
import type { CSSProperties, ReactNode } from "react";

export const tr = (en: string, fr: string) =>
  typeof document !== "undefined" && document.documentElement.lang === "fr" ? fr : en;

export const isFrench = () =>
  typeof document !== "undefined" && document.documentElement.lang === "fr";

export const GREEN = "#3ddc84";
export const VIOLET = "#A855F7";

export const cardStyle: CSSProperties = {
  borderRadius: 20,
  border: "1px solid rgba(255,255,255,0.1)",
  background: "rgba(255,255,255,0.03)",
  padding: 16,
};

export const inputStyle: CSSProperties = {
  padding: "10px 14px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.14)",
  background: "rgba(255,255,255,0.05)",
  color: "white",
  fontSize: 14,
  outline: "none",
};

export function Card({ title, children, style }: { title?: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return (
    <section style={{ ...cardStyle, ...style }}>
      {title && (
        <h2
          style={{
            fontSize: 12,
            opacity: 0.75,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            margin: "0 0 12px",
            fontWeight: 600,
          }}
        >
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function Pill({
  active,
  onClick,
  children,
  title,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      style={{
        padding: "8px 14px",
        borderRadius: 999,
        border: active ? `1px solid ${GREEN}` : "1px solid rgba(255,255,255,0.14)",
        background: active ? "rgba(61,220,132,0.14)" : "rgba(255,255,255,0.04)",
        color: "white",
        cursor: "pointer",
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      {children}
    </button>
  );
}

export function Row({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 12,
        padding: "8px 10px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        fontSize: 13,
      }}
    >
      <span style={{ opacity: 0.7 }}>{label}</span>
      <span style={{ fontWeight: 600, textAlign: "end" }}>{value}</span>
    </div>
  );
}
