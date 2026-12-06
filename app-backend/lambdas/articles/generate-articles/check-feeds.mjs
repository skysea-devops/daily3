diff --git a/app-backend/lambdas/articles/generate-articles/index.ts b/app-backend/lambdas/articles/generate-articles/index.ts
index 014888b..10aa217 100644
--- a/app-backend/lambdas/articles/generate-articles/index.ts
+++ b/app-backend/lambdas/articles/generate-articles/index.ts
@@ -156,6 +156,17 @@ export const RSS_SOURCES: Record<string, { name: string; url: string }[]> = {
     { name: "World Resources Institute",  url: "https://www.wri.org/insights/rss.xml" },
     { name: "The Nature Conservancy",     url: "https://blog.nature.org/feed/" },
     { name: "Yale News (Science & Technology)", url: "https://news.yale.edu/topics/science-technology/rss" },
+
+    // 2026-11-08: Agriculture & Food / Livestock & Animals / Plants & Botany
+    // alt konulari icin. Ambrook Research (artik Offrange) RSS vermiyor —
+    // TheCollector gibi eklenmedi.
+    { name: "Civil Eats",                 url: "https://civileats.com/feed/" },
+    { name: "Modern Farmer",              url: "https://modernfarmer.com/feed/" },
+    { name: "Our World in Data",          url: "https://ourworldindata.org/atom.xml" },
+    { name: "On Pasture",                 url: "https://onpasture.com/feed/" },
+    { name: "Hobby Farms",                url: "https://www.hobbyfarms.com/feed/" },
+    { name: "Botany One",                 url: "https://www.botany.one/rss/" },
+    { name: "In Defense of Plants (Blog)", url: "https://www.indefenseofplants.com/blog?format=rss" },
   ],
 
   // Life, Work & Wellbeing
@@ -335,6 +346,12 @@ export const PODCAST_SOURCES: Record<string, { name: string; url: string }[]> =
     { name: "The Climate Question (BBC)",              url: "https://podcasts.files.bbci.co.uk/w13xtvb6.rss" },
     { name: "Mongabay Newscast",                       url: "https://rss.libsyn.com/shows/87224/destinations/424646.xml" },
     { name: "Stockholm Environment Institute Podcast", url: "https://anchor.fm/s/fef3bdcc/podcast/rss" },
+
+    // 2026-11-08: tarim / botanik. Gastropod ve The Sporkful Pazar Eki'nde,
+    // buraya eklenemez (SUNDAY kurali).
+    { name: "In Defense of Plants Podcast",            url: "https://www.indefenseofplants.com/podcast?format=rss" },
+    { name: "The Food Programme (BBC)",                url: "https://podcasts.files.bbci.co.uk/b006qnx3.rss" },
+    { name: "Farmerama",                               url: "https://feeds.soundcloud.com/users/soundcloud:users:294272020/sounds.rss" },
   ],
 
   // Life, Work & Wellbeing
diff --git a/app-backend/shared/categories.ts b/app-backend/shared/categories.ts
index 89fcaac..b324cdc 100644
--- a/app-backend/shared/categories.ts
+++ b/app-backend/shared/categories.ts
@@ -56,6 +56,7 @@ export interface CategoryDefinition {
  *
  * Alt konu sayısı 6'da tutulur: poolSizeFor = min(20, max(10, altKonu + 4))
  * olduğu için 6 alt konu 10 öğelik havuza rahat sığar, 8 sıkıştırır.
+ * Tek istisna science_environment (7 → havuz 11).
  */
 export const CATEGORIES: CategoryDefinition[] = [
   {
@@ -105,16 +106,23 @@ export const CATEGORIES: CategoryDefinition[] = [
   },
   {
     id: "science_environment",
-    label: "Science & Environment",
+    label: "Science & the Natural World",
     emoji: "🔬",
-    description: "Research, discovery, climate, and the natural world",
+    description: "Research, climate, farming, and the living world",
+    // 2026-11-08: tarim/hayvancilik/botanik eklendi. Ayri ana kategori yerine
+    // alt konu: free rotasyonda nis kalirlardi. 7 alt konu (istisna, bkz. ust
+    // not) — Space + Physics birlestirildi; Biology & Life Sciences cikarildi,
+    // icerigi "Science", "Plants & Botany" ve "Livestock & Animals"a dagiliyor.
+    // Bu ikisini secmis Pro kullanicilarin kaydi sessizce elenir
+    // (sanitiseSubTopics), veri migrasyonu gerekmez.
     subTopics: [
       "Science",
       "Environment",
-      "Space & Astronomy",
-      "Biology & Life Sciences",
+      "Space & Physics",
       "Climate & Energy",
-      "Physics & Mathematics",
+      "Agriculture & Food",
+      "Livestock & Animals",
+      "Plants & Botany",
     ],
     maxAgeDays: 45,
   },
diff --git a/app-frontend/src/app/demo/page.tsx b/app-frontend/src/app/demo/page.tsx
index b6735c3..62dc71c 100644
--- a/app-frontend/src/app/demo/page.tsx
+++ b/app-frontend/src/app/demo/page.tsx
@@ -9,7 +9,7 @@ const DEMO_CATEGORIES: { id: string; label: string; emoji: string; description:
   { id: "technology", label: "Technology & Software", emoji: "💡", description: "AI, engineering, hardware, and the industry around them", subTopics: ["Software & DevOps", "Emerging Tech", "AI & Machine Learning", "Security & Cybersecurity", "Hardware & Semiconductors", "Tech Policy & Society"] },
   { id: "geopolitics", label: "Geopolitics & Security", emoji: "🌍", description: "Strategy, defence, and how states contend with each other", subTopics: ["World Politics", "Military & Defence", "Europe", "Middle East", "Asia & the Pacific", "Russia & Eurasia"] },
   { id: "business_economics", label: "Business & Economics", emoji: "📈", description: "Markets, management, and the forces behind them", subTopics: ["Business", "Economics", "Startups & Venture", "Strategy & Leadership", "Markets & Finance", "Future of Work"] },
-  { id: "science_environment", label: "Science & Environment", emoji: "🔬", description: "Research, discovery, climate, and the natural world", subTopics: ["Science", "Environment", "Space & Astronomy", "Biology & Life Sciences", "Climate & Energy", "Physics & Mathematics"] },
+  { id: "science_environment", label: "Science & the Natural World", emoji: "🔬", description: "Research, climate, farming, and the living world", subTopics: ["Science", "Environment", "Space & Physics", "Climate & Energy", "Agriculture & Food", "Livestock & Animals", "Plants & Botany"] },
   { id: "life_work", label: "Life, Work & Wellbeing", emoji: "💛", description: "Focus, habits, relationships, and living well", subTopics: ["Productivity", "Life & Relationships", "Focus & Deep Work", "Habits & Systems", "Career & Life Balance", "Self-Development"] },
   { id: "culture_style", label: "Culture & Style", emoji: "🎭", description: "Literature, film, art, design, and what we wear", subTopics: ["Arts & Culture", "Fashion & Style", "Literature & Books", "Film & Music", "Menswear", "Womenswear"] },
   { id: "philosophy", label: "Philosophy & Ethics", emoji: "🧠", description: "Moral thought, political philosophy, and how to think", subTopics: ["Moral Philosophy", "Political Philosophy", "Existentialism", "Applied Ethics", "Philosophy of Mind", "Logic & Epistemology"] },
diff --git a/app-frontend/src/lib/categories.ts b/app-frontend/src/lib/categories.ts
index 3ce6722..0ac9d7d 100644
--- a/app-frontend/src/lib/categories.ts
+++ b/app-frontend/src/lib/categories.ts
@@ -56,6 +56,7 @@ export interface CategoryDefinition {
  *
  * Alt konu sayısı 6'da tutulur: poolSizeFor = min(20, max(10, altKonu + 4))
  * olduğu için 6 alt konu 10 öğelik havuza rahat sığar, 8 sıkıştırır.
+ * Tek istisna science_environment (7 → havuz 11).
  */
 export const CATEGORIES: CategoryDefinition[] = [
   {
@@ -105,16 +106,23 @@ export const CATEGORIES: CategoryDefinition[] = [
   },
   {
     id: "science_environment",
-    label: "Science & Environment",
+    label: "Science & the Natural World",
     emoji: "🔬",
-    description: "Research, discovery, climate, and the natural world",
+    description: "Research, climate, farming, and the living world",
+    // 2026-11-08: tarim/hayvancilik/botanik eklendi. Ayri ana kategori yerine
+    // alt konu: free rotasyonda nis kalirlardi. 7 alt konu (istisna, bkz. ust
+    // not) — Space + Physics birlestirildi; Biology & Life Sciences cikarildi,
+    // icerigi "Science", "Plants & Botany" ve "Livestock & Animals"a dagiliyor.
+    // Bu ikisini secmis Pro kullanicilarin kaydi sessizce elenir
+    // (sanitiseSubTopics), veri migrasyonu gerekmez.
     subTopics: [
       "Science",
       "Environment",
-      "Space & Astronomy",
-      "Biology & Life Sciences",
+      "Space & Physics",
       "Climate & Energy",
-      "Physics & Mathematics",
+      "Agriculture & Food",
+      "Livestock & Animals",
+      "Plants & Botany",
     ],
     maxAgeDays: 45,
   },