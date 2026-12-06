"use client";

// src/components/essays/EssaysCta.tsx
//
// Deneme listesi / konu sayfası sonundaki kayıt kutusu. Statik HTML misafir
// metnini taşır; hydrate olunca giriş yapmış kullanıcıya uygun hedef gösterilir.

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import styles from "@/app/essays/essays.module.css";

export default function EssaysCta({ topicLabel, variant }: { topicLabel?: string; variant?: "essay" }) {
  const { user, loading } = useAuth();
  const signedIn = !loading && Boolean(user);

  // Her denemenin sonunda: denemeler herkese açık, kayıt çağrısı burada.
  if (variant === "essay") {
    if (signedIn) return null;
    return (
      <div className={`${styles.cta} ${styles.ctaEssay}`}>
        <p className={styles.ctaText}>
          <strong>Curiosity doesn’t have to end here.</strong>
          Discover thoughtful articles and fresh perspectives every morning with Cogletta.
        </p>
        <div className={styles.ctaAction}>
          <Link href="/register/" className={styles.btn}>
            Start reading for free →
          </Link>
          <span className={styles.ctaNote}>No credit card. Just curiosity.</span>
        </div>
      </div>
    );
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
