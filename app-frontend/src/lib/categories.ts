/**
 * Kategorilerin TEK kaynağı.
 *
 * `id` kalıcıdır ve sistemin her yerinde anahtar olarak kullanılır:
 *   - DynamoDB partition key            → CATEGORY#technology
 *   - RSS_SOURCES / PODCAST_SOURCES     → RSS_SOURCES["technology"]
 *   - kullanıcı kaydındaki interests[]  → ["technology", "history", ...]
 *   - subTopics kaydındaki anahtarlar   → { technology: ["AI & Machine Learning"] }
 *
 * `label` yalnızca kullanıcıya gösterilir (onboarding, dashboard, e-posta).
 * Etiketi değiştirmek serbesttir ve hiçbir veri taşımayı gerektirmez —
 * ID/label ayrımının tek amacı budur. ID'yi ASLA değiştirme; değiştirmen
 * gerekirse bu bir veri migrasyonudur, isim değişikliği değil.
 *
 * Bu dosya app-backend/shared/categories.ts ile BİREBİR AYNI olmalıdır.
 */

export type CategoryId =
  | "technology"
  | "geopolitics"
  | "business_economics"
  | "science_environment"
  | "life_work"
  | "culture_style"
  | "philosophy"
  | "history"
  | "health";

export interface CategoryDefinition {
  id:          CategoryId;
  /**
   * Sabit URL/veri slug'i (ör. /lenses/technology-humanity). Lens adi
   * degisse bile DEGISMEZ; arsiv kayitlari ve public sayfalar buna baglidir.
   */
  slug:        string;
  label:       string;
  emoji:       string;
  description: string;
  /** Pro kullanıcı kategori başına en fazla 3 tanesini seçer. */
  subTopics:   string[];
  /**
   * Focus Area'larin sabit slug'lari, subTopics ile AYNI SIRADA. Ad degisse
   * bile slug korunur; yeni alan eklenirken yeni slug eklenir, eskisi silinmez
   * (arsivde kullaniliyor olabilir).
   */
  subTopicSlugs: string[];
  /**
   * Bu kategoride bir makalenin havuza girebileceği azami yaş (gün).
   *
   * Ürün tezi evergreen: dar pencere havuzu zorunlu olarak en haber-benzeri
   * içeriğe iter. Birleştirilen kategorilerde iki eski pencereden GENİŞ olanı
   * alındı (ör. World Politics 14 ↔ Military 21 → 21).
   *
   * Podcast'ler için tek ve sabit bir pencere vardır (PODCAST_MAX_AGE_DAYS),
   * kategoriye göre değişmez.
   */
  maxAgeDays:  number;
}

/**
 * Alt konu tasarım kuralı: birleştirilen kategorilerde İLK İKİ alt konu eski
 * kategorilerin kendisidir. Sebebi teknik — Bedrock etiketlemeyi yalnızca
 * başlık, açıklama ve URL'den yapıyor, makale gövdesini görmüyor. Kaba ve
 * kaynak eşlemesi bilinen etiketler güvenilir şekilde ayrılabiliyor; ince
 * ayrımlar (ör. "Behavioural" ↔ "Development Economics") başlıktan
 * ayrılamıyor ve gürültü üretiyor.
 *
 * Alt konu sayısı 6'da tutulur: poolSizeFor = min(20, max(10, altKonu + 4))
 * olduğu için 6 alt konu 10 öğelik havuza rahat sığar, 8 sıkıştırır.
 */
// 2026-12-20: Kullaniciya gorunen adlandirma "Lenses" (label) ve "Focus Areas"
// (subTopics) oldu. id'ler, kaynaklar ve havuz yapisi degismedi. Her Lens 6
// Focus Area ile basliyor; kaynak havuzu genisleyince 9'a cikabilir.
export const CATEGORIES: CategoryDefinition[] = [
  {
    id: "technology",
    slug: "technology-humanity",
    label: "Technology & Humanity",
    emoji: "💡",
    description: "How the tools we build, from software to AI, reshape the way we think, work and live.",
    subTopics: [
      "Artificial Intelligence",
      "Software & Engineering Craft",
      "Emerging Technologies",
      "Cybersecurity & Privacy",
      "Hardware & Computing",
      "Technology & Society",
    ],
    subTopicSlugs: [
      "artificial-intelligence",
      "software-engineering-craft",
      "emerging-technologies",
      "cybersecurity-privacy",
      "hardware-computing",
      "technology-society",
    ],
    maxAgeDays: 21,
  },
  {
    id: "geopolitics",
    slug: "power-global-shifts",
    label: "Power & Global Shifts",
    emoji: "🌍",
    description: "Beyond the daily headlines: the diplomacy, strategy, and shifting alliances shaping global affairs.",
    subTopics: [
      "Global Politics & Diplomacy",
      "Military Strategy & Defence",
      "Europe",
      "Middle East",
      "Asia & the Pacific",
      "Russia & Eurasia",
    ],
    subTopicSlugs: [
      "global-politics-diplomacy",
      "military-strategy-defence",
      "europe",
      "middle-east",
      "asia-the-pacific",
      "russia-eurasia",
    ],
    maxAgeDays: 21,
  },
  {
    id: "business_economics",
    slug: "markets-money-strategy",
    label: "Markets, Money & Strategy",
    emoji: "📈",
    description: "The human stories behind companies, economies, and the shifting nature of work.",
    subTopics: [
      "Business & Company Stories",
      "Economics & Economic Policy",
      "Entrepreneurship & Startups",
      "Strategy & Leadership",
      "Financial Markets & Investing",
      "The Future of Work",
    ],
    subTopicSlugs: [
      "business-company-stories",
      "economics-economic-policy",
      "entrepreneurship-startups",
      "strategy-leadership",
      "financial-markets-investing",
      "the-future-of-work",
    ],
    maxAgeDays: 21,
  },
  {
    id: "science_environment",
    slug: "science-natural-world",
    label: "Science & the Natural World",
    emoji: "🔬",
    description: "A closer look at the natural world, from the farthest reaches of space to the soil beneath our feet.",
    subTopics: [
      "Scientific Discovery",
      "Cosmos & Physics",
      "Biology, Genetics & Evolution",
      "Climate & Energy",
      "Nature & Biodiversity",
      "Agriculture & Food Systems",
    ],
    subTopicSlugs: [
      "scientific-discovery",
      "cosmos-physics",
      "biology-genetics-evolution",
      "climate-energy",
      "nature-biodiversity",
      "agriculture-food-systems",
    ],
    maxAgeDays: 45,
  },
  {
    id: "life_work",
    slug: "modern-life-meaning",
    label: "Modern Life & Meaning",
    emoji: "💛",
    description: "How we spend our days, build lasting relationships, and find focus in a noisy world.",
    subTopics: [
      "Focus, Habits & Productivity",
      "Relationships & Connection",
      "Career & Work–Life Balance",
      "Personal Growth & Self-Knowledge",
      "Creativity & the Creative Process",
      "Travel & Places",
    ],
    subTopicSlugs: [
      "focus-habits-productivity",
      "relationships-connection",
      "career-work-life-balance",
      "personal-growth-self-knowledge",
      "creativity-the-creative-process",
      "travel-places",
    ],
    maxAgeDays: 45,
  },
  {
    id: "culture_style",
    slug: "art-culture-taste",
    label: "Art, Culture & Taste",
    emoji: "🎭",
    description: "What books, film, design and personal style reveal about who we are.",
    subTopics: [
      "Literature & Books",
      "Film & Music",
      "Visual Arts & Art History",
      "Essays & Cultural Criticism",
      "Menswear & Style",
      "Womenswear & Style",
    ],
    subTopicSlugs: [
      "literature-books",
      "film-music",
      "visual-arts-art-history",
      "essays-cultural-criticism",
      "menswear-style",
      "womenswear-style",
    ],
    maxAgeDays: 45,
  },
  {
    id: "philosophy",
    slug: "philosophy-big-ideas",
    label: "Philosophy & Big Ideas",
    emoji: "🧠",
    description: "Timeless questions about what we know, what we value, and how to live well.",
    subTopics: [
      "Ethics & Moral Dilemmas",
      "Political Philosophy",
      "Meaning & Existence",
      "Mind & Consciousness",
      "Knowledge & Reasoning",
      "Religion, Myth & Belief",
    ],
    subTopicSlugs: [
      "ethics-moral-dilemmas",
      "political-philosophy",
      "meaning-existence",
      "mind-consciousness",
      "knowledge-reasoning",
      "religion-myth-belief",
    ],
    maxAgeDays: 60,
  },
  {
    id: "history",
    slug: "history-legacy",
    label: "History & Legacy",
    emoji: "🏛️",
    description: "Forgotten lives, fallen empires, and the turning points that still echo in our present.",
    subTopics: [
      "Ancient Civilisations",
      "The Medieval World",
      "The Making of the Modern World",
      "Military History & Conflict",
      "Everyday Life in the Past",
      "Lives & Historical Figures",
    ],
    subTopicSlugs: [
      "ancient-civilisations",
      "the-medieval-world",
      "the-making-of-the-modern-world",
      "military-history-conflict",
      "everyday-life-in-the-past",
      "lives-historical-figures",
    ],
    maxAgeDays: 60,
  },
  {
    id: "health",
    slug: "mind-body",
    label: "Mind & Body",
    emoji: "🧬",
    description: "What science reveals about our brains, our habits, and what it really takes to stay well.",
    subTopics: [
      "Nutrition & Longevity",
      "Brain & Neuroscience",
      "Movement & Exercise",
      "Medicine & Medical Research",
      "Mental Health & Resilience",
      "Public Health & Society",
    ],
    subTopicSlugs: [
      "nutrition-longevity",
      "brain-neuroscience",
      "movement-exercise",
      "medicine-medical-research",
      "mental-health-resilience",
      "public-health-society",
    ],
    maxAgeDays: 21,
  },
];

// ─── Türetilen tablolar ───────────────────────────────────────────────────────
// Aşağıdakiler elle YAZILMAZ; hepsi CATEGORIES'ten türer. Böylece bir kategori
// eklendiğinde güncellenmesi unutulabilecek ikinci bir liste oluşmaz.

export const CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);

const BY_ID = new Map<string, CategoryDefinition>(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string): CategoryDefinition | undefined {
  return BY_ID.get(id);
}

const BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

/** /lenses/[slug] gibi public adreslerden Lens'e. */
export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return BY_SLUG.get(slug);
}

/** Focus Area adinin sabit slug'i; bilinmeyen ad icin undefined. */
export function focusAreaSlug(categoryId: string, name: string): string | undefined {
  const cat = BY_ID.get(categoryId);
  if (!cat) return undefined;
  const i = cat.subTopics.findIndex((t) => t.toLowerCase() === name.trim().toLowerCase());
  return i >= 0 ? cat.subTopicSlugs[i] : undefined;
}

/** Kullanıcı girdisini doğrulamak için — update-interests bunu kullanır. */
export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && BY_ID.has(value);
}

/** Kullanıcıya gösterilecek etiket. Bilinmeyen ID'de ID'nin kendisi döner. */
export function categoryLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id;
}

export function categoryEmoji(id: string): string {
  return BY_ID.get(id)?.emoji ?? "📄";
}

export function subTopicsFor(id: string): string[] {
  return BY_ID.get(id)?.subTopics ?? [];
}

/**
 * Bir alt konu adının o kategoriye ait olup olmadığı. subTopics kaydı
 * kullanıcıdan geldiği için doğrulanmadan yazılmamalı.
 */
export function isSubTopicOf(categoryId: string, subTopic: string): boolean {
  const normalise = (s: string) => s.trim().toLowerCase();
  return subTopicsFor(categoryId).some((s) => normalise(s) === normalise(subTopic));
}

/** scoreAndFilter'ın kullandığı yaş penceresi tablosu. */
export const ARTICLE_MAX_AGE_DAYS: Record<string, number> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.maxAgeDays]),
);

/**
 * Podcast'ler için tek pencere. 45 → 90: Philosophize This! gibi düzensiz ama
 * canlı programlar 45 günü aşan aralarla yayınlıyor ve tamamen görünmez
 * oluyordu.
 */
export const PODCAST_MAX_AGE_DAYS = 90;

/**
 * Hafif tonlu kategoriler — Bedrock prompt'una "uplifting, warm, practical;
 * avoid grief, trauma, serious illness" yönergesi bunlar için eklenir.
 */

/**
 * Free planın günlük konusu — "bugün sırada ne varsa".
 *
 * Free kullanıcılar konu SEÇMEZ (seçim bir Pro özelliğidir); herkese aynı
 * kategoriden aynı makale ve podcast gider, kategori her gün değişir. 9
 * kategori olduğu için tur 9 günde bir başa döner.
 *
 * Tarihten türetiliyor, kayıt tutulmuyor: hangi bölgede hangi cron çalışırsa
 * çalışsın aynı sonucu verir, geriye dönük olarak da hesaplanabilir. Bir
 * "sıradaki" işaretçisi saklamak, bölgeler arası yarış ve kayıp güncelleme
 * riski getirirdi.
 *
 * UTC epoch gününü kullanır ki cron'un çalıştığı yerel saat sonucu kaydırmasın.
 */
export function rotationCategoryFor(date: Date = new Date()): CategoryId {
  const epochDay = Math.floor(date.getTime() / 86_400_000);
  return CATEGORY_IDS[((epochDay % CATEGORY_IDS.length) + CATEGORY_IDS.length) % CATEGORY_IDS.length];
}

export const LIGHT_CATEGORY_IDS: CategoryId[] = ["life_work"];

/**
 * Haftalık bonus okumanın alındığı kategoriler — haftaya göre dönüşümlü.
 */
export const BONUS_CATEGORY_IDS: CategoryId[] = ["life_work", "culture_style"];

/**
 * Kitle dengesi kuralının uygulandığı kategori: havuzda menswear ve womenswear
 * içerik dengeli dağılmalı, hiçbiri havuzun üçte ikisini aşmamalı
 * (2026-07-15: üç gün üst üste erkek giyimi vakası).
 */
export const AUDIENCE_BALANCED_CATEGORY_ID: CategoryId = "culture_style";
