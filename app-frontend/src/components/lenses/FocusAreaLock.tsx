"use client";

// Focus Area etiketleri herkese gorunur (kapsam botlar icin de acik), ama
// filtreleme ve gunluk seckiler Pro'ya ozel: tiklayinca Pro penceresi acilir.

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "@/app/lenses/lenses.module.css";

export default function FocusAreaLock({ lensLabel, focusAreas }: { lensLabel: string; focusAreas: string[] }) {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <ul className={styles.focusList} aria-label={`${lensLabel} focus areas`}>
        {focusAreas.map((f) => (
          <li key={f}>
            <button type="button" className={styles.focusPill} onClick={() => setOpen(f)} aria-haspopup="dialog">
              {f}
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <div className={styles.lockBackdrop} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div className={styles.lockDialog} role="dialog" aria-modal="true" aria-labelledby="lock-title">
            <button type="button" className={styles.lockClose} aria-label="Close" onClick={() => setOpen(null)} autoFocus>×</button>
            <p className={styles.eyebrow}>Membership benefits</p>
            <h2 id="lock-title" className={styles.lockTitle}>Filter by focus area &amp; unlock daily picks</h2>
            <p className={styles.lockText}>
              As a Cogletta Reader, you choose three lenses and fine-tune them with focus areas like <strong>{open}</strong>.
              Every morning brings three articles and two podcasts matched to them, plus the Sunday Supplement.
            </p>
            <Link href="/register/" className={styles.cta}>Try the full Cogletta experience →</Link>
          </div>
        </div>
      )}
    </>
  );
}
