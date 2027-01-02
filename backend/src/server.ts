import { Sentry } from "./instrument";
import express from "express";
import { authRouter } from "./auth/auth.routes";
import { nexusRouter } from "./nexus/nexus.routes";
import { nexusPublicRouter, NEXUS_PUBLIC_ORIGINS } from "./nexus/public.routes";
import { nexusProRouter } from "./nexus/pro.routes";
import cors from "cors";
import cookieParser from "cookie-parser";
import { HttpError, errorHandler } from "./utils/http";
import { ensureSchema } from "./db/pool";

const app = express();
const PORT = Number(process.env.PORT || 4000);

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://noxel360.com",
  "https://www.noxel360.com",
  "https://app.noxel360.com",
  "https://c14longpre-cyber-noxel360.vercel.app",
  "https://c14longpre-cyber-noxel360-v2.vercel.app",
];

app.set("trust proxy", 1);

// Service NEXUS commun (lecture seule, sans témoin) : monté AVANT le CORS
// général pour être lisible par tous les sites NOXEL, jamais avec les
// témoins de session (credentials: false).
// GET /api/nexus/v1/{resolve, countries/:iso2, holidays, holidays.ics, markets}
app.use(
  "/api/nexus/v1",
  cors({ origin: NEXUS_PUBLIC_ORIGINS, credentials: false, methods: ["GET"] }),
  nexusPublicRouter
);

// Diagnostic international NEXUS : appelable aussi depuis les autres sites
// NOXEL (ex. NOXEL SEO), sans témoin. Monté AVANT le CORS général.
// POST /api/nexus/bilingual-check ; GET ou POST /api/nexus/trust-check et /api/nexus/reputation-check
app.use(
  "/api/nexus",
  cors({ origin: [...new Set([...allowedOrigins, ...NEXUS_PUBLIC_ORIGINS])], credentials: false, methods: ["GET", "POST"] }),
  express.json({ limit: "20kb" }),
  nexusRouter
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      // 403 (refus prévu), pas 500 « Internal server error » journalisé comme une panne.
      callback(new HttpError(403, `CORS blocked: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

// Health checks
app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "noxel360-backend",
    status: "online",
    uptimeSec: Math.floor(process.uptime()),
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "noxel360-api",
    status: "online",
    uptimeSec: Math.floor(process.uptime()),
  });
});

// Auth — Google/Microsoft/Facebook/LinkedIn/TikTok/GitHub OAuth (redirect-based)
// GET  /api/auth/:provider/start
// GET  /api/auth/:provider/callback
// GET  /api/auth/session (also aliased as /api/auth/me)
// POST /api/auth/logout
// PATCH /api/auth/preferences (langue et région NOXEL NEXUS)
// POST /api/auth/resolve-existing-email
app.use("/api/auth", authRouter);

// NOXEL NEXUS pro (v3) : contenu régionalisé par IA, projets clients, historique
// avant/après et visibilité IA. Compte obligatoire (témoin de session), donc
// APRÈS le CORS général. Voir src/nexus/pro.routes.ts.
app.use("/api/nexus-pro", nexusProRouter);

// NOXEL SEO est un produit externe : l'ancien moteur SEO de NOXEL360 est
// retiré et tout /api/seo/* renvoie de façon permanente vers noxelseo.com.
const NOXEL_SEO_URL = "https://noxelseo.com";
app.use("/api/seo", (_req, res) => {
  res.redirect(301, NOXEL_SEO_URL);
});

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: "Not found",
    path: req.originalUrl,
  });
});

// Sentry note l'erreur (réglage sans renseignement personnel, src/instrument.ts) avant notre propre réponse.
Sentry.setupExpressErrorHandler(app);

app.use(errorHandler);

// Le schéma Postgres doit exister avant la première requête d'auth.
// En cas d'échec (base injoignable), on arrête : Railway redémarre le service.
ensureSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`NOXEL360 backend running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("[db] Impossible d'initialiser Postgres :", err);
    process.exit(1);
  });
