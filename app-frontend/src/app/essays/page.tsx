// src/app/essays/page.tsx
// Deneme yayınının ana sayfası (statik), görsel ağırlıklı dergi düzeni.
// Sıra: başlık → öne çıkan en yeni deneme (büyük görsel) → konular →
// son denemeler (kart ızgarası) → seriler → yıl/ay arşivi → kayıt kutusu.

/** Izgarada öne çıkanın ardından gösterilen deneme sayısı; tamamı arşivde. */
const LATEST_COUNT = 6;

import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import CategoryIcon from "@/components/CategoryIcon";
import ShareCard from "@/components/ShareCard";
import EssaysCta from "@/components/essays/EssaysCta";
import { Archive } from "@/components/essays/EssayRow";
import EssayCard from "@/components/essays/EssayCard";
import {
  ESSAYS,
  allSeries,
  archiveGroups,
  essayAuthor,
  formatDate,
  tagLabel,
  tagsWithCounts,
} from "@/lib/essays";
import styles from "./essays.module.css";

const DESCRIPTION =
  "Long-form writing on reading, attention, philosophy and the quiet habits of a curious life. Old ideas, turned toward the way we live now.";

export const metadata: Metadata = {
  title: "Essays — Cogletta",
  description: DESCRIPTION,
  alternates: {
    canonical: "/essays/",
    types: { "application/rss+xml": [{ url: "/essays/rss.xml", title: "Cogletta Essays" }] },
  },
  openGraph: {
    title: "Essays — Cogletta",
    description: DESCRIPTION,
    url: "/essays/",
    type: "website",
  },
};

function RssIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="3" cy="13" r="2" fill="currentColor" />
      <path d="M1 7a8 8 0 0 1 8 8" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d="M1 2a13 13 0 0 1 13 13" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}

export default function EssaysPage() {
  const [featured] = ESSAYS;
  const rest = ESSAYS.slice(1, 1 + LATEST_COUNT);
  const topics = tagsWithCounts();
  const series = allSeries();

  return (
    <>
      <Navbar />
      <main className={`${styles.page} ${styles.pageWide}`}>
        <header className={styles.masthead}>
          <p className={styles.eyebrow}>Cogletta Essays</p>
          <h1 className={styles.mastTitle}>Essays</h1>
          <p className={styles.mastIntro}>{DESCRIPTION}</p>
          <div className={styles.headMeta}>
            <span>
              {ESSAYS.length} {ESSAYS.length === 1 ? "essay" : "essays"}
            </span>
            <a className={styles.rss} href="/essays/rss.xml" title="Subscribe via RSS">
              <RssIcon />
              RSS
            </a>
          </div>
        </header>

        {featured && (
          <article className={styles.lead}>
            {featured.coverImage && (
              <figure className={styles.leadFigure}>
                <Link href={`/essays/${featured.slug}/`} tabIndex={-1} aria-hidden="true">
                  {/* Kapak kendi oranında, kırpılmadan gösterilir. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.leadImg} src={featured.coverImage} alt="" />
                </Link>
                {featured.coverCredit && <figcaption className={styles.credit}>{featured.coverCredit}</figcaption>}
              </figure>
            )}
            <div className={styles.leadBody}>
              <p className={styles.cardTag}>
                {featured.tags.map((t, i) => (
                  <span key={t}>
                    {i > 0 && <span aria-hidden="true"> · </span>}
                    <Link href={`/essays/tag/${t}/`}>{tagLabel(t)}</Link>
                  </span>
                ))}
                {featured.seriesSlug && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <Link href={`/essays/series/${featured.seriesSlug}/`}>
                      {featured.series}, Part {featured.seriesPart}
                    </Link>
                  </>
                )}
              </p>
              <h2 className={styles.leadTitle}>
                <Link href={`/essays/${featured.slug}/`}>{featured.title}</Link>
              </h2>
              <p className={styles.leadDesc}>{featured.description}</p>
              <p className={styles.cardByline}>
                by {essayAuthor(featured).name} · <time dateTime={featured.date}>{formatDate(featured.date)}</time> ·{" "}
                {featured.readingMinutes} min read
              </p>
            </div>
          </article>
        )}

        {topics.length > 0 && (
          <nav className={styles.topicBar} aria-label="Browse by topic">
            {topics.map((t) => (
              <Link key={t.id} href={`/essays/tag/${t.id}/`} className={styles.chip}>
                <CategoryIcon id={t.id} size={14} /> {t.label} <span className={styles.chipCount}>{t.count}</span>
              </Link>
            ))}
          </nav>
        )}

        {rest.length > 0 && (
          <section className={styles.section} aria-labelledby="latest-label">
            <p className={styles.label} id="latest-label">
              Latest essays
            </p>
            <div className={styles.cardGrid}>
              {rest.map((e) => (
                <EssayCard key={e.slug} essay={e} />
              ))}
            </div>
          </section>
        )}

        {series.length > 0 && (
          <section className={styles.section} aria-labelledby="series-label">
            <p className={styles.label} id="series-label">
              Series
            </p>
            <div style={{ display: "grid", gap: 16 }}>
              {series.map((s) => {
                const cover = s.parts.find((p) => p.coverImage)?.coverImage;
                return (
                  <div key={s.slug} className={`${styles.series} ${cover ? "" : styles.seriesNoCover}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {cover && <img className={styles.seriesCover} src={cover} alt="" />}
                    <div className={styles.seriesBody}>
                      <h3 className={styles.seriesTitle}>
                        <Link href={`/essays/series/${s.slug}/`}>{s.title}</Link>
                      </h3>
                      <ol className={styles.parts}>
                        {s.parts.map((p) => (
                          <li key={p.slug} className={styles.part}>
                            <span className={styles.partNo}>Part {p.seriesPart}</span>
                            <Link href={`/essays/${p.slug}/`} className={styles.partLink}>
                              {p.title}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className={styles.section} aria-labelledby="archive-label">
          <p className={styles.label} id="archive-label">
            Archive
          </p>
          <Archive groups={archiveGroups()} />
        </section>

        <EssaysCta />

        <div style={{ marginTop: 40 }}>
          <ShareCard compact />
        </div>
      </main>
    </>
  );
}
