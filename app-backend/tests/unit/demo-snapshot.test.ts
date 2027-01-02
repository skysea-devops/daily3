// app-backend/tests/unit/demo-snapshot.test.ts
//
// /try/ demo snapshot'ı — saf fonksiyon testleri (node:test).

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Article, Podcast } from "../../shared/types";
import { buildLensDays, buildSnapshot, isPublishable, isSafeHttpUrl, type PoolDay } from "../../lambdas/demo/export-snapshot/core";

const art = (n: number, extra: Partial<Article> = {}): Article => ({
  category: "technology",
  title: `Article ${n}`,
  summary: `Summary ${n}`,
  reason: `Reason ${n}`,
  url: `https://example.com/a${n}`,
  source: "Example",
  readingTime: "7 min read",
  publishedAt: "2026-12-01",
  poolRank: n,
  ...extra,
});
const pod = (n: number, extra: Partial<Podcast> = {}): Podcast => ({
  category: "technology",
  title: `Podcast ${n}`,
  summary: `Pod summary ${n}`,
  reason: `Pod reason ${n}`,
  url: `https://example.com/p${n}`,
  source: "Pod Source",
  duration: "42 min",
  publishedAt: "2026-12-01",
  poolRank: n,
  ...extra,
});

test("takes top 3 articles and 2 podcasts by poolRank, keeps real dates", () => {
  const pools: PoolDay[] = [{ date: "2026-12-30", articles: [art(5), art(1), art(3), art(2)], podcasts: [pod(3), pod(1), pod(2)] }];
  const [day] = buildLensDays(pools, 5);
  assert.equal(day.date, "2026-12-30");
  assert.deepEqual(day.articles.map((a) => a.title), ["Article 1", "Article 2", "Article 3"]);
  assert.deepEqual(day.podcasts.map((p) => p.title), ["Podcast 1", "Podcast 2"]);
  assert.equal(day.articles[0].selectedAt, "2026-12-30");
  assert.equal(day.articles[0].whySelected, "Reason 1");
  assert.equal(day.articles[0].length, "7 min read");
});

test("days are newest first, limited, and a URL never repeats across days", () => {
  const pools: PoolDay[] = [
    { date: "2026-12-28", articles: [art(1), art(9)], podcasts: [] },
    { date: "2026-12-30", articles: [art(1), art(2)], podcasts: [] },
    { date: "2026-12-29", articles: [art(3)], podcasts: [] },
  ];
  const days = buildLensDays(pools, 2);
  assert.deepEqual(days.map((d) => d.date), ["2026-12-30", "2026-12-29"]);
  const all = buildLensDays(pools, 5);
  assert.deepEqual(all[2].articles.map((a) => a.url), ["https://example.com/a9"]);
});

test("drops unsafe URLs and whitelists fields (no internal pool signals)", () => {
  const pools: PoolDay[] = [{
    date: "2026-12-30",
    articles: [
      art(1, { url: "javascript:alert(1)" }),
      { ...art(2), subTopics: ["Artificial Intelligence"], imageQuery: "internal", qualityScore: 91 } as Article,
    ],
    podcasts: [],
  }];
  const [day] = buildLensDays(pools, 5);
  assert.equal(day.articles.length, 1);
  const pick = day.articles[0] as unknown as Record<string, unknown>;
  assert.deepEqual(pick.focusAreas, ["Artificial Intelligence"]);
  for (const k of ["imageQuery", "qualityScore", "poolRank", "category", "publishedAt"]) {
    assert.equal(k in pick, false, `${k} must not be exported`);
  }
});

test("skips days without articles; snapshot publishable only with most lenses", () => {
  const snap = buildSnapshot(
    { technology: [{ date: "2026-12-30", articles: [art(1)], podcasts: [] }], history: [{ date: "2026-12-30", articles: [], podcasts: [pod(1)] }] },
    { days: 5, now: new Date("2026-12-31T04:00:00Z") },
  );
  assert.deepEqual(Object.keys(snap.lenses), ["technology"]);
  assert.equal(isPublishable(snap, 9), false);
  assert.equal(isPublishable(snap, 1), true);
});

test("isSafeHttpUrl", () => {
  assert.equal(isSafeHttpUrl("https://a.com/x"), true);
  assert.equal(isSafeHttpUrl("http://a.com"), true);
  assert.equal(isSafeHttpUrl("ftp://a.com"), false);
  assert.equal(isSafeHttpUrl("data:text/html,x"), false);
  assert.equal(isSafeHttpUrl(42), false);
});
