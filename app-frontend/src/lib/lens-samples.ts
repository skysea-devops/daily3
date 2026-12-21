// Lens sayfalarindaki "Sample Picks" vitrini. Editor onayli, 14-30 gun
// gecikmeli secimlerden olusur; o sabahin seckisi yalnizca abonelere gider.
// Kaynak: content/lens-samples.json (ileride deploy adiminda arsivden uretilir).
import data from "../../content/lens-samples.json";

export interface LensSample {
  title: string;
  source: string;
  url: string;
  readingMinutes: number;
  selectedOn: string;
  note: string;
}

const SAMPLES = (data as { samples: Record<string, LensSample[]> }).samples;

export function lensSamples(slug: string): LensSample[] {
  return (SAMPLES[slug] ?? []).slice(0, 4);
}
