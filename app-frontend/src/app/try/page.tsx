// app-frontend/src/app/try/page.tsx
//
// /try/ — kayıtsız etkileşimli demo (Hacker News / Reddit / Product Hunt için
// doğrudan link). Menüde ve footer'da YOK, sitemap'te YOK, noindex.
//
// Veri: günlük pipeline'ın ürettiği havuzlardan export-demo-snapshot Lambda'sının
// yazdığı /demo-data/latest.json (S3 + CloudFront). Ziyaretçi başına Lambda
// veya Bedrock çağrısı yok.

import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import TryDemo from "@/components/try/TryDemo";

export const metadata: Metadata = {
  title: "Try Cogletta — a sample morning",
  description:
    "Choose up to three lenses and explore real picks from recent Cogletta selections. No account needed.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function TryPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <Navbar />
      <TryDemo />
    </div>
  );
}
