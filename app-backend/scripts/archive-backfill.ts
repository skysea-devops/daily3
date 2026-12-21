/**
 * TEK SEFERLIK: son 30 gunun kategori havuzlarini kalici arsive yazar ve
 * Lens sayfalari icin ornek secki (Sample Picks) adaylarini cikarir.
 *
 * Calistirma: .github/workflows/archive-backfill.yml (workflow_dispatch).
 * Yalnizca EKLER; mevcut hicbir kaydi degistirmez/silmez (kosullu yazma).
 * Is bitince workflow ve bu script silinebilir.
 *
 * Env: ARTICLES_TABLE_NAME, DRY_RUN ("true" → yazma yok), OUT_DIR
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { writeFileSync, mkdirSync } from "fs";
import { CATEGORIES } from "../shared/categories";
import { Article, Podcast, Keys } from "../shared/types";
import { buildArchiveItems } from "../shared/archive";
import { canonicalizeUrl } from "../lambdas/articles/generate-articles";

const TABLE = process.env.ARTICLES_TABLE_NAME!;
const DRY_RUN = process.env.DRY_RUN === "true";
const OUT_DIR = process.env.OUT_DIR ?? "archive-backfill-out";
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const DAY = 86_400_000;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

interface Sample {
  date: string; title: string; source: string; url: string;
  readingTime: string; note: string; hook: string; qualityScore: number | null;
}

async function main() {
  if (!TABLE) throw new Error("ARTICLES_TABLE_NAME missing");
  const today = new Date();
  const from = isoDay(new Date(today.getTime() - 30 * DAY));
  const sampleFrom = from;                                        // 30 gun once
  const sampleTo = isoDay(new Date(today.getTime() - 14 * DAY));  // 14 gun once
  const samples: Record<string, Sample[]> = {};
  let written = 0, skipped = 0, failed = 0, pools = 0;

  for (const cat of CATEGORIES) {
    const res = await dynamo.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "PK = :pk AND SK BETWEEN :a AND :b",
      ExpressionAttributeValues: { ":pk": Keys.categoryPK(cat.id), ":a": `DATE#${from}`, ":b": `DATE#${isoDay(today)}` },
    }));
    const candidates: Sample[] = [];
    for (const item of res.Items ?? []) {
      const date = String(item.SK).slice(5);
      const articles = (item.articles ?? []) as Article[];
      const podcasts = (item.podcasts ?? (item.podcast ? [item.podcast] : [])) as Podcast[];
      if (!articles.length && !podcasts.length) continue;
      pools++;
      const selectedAt = item.generatedAt ? new Date(item.generatedAt) : new Date(`${date}T03:00:00Z`);
      const archive = buildArchiveItems(cat.id, articles, podcasts, selectedAt, canonicalizeUrl);
      if (!DRY_RUN) {
        const results = await Promise.allSettled(archive.map((Item) => dynamo.send(new PutCommand({
          TableName: TABLE, Item, ConditionExpression: "attribute_not_exists(PK)",
        }))));
        for (const r of results) {
          if (r.status === "fulfilled") written++;
          else if ((r.reason as { name?: string })?.name === "ConditionalCheckFailedException") skipped++;
          else { failed++; console.warn(r.reason); }
        }
      }
      if (date >= sampleFrom && date <= sampleTo) {
        for (const a of articles) {
          if (!a?.url) continue;
          candidates.push({
            date, title: a.title, source: a.source, url: a.url, readingTime: a.readingTime,
            note: a.summary ?? "", hook: a.reason ?? "",
            qualityScore: typeof a.qualityScore === "number" ? a.qualityScore : null,
          });
        }
      }
    }
    // En yuksek puan once; ayni kaynak ve ayni URL bir kez.
    candidates.sort((x, y) => (y.qualityScore ?? -1) - (x.qualityScore ?? -1));
    const seenSrc = new Set<string>(), seenUrl = new Set<string>();
    const picked: Sample[] = [];
    for (const c of candidates) {
      const u = canonicalizeUrl(c.url);
      if (seenSrc.has(c.source) || seenUrl.has(u)) continue;
      seenSrc.add(c.source); seenUrl.add(u);
      picked.push(c);
    }
    samples[cat.slug] = picked.slice(0, 8); // ilk 3 vitrin, kalan 5 yedek
    console.log(`${cat.slug}: pools=${(res.Items ?? []).length} sampleCandidates=${candidates.length}`);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(`${OUT_DIR}/lens-samples.json`, JSON.stringify(samples, null, 2));

  // GitHub job ozeti icin okunur liste
  let md = `# Archive backfill\n\n${DRY_RUN ? "**DRY RUN — nothing written.**\n\n" : ""}`;
  md += `Pools read: ${pools} · archive written: ${written} · already present: ${skipped} · failed: ${failed}\n\n`;
  md += `Sample window: ${sampleFrom} → ${sampleTo}. First 3 = showcase, rest = spares.\n\n`;
  for (const cat of CATEGORIES) {
    md += `## ${cat.label}\n\n`;
    const list = samples[cat.slug] ?? [];
    if (!list.length) md += "_No candidates in window._\n\n";
    list.forEach((s, i) => {
      md += `${i + 1}. ${i < 3 ? "" : "(spare) "}[${s.title}](${s.url}) — ${s.source} · ${s.readingTime} · ${s.date} · score ${s.qualityScore ?? "–"}\n`;
    });
    md += "\n";
  }
  writeFileSync(`${OUT_DIR}/summary.md`, md);
  console.log(`done pools=${pools} written=${written} skipped=${skipped} failed=${failed}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
