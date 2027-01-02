"use client";

// app-frontend/src/components/try/TryDemo.tsx
//
// /try/ etkileşimli demo. Tek veri kaynağı: /demo-data/latest.json
// (export-demo-snapshot Lambda'sı, günlük pipeline havuzlarından).
//
// Dürüstlük kuralları:
// - Sahte içerik yok. Her öğe pipeline'ın o lens için seçtiği gerçek kayıt.
// - Her öğenin kendi seçim tarihi gösterilir; farklı lens'lerin öğeleri aynı
//   günden olsa bile bu "gerçekten gönderilmiş bir sayı" olarak sunulmaz.
// - "Why it was selected" yalnızca pipeline'ın kaydettiği gerekçe varsa çıkar.
// - E-posta önizlemesi hiçbir şey göndermez.

import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Headphones } from "lucide-react";
import { CATEGORIES, type CategoryDefinition } from "@/lib/categories";
import CategoryIcon from "@/components/CategoryIcon";
import styles from "./try.module.css";

const DATA_URL = process.env.NEXT_PUBLIC_DEMO_DATA_URL || "/demo-data/latest.json";
const MAX_LENSES = 3;
const ARTICLE_COUNT = 3;
const PODCAST_COUNT = 2;
/** Prototipteki varsayılan: Technology, Science, Philosophy. */
const DEFAULT_LENSES = ["technology", "science_environment", "philosophy"];

interface DemoPick {
  kind: "article" | "podcast";
  title: string;
  source: string;
  url: string;
  selectedAt: string;
  length?: string;
  summary: string;
  whySelected?: string;
  focusAreas?: string[];
}
interface DemoLensDay {
  date: string;
  articles: DemoPick[];
  podcasts: DemoPick[];
}
interface DemoSnapshot {
  version: number;
  generatedAt: string;
  lenses: Record<string, DemoLensDay[]>;
}
interface ShownPick extends DemoPick {
  lensId: string;
  lensLabel: string;
}

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; data: DemoSnapshot };

function safeHref(url: string): string | undefined {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(+d)
    ? iso
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d);
}

/**
 * Seçilen lens'lere göre 3 makale + 2 podcast. Ürünün Reader politikasıyla
 * aynı dağılım: 3 lens → lens başına 1 makale; daha az lens varsa sırayla
 * doldurulur. Podcast'ler de sırayla lens'lerden alınır.
 */
function composeSample(data: DemoSnapshot, lensIds: string[], sampleIndex: number) {
  const lensDays = lensIds
    .map((id) => {
      const days = data.lenses[id] ?? [];
      return days.length ? { id, day: days[sampleIndex % days.length] } : null;
    })
    .filter((x): x is { id: string; day: DemoLensDay } => x !== null);

  const label = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;
  const take = (kind: "articles" | "podcasts", count: number): ShownPick[] => {
    const out: ShownPick[] = [];
    const cursor = new Map<string, number>();
    for (let round = 0; out.length < count && round < count; round++) {
      for (const { id, day } of lensDays) {
        if (out.length >= count) break;
        const i = cursor.get(id) ?? 0;
        const item = day[kind][i];
        if (!item) continue;
        cursor.set(id, i + 1);
        out.push({ ...item, lensId: id, lensLabel: label(id) });
      }
    }
    return out;
  };
  return { articles: take("articles", ARTICLE_COUNT), podcasts: take("podcasts", PODCAST_COUNT) };
}

function maxSamples(data: DemoSnapshot, lensIds: string[]): number {
  return Math.max(1, ...lensIds.map((id) => data.lenses[id]?.length ?? 0));
}

export default function TryDemo() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selected, setSelected] = useState<string[]>(DEFAULT_LENSES);
  const [sampleIndex, setSampleIndex] = useState(0);
  const [tab, setTab] = useState<"reading" | "email">("reading");

  useEffect(() => {
    let alive = true;
    fetch(DATA_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DemoSnapshot>;
      })
      .then((data) => {
        if (!alive) return;
        if (!data || typeof data !== "object" || !data.lenses) throw new Error("bad payload");
        // Varsayılan lens'lerden verisi olmayan varsa, verisi olanlarla değiştir.
        const available: string[] = CATEGORIES.map((c) => c.id as string).filter((id) => (data.lenses[id]?.length ?? 0) > 0);
        setSelected((prev) => {
          const keep = prev.filter((id) => available.includes(id));
          for (const id of available) if (keep.length < MAX_LENSES && !keep.includes(id)) keep.push(id);
          return keep;
        });
        setState({ status: "ready", data });
      })
      .catch(() => alive && setState({ status: "error" }));
    return () => {
      alive = false;
    };
  }, []);

  const data = state.status === "ready" ? state.data : null;
  const sample = useMemo(
    () => (data ? composeSample(data, selected, sampleIndex) : { articles: [], podcasts: [] }),
    [data, selected, sampleIndex],
  );
  const samples = data ? maxSamples(data, selected) : 1;
  const hasData = (id: string) => (data?.lenses[id]?.length ?? 0) > 0;

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < MAX_LENSES ? [...prev, id] : prev,
    );
    setSampleIndex(0);
  }
  function reset() {
    setSelected(DEFAULT_LENSES.filter(hasData));
    setSampleIndex(0);
    setTab("reading");
  }
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === "Home" ? "reading" : e.key === "End" ? "email" : tab === "reading" ? "email" : "reading";
    setTab(next);
    document.getElementById(`try-tab-${next}`)?.focus();
  }

  const items = [...sample.articles, ...sample.podcasts];

  return (
    <main className={styles.wrap}>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Try Cogletta</p>
          <h1 className={styles.h1}>What will you discover this morning?</h1>
          <p className={styles.lead}>
            Choose up to three lenses and explore real picks from recent Cogletta selections. A few thoughtful reads
            and listens, not an endless feed.
          </p>
        </div>
        <p className={styles.noAccount}>
          <span className={styles.dot} aria-hidden="true" />
          No account needed
        </p>
      </section>

      <div className={styles.grid}>
        <aside className={`${styles.panel} ${styles.selection}`} aria-labelledby="try-choose">
          <div className={styles.headingRow}>
            <h2 id="try-choose" className={styles.h2}>Choose your lenses</h2>
            <span className={styles.count} aria-live="polite">{selected.length} / {MAX_LENSES}</span>
          </div>
          <p className={styles.intro}>Select up to three.</p>
          <div className={styles.lensList}>
            {CATEGORIES.map((c) => {
              const on = selected.includes(c.id);
              const unavailable = data !== null && !hasData(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={styles.lens}
                  aria-pressed={on}
                  disabled={unavailable || (!on && selected.length >= MAX_LENSES)}
                  onClick={() => toggle(c.id)}
                  title={unavailable ? "No recent picks available for this lens" : c.description}
                >
                  <span className={styles.check} aria-hidden="true">{on ? "✓" : ""}</span>
                  <span className={styles.lensIcon} aria-hidden="true"><CategoryIcon id={c.id} size={15} /></span>
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.sideFooter}>
            <span className={styles.smallNote}>Change your lenses anytime.</span>
            <button type="button" className={styles.textButton} onClick={reset}>Reset</button>
          </div>
          <FocusAreas lenses={CATEGORIES.filter((c) => selected.includes(c.id))} />
        </aside>

        <section className={styles.reading} aria-labelledby="try-reading">
          <div className={styles.readingHeader}>
            <div>
              <h2 id="try-reading" className={styles.h2}>Your sample morning</h2>
              <p className={styles.sub}>Real picks from recent Cogletta selections. Each shows the day it was selected.</p>
            </div>
            <button
              type="button"
              className={styles.change}
              onClick={() => setSampleIndex((i) => (i + 1) % samples)}
              disabled={!data || selected.length === 0 || samples < 2}
              aria-label="Show another sample selection"
            >
              <span aria-hidden="true">↻</span> Another selection
            </button>
          </div>

          <div className={styles.controls}>
            <div className={styles.tabs} role="tablist" aria-label="Preview format">
              {(["reading", "email"] as const).map((t) => (
                <button
                  key={t}
                  id={`try-tab-${t}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  aria-controls={`try-panel-${t}`}
                  tabIndex={tab === t ? 0 : -1}
                  onClick={() => setTab(t)}
                  onKeyDown={onTabKey}
                >
                  {t === "reading" ? "Reading view" : "Email preview"}
                </button>
              ))}
            </div>
            {data && selected.length > 0 && (
              <span className={styles.info}>
                {sample.articles.length} {sample.articles.length === 1 ? "article" : "articles"}
                {sample.podcasts.length > 0 && ` · ${sample.podcasts.length} ${sample.podcasts.length === 1 ? "podcast" : "podcasts"}`}
                {samples > 1 && ` · sample ${(sampleIndex % samples) + 1} of ${samples}`}
              </span>
            )}
          </div>

          {state.status === "loading" && <StatePanel title="Loading recent picks…" />}
          {state.status === "error" && (
            <StatePanel
              title="We couldn’t load the sample right now."
              body="Please try again in a moment, or browse the lenses instead."
              link={{ href: "/lenses/", label: "Explore the lenses →" }}
            />
          )}
          {data && selected.length === 0 && (
            <StatePanel title="What are you curious about?" body="Select a lens to see real recent picks." />
          )}

          {data && selected.length > 0 && (
            <>
              <div id="try-panel-reading" role="tabpanel" aria-labelledby="try-tab-reading" hidden={tab !== "reading"}>
                <div className={styles.list}>
                  {items.map((p) => <PickCard key={`${p.kind}-${p.url}`} pick={p} />)}
                </div>
              </div>
              <div id="try-panel-email" role="tabpanel" aria-labelledby="try-tab-email" hidden={tab !== "email"}>
                <EmailPreview articles={sample.articles} podcasts={sample.podcasts} />
              </div>
            </>
          )}

          <p className={styles.sampleNote}>
            <span aria-hidden="true">ⓘ</span>
            These are real picks from recent days of Cogletta’s daily selection for each lens, linked to the original
            publishers. A sample may combine picks from different days. Cogletta Readers receive three articles and two
            podcasts every morning around their own lenses and focus areas.
          </p>

          <section className={styles.cta} aria-label="Start reading">
            <div>
              <h2 className={styles.h2}>Make curiosity a morning habit.</h2>
              <p>Three articles and two podcasts every morning, selected around your lenses. Try the full experience for 14 days — no credit card.</p>
            </div>
            <Link href="/register/" className={styles.primary}>Start reading <span aria-hidden="true">→</span></Link>
          </section>
        </section>
      </div>

      <footer className={styles.footer}>
        <span>© Cogletta · Editor-defined, AI-selected</span>
        <Link href="/lenses/">Explore all lenses</Link>
      </footer>
    </main>
  );
}

function FocusAreas({ lenses }: { lenses: CategoryDefinition[] }) {
  return (
    <details className={styles.focus}>
      <summary>Explore selected focus areas</summary>
      {lenses.length === 0 ? (
        <p>Select a lens to see its focus areas.</p>
      ) : (
        lenses.map((c) => (
          <div key={c.id}>
            <h3>{c.label}</h3>
            <ul>{c.subTopics.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        ))
      )}
    </details>
  );
}

function StatePanel({ title, body, link }: { title: string; body?: string; link?: { href: string; label: string } }) {
  return (
    <div className={`${styles.panel} ${styles.empty}`} role="status">
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {link && <p><Link href={link.href} className={styles.linkOut}>{link.label}</Link></p>}
    </div>
  );
}

function PickCard({ pick }: { pick: ShownPick }) {
  const href = safeHref(pick.url);
  const isPodcast = pick.kind === "podcast";
  return (
    <article className={`${styles.panel} ${styles.card}`}>
      <div className={styles.labelRow}>
        <span className={styles.tag}>
          {isPodcast ? <Headphones size={13} strokeWidth={1.8} aria-hidden="true" /> : <CategoryIcon id={pick.lensId} size={13} />}
          {isPodcast ? `Podcast · ${pick.lensLabel}` : pick.lensLabel}
        </span>
        <time className={styles.date} dateTime={pick.selectedAt}>Selected {formatDate(pick.selectedAt)}</time>
      </div>
      <h3 className={styles.title}>
        {href ? <a href={href} target="_blank" rel="noopener noreferrer">{pick.title}</a> : pick.title}
      </h3>
      <p className={styles.meta}>{pick.source}{pick.length ? ` · ${pick.length}` : ""}</p>
      {pick.summary && <p className={styles.desc}>{pick.summary}</p>}
      {pick.focusAreas && pick.focusAreas.length > 0 && (
        <p className={styles.chips}>{pick.focusAreas.map((f) => <span key={f} className={styles.chip}>{f}</span>)}</p>
      )}
      {pick.whySelected && (
        <div className={styles.why}>
          <strong>Why it was selected</strong>
          <span>{pick.whySelected}</span>
        </div>
      )}
      {href && (
        <div className={styles.bottom}>
          <a href={href} target="_blank" rel="noopener noreferrer" className={styles.linkOut}>
            {isPodcast ? `Listen at ${pick.source} ↗` : `Read at ${pick.source} ↗`}
          </a>
          <span className={styles.original}>Original source</span>
        </div>
      )}
    </article>
  );
}

function EmailPreview({ articles, podcasts }: { articles: ShownPick[]; podcasts: ShownPick[] }) {
  const reads = `${articles.length} thoughtful ${articles.length === 1 ? "read" : "reads"}`;
  const listens = podcasts.length ? ` and ${podcasts.length} ${podcasts.length === 1 ? "listen" : "listens"}` : "";
  return (
    <div className={`${styles.panel} ${styles.emailWrap}`}>
      <div className={styles.mailBar}>
        <div>From: <strong>Cogletta</strong></div>
        <div>Subject: <strong>Your Cogletta morning</strong></div>
        <div>Preview only · no email is sent</div>
      </div>
      <div className={styles.mailPaper}>
        <div className={styles.mailLogo}>Cogletta</div>
        <h3>Good morning.</h3>
        <p className={styles.mailIntro}>{reads}{listens}, selected for your morning.</p>
        {articles.map((p) => <MailItem key={p.url} pick={p} />)}
        {podcasts.length > 0 && <p className={styles.mailSection}>A listen for your walk or commute</p>}
        {podcasts.map((p) => <MailItem key={p.url} pick={p} />)}
        <p className={styles.mailEnd}>Guided by editorial standards, selected daily · Cogletta</p>
      </div>
    </div>
  );
}

function MailItem({ pick }: { pick: ShownPick }) {
  const href = safeHref(pick.url);
  return (
    <div className={styles.mailItem}>
      <p className={styles.tag}>{pick.lensLabel}</p>
      <h4>{pick.title}</h4>
      <p className={styles.meta}>{pick.source}{pick.length ? ` · ${pick.length}` : ""}</p>
      {pick.summary && <p className={styles.desc}>{pick.summary}</p>}
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {pick.kind === "podcast" ? "Listen to the episode ↗" : "Read the article ↗"}
        </a>
      )}
    </div>
  );
}
