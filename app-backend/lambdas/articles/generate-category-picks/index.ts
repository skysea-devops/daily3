import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { createHash } from "crypto";
import { Article, Podcast, CategoryDailyPicks, Keys, ArchiveItem } from "../../../shared/types";
import { getCategory, focusAreaSlug } from "../../../shared/categories";
import { RSS_SOURCES, canonicalizeUrl, pickArticlePool, pickPodcastPool } from "../generate-articles";
import type { RecentHistory } from "../generate-articles";

// ─── Yakalanamayan promise reddi koruması ─────────────────────────────────────
//
// Node 20'de yakalanamayan bir promise reddi SÜRECİ ÖLDÜRÜR. Lambda bunu
// "Runtime.NodeJsExit" olarak raporlar ve o çalıştırmanın tüm işi kaybolur —
// üretimin 30. saniyesinde çöken bir invocation, o kullanıcı ya da kategori
// için hiçbir şey yazamaz.
//
// Asıl sebep (tüketilmeyen fetch gövdesi) fetchRSSFeed ve resolveFinalUrl
// içinde kapatıldı. Bu kayıt ikinci savunma katmanı: benzer bir kaçak
// ileride başka bir yerde oluşursa çalıştırmayı öldürmesin, ama SESSİZ de
// kalmasın — belirgin bir işaretle loglanır ki CloudWatch'ta aranabilsin.
process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED_REJECTION — invocation continues, investigate:", reason);
});



const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ARTICLES_TABLE = process.env.ARTICLES_TABLE_NAME!;
const STALE_MS = 5 * 60 * 1000;
const POLL_INTERVAL_MS = 5 * 1000;
const POLL_MAX_MS = 100 * 1000;
const PLACEHOLDER_TTL = 6 * 60 * 60;
// Arsiv yalnizca prod'da acik (Terraform: ARCHIVE_ENABLED). Dev'de yazilmaz.
const ARCHIVE_ENABLED = process.env.ARCHIVE_ENABLED === "true";

interface EnsureEvent { category: string; activeSubTopics?: string[]; }
interface EnsureResult { status: "ready" | "failed"; category: string; generated: boolean; }

async function acquireLock(pk: string, sk: string): Promise<boolean> {
  try {
    await dynamo.send(new PutCommand({
      TableName: ARTICLES_TABLE,
      Item: { PK: pk, SK: sk, status: "generating", generatingAt: Date.now(), ttl: Math.floor(Date.now() / 1000) + PLACEHOLDER_TTL },
      ConditionExpression: "attribute_not_exists(PK)",
    }));
    return true;
  } catch (err: any) {
    if (err?.name === "ConditionalCheckFailedException") return false;
    throw err;
  }
}

async function takeoverStaleLock(pk: string, sk: string, previousGeneratingAt: number): Promise<boolean> {
  try {
    await dynamo.send(new UpdateCommand({
      TableName: ARTICLES_TABLE,
      Key: { PK: pk, SK: sk },
      UpdateExpression: "SET generatingAt = :now",
      ConditionExpression: "#s = :generating AND generatingAt = :prev",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":now": Date.now(), ":generating": "generating", ":prev": previousGeneratingAt },
    }));
    return true;
  } catch (err: any) {
    if (err?.name === "ConditionalCheckFailedException") return false;
    throw err;
  }
}

async function fetchCategoryHistory(category: string): Promise<RecentHistory> {
  const seenUrls = new Set<string>();
  const seenSources = new Map<string, number>();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  try {
    const result = await dynamo.send(new QueryCommand({
      TableName: ARTICLES_TABLE,
      KeyConditionExpression: "PK = :pk AND SK >= :skStart",
      ExpressionAttributeValues: { ":pk": Keys.categoryPK(category), ":skStart": `DATE#${sevenDaysAgo.toISOString().slice(0, 10)}` },
      ProjectionExpression: "articles, podcasts",
    }));
    for (const item of result.Items ?? []) {
      for (const a of (item.articles ?? []) as Article[]) {
        if (a.url) seenUrls.add(canonicalizeUrl(a.url));
        if (a.source) seenSources.set(a.source, (seenSources.get(a.source) ?? 0) + 1);
      }
      for (const p of (item.podcasts ?? []) as Podcast[]) {
        if (p.url) seenUrls.add(canonicalizeUrl(p.url));
        if (p.source) seenSources.set(p.source, (seenSources.get(p.source) ?? 0) + 1);
      }
    }
  } catch (err) {
    console.warn(`Failed to fetch category history for ${category}:`, err);
  }
  return { seenUrls, seenSources };
}

function minutesFrom(text: string | undefined): number | null {
  const m = /(\d+)/.exec(text ?? "");
  return m ? Number(m[1]) : null;
}

/**
 * Havuza giren icerikleri kalici arsive yazar (TTL yok). Ayni URL ayni gun
 * birden fazla bolge havuzunda cikabilir; kosullu yazma ilk kaydi korur.
 * Arsiv hatasi havuzu ASLA bozmaz: yalnizca loglanir.
 */
async function archivePool(category: string, articles: Article[], podcasts: Podcast[], selectedAt: Date): Promise<void> {
  const lens = getCategory(category);
  if (!lens) return;
  const day = selectedAt.toISOString().slice(0, 10);
  const toItem = (kind: "article" | "podcast", x: Article | Podcast, i: number): ArchiveItem => {
    const url = canonicalizeUrl(x.url);
    const hash = createHash("sha1").update(url).digest("hex").slice(0, 12);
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
      reading_time_min: minutesFrom(kind === "article" ? (x as Article).readingTime : (x as Podcast).duration),
      published_at: x.publishedAt ?? "",
      selected_at: selectedAt.toISOString(),
      quality_score: typeof x.qualityScore === "number" ? x.qualityScore : null,
      pool_rank: typeof x.poolRank === "number" ? x.poolRank : i,
      selection_method: "ai_selected_editor_rules",
    };
  };
  const items = [
    ...articles.filter((a) => a.url).map((a, i) => toItem("article", a, i)),
    ...podcasts.filter((p) => p.url).map((p, i) => toItem("podcast", p, i)),
  ];
  const results = await Promise.allSettled(items.map((Item) => dynamo.send(new PutCommand({
    TableName: ARTICLES_TABLE,
    Item,
    ConditionExpression: "attribute_not_exists(PK)",
  }))));
  const failed = results.filter((r) => r.status === "rejected" && (r.reason as { name?: string })?.name !== "ConditionalCheckFailedException");
  console.log(`Archive category=${category} items=${items.length} failed=${failed.length}`);
}

async function generatePicks(category: string, activeSubTopics: string[], pk: string, sk: string): Promise<void> {
  const history = await fetchCategoryHistory(category);
  const [articlePool, podcastPool] = await Promise.all([
    pickArticlePool(category, history, { activeSubTopics, minSize: 10, maxSize: 20 }),
    pickPodcastPool(category, history, { activeSubTopics }),
  ]);
  const now = new Date();
  const unrepresented = [...new Set([...articlePool.unrepresentedSubTopics, ...podcastPool.unrepresentedSubTopics])];
  const item: CategoryDailyPicks = {
    PK: pk,
    SK: sk,
    articles: articlePool.articles,
    podcast: podcastPool.podcasts[0] ?? null,
    podcasts: podcastPool.podcasts,
    generatedAt: now.toISOString(),
    ttl: Keys.ttl30Days(),
    activeSubTopics,
    unrepresentedSubTopics: unrepresented,
    poolVersion: 2,
  };
  await dynamo.send(new PutCommand({ TableName: ARTICLES_TABLE, Item: item }));
  if (ARCHIVE_ENABLED) {
    try {
      await archivePool(category, item.articles, item.podcasts ?? [], now);
    } catch (err) {
      console.warn(`Archive write failed for ${category}:`, err);
    }
  }
  console.log(`Category pool written category=${category} articles=${item.articles.length} podcasts=${item.podcasts.length} activeSubTopics=${activeSubTopics.length}`);
}

async function waitForPick(pk: string, sk: string, category: string): Promise<EnsureResult> {
  const deadline = Date.now() + POLL_MAX_MS;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
    const res = await dynamo.send(new GetCommand({ TableName: ARTICLES_TABLE, Key: { PK: pk, SK: sk } }));
    const item = res.Item as CategoryDailyPicks | undefined;
    if (item?.articles?.length) return { status: "ready", category, generated: false };
  }
  return { status: "failed", category, generated: false };
}

export const handler = async (event: EnsureEvent): Promise<EnsureResult> => {
  const category = event.category;
  const activeSubTopics = [...new Set((event.activeSubTopics ?? []).map(s => s.trim()).filter(Boolean))];
  if (!category || !RSS_SOURCES[category]) return { status: "failed", category: category ?? "", generated: false };
  const pk = Keys.categoryPK(category);
  const sk = Keys.dateSK(new Date());
  const existing = await dynamo.send(new GetCommand({ TableName: ARTICLES_TABLE, Key: { PK: pk, SK: sk } }));
  const item = existing.Item as CategoryDailyPicks | undefined;
  if (item?.articles?.length) return { status: "ready", category, generated: false };

  let holdLock = false;
  if (!item) holdLock = await acquireLock(pk, sk);
  else if (item.status === "generating") {
    const generatingAt = typeof item.generatingAt === "number" ? item.generatingAt : 0;
    if (Date.now() - generatingAt > STALE_MS) holdLock = await takeoverStaleLock(pk, sk, generatingAt);
  }
  if (!holdLock) return waitForPick(pk, sk, category);
  try {
    await generatePicks(category, activeSubTopics, pk, sk);
    return { status: "ready", category, generated: true };
  } catch (err) {
    console.error(`Category pool generation failed category=${category}:`, err);
    return { status: "failed", category, generated: false };
  }
};
