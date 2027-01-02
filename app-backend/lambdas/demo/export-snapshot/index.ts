// app-backend/lambdas/demo/export-snapshot/index.ts
//
// /try/ demosu için herkese açık JSON'u üretir ve frontend S3 bucket'ına
// yazar: s3://<frontend>/demo-data/latest.json → https://<site>/demo-data/latest.json
//
// - Günlük EU üretiminden sonra EventBridge ile çalışır (terraform: demo.tf).
// - Yalnızca mevcut CATEGORY# havuzlarını OKUR (Query, lens başına 1 çağrı).
//   Bedrock YOK, kullanıcı tablosuna erişim YOK.
// - Lens'lerin çoğu boş dönerse dosyayı EZMEZ: ziyaretçi son sağlam
//   snapshot'ı görmeye devam eder (stale fallback).

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { CATEGORY_IDS } from "../../../shared/categories";
import { Keys } from "../../../shared/types";
import type { Article, Podcast } from "../../../shared/types";
import { buildSnapshot, isPublishable, type PoolDay } from "./core";

const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const s3 = new S3Client({});

const ARTICLES_TABLE = process.env.ARTICLES_TABLE_NAME!;
const BUCKET = process.env.FRONTEND_BUCKET_NAME!;
const KEY = process.env.DEMO_SNAPSHOT_KEY ?? "demo-data/latest.json";
/** Lens başına kaç gün (= "Another selection" ile gezilebilecek örnek seti). */
const DAYS = Number(process.env.DEMO_DAYS ?? "5");

async function readPools(lensId: string): Promise<PoolDay[]> {
  const res = await dynamo.send(new QueryCommand({
    TableName: ARTICLES_TABLE,
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :d)",
    ExpressionAttributeValues: { ":pk": Keys.categoryPK(lensId), ":d": "DATE#" },
    ProjectionExpression: "SK, articles, podcasts, #s",
    ExpressionAttributeNames: { "#s": "status" },
    ScanIndexForward: false,
    // Birkaç gün eksik/"generating" olabilir — pay bırak.
    Limit: DAYS * 2 + 2,
  }));
  return (res.Items ?? [])
    .filter((it) => it.status !== "generating" && Array.isArray(it.articles))
    .map((it) => ({
      date: String(it.SK).slice("DATE#".length),
      articles: it.articles as Article[],
      podcasts: (Array.isArray(it.podcasts) ? it.podcasts : []) as Podcast[],
    }));
}

export async function handler(): Promise<{ published: boolean; lenses: number }> {
  const entries = await Promise.all(
    CATEGORY_IDS.map(async (id) => {
      try {
        return [id, await readPools(id)] as const;
      } catch (err) {
        console.warn(`Demo snapshot: pool read failed for ${id}:`, err);
        return [id, [] as PoolDay[]] as const;
      }
    }),
  );
  const snapshot = buildSnapshot(Object.fromEntries(entries), { days: DAYS, now: new Date() });
  const filled = Object.keys(snapshot.lenses).length;

  if (!isPublishable(snapshot, CATEGORY_IDS.length)) {
    console.warn(`Demo snapshot NOT published: only ${filled}/${CATEGORY_IDS.length} lenses have data; keeping previous file.`);
    return { published: false, lenses: filled };
  }

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: KEY,
    Body: JSON.stringify(snapshot),
    ContentType: "application/json; charset=utf-8",
    // CloudFront + tarayıcı 1 saat önbellekler; arka planda yenilenirken
    // eski kopya bir gün daha sunulabilir.
    CacheControl: "public, max-age=3600, stale-while-revalidate=86400",
  }));
  console.log(`Demo snapshot published: ${filled}/${CATEGORY_IDS.length} lenses → s3://${BUCKET}/${KEY}`);
  return { published: true, lenses: filled };
}
