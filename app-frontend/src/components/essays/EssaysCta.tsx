"use client";

// src/components/essays/EssaysCta.tsx
//
// Deneme listesi / konu sayfası sonundaki kayıt kutusu. Statik HTML misafir
// metnini taşır; hydrate olunca giriş yapmış kullanıcıya uygun hedef gösterilir.

import Link from "next/link";
import { useState, FormEvent } from "react";
import RegisterModal from "@/components/RegisterModal";
import { useAuth } from "@/lib/auth-context";
import styles from "@/app/essays/essays.module.css";

export default function EssaysCta({ topicLabel, variant }: { topicLabel?: string; variant?: "essay" }) {
  const { user, loading } = useAuth();
  const signedIn = !loading && Boolean(user);

  // Her denemenin sonunda: denemeler herkese açık, kayıt çağrısı burada.
  if (variant === "essay") {
    if (signedIn) return null;
    return <EssayInlineSignup />;
  }

  if (topicLabel) {
    return (
      <div className={styles.cta}>
        <p className={styles.ctaText}>
          <strong>Get {topicLabel} reading every morning.</strong>
          Cogletta picks thoughtful articles and podcasts on {topicLabel.toLowerCase()} and delivers them to your inbox
          each morning.
        </p>
        <Link href={signedIn ? "/interests/" : "/register/"} className={styles.btn}>
          {signedIn ? "Add this topic →" : "Start reading for free →"}
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.cta}>
      <p className={styles.ctaText}>
        <strong>{signedIn ? "Your daily picks are waiting." : "Read more of what interests you."}</strong>
        Cogletta brings you thoughtful articles and podcasts on the topics you care about, every morning.
      </p>
      <Link href={signedIn ? "/dashboard/" : "/register/"} className={styles.btn}>
        {signedIn ? "Go to your dashboard →" : "Start reading for free →"}
      </Link>
    </div>
  );
}

/**
 * Deneme sonu satır içi kayıt: okur e-postasını burada yazar, kayıt penceresi
 * e-posta dolu açılır (Cognito şifre istediği için ad + şifre orada girilir).
 */
function EssayInlineSignup() {
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setOpen(true);
  }

  return (
    <div className={`${styles.cta} ${styles.ctaEssay} ${styles.ctaInline}`}>
      <p className={styles.ctaText}>
        <strong>Curiosity doesn’t have to end here.</strong>
        Discover thoughtful articles and fresh perspectives every morning with Cogletta.
      </p>
      <form onSubmit={handleSubmit} className={styles.inlineForm}>
        <label htmlFor="essay-signup-email" className={styles.srOnly}>Email address</label>
        <input
          id="essay-signup-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={styles.inlineInput}
        />
        <button type="submit" className={styles.btn} style={{ border: "none", cursor: "pointer" }}>
          Start my free trial →
        </button>
      </form>
      <span className={styles.ctaNote}>14 days of the full Cogletta experience. No credit card.</span>
      {open && <RegisterModal initialEmail={email} onClose={() => setOpen(false)} />}
    </div>
  );
}
