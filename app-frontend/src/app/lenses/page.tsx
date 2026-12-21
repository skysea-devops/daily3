// src/app/lenses/page.tsx — 9 Lens'in herkese acik dizini.

import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import CategoryIcon from "@/components/CategoryIcon";
import { CATEGORIES } from "@/lib/categories";
import { SITE_URL } from "@/lib/essays";
import styles from "./lenses.module.css";

const DESCRIPTION =
  "Nine editorial lenses for curious minds. Long-form articles, podcasts and original essays — editor-defined, AI-selected, every morning.";

export const metadata: Metadata = {
  title: "Lenses — Cogletta",
  description: DESCRIPTION,
  alternates: { canonical: "/lenses/" },
  openGraph: { title: "Cogletta Lenses", description: DESCRIPTION, url: "/lenses/", siteName: "Cogletta", type: "website" },
};

export default function LensesIndex() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cogletta Lenses",
    url: `${SITE_URL}/lenses/`,
    description: DESCRIPTION,
    hasPart: CATEGORIES.map((c) => ({ "@type": "CollectionPage", name: c.label, url: `${SITE_URL}/lenses/${c.slug}/` })),
  };
  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <Navbar />
      <main className={styles.page}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <p className={styles.eyebrow}>Cogletta Lenses</p>
        <h1 className={styles.h1}>Nine lenses to see the world more clearly.</h1>
        <p className={styles.lead}>
          Each lens has its own sources, focus areas and editorial standards. Every morning, articles and podcasts are
          selected within them. Editor-defined, AI-selected.
        </p>
        <div className={styles.grid}>
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/lenses/${c.slug}/`} className={styles.card}>
              <span style={{ color: "var(--accent)", lineHeight: 0 }}><CategoryIcon id={c.id} size={22} /></span>
              <h2 className={styles.cardTitle}>{c.label}</h2>
              <p className={styles.cardDesc}>{c.description}</p>
              <span className={styles.cardMore}>Explore this lens →</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
