// src/app/support/page.tsx
// Patron destek sayfası (statik). Destek butonları Kreosus kampanyasına gider;
// kendi ödeme entegrasyonumuz yok. Üyelik gerektirmez.

import type { Metadata } from "next";
import { HeartHandshake } from "lucide-react";
import Navbar from "@/components/Navbar";
import { KREOSUS_URL, SUPPORT_TIERS } from "@/lib/support";
import styles from "./support.module.css";

const DESCRIPTION =
  "We believe thoughtful reading should be a part of everyday life. Your support helps us keep Cogletta independent, accessible, and growing.";

export const metadata: Metadata = {
  title: "Support Cogletta",
  description: DESCRIPTION,
  alternates: { canonical: "/support/" },
  openGraph: { title: "Support Cogletta", description: DESCRIPTION, url: "/support/", type: "website" },
};

export default function SupportPage() {
  return (
    <>
      <Navbar />
      <main className={styles.page}>
        <section className={styles.panel} aria-labelledby="support-title">
          <HeartHandshake size={34} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
          <h1 id="support-title" className={styles.title}>
            Help us build a more curious world.
          </h1>
          <p className={styles.lede}>
            We believe thoughtful reading should be a part of everyday life. Your support helps us make that possible.
          </p>

          <div className={styles.tiers}>
            {SUPPORT_TIERS.map((t) => (
              <a key={t.name} href={KREOSUS_URL} target="_blank" rel="noopener noreferrer" className={styles.tier}>
                <span className={styles.tierName}>{t.name}</span>
                <span className={styles.tierPrice}>{t.price}</span>
                <span className={styles.tierPerk}>{t.perk}</span>
                <span className={styles.tierNote}>One-time support</span>
              </a>
            ))}
          </div>

          <a href={KREOSUS_URL} target="_blank" rel="noopener noreferrer" className={styles.custom}>
            Support with an amount of your choice
          </a>

          <a href={KREOSUS_URL} target="_blank" rel="noopener noreferrer" className={styles.cta}>
            Support Cogletta →
          </a>
          <p className={styles.small}>
            Secure payment through Kreosus. You don’t need a Cogletta account to become a patron.
          </p>
        </section>

        <section className={styles.why}>
          <h2 className={styles.whyTitle}>Why support Cogletta?</h2>
          <p>
            Cogletta is an independent, reader-supported project. Every morning it brings thoughtful articles and
            podcasts to its readers, and every week a new essay that anyone can read for free.
          </p>
          <p>
            Patron support funds what keeps that going: finding new readers, improving the daily selection, and
            writing more essays. If you believe thoughtful reading matters, you can help it reach more people.
          </p>
          <p className={styles.tagline}>Independent publishing. Meaningful reading. A shared purpose.</p>
        </section>
      </main>
    </>
  );
}
