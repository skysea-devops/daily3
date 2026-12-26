// src/app/lenses/[slug]/page.tsx
//
// Herkese acik Lens sayfasi (GEO/SEO kapisi). "Tadimlik vitrin":
//  - Lens tanimi ve 6 Focus Area (gorunur; filtreleme Pro kilidi acar)
//  - Sample Picks: 3-4 editor onayli, 14-30 gun gecikmeli secim
//    (o sabahin seckisi yalnizca abonelere gider)
//  - O Lens'in Cogletta denemeleri (tamamen acik)
// Statik export: build'de 9 sayfa uretilir.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import FocusAreaLock from "@/components/lenses/FocusAreaLock";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";
import { ESSAYS, SITE_URL, formatDate } from "@/lib/essays";
import { lensSamples } from "@/lib/lens-samples";
import styles from "../lenses.module.css";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lens = getCategoryBySlug(slug);
  if (!lens) return {};
  const description = `${lens.description} Long-form articles, podcasts and original essays — editor-defined, AI-selected, every morning.`;
  return {
    title: `${lens.label} — Cogletta Lens`,
    description,
    alternates: { canonical: `/lenses/${lens.slug}/` },
    openGraph: { title: `${lens.label} — Cogletta Lens`, description, url: `/lenses/${lens.slug}/`, siteName: "Cogletta", type: "website" },
    twitter: { card: "summary", title: `${lens.label} — Cogletta Lens`, description },
  };
}

export default async function LensPage({ params }: Props) {
  const { slug } = await params;
  const lens = getCategoryBySlug(slug);
  if (!lens) notFound();

  const index = CATEGORIES.findIndex((c) => c.id === lens.id) + 1;
  const samples = lensSamples(lens.slug);
  const essays = ESSAYS.filter((e) => e.tags.includes(lens.id)).slice(0, 4);
  const others = CATEGORIES.filter((c) => c.id !== lens.id);
  const url = `${SITE_URL}/lenses/${lens.slug}/`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Cogletta", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Lenses", item: `${SITE_URL}/lenses/` },
          { "@type": "ListItem", position: 3, name: lens.label, item: url },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${url}#webpage`,
        url,
        name: `${lens.label} — Cogletta Lens`,
        description: lens.description,
        inLanguage: "en",
        publisher: { "@type": "Organization", name: "Cogletta", url: SITE_URL },
        about: lens.subTopics.map((name) => ({ "@type": "Thing", name })),
        mainEntity: {
          "@type": "ItemList",
          name: `Sample picks in ${lens.label}`,
          itemListElement: [
            ...samples.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: { "@type": "Article", headline: s.title, url: s.url, publisher: { "@type": "Organization", name: s.source } },
            })),
            ...essays.map((e, i) => ({
              "@type": "ListItem",
              position: samples.length + i + 1,
              item: { "@type": "Article", headline: e.title, url: `${SITE_URL}/essays/${e.slug}/`, datePublished: e.date, publisher: { "@type": "Organization", name: "Cogletta" } },
            })),
          ],
        },
      },
    ],
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <Navbar />
      <main className={styles.page}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span>/</span>
          <Link href="/lenses/">Lenses</Link><span>/</span>
          <span aria-current="page">{lens.label}</span>
        </nav>

        <section className={styles.hero} aria-labelledby="lens-title">
          <p className={styles.eyebrow}>Cogletta Lens · {String(index).padStart(2, "0")} of {String(CATEGORIES.length).padStart(2, "0")}</p>
          <h1 id="lens-title" className={styles.h1}>{lens.label}</h1>
          <p className={styles.lead}>{lens.description}</p>
          <p className={styles.label}>Focus areas</p>
          <FocusAreaLock lensLabel={lens.label} focusAreas={lens.subTopics} />
          <div className={styles.metaBar}>
            <span>Editor-defined, AI-selected · new picks every morning</span>
            <a href="#follow-lens">Follow this lens ↓</a>
          </div>
        </section>

        {samples.length > 0 && (
          <section className={styles.section} aria-labelledby="samples-heading">
            <div className={styles.sectionHead}>
              <h2 id="samples-heading" className={styles.h2}>Sample picks</h2>
              <span className={styles.sub}>From past morning editions</span>
            </div>
            <div className={styles.list}>
              {samples.map((s) => (
                <article key={s.url} className={styles.item}>
                  <p className={styles.itemTop}>Article · <time dateTime={s.selectedOn}>{formatDate(s.selectedOn)}</time></p>
                  <h3 className={styles.itemTitle}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                  </h3>
                  <p className={styles.itemSource}>{s.source} · {s.readingMinutes} min read</p>
                  {s.note && <p className={styles.itemNote}>{s.note}</p>}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className={styles.itemLink}>Read at {s.source} →</a>
                </article>
              ))}
              <p className={styles.todayNote}>
                Today&rsquo;s picks went to subscribers this morning. <Link href="/register/">Get them tomorrow →</Link>
              </p>
            </div>
          </section>
        )}

        {essays.length > 0 && (
          <section className={styles.section} aria-labelledby="essays-heading">
            <div className={styles.sectionHead}>
              <h2 id="essays-heading" className={styles.h2}>Cogletta Essays</h2>
              <span className={styles.sub}>Original long-form writing</span>
            </div>
            <div className={styles.essays}>
              {essays.map((e) => (
                <Link key={e.slug} href={`/essays/${e.slug}/`} className={styles.essay}>
                  <h3 className={styles.essayTitle}>{e.title}</h3>
                  <p className={styles.essayDesc}>{e.description}</p>
                  <span className={styles.essayMeta}><time dateTime={e.date}>{formatDate(e.date)}</time> · {e.readingMinutes} min read</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className={styles.ctaCard} id="follow-lens" aria-labelledby="cta-heading">
          <p className={styles.eyebrow}>A finite morning read</p>
          <h2 id="cta-heading">Choose this lens. Get it every morning.</h2>
          <p>
            Start free with one thoughtful article and one podcast each morning. As a Cogletta Reader, choose three lenses,
            fine-tune your focus areas and get three articles and two podcasts a day. No endless feed, no breaking-news noise.
          </p>
          <Link href="/register/" className={styles.cta}>Start reading for free →</Link>
          <p className={styles.ctaFoot}>Includes 14 days of the full Cogletta experience · No credit card</p>
        </section>

        <nav className={styles.others} aria-label="Other lenses">
          <p className={styles.label}>Explore other lenses</p>
          <ul className={styles.othersList}>
            {others.map((c) => (
              <li key={c.id}><Link href={`/lenses/${c.slug}/`}>{c.label}</Link></li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
