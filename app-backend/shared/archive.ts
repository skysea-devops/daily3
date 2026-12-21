import { createHash } from "crypto";
import { Article, Podcast, ArchiveItem, Keys } from "./types";
import { getCategory, focusAreaSlug } from "./categories";

/**
 * Kalici arsiv kayitlarini uretir (ARCHIVE#<lens>). Hem gunluk havuz
 * (generate-category-picks) hem de tek seferlik geriye doldurma
 * (scripts/archive-backfill.ts) bu fonksiyonu kullanir; sema tek yerde.
 *
 * canonicalUrl: ayni linkin farkli yazimlarini tek kayda indirmek icin
 * cagiranin kanonik URL fonksiyonu.
 */
export function buildArchiveItems(
  category: string,
  articles: Article[],
  podcasts: Podcast[],
  selectedAt: Date,
  canonicalUrl: (u: string) => string,
): ArchiveItem[] {
  const lens = getCategory(category);
  if (!lens) return [];
  const day = selectedAt.toISOString().slice(0, 10);
  const minutes = (t: string | undefined): number | null => {
    const m = /(\d+)/.exec(t ?? "");
    return m ? Number(m[1]) : null;
  };
  const toItem = (kind: "article" | "podcast", x: Article | Podcast, i: number): ArchiveItem => {
    const hash = createHash("sha1").update(canonicalUrl(x.url)).digest("hex").slice(0, 12);
    const focus = (x.subTopics ?? []).filter(Boolean);
    return {
      PK: Keys.archivePK(category),
      SK: `ITEM#${day}#${kind}#${hash}`,
      content_type: kind === "article" ? "curated_article" : "curated_podcast",
      lens_id: category,
      lens_slug: lens.slug,
      focus_areas: focus,
      focus_area_slugs: focus.map((f) => focusAreaSlug(category, f)).filter((v): v is string => !!v),
      title: x.title,
      editorial_note: x.summary ?? "",
      hook: x.reason ?? "",
      source_name: x.source,
      source_url: x.url,
      reading_time_min: minutes(kind === "article" ? (x as Article).readingTime : (x as Podcast).duration),
      published_at: x.publishedAt ?? "",
      selected_at: selectedAt.toISOString(),
      quality_score: typeof x.qualityScore === "number" ? x.qualityScore : null,
      pool_rank: typeof x.poolRank === "number" ? x.poolRank : i,
      selection_method: "ai_selected_editor_rules",
    };
  };
  return [
    ...articles.filter((a) => a?.url).map((a, i) => toItem("article", a, i)),
    ...podcasts.filter((p) => p?.url).map((p, i) => toItem("podcast", p, i)),
  ];
}
