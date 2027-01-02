// app-backend/lambdas/demo/export-snapshot/core.ts
//
// /try/ etkileşimli demosu için herkese açık anlık görüntü (snapshot).
//
// Kaynak: günlük pipeline'ın ZATEN ürettiği kategori havuzları
// (CATEGORY#<lens> / DATE#<gün>). Yeni Bedrock çağrısı YOK, kullanıcı başına
// üretim YOK. Bu dosya saf fonksiyonlardan oluşur (DynamoDB/S3 yok) — birim
// testleri tests/unit/demo-snapshot.test.ts.
//
// Gizlilik: havuz kayıtları kullanıcı verisi İÇERMEZ (kategori başına ortak
// seçim). Yine de yalnızca beyaz listedeki editoryal alanlar kopyalanır;
// activeSubTopics (hangi alt başlıkların aktif kullanıcısı olduğu) gibi
// iç sinyaller dışarı çıkmaz.

import type { Article, Podcast } from "../../../shared/types";

/** Bir havuz günü: DynamoDB'den okunan CATEGORY#/DATE# kaydının ilgili kısmı. */
export interface PoolDay {
  date: string; // YYYY-MM-DD (SK'den)
  articles: Article[];
  podcasts: Podcast[];
}

export interface DemoPick {
  kind: "article" | "podcast";
  title: string;
  source: string;
  url: string;
  /** Pipeline'ın bu gün için seçtiği tarih (YYYY-MM-DD) — gerçek. */
  selectedAt: string;
  /** "9 min read" / "42 min" — pipeline'daki değer, uydurulmaz. */
  length?: string;
  summary: string;
  /** Pipeline'ın kaydettiği gerçek seçim gerekçesi (varsa). */
  whySelected?: string;
  /** Pipeline'ın etiketlediği Focus Area adları (varsa). */
  focusAreas?: string[];
}

/** Bir lens'in tek bir havuz gününden örnekleri. */
export interface DemoLensDay {
  date: string;
  articles: DemoPick[]; // en fazla 3
  podcasts: DemoPick[]; // en fazla 2
}

export interface DemoSnapshot {
  version: 1;
  generatedAt: string;
  /** lensId → yeniden eskiye günler (en fazla `days`). */
  lenses: Record<string, DemoLensDay[]>;
}

export const MAX_ARTICLES_PER_DAY = 3;
export const MAX_PODCASTS_PER_DAY = 2;
export const MAX_TEXT = 600;

export function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function clean(value: unknown, max = MAX_TEXT): string {
  if (typeof value !== "string") return "";
  const s = value.replace(/\s+/g, " ").trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s;
}

function toPick(kind: "article" | "podcast", item: Article | Podcast, date: string): DemoPick | null {
  const title = clean(item.title, 240);
  const source = clean(item.source, 120);
  if (!title || !source || !isSafeHttpUrl(item.url)) return null;
  const length = clean(kind === "article" ? (item as Article).readingTime : (item as Podcast).duration, 40);
  const why = clean(item.reason);
  const focus = Array.isArray(item.subTopics)
    ? item.subTopics.map((s) => clean(s, 80)).filter(Boolean).slice(0, 3)
    : [];
  return {
    kind,
    title,
    source,
    url: item.url,
    selectedAt: date,
    ...(length ? { length } : {}),
    summary: clean(item.summary),
    ...(why ? { whySelected: why } : {}),
    ...(focus.length ? { focusAreas: focus } : {}),
  };
}

const byRank = <T extends { poolRank?: number }>(a: T, b: T) =>
  (a.poolRank ?? Number.MAX_SAFE_INTEGER) - (b.poolRank ?? Number.MAX_SAFE_INTEGER);

/**
 * Bir lens'in havuz günlerinden demo günleri üretir. Günler yeniden eskiye;
 * aynı URL farklı günlerde tekrar ederse yalnızca ilk (en yeni) görünür —
 * "Another selection" her seferinde gerçekten farklı yazılar göstersin.
 */
export function buildLensDays(pools: PoolDay[], days: number): DemoLensDay[] {
  const seen = new Set<string>();
  const out: DemoLensDay[] = [];
  const sorted = [...pools].sort((a, b) => b.date.localeCompare(a.date));
  for (const pool of sorted) {
    if (out.length >= days) break;
    const pick = (kind: "article" | "podcast", items: (Article | Podcast)[] | undefined, max: number) => {
      const res: DemoPick[] = [];
      for (const item of [...(items ?? [])].sort(byRank)) {
        if (res.length >= max) break;
        const p = toPick(kind, item, pool.date);
        if (!p || seen.has(p.url)) continue;
        seen.add(p.url);
        res.push(p);
      }
      return res;
    };
    const articles = pick("article", pool.articles, MAX_ARTICLES_PER_DAY);
    const podcasts = pick("podcast", pool.podcasts, MAX_PODCASTS_PER_DAY);
    if (articles.length === 0) continue; // makalesiz gün demo için anlamsız
    out.push({ date: pool.date, articles, podcasts });
  }
  return out;
}

export function buildSnapshot(
  poolsByLens: Record<string, PoolDay[]>,
  opts: { days: number; now: Date },
): DemoSnapshot {
  const lenses: Record<string, DemoLensDay[]> = {};
  for (const [lensId, pools] of Object.entries(poolsByLens)) {
    const d = buildLensDays(pools, opts.days);
    if (d.length) lenses[lensId] = d;
  }
  return { version: 1, generatedAt: opts.now.toISOString(), lenses };
}

/**
 * Yayınlanmaya değer mi? Lens'lerin çoğu boşsa (ör. pipeline o gün çöktü)
 * mevcut S3 dosyası korunur — ziyaretçi son sağlam snapshot'ı görür.
 */
export function isPublishable(snapshot: DemoSnapshot, lensCount: number, minRatio = 0.6): boolean {
  const filled = Object.keys(snapshot.lenses).length;
  return lensCount > 0 && filled / lensCount >= minRatio;
}
