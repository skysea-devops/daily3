// app-frontend/src/app/register/page.tsx
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/cognito";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import {
  BookOpen,
  Check,
  Compass,
  HeartHandshake,
  Headphones,
  Layers,
  PenLine,
  SlidersHorizontal,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";

// Kayıt→doğrulama→giriş zinciri boyunca Pro niyetini taşır (yeni sekmede
// açılan doğrulama linkine dayanıklı olması için localStorage; 1 saat geçerli).
// Tek plan (yıllık): billing her zaman "yearly".
function setPlanIntent(billing: "yearly") {
  try {
    localStorage.setItem("cogletta_plan_intent", JSON.stringify({ billing, exp: Date.now() + 3600_000 }));
  } catch {}
}

/**
 * Sayfanın gösterdiği 4 farklı kullanıcı durumu.
 *
 * Eskiden bu sayfa herkese aynı "yeni ziyaretçi" fiyat sayfası gibi davranıyordu:
 * denemesi bitmiş, giriş yapmış bir kullanıcı bile "Start my 14-day free trial →"
 * butonunu görüyordu. Buton onu kayıt modalına götürüyor, yani mevcut hesabı
 * varken yeni hesap açmaya çağırıyordu — hem yanıltıcı hem de deneme kötüye
 * kullanımına davetiye.
 *
 * Not: arayüzde gizlemek TEK BAŞINA yeterli değil. Asıl kontrol backend'de:
 * deneme hakkı e-posta seviyesinde bir defterde tutuluyor (bkz.
 * app-backend/shared/trial-ledger.ts) ve /me/profile efektif planı dönüyor.
 */
type ViewerState = "loading" | "guest" | "trial" | "free" | "pro";

// Sol sütun: yeni kullanıcı 14 gün boyunca tam Pro deneyimini ücretsiz kullanır,
// ardından otomatik olarak Free plana geçer. Sağ sütun: Pro deneyimini kesintisiz sürdürür.
type Feature = { Icon: LucideIcon; text: string };

// Essays herkese açık (üyelik bile gerekmez); Free'nin parçası olarak listelenir.
const FREE_FEATURES: Feature[] = [
  { Icon: BookOpen, text: "1 curated article every day" },
  { Icon: Headphones, text: "1 daily podcast recommendation" },
  { Icon: Compass, text: "Discover different topics" },
  { Icon: PenLine, text: "Full access to Cogletta Essays" },
];

const PRO_FEATURES: Feature[] = [
  { Icon: Check, text: "Everything in Free" },
  { Icon: Layers, text: "Choose 3 topics that interest you" },
  { Icon: BookOpen, text: "3 curated articles every day" },
  { Icon: Headphones, text: "2 daily podcast recommendations" },
  { Icon: SlidersHorizontal, text: "Personalized sub-topics" },
  { Icon: Sun, text: "Sunday Supplement" },
];

const input: React.CSSProperties = {
  marginTop: 8,
  width: "100%",
  border: "1px solid var(--rule)",
  borderRadius: 10,
  padding: "12px 16px",
  fontSize: "0.9375rem",
  background: "var(--white)",
  color: "var(--ink)",
  outline: "none",
};

const label: React.CSSProperties = {
  fontSize: "0.8125rem",
  fontWeight: 600,
  color: "var(--ink-soft)",
};

const cardStyle: React.CSSProperties = {
  background: "var(--white)",
  border: "1px solid var(--rule)",
  borderRadius: 14,
  padding: "28px 24px 24px",
  display: "flex",
  flexDirection: "column",
};

/** Önerilen eylemin kartı (ziyaretçide deneme, diğerlerinde Pro) vurgulanır. */
const highlightCard: React.CSSProperties = { ...cardStyle, border: "1px solid var(--accent)" };

const primaryBtn: React.CSSProperties = {
  width: "100%",
  background: "var(--ink)",
  color: "var(--white)",
  border: "none",
  borderRadius: 10,
  padding: "13px 24px",
  fontSize: "0.9375rem",
  fontWeight: 600,
  cursor: "pointer",
};

const outlineBtn: React.CSSProperties = {
  width: "100%",
  background: "var(--white)",
  color: "var(--accent)",
  border: "1px solid var(--accent)",
  borderRadius: 10,
  padding: "12px 24px",
  fontSize: "0.9375rem",
  fontWeight: 500,
  cursor: "pointer",
};

const secondaryBtn: React.CSSProperties = {
  width: "100%",
  background: "none",
  color: "var(--ink-soft)",
  border: "1px solid var(--rule)",
  borderRadius: 10,
  padding: "11px 24px",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
};

const eyebrow: React.CSSProperties = {
  fontSize: "0.6875rem",
  fontWeight: 500,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "var(--accent)",
};

const cardTitle: React.CSSProperties = {
  fontSize: "1.25rem",
  fontWeight: 600,
  color: "var(--ink)",
  marginTop: 10,
  marginBottom: 10,
};

const cardSub: React.CSSProperties = { fontSize: "0.875rem", color: "var(--ink-soft)", margin: "-4px 0 14px" };
const price: React.CSSProperties = { fontSize: "1.75rem", fontWeight: 600, color: "var(--ink)" };
const priceNote: React.CSSProperties = { fontSize: "0.8125rem", color: "var(--ink-muted)", marginTop: 6 };
const divider: React.CSSProperties = { borderTop: "1px solid var(--rule)", margin: "18px 0 20px" };

const cardBody: React.CSSProperties = {
  fontSize: "0.875rem",
  color: "var(--ink-soft)",
  lineHeight: 1.65,
};

function FeatureList({ items, muted = false }: { items: Feature[]; muted?: boolean }) {
  return (
    <ul style={{ listStyle: "none", marginBottom: 24, display: "flex", flexDirection: "column", gap: 14 }}>
      {items.map(({ Icon, text }) => (
        <li key={text} style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Icon size={17} strokeWidth={1.6} color={muted ? "var(--ink-muted)" : "var(--ink-soft)"} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: "0.875rem", color: "var(--ink-soft)" }}>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function RegisterModal({ plan, onClose }: { plan: "free" | "pro"; onClose: () => void }) {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signUp(name, email, password);
      localStorage.setItem("pending_verification_email", email);
      localStorage.setItem("selected_plan", plan);
      router.push("/verify-email");
    } catch (err: any) {
      setError(err?.message || "Failed to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(26,23,20,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px",
      }}
    >
      <div style={{
        width: "100%", maxWidth: 440,
        background: "var(--white)",
        border: "1px solid var(--rule)",
        borderRadius: 16, padding: "40px 36px",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div>
            <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.5rem", fontWeight: 600, color: "var(--ink)" }}>
              Create your account
            </h2>
            <p style={{ fontSize: "0.875rem", color: "var(--ink-muted)", marginTop: 4 }}>
              Starting with <strong style={{ color: plan === "pro" ? "var(--accent)" : "var(--ink)" }}>
                {plan === "pro" ? "Pro" : "a 14-day Pro trial"}
              </strong>
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-muted)", lineHeight: 0, padding: 4 }}>
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <label style={label}>Name</label>
            <input style={input} type="text" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div>
            <label style={label}>Email</label>
            <input style={input} type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label style={label}>Password</label>
            <div style={{ position: "relative" }}>
              <input style={{ ...input, paddingRight: 44, boxSizing: "border-box" }} type={showPassword ? "text" : "password"} placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
              <button type="button" onClick={() => setShowPassword(s => !s)} tabIndex={-1} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--ink-muted)", display: "flex", alignItems: "center" }}>
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          {error && <p style={{ background: "#fef2f2", color: "#991b1b", padding: "12px 16px", borderRadius: 10, fontSize: "0.875rem" }}>{error}</p>}

          <button type="submit" disabled={loading} style={{
            background: plan === "pro" ? "var(--accent)" : "var(--ink)",
            color: "var(--white)", border: "none", borderRadius: 10,
            padding: "13px 24px", fontSize: "0.9375rem", fontWeight: 600,
            cursor: "pointer", opacity: loading ? 0.5 : 1,
          }}>
            {loading ? "Creating account..." : "Create account →"}
          </button>
        </form>

        <p style={{ marginTop: 20, textAlign: "center", fontSize: "0.875rem", color: "var(--ink-soft)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

function ProNotifyButton({ onStart, outline = false }: { onStart: (billing: "yearly") => void; outline?: boolean }) {
  const { user } = useAuth();
  const router = useRouter();

  // Checkout is always available (created by the backend). Visitors go through the
  // register modal; logged-in users go straight to the checkout hub.
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <button
        onClick={() => {
          if (user) { router.push("/checkout-complete?plan=yearly"); }
          else onStart("yearly");
        }}
        style={outline ? outlineBtn : { ...primaryBtn, background: "var(--accent)" }}
      >
        Become a Pro reader &rarr;
      </button>
    </div>
  );
}

// ─── Sol sütun kartları ───────────────────────────────────────────────────────

/** Ziyaretçi (giriş yapmamış) — deneme CTA'sı YALNIZCA burada gösterilir. */
/** Ziyaretçi: Cogletta Free. 14 günlük Pro denemesi Free üyeliğin hediyesi olarak sunulur
 *  (backend'deki deneme mekanizması değişmedi; yalnızca sunuş). */
function GuestFreeCard({ onStart }: { onStart: () => void }) {
  return (
    <div style={highlightCard}>
      <h2 style={cardTitle}>Cogletta Free</h2>
      <p style={cardSub}>A little discovery every day.</p>
      <span style={price}>$0</span>
      <p style={priceNote}>Free, always.</p>

      <div style={divider} />

      <FeatureList items={FREE_FEATURES} />

      <div style={{ flex: 1 }} />

      <button onClick={onStart} style={primaryBtn}>
        Start reading for free →
      </button>
      <p style={cardFootNote}>Includes 14 days of Pro. No credit card required.</p>
    </div>
  );
}

const cardFootNote: React.CSSProperties = {
  marginTop: 12,
  minHeight: "2.6em",
  textAlign: "center",
  fontSize: "0.8125rem",
  color: "var(--ink-soft)",
  lineHeight: 1.5,
};

/** Denemesi süren kullanıcı. */
function ActiveTrialCard({ daysLeft, onDashboard }: { daysLeft: number | null; onDashboard: () => void }) {
  const dayText =
    daysLeft === null ? "Your Pro trial is running"
    : daysLeft === 1  ? "1 day left"
    : `${daysLeft} days left`;

  return (
    <div style={cardStyle}>
      <div>
        <span style={eyebrow}>Your Pro trial is active</span>
        <h2 style={cardTitle}>{dayText}</h2>
        <p style={cardBody}>
          You already have the full Cogletta Pro experience. Your reading is waiting on the dashboard.
        </p>
      </div>

      <div style={divider} />

      <FeatureList items={PRO_FEATURES} />

      <div style={{ flex: 1 }} />

      <button onClick={onDashboard} style={primaryBtn}>
        Go to my dashboard →
      </button>
      <p style={{ marginTop: 10, textAlign: "center", fontSize: "0.75rem", color: "var(--ink-muted)" }}>
        When your trial ends you’ll move to the Free plan automatically
      </p>
    </div>
  );
}

/** Denemesi bitmiş / Free plandaki kullanıcı — deneme CTA'sı YOK. */
function FreePlanCard({ usedTrial, onDashboard }: { usedTrial: boolean; onDashboard: () => void }) {
  return (
    <div style={cardStyle}>
      <div>
        <span style={{ ...eyebrow, color: "var(--ink-muted)" }}>Your current plan</span>
        <h2 style={cardTitle}>You’re on the Free plan</h2>
        <p style={cardBody}>
          {usedTrial
            ? "Your Pro trial has ended, so you’re reading on the Free plan. The trial is a one-time thing — but Pro is here whenever you want it."
            : "You’re reading on the Free plan. Upgrade to Pro whenever you want the full experience."}
        </p>
      </div>

      <div style={divider} />

      <FeatureList items={FREE_FEATURES} muted />

      <div style={{ flex: 1 }} />

      <button onClick={onDashboard} style={primaryBtn}>
        Go to my dashboard →
      </button>
      <p style={{ marginTop: 10, textAlign: "center", fontSize: "0.75rem", color: "var(--ink-muted)" }}>
        Choose a Pro plan on the right to upgrade
      </p>
    </div>
  );
}

/** Ödeme yapmış Pro kullanıcı. */
function PaidProCard({ onDashboard, onManage }: { onDashboard: () => void; onManage: () => void }) {
  return (
    <div style={cardStyle}>
      <div>
        <span style={eyebrow}>Your current plan</span>
        <h2 style={cardTitle}>You’re on Cogletta Pro</h2>
        <p style={cardBody}>
          Thanks for supporting Cogletta. Everything below is already included in your subscription.
        </p>
      </div>

      <div style={divider} />

      <FeatureList items={PRO_FEATURES} />

      <div style={{ flex: 1 }} />

      <button onClick={onDashboard} style={{ ...primaryBtn, marginBottom: 10 }}>
        Go to my dashboard →
      </button>
      <button onClick={onManage} style={secondaryBtn}>
        Manage subscription
      </button>
    </div>
  );
}

/** Oturum yüklenirken iskelet — deneme CTA'sının bir an görünmesini engeller. */
function LoadingCard() {
  return (
    <div style={{ ...cardStyle, minHeight: 420, justifyContent: "center", alignItems: "center" }}>
      <p style={{ fontSize: "0.875rem", color: "var(--ink-muted)" }}>Loading your plan…</p>
    </div>
  );
}

// ─── Sayfa ────────────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const [modal, setModal] = useState<"free" | "pro" | null>(null);
  const router = useRouter();
  const { user, loading, plan, planSource, trialEndsAt, trial } = useAuth();

  // `plan` artık backend'in hesapladığı EFEKTİF plan: denemesi bitmiş kullanıcı
  // cron çalışmamış olsa bile burada "free" görünür.
  const state: ViewerState =
    loading                                    ? "loading"
    : !user                                    ? "guest"
    : plan === "pro" && planSource === "paid"  ? "pro"
    : plan === "pro" && planSource === "trial" ? "trial"
    :                                            "free";

  // Kalan gün: backend daysLeft dönüyor; dönmezse trialEndsAt'ten hesapla.
  const daysLeft = (() => {
    if (typeof trial?.daysLeft === "number") return trial.daysLeft;
    if (!trialEndsAt) return null;
    const diff = Date.parse(trialEndsAt) - Date.now();
    if (Number.isNaN(diff) || diff <= 0) return null;
    return Math.max(1, Math.ceil(diff / 86_400_000));
  })();

  const usedTrial = trial ? trial.status === "expired" : false;

  const heroCopy: Record<ViewerState, { eyebrow: string; title: string; body: string; note?: string }> = {
    loading: {
      eyebrow: "Cogletta",
      title:   "Your plan",
      body:    "One moment while we load your account.",
    },
    guest: {
      eyebrow: "",
      title:   "Make curiosity a daily habit.",
      body:    "Discover thoughtful articles, meaningful conversations, and new perspectives every day.",
      note:    "Start for free. Stay curious.",
    },
    trial: {
      eyebrow: "Your trial",
      title:   "You’re already reading with Pro.",
      body:    "Your 14-day trial is running. Keep Pro after it ends by choosing the Pro plan below.",
    },
    free: {
      eyebrow: "Your plan",
      title:   "Keep the full Cogletta experience.",
      body:    "You’re on Cogletta Free. Upgrade to Pro for three topics of your choice, three daily articles, two podcasts, and the Sunday Supplement.",
    },
    pro: {
      eyebrow: "Your plan",
      title:   "You’re on Cogletta Pro.",
      body:    "Everything is already included. You can change or cancel your plan any time from Settings.",
    },
  };

  const hero = heroCopy[state];

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <Navbar />
      {modal && <RegisterModal plan={modal} onClose={() => setModal(null)} />}

      {/* Hero */}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "56px 5vw 8px", textAlign: "center" }}>
        {hero.eyebrow && (
          <span style={{ display: "block", fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--accent)", marginBottom: 14 }}>
            {hero.eyebrow}
          </span>
        )}
        <h1 style={{ fontSize: "clamp(1.5rem, 3vw, 1.875rem)", fontWeight: 600, color: "var(--ink)", marginBottom: 12, lineHeight: 1.25 }}>
          {hero.title}
        </h1>
        <p style={{ fontSize: "1rem", color: "var(--accent)", maxWidth: 520, margin: "0 auto", lineHeight: 1.6 }}>
          {hero.body}
        </p>
        {hero.note && (
          <p style={{ fontSize: "0.875rem", color: "var(--ink-muted)", marginTop: 10 }}>{hero.note}</p>
        )}
      </div>

      {/* Plans */}
      <div style={{ maxWidth: 820, margin: "0 auto", padding: "28px 5vw 56px" }}>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" }}>

          {/* Sol sütun — kullanıcının mevcut durumu */}
          {state === "loading" && <LoadingCard />}
          {state === "guest"   && <GuestFreeCard onStart={() => setModal("free")} />}
          {state === "trial"   && <ActiveTrialCard daysLeft={daysLeft} onDashboard={() => router.push("/dashboard")} />}
          {state === "free"    && <FreePlanCard usedTrial={usedTrial} onDashboard={() => router.push("/dashboard")} />}
          {state === "pro"     && <PaidProCard onDashboard={() => router.push("/dashboard")} onManage={() => router.push("/settings")} />}

          {/* Pro */}
          <div id="pro" style={state === "guest" ? cardStyle : highlightCard}>
            {state !== "guest" && (
              <span style={eyebrow}>{state === "pro" ? "Your plan" : "Yearly membership"}</span>
            )}
            <h2 style={cardTitle}>Cogletta Pro</h2>
            <p style={cardSub}>A reading experience shaped around you.</p>
            {state === "pro" ? (
              <p style={priceNote}>You’re all set. Everything below is included.</p>
            ) : (
              <>
                <span>
                  <span style={price}>$48</span>
                  <span style={{ fontSize: "0.875rem", color: "var(--ink-muted)", marginLeft: 6 }}>/ year</span>
                </span>
                <p style={priceNote}>$4/month, billed yearly.</p>
              </>
            )}

            <div style={divider} />

            <FeatureList items={PRO_FEATURES} />

            <div style={{ flex: 1 }} />

            {/* Zaten ödeme yapmış kullanıcıya checkout gösterme — ikinci abonelik
                backend'de zaten engelleniyor, arayüzde de teklif edilmemeli. */}
            {state === "pro" ? (
              <button onClick={() => router.push("/settings")} style={secondaryBtn}>
                Manage subscription
              </button>
            ) : state === "loading" ? (
              <div style={{ height: 46 }} />
            ) : (
              <ProNotifyButton
                outline={state === "guest"}
                onStart={(billing) => { setPlanIntent(billing); setModal("pro"); }}
              />
            )}
            {/* Sol karttaki notla aynı yükseklik: iki buton aynı hizada kalır. */}
            {state === "guest" && <p style={cardFootNote}>Cancel anytime from Settings.</p>}
          </div>
        </div>

        {/* Patron: üçüncü bir fiyat kartı değil, ayrı bir destek alanı. */}
        {state !== "loading" && (
          <div style={{ marginTop: 28, background: "var(--paper-warm)", borderRadius: 14, padding: "28px 24px", textAlign: "center" }}>
            <HeartHandshake size={28} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
            <p style={{ ...eyebrow, display: "block", margin: "12px 0 6px" }}>Become a Cogletta Patron</p>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, color: "var(--ink)", margin: "0 0 8px" }}>
              Help us build a more curious world.
            </h2>
            <p style={{ fontSize: "0.9375rem", color: "var(--ink-soft)", lineHeight: 1.6, maxWidth: 460, margin: "0 auto 14px" }}>
              If you believe thoughtful reading matters, help us keep Cogletta independent, accessible, and growing.
            </p>
            <Link href="/support/" style={{ fontSize: "0.9375rem", fontWeight: 600, color: "var(--accent)", textDecoration: "none", borderBottom: "1px solid currentColor" }}>
              Support our mission →
            </Link>
          </div>
        )}

        {state === "guest" && (
          <p style={{ marginTop: 28, textAlign: "center", fontSize: "0.875rem", fontWeight: 600, color: "var(--ink)" }}>
            Independent publishing. Meaningful reading. A shared purpose.
          </p>
        )}

        <p style={{ marginTop: 24, textAlign: "center", fontSize: "0.875rem", color: "var(--ink-muted)" }}>
          {state === "guest" ? (
            <>
              Already have an account?{" "}
              <Link href="/login" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
            </>
          ) : state === "loading" ? null : (
            <>
              Manage your account in{" "}
              <Link href="/settings" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>Settings</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
