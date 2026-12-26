// app-frontend/src/app/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useState, MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Navbar from "@/components/Navbar";
import RegisterModal from "@/components/RegisterModal";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import CategoryIcon from "@/components/CategoryIcon";
import { BookOpen, Coffee, HeartHandshake, Headphones, Lightbulb, PenLine, Star, Sun } from "lucide-react";


// Ana sayfadaki ornek e-posta. Gercek gunluk e-postanin yapisi; tarih yok.
const INBOX_SAMPLE = [
  {
    cat: "science_environment",
    title: "Foxfire is the key to this wooden necklace's green glow",
    source: "Ars Technica",
    minutes: 6,
    summary: "Bioluminescent fungi, known as foxfire, emit a soft green glow as they break down decaying wood. Researchers have harnessed it to make a necklace that glows without electricity — a small story about how scientists and artisans are bringing nature's light into everyday design.",
  },
  {
    cat: "culture_style",
    title: "Satish Gujral and the Making of Modern India",
    source: "JSTOR Daily",
    minutes: 6,
    summary: "Satish Gujral was a pioneering painter and architect who turned personal and collective trauma into modernist work. This essay follows how his art helped shape the visual identity of a newly independent India.",
  },
  {
    cat: "life_work",
    title: "How Can We Feel Loved If We Don't Feel Known?",
    source: "Behavioral Scientist",
    minutes: 8,
    summary: "We often assume that success, beauty or status will make us feel more loved. Drawing on decades of research, this piece argues that the deepest relationships start with something simpler: being genuinely known by another person.",
  },
];

export default function HomePage() {
  const [showModal, setShowModal] = useState(false);
  const [lensPreview, setLensPreview] = useState<string | null>(null);
  const previewLens = CATEGORIES.find(c => c.id === lensPreview) ?? null;

  // Lens onizlemesi Escape ile kapanir.
  useEffect(() => {
    if (!lensPreview) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLensPreview(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lensPreview]);
  const { user, loading } = useAuth();
  const router = useRouter();

  /**
   * Tüm "kayıt ol" CTA'larının ortak davranışı.
   *
   * - Misafir → kayıt modalı açılır (sayfa değişmez).
   * - Giriş yapmış kullanıcı → dashboard'a gider; mevcut hesabı varken yeni
   *   hesap açmaya davet edilmez (/register sayfasındaki mantığın aynısı).
   * - Oturum henüz yükleniyorsa → /register'a gider; o sayfa beş durumu da
   *   doğru şekilde ele alıyor, yani yanlış ekran gösterme riski yok.
   *
   * Ctrl/Cmd/orta tık ile yeni sekmede açma korunur ve JS yüklenmemişse
   * href devrede kalır — statik export'ta bu önemli.
   */
  function handleSignupCta(e: ReactMouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();

    if (loading) { router.push("/register"); return; }
    if (user)    { router.push("/dashboard"); return; }
    setShowModal(true);
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&display=swap');

        :root {
          --ink:       #1a1714;
          --ink-soft:  #4a4540;
          --ink-muted: #8c8278;
          --paper:     #f7f4ee;
          --paper-warm:#ede9e0;
          --rule:      #ddd8ce;
          --accent:    #7c5c3e;
          --white:     #ffffff;
        }

        .lp-body { background: var(--paper); color: var(--ink); }

        .lp-nav {
          border-bottom: 1px solid var(--rule);
          padding: 0 5vw;
          height: 56px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--paper);
        }
        .lp-logo { font-family: 'Lora', serif; font-weight: 600; font-size: 1.1rem; color: var(--ink); text-decoration: none; }
        .lp-nav-links { display: flex; gap: 20px; align-items: center; }
        .lp-nav-links a { font-size: 0.875rem; color: var(--ink-soft); text-decoration: none; }
        .lp-btn-nav { background: var(--ink); color: var(--white) !important; padding: 8px 18px; border-radius: 6px; font-weight: 500; }

        .lp-hero { max-width: 1180px; margin: 0 auto; padding: 88px 5vw 72px; text-align: center; }
        .lp-eyebrow { display: inline-block; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent); margin-bottom: 28px; }
        .lp-h1 { font-family: 'Lora', serif; font-size: clamp(2.4rem, 6vw, 4.25rem); font-weight: 600; line-height: 1.12; letter-spacing: -0.015em; color: var(--ink); max-width: 1040px; margin: 0 auto; text-wrap: balance; }
        .lp-h1 em { font-style: italic; color: var(--accent); }
        .lp-sub { font-size: 1.125rem; color: var(--ink-soft); max-width: 540px; margin: 0 auto 40px; line-height: 1.75; }
        .lp-hero-sub { font-size: 1.125rem; color: var(--ink-soft); max-width: 560px; margin: 24px auto 0; line-height: 1.75; }
        .lp-cta { display: inline-block; background: var(--ink); color: var(--white); padding: 14px 32px; border-radius: 8px; font-size: 0.9375rem; font-weight: 600; text-decoration: none; border: none; cursor: pointer; }
        .lp-cta-hero { margin-top: 36px; }
        .lp-note { display: block; margin-top: 14px; font-size: 0.8125rem; color: var(--ink-muted); }

        /* Hero konu kartları — onboarding'deki 9 kategorinin önizlemesi.
           align-items:start bilinçli: satırdaki kartlar kendi yüksekliğinde kalır
           (tasarımda uzun başlıklı kart diğerlerinden uzun). */
        .lp-hero-break { display: inline; }
        .lp-lenses { max-width: 1080px; margin: 0 auto; padding: 56px 5vw 72px; scroll-margin-top: 24px; }
        .lp-lenses-head { text-align: center; max-width: 640px; margin: 0 auto 36px; }
        .lp-lenses-head h2 { font-family: 'Lora', serif; font-size: clamp(1.75rem, 3.6vw, 2.4rem); font-weight: 600; line-height: 1.2; color: var(--ink); margin: 0 0 12px; text-wrap: balance; }
        .lp-lenses-head p { color: var(--ink-soft); font-size: 1rem; line-height: 1.7; margin: 0; }
        .lp-lens-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
        .lp-lens { background: var(--white); border: 1px solid var(--rule); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; min-height: 222px; text-align: left; transition: border-color 0.18s ease, box-shadow 0.18s ease; }
        .lp-lens:hover { border-color: var(--accent); box-shadow: 0 10px 24px rgba(30, 26, 22, 0.04); }
        .lp-lens-icon { display: block; line-height: 0; margin-bottom: 14px; color: var(--accent); }
        .lp-lens-title { font-family: 'Lora', serif; font-size: 1.4rem; font-weight: 600; line-height: 1.2; color: var(--ink); margin: 0 0 8px; }
        .lp-lens-desc { font-size: 0.875rem; color: var(--ink-soft); line-height: 1.65; margin: 0; }
        .lp-lens-action { align-self: flex-start; background: none; border: 0; padding: 3px 0; color: var(--accent); font-size: 0.8125rem; font-weight: 600; cursor: pointer; font-family: inherit; }
        .lp-lens-action:hover { text-decoration: underline; }
        .lp-lens-backdrop { position: fixed; inset: 0; z-index: 300; background: rgba(33, 26, 19, 0.45); display: flex; align-items: center; justify-content: center; padding: 16px; }
        .lp-lens-dialog { background: var(--white); border: 1px solid var(--rule); border-radius: 16px; width: 100%; max-width: 620px; max-height: calc(100dvh - 32px); overflow: auto; padding: 32px; box-shadow: 0 24px 80px rgba(39, 28, 21, 0.22); text-align: left; }
        .lp-lens-dialog-top { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start; }
        .lp-lens-dialog-top h2 { font-family: 'Lora', serif; font-size: 1.875rem; font-weight: 600; line-height: 1.15; color: var(--ink); margin: 0; }
        .lp-lens-close { border: 1px solid var(--rule); background: var(--white); border-radius: 50%; width: 34px; height: 34px; flex: none; font-size: 22px; line-height: 1; color: var(--accent); cursor: pointer; }
        .lp-lens-dialog-desc { color: var(--ink-soft); font-size: 0.9375rem; line-height: 1.65; margin: 14px 0 22px; }
        .lp-lens-dialog-label { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accent); margin: 0 0 10px; }
        .lp-focus-list { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 0 0 26px; }
        .lp-focus-list li { border: 1px solid var(--rule); border-radius: 999px; padding: 7px 12px; font-size: 0.8125rem; background: var(--paper-warm); color: var(--ink); }
        .lp-lens-dialog-cta { display: inline-block; }
        @media (max-width: 760px) {
          .lp-lens-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
          .lp-lens { padding: 19px; min-height: 220px; }
          .lp-lens-title { font-size: 1.3rem; }
          .lp-lens-dialog { padding: 24px; }
        }
        @media (max-width: 450px) {
          .lp-lens-grid { grid-template-columns: 1fr; }
          .lp-lens { min-height: 0; }
          .lp-hero-break { display: none; }
        }

        @media (max-width: 760px) {
          .lp-hero { padding-top: 56px; }
          .lp-hero-sub { font-size: 1rem; }
        }

        .lp-divider { width: 48px; height: 2px; background: var(--accent); margin: 0 auto; }

        .lp-section { max-width: 640px; margin: 80px auto; padding: 0 5vw; }
        .lp-label { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--ink-muted); margin-bottom: 24px; }
        .lp-accent-label { color: var(--accent); }
        .lp-p { font-family: 'Lora', serif; font-size: 1.1rem; line-height: 1.85; color: var(--ink-soft); margin-bottom: 20px; }
        .lp-p strong { color: var(--ink); }
        .lp-p em { font-style: italic; }
        .lp-sig { margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--rule); font-size: 0.875rem; color: var(--ink-muted); font-style: italic; }

        .lp-band { background: var(--paper-warm); border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 80px 5vw; }
        .lp-band-inner { max-width: 800px; margin: 0 auto; }
        .lp-h2 { font-family: 'Lora', serif; font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 600; color: var(--ink); margin-bottom: 40px; max-width: 480px; }

        .lp-quotes { display: grid; gap: 20px; }
        @media (min-width: 700px) { .lp-quotes { grid-template-columns: repeat(3, 1fr); } }
        .lp-quote { background: var(--white); border: 1px solid var(--rule); border-radius: 12px; padding: 28px; display: flex; flex-direction: column; text-align: left; }
        .lp-quote-stars { color: var(--accent); display: flex; gap: 3px; margin-bottom: 14px; }
        .lp-quote-text { font-family: 'Lora', serif; font-size: 1rem; line-height: 1.75; color: var(--ink); margin: 0 0 20px; }
        .lp-quote-who { margin-top: auto; display: flex; align-items: center; gap: 12px; }
        .lp-quote-avatar { width: 38px; height: 38px; border-radius: 50%; background: var(--paper-warm); color: var(--accent); font-weight: 600; font-size: 0.9375rem; display: flex; align-items: center; justify-content: center; font-family: 'Lora', serif; flex-shrink: 0; }
        .lp-quote-name { font-size: 0.875rem; font-weight: 600; color: var(--ink); display: block; }
        .lp-quote-role { font-size: 0.75rem; color: var(--ink-muted); }

        .lp-steps { display: grid; gap: 32px; }
        @media (min-width: 640px) { .lp-steps { grid-template-columns: repeat(3, 1fr); } }
        .lp-step-num { font-family: 'Lora', serif; font-size: 2rem; font-weight: 600; color: var(--rule); line-height: 1; margin-bottom: 12px; }
        .lp-step h3 { font-size: 0.9375rem; font-weight: 600; color: var(--ink); margin-bottom: 8px; }
        .lp-step p { font-size: 0.875rem; color: var(--ink-soft); line-height: 1.7; }

        .lp-features { display: grid; gap: 1px; background: var(--rule); border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; }
        @media (min-width: 640px) { .lp-features { grid-template-columns: repeat(2, 1fr); } }
        .lp-feature { background: var(--white); padding: 28px; }
        .lp-feature-icon { color: var(--accent); line-height: 0; margin-bottom: 14px; }
        .lp-feature h3 { font-size: 0.9375rem; font-weight: 600; color: var(--ink); margin-bottom: 6px; }
        .lp-feature p { font-size: 0.875rem; color: var(--ink-soft); line-height: 1.65; }

        .lp-support { background: var(--paper-warm); border-radius: 16px; padding: 36px 24px; text-align: center; display: flex; flex-direction: column; align-items: center; }
        .lp-support-title { font-family: 'Lora', serif; font-size: clamp(1.5rem, 3vw, 1.875rem); font-weight: 600; color: var(--ink); margin: 0 0 10px; line-height: 1.25; }
        .lp-support-body { font-size: 0.9875rem; color: var(--ink-soft); line-height: 1.65; max-width: 520px; margin: 0 0 18px; }
        .lp-support-link { font-size: 0.9375rem; font-weight: 600; color: var(--accent); text-decoration: none; border-bottom: 1px solid currentColor; padding-bottom: 1px; }
        .lp-mail { display: block; background: #FFFFFF; border: 1px solid #E5DED1; border-radius: 16px; overflow: hidden; text-decoration: none; color: #1E1A16; text-align: left; transition: border-color 0.15s; }
        .lp-mail:hover, .lp-mail:focus-visible { border-color: var(--accent); outline: none; }
        .lp-mail > span { display: block; }
        .lp-mail-head { padding: 32px 36px 26px; border-bottom: 1px solid #EFEAE0; }
        .lp-mail-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
        .lp-mail-brand { font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; color: #1E1A16; }
        .lp-mail-h { display: block; margin: 22px 0 8px; font-family: Georgia, 'Times New Roman', serif; font-size: 1.75rem; font-weight: 500; line-height: 1.25; color: #1E1A16; }
        .lp-mail-intro { display: block; margin: 0 0 16px; font-size: 15px; line-height: 1.55; color: #6B6257; }
        .lp-mail-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .lp-mail-chip { display: inline-block; background: #F7F4EE; border: 1px solid #E5DED1; color: #5C4433; border-radius: 999px; padding: 5px 12px; font-size: 12px; }
        .lp-mail-dash { display: block; margin-top: 14px; font-size: 13px; font-weight: 600; color: #5C4433; }
        .lp-mail-item { display: block; padding: 28px 36px 26px; }
        .lp-mail-item-rule { border-top: 1px solid #EFEAE0; }
        .lp-mail-cat { display: block; font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #7C6350; }
        .lp-mail-title { display: block; margin: 8px 0 6px; font-family: Georgia, 'Times New Roman', serif; font-size: 1.375rem; font-weight: 500; line-height: 1.3; color: #1E1A16; }
        .lp-mail-meta { display: block; font-size: 13px; color: #8A8175; }
        .lp-mail-sum { display: block; margin-top: 14px; font-size: 15px; line-height: 1.65; color: #3D362E; }
        .lp-mail-read { display: block; margin-top: 14px; font-size: 14px; font-weight: 600; color: #5C4433; }
        @media (max-width: 520px) {
          .lp-mail-head { padding: 26px 20px 22px; }
          .lp-mail-item { padding: 24px 20px; }
          .lp-mail-h { font-size: 1.3rem; }
          .lp-mail-title { font-size: 1.15rem; }
        }

        .lp-cta-bottom { text-align: center; padding: 96px 5vw; max-width: 560px; margin: 0 auto; }
        .lp-cta-bottom h2 { font-family: 'Lora', serif; font-size: clamp(1.8rem, 3.5vw, 2.6rem); font-weight: 600; color: var(--ink); margin-bottom: 16px; line-height: 1.25; }
        .lp-cta-bottom p { color: var(--ink-soft); margin-bottom: 36px; font-size: 1rem; line-height: 1.7; }

        .lp-footer { border-top: 1px solid var(--rule); padding: 32px 5vw; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
        .lp-footer p { font-size: 0.8125rem; color: var(--ink-muted); }
        .lp-footer a { color: var(--ink-muted); text-decoration: none; }
      `}</style>

      {showModal && <RegisterModal onClose={() => setShowModal(false)} />}

      <div className="lp-body">

        {/* Ortak Navbar auth durumu yüklenirken yanlışlıkla misafir
            menüsünü göstermez; kullanıcı durumu kesinleşince doğru menü açılır. */}
        <Navbar />

        {/* HERO */}
        <section className="lp-hero">
          <span className="lp-eyebrow">A daily ritual for curious minds</span>
          <h1 className="lp-h1">Every morning, something<br className="lp-hero-break" /> worth discovering.</h1>
          <p className="lp-hero-sub">
            Thoughtful articles and podcasts, selected for your Lenses. Discover fresh perspectives, unexpected ideas and stories.
          </p>
          <a href="#lenses" className="lp-cta lp-cta-hero">
            Explore your lenses <span aria-hidden="true">↓</span>
          </a>
          <span className="lp-note">Make a little time for reading, every day.</span>
        </section>

        <div className="lp-divider" />

        {/* LENSES — kartlar CATEGORIES'ten gelir (ad, aciklama, Focus Areas).
            "Explore this lens" bir onizleme penceresi acar; oradaki CTA kayit
            akisina gider. */}
        <section className="lp-lenses" id="lenses" aria-labelledby="lenses-heading">
          <div className="lp-lenses-head">
            <h2 id="lenses-heading">Nine lenses to see the world more clearly.</h2>
            <p>Choose three lenses that genuinely interest you. Each morning brings a fresh selection, one read per lens, chosen within our editorial standards.</p>
          </div>
          <div className="lp-lens-grid">
            {CATEGORIES.map(cat => (
              <article key={cat.id} className="lp-lens">
                <div>
                  <span className="lp-lens-icon"><CategoryIcon id={cat.id} size={22} /></span>
                  <h3 className="lp-lens-title">{cat.label}</h3>
                  <p className="lp-lens-desc">{cat.description}</p>
                </div>
                <button
                  type="button"
                  className="lp-lens-action"
                  aria-haspopup="dialog"
                  aria-label={`Explore ${cat.label}`}
                  onClick={() => setLensPreview(cat.id)}
                >
                  Explore this lens <span aria-hidden="true">↗</span>
                </button>
              </article>
            ))}
          </div>
        </section>

        {previewLens && (
          <div
            className="lp-lens-backdrop"
            onClick={e => { if (e.target === e.currentTarget) setLensPreview(null); }}
          >
            <div className="lp-lens-dialog" role="dialog" aria-modal="true" aria-labelledby="lens-dialog-title">
              <div className="lp-lens-dialog-top">
                <h2 id="lens-dialog-title">{previewLens.label}</h2>
                <button type="button" className="lp-lens-close" aria-label="Close lens preview" onClick={() => setLensPreview(null)} autoFocus>×</button>
              </div>
              <p className="lp-lens-dialog-desc">{previewLens.description}</p>
              <h3 className="lp-lens-dialog-label">Focus areas</h3>
              <ul className="lp-focus-list">
                {previewLens.subTopics.map(t => <li key={t}>{t}</li>)}
              </ul>
              <p style={{ margin: "0 0 18px" }}>
                <Link href={`/lenses/${previewLens.slug}/`} style={{ color: "var(--accent)", fontWeight: 600, fontSize: "0.875rem", textDecoration: "none" }}>
                  See sample picks and essays in this lens →
                </Link>
              </p>
              <a href="/register/" className="lp-cta lp-lens-dialog-cta" onClick={e => { setLensPreview(null); handleSignupCta(e); }}>
                Start with this lens →
              </a>
            </div>
          </div>
        )}

         <div className="lp-divider" />

        

        {/* TESTIMONIALS */}
        <section className="lp-band" style={{ background: "transparent", borderTop: "none", borderBottom: "none", padding: "20px 5vw 72px" }}>
          <div className="lp-band-inner">
            <h2 className="lp-h2" style={{ margin: "0 auto 12px", textAlign: "center" }}>
              The Coglettans
            </h2>
            <p className="lp-sub" style={{ margin: "0 auto 40px", textAlign: "center" }}>
              The people who start their mornings with us.
            </p>
            <div className="lp-quotes">
              {[
                {
                  text: "I can't wait to see which articles arrive each morning.",
                  name: "Selin",
                  role: "Reads over morning coffee",
                  initial: "S",
                },
                {
                  text: "I could never finish long articles before. The content chosen for me every day quietly helped me regain my reading habit.",
                  name: "Andy",
                  role: "Daily reader",
                  initial: "D",
                },
                {
                  text: "No endless feed, no doomscrolling — just the topics I actually chose, curated for me each morning.",
                  name: "Melissa",
                  role: "Cogletta Reader",
                  initial: "M",
                },
              ].map((q, i) => (
                <figure key={i} className="lp-quote">
                  <div className="lp-quote-stars" role="img" aria-label="5 out of 5 stars">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <Star key={n} size={14} strokeWidth={1.5} fill="currentColor" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="lp-quote-text">“{q.text}”</blockquote>
                  <figcaption className="lp-quote-who">
                    <span className="lp-quote-avatar">{q.initial}</span>
                    <span>
                      <span className="lp-quote-name">{q.name}</span>
                      <span className="lp-quote-role">{q.role}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <div className="lp-divider" />

        

        {/* NAME STORY */}
        <section className="lp-section">
          <p className="lp-label">The name</p>
          <p className="lp-p">
            Cogletta is a name I made up around a simple belief:  <strong>Ability to read articles based on one's interests.</strong>
          </p>
          <p className="lp-p">
            The name blends two Latin roots. <em>Cognito</em> means "to know" or "to understand" — the origin of the modern word cognition. <em>Collecta</em> means "gathered together" or "carefully collected."
          </p>
          <p className="lp-p">
            Together, they express what Cogletta is built to do.
          </p>
          <p className="lp-p">
            Not endless scrolling.
            Not constant notifications.
            Just a few articles on the subjects you genuinely care about, selected daily within our editorial standards.
          </p>
          
        </section>

        <div className="lp-divider" />

        {/* FOUNDER STORY */}
        <section className="lp-section">
          <p className="lp-label">The Story Behind Cogletta</p>
          <p className="lp-p">
            Somewhere along the way,
            <strong> I realized </strong> I was consuming more content than ever — but reading less of what I actually cared about.
          </p>
          <p className="lp-p">
            I missed the habit of discovering something thoughtful, following my curiosity, and learning a little more each day.
          </p>
          <p className="lp-p">
            So I built Cogletta for myself. What started as a small side project became something I now look forward to every morning: opening my inbox and wondering, <strong>“What will I discover today?”</strong>
          </p>
          <Link href="/essays/chasing-an-idea" className="lp-p">
  Read the story behind Cogletta →
</Link>
          <p className="lp-sig">— Ismail Gokdeniz - Founder, Cogletta</p>
        </section>
        
        

        {/* WHAT YOU GET */}
        <section className="lp-section" style={{maxWidth: 800}}>
          <p className="lp-label lp-accent-label">What's included</p>
          <h2 className="lp-h2">Everything you need to build a reading habit.</h2>
          <div className="lp-features">
            {[
              { Icon: BookOpen, title: "Daily reading", body: "Discover thoughtful articles from independent writers, respected publications, and leading thinkers, selected around your interests." },
              { Icon: Headphones, title: "Podcasts worth listening to", body: "Discover meaningful conversations, fresh perspectives, and new ideas, wherever your day takes you." },
              { Icon: Lightbulb, title: "Why we picked it", body: "A short editorial note explains what makes each article interesting and why it deserves your attention." },
              { Icon: Coffee, title: "Your morning ritual", body: "Your daily selection, ready every morning in your inbox and dashboard. Read whenever it suits you." },
              { Icon: Sun, title: "Sunday Supplement", body: "Take a slower Sunday morning with a special selection of fascinating stories, ideas, and discoveries." },
              { Icon: PenLine, title: "Cogletta Essays", body: "Original essays exploring timeless ideas, modern life, and the questions that make us think differently." },
            ].map(f => (
              <div key={f.title} className="lp-feature">
                <div className="lp-feature-icon"><f.Icon size={22} strokeWidth={1.6} aria-hidden="true" /></div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </section>

                {/* HOW IT WORKS */}
        <div className="lp-band">
          <div className="lp-band-inner">
            <p className="lp-label lp-accent-label">How it works</p>
            <h2 className="lp-h2">Simple for you. Thoughtful behind the scenes.</h2>
            <div className="lp-steps">
              {[
                { n: "01", title: "Pick your topics", body: "Pick three topics you genuinely want to read more about — from history and economics to science, philosophy, and more." },
                { n: "02", title: "We scan the web for you", body: "Every day, Cogletta searches trusted publications and selects one thoughtful article for each of your topics." },
                { n: "03", title: "Ready every morning", body: "Your three articles and podcast recommendations are waiting in your inbox and dashboard every morning." },
              ].map(s => (
                <div key={s.n} className="lp-step">
                  <div className="lp-step-num">{s.n}</div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SAMPLE */}
        <div className="lp-band">
          <div className="lp-band-inner" style={{maxWidth: 680}}>
            <p className="lp-label lp-accent-label">A taste of what you'll read</p>
            <h2 className="lp-h2">This is what arrives in your inbox.</h2>
          <div style={{ marginTop: 14, marginBottom: 32 }}>
            <Link href="/demo" style={{ color: "var(--ink-soft)", fontSize: "1.1575rem", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3 }}>
              See full demo page →
            </Link>
          </div>
            {/* Gercek gunluk e-postanin sade bir kopyasi (tarih yok). Ornek
                makaleler statik; tiklamak kayit akisina gider. */}
            <a href="/register/" className="lp-mail" onClick={handleSignupCta} aria-label="Sample Cogletta email — start reading">
              <span className="lp-mail-head">
                <span className="lp-mail-top">
                  <span className="lp-mail-brand">Cogletta</span>
                </span>
                <span className="lp-mail-h">Good morning.</span>
                <span className="lp-mail-intro">Three thoughtful reads, selected for your morning.</span>
                <span className="lp-mail-chips">
                  {INBOX_SAMPLE.map(a => (
                    <span key={a.cat} className="lp-mail-chip">{categoryLabel(a.cat)}</span>
                  ))}
                </span>
                <span className="lp-mail-dash">Open in your dashboard →</span>
              </span>
              {INBOX_SAMPLE.map((a, i) => (
                <span key={a.title} className={`lp-mail-item${i > 0 ? " lp-mail-item-rule" : ""}`}>
                  <span className="lp-mail-cat">{categoryLabel(a.cat)}</span>
                  <span className="lp-mail-title">{a.title}</span>
                  <span className="lp-mail-meta">{a.source} · {a.minutes} min read</span>
                  <span className="lp-mail-sum">{a.summary}</span>
                  <span className="lp-mail-read">Read full article →</span>
                </span>
              ))}
            </a>
          </div>
        </div>



        {/* SUPPORT OUR MISSION */}
        <section className="lp-section" style={{ maxWidth: 760 }}>
          <div className="lp-support">
            <HeartHandshake size={30} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
            <p className="lp-label lp-accent-label" style={{ margin: "14px 0 8px" }}>Become a Cogletta Patron</p>
            <h2 className="lp-support-title">Help us build a more curious world.</h2>
            <p className="lp-support-body">
              If you believe thoughtful reading matters, help us keep Cogletta independent, accessible, and growing.
            </p>
            <Link href="/support/" className="lp-support-link">Support our mission →</Link>
          </div>
        </section>

        {/* BOTTOM CTA */}
        <div className="lp-cta-bottom">
          <h2>Start your morning ritual.</h2>
          
          <a href="/register/" className="lp-cta" onClick={handleSignupCta}>
            Try the full Cogletta experience →
          </a>
          <span className="lp-note">Takes 30 seconds to set up</span>
        </div>

        {/* FOOTER */}
        <footer className="lp-footer">
          <p>© 2026 Cogletta · 3 articles + 2 podcasts every morning</p>
          <p>
            <Link href="/login">Sign in</Link>
            {" · "}
            <Link href="/essays">Essays</Link>
            {" · "}
            <Link href="/legal">Terms</Link>
            {" · "}
            <Link href="/legal">Privacy</Link>
            {" · "}
            <a href="mailto:read@cogletta.com">read@cogletta.com</a>
          </p>
        </footer>

      </div>
    </>
  );
}
