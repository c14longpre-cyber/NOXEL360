import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ConsentedAnalytics } from "./components/consent/ConsentedAnalytics";
import { AuthProvider } from "./auth/AuthStore";
import { LanguageProvider } from "./language/LanguageStore";
import { RegionProvider } from "./region/RegionStore";
import AccountPreferencesSync from "./account/AccountPreferencesSync";
import "./index.css";
import "./styles/noxel-standard.css";
import "./noxel-shell.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
              <AuthProvider>
                      <LanguageProvider>
              <RegionProvider>
                <App />
                <AccountPreferencesSync />
                <ConsentedAnalytics />
              </RegionProvider>
            </LanguageProvider>
        </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

