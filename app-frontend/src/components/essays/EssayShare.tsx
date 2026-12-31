"use client";

// src/components/essays/EssayShare.tsx
//
// Deneme paylaşım kartı: linki kopyala + X, Threads, LinkedIn, e-posta.
// Mobilde (Web Share API varsa) cihazın kendi paylaşım menüsü de sunulur.
// Her kanalın linki UTM etiketlidir (utm_source=<kanal>&utm_medium=share&
// utm_campaign=essay) — Analytics'te hangi paylaşımdan okur geldiği görünür.

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, Mail, Share2 } from "lucide-react";

const SITE_URL = "https://cogletta.com";
const noopSubscribe = () => () => {};

function shareUrl(path: string, source: string): string {
  const u = new URL(path, SITE_URL);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", "share");
  u.searchParams.set("utm_campaign", "essay");
  return u.toString();
}

export default function EssayShare({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  // Statik HTML'de (sunucu anlık görüntüsü) buton yok; tarayıcıda destek varsa gösterilir.
  const canNativeShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );

  const text = `${title} — Cogletta Essays`;
  const links = [
    {
      label: "X",
      href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl(path, "x"))}`,
    },
    {
      label: "Threads",
      href: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${shareUrl(path, "threads")}`)}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl(path, "linkedin"))}`,
    },
  ];
  const mailHref = `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(
    `I thought you might enjoy this essay:\n\n${title}\n${shareUrl(path, "email")}`,
  )}`;

  async function handleCopy() {
    const url = shareUrl(path, "copy");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  async function handleNative() {
    try {
      await navigator.share({ title: text, url: shareUrl(path, "native") });
    } catch {
      // Kullanıcı iptal etti — sessiz geç.
    }
  }

  const btn: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 14px",
    borderRadius: 8,
    border: "1px solid var(--rule)",
    background: "none",
    fontSize: "0.8125rem",
    fontWeight: 600,
    color: "var(--ink-soft)",
    cursor: "pointer",
    textDecoration: "none",
    lineHeight: 1.2,
  };

  return (
    <div
      style={{
        background: "var(--white)",
        border: "1px solid var(--rule)",
        borderRadius: 12,
        padding: "16px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
      }}
    >
      <div style={{ flex: "1 1 200px" }}>
        <p style={{ fontFamily: "'Lora', serif", fontSize: "0.9375rem", fontWeight: 600, color: "var(--ink)", margin: 0 }}>
          Enjoyed this essay?
        </p>
        <p style={{ fontSize: "0.8125rem", color: "var(--ink-muted)", margin: "2px 0 0", lineHeight: 1.5 }}>
          Share it with someone who loves a good read.
        </p>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {canNativeShare && (
          <button type="button" onClick={handleNative} style={btn}>
            <Share2 size={14} strokeWidth={2} aria-hidden="true" /> Share
          </button>
        )}
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" style={btn}>
            {l.label}
          </a>
        ))}
        <a href={mailHref} style={btn} aria-label="Share by email">
          <Mail size={14} strokeWidth={2} aria-hidden="true" /> Email
        </a>
        <button
          type="button"
          onClick={handleCopy}
          style={{ ...btn, background: copied ? "var(--ink)" : "none", color: copied ? "var(--white)" : "var(--ink-soft)" }}
        >
          {copied ? (
            <><Check size={14} strokeWidth={2.2} aria-hidden="true" /> Copied</>
          ) : (
            <><Link2 size={14} strokeWidth={2} aria-hidden="true" /> Copy link</>
          )}
        </button>
      </div>
    </div>
  );
}
