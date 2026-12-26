"use client";

// Google Analytics 4 (G-7TPP49QK75) + cerez onay bandi.
//
// - Yalnizca canli alan adinda calisir (cogletta.com); dev/localhost trafigi
//   raporlara karismaz.
// - Consent Mode v2: varsayilan olarak tum depolama "denied". Ziyaretci
//   "Accept" demeden analitik cerezi yazilmaz; "Decline" diyenlerin sayfa
//   gorunumleri Google tarafinda cerezsiz, anonim modellenir.
// - Reklam sinyalleri kapali (Google signals, ad personalization).
// - Sayfa gecisleri GA4 "Enhanced measurement" (history events) ile otomatik.

import { useState, useSyncExternalStore } from "react";
import Script from "next/script";
import Link from "next/link";

const GA_ID = "G-7TPP49QK75";
const PROD_HOSTS = new Set(["cogletta.com", "www.cogletta.com"]);
const KEY = "cg_consent"; // "granted" | "denied"

type GtagWindow = Window & { gtag?: (...args: unknown[]) => void };

function readChoice(): string | null {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}
function saveChoice(v: string) {
  try { window.localStorage.setItem(KEY, v); } catch { /* storage kapali olabilir */ }
}

export default function Analytics() {
  // Sunucuda (statik build) false; tarayicida alan adina gore.
  const enabled = useSyncExternalStore(
    () => () => {},
    () => PROD_HOSTS.has(window.location.hostname),
    () => false,
  );
  const [showBanner, setShowBanner] = useState(
    () => typeof window !== "undefined" && readChoice() === null,
  );

  if (!enabled) return null;

  const choose = (v: "granted" | "denied") => {
    saveChoice(v);
    (window as GtagWindow).gtag?.("consent", "update", { analytics_storage: v });
    setShowBanner(false);
  };

  return (
    <>
      <Script id="ga-consent" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        var c = null; try { c = localStorage.getItem('${KEY}'); } catch (e) {}
        gtag('consent', 'default', {
          ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
          analytics_storage: c === 'granted' ? 'granted' : 'denied',
          wait_for_update: 500
        });
        gtag('set', 'ads_data_redaction', true);
        gtag('js', new Date());
        gtag('config', '${GA_ID}', { allow_google_signals: false, allow_ad_personalization_signals: false });
      `}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />

      {showBanner && (
        <div
          role="region"
          aria-label="Cookie consent"
          style={{
            position: "fixed", left: 16, right: 16, bottom: 16, zIndex: 400, maxWidth: 560, margin: "0 auto",
            background: "var(--white)", border: "1px solid var(--rule)", borderRadius: 14, padding: "16px 18px",
            boxShadow: "0 12px 40px rgba(30, 26, 22, 0.12)", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap",
          }}
        >
          <p style={{ flex: "1 1 260px", margin: 0, fontSize: "0.8125rem", lineHeight: 1.55, color: "var(--ink-soft)" }}>
            We use cookies for anonymous analytics to understand which pages are read and how people find us. No ads, no tracking across sites.{" "}
            <Link href="/legal/#privacy" style={{ color: "var(--accent)" }}>Privacy</Link>
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => choose("denied")}
              style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid var(--rule)", background: "none", fontSize: "0.8125rem", color: "var(--ink-soft)", cursor: "pointer" }}>
              Decline
            </button>
            <button type="button" onClick={() => choose("granted")}
              style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "var(--ink)", fontSize: "0.8125rem", fontWeight: 600, color: "var(--white)", cursor: "pointer" }}>
              Accept
            </button>
          </div>
        </div>
      )}
    </>
  );
}
