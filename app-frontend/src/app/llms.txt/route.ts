// /llms.txt — AI ajanlari icin site ozeti (https://llmstxt.org). Build'de
// ESSAYS ve CATEGORIES'ten uretilir; yeni deneme ve Lens'ler kendiliginden girer.

import { CATEGORIES } from "@/lib/categories";
import { ESSAYS, SITE_URL } from "@/lib/essays";

export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    "# Cogletta",
    "",
    "> Cogletta is an independent reading service and publication. Every morning it delivers long-form articles and podcasts selected within nine editorial lenses (editor-defined sources, taxonomy and standards; daily selection by AI), and it publishes original interdisciplinary essays.",
    "",
    "## Original Essays",
    `- [Essays Archive](${SITE_URL}/essays/): Original long-form essays by Cogletta, published weekly.`,
    ...ESSAYS.map((e) => `- [${e.title}](${SITE_URL}/essays/${e.slug}/): ${e.description}`),
    "",
    "## Editorial Lenses",
    `- [All lenses](${SITE_URL}/lenses/): Nine lenses, six focus areas each.`,
    ...CATEGORIES.map((c) => `- [${c.label}](${SITE_URL}/lenses/${c.slug}/): ${c.description} Focus areas: ${c.subTopics.join("; ")}.`),
    "",
    "## Feeds",
    `- [Essays RSS](${SITE_URL}/essays/rss.xml)`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
