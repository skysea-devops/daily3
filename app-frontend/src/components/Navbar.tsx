"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useState, useRef, useEffect } from "react";

export default function Navbar() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false); // user dropdown (Settings / Sign out)
  const [navOpen, setNavOpen] = useState(false);   // mobile hamburger (nav links)
  const menuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  function handleSignOut() {
    signOut();
    router.push("/");
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(t)) setMenuOpen(false);
      if (navRef.current && !navRef.current.contains(t)) setNavOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header style={{
      borderBottom: "1px solid var(--rule)",
      background: "var(--paper)",
      position: "sticky",
      top: 0,
      zIndex: 100,
    }}>
      {/* Mobil: nav linklerini gizle, hamburger'i goster, uzun kullanici adini kis. */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 640px) {
          .cg-navlinks { display: none !important; }
          .cg-hamburger { display: block !important; }
          .cg-username { display: none !important; }
        }
      ` }} />

      <div style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: "0 5vw",
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <Link href="/" style={{
          fontFamily: "'Lora', serif",
          fontWeight: 600,
          fontSize: "1.05rem",
          color: "var(--ink)",
          textDecoration: "none",
          letterSpacing: "0.02em",
        }}>
          Cogletta
        </Link>

        <nav
          aria-busy={loading}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 12,
            minWidth: "min(390px, 60vw)",
            minHeight: 36,
          }}
        >
          {loading ? (
            <div
              aria-hidden="true"
              style={{ width: "100%", height: 36, visibility: "hidden" }}
            />
          ) : user ? (
            <>
              {/* Desktop nav links (mobilde gizli) */}
              <div className="cg-navlinks" style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <Link href="/dashboard" style={navLink}>Dashboard</Link>
                <Link href="/essays" style={navLink}>Essays</Link>
                <Link href="/interests" style={navLink}>Lenses</Link>
                <Link href="/support" style={navLink}>Support</Link>
              </div>

              {/* Hamburger (yalnizca mobilde gorunur) */}
              <div ref={navRef} className="cg-hamburger" style={{ position: "relative", display: "none" }}>
                <button
                  onClick={() => setNavOpen(o => !o)}
                  aria-label="Menu"
                  aria-expanded={navOpen}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "center",
                    width: 38, height: 34,
                    background: "var(--white)",
                    border: "1px solid var(--rule)",
                    borderRadius: 20,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </svg>
                </button>

                {navOpen && (
                  <div style={dropdownPanel}>
                    <Link href="/dashboard" onClick={() => setNavOpen(false)} style={dropdownItem}>Dashboard</Link>
                    <Link href="/essays" onClick={() => setNavOpen(false)} style={dropdownItem}>Essays</Link>
                    <Link href="/interests" onClick={() => setNavOpen(false)} style={dropdownItem}>Lenses</Link>
                    <Link href="/support" onClick={() => setNavOpen(false)} style={dropdownItem}>Support</Link>
                  </div>
                )}
              </div>

              {/* User dropdown */}
              <div ref={menuRef} style={{ position: "relative" }}>
                <button
                  onClick={() => setMenuOpen(o => !o)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    background: "var(--white)",
                    border: "1px solid var(--rule)",
                    borderRadius: 20,
                    padding: "5px 12px 5px 6px",
                    cursor: "pointer",
                    fontSize: "0.8125rem",
                    color: "var(--ink)",
                    fontWeight: 500,
                  }}
                >
                  <div style={{
                    width: 24, height: 24, borderRadius: "50%",
                    background: "var(--ink)", color: "var(--white)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "0.75rem", fontWeight: 700, flexShrink: 0,
                  }}>
                    {user.email[0].toUpperCase()}
                  </div>
                  <span className="cg-username">{user.email.split("@")[0]}</span>
                </button>

                {menuOpen && (
                  <div style={{
                    position: "absolute", top: "calc(100% + 8px)", right: 0,
                    background: "var(--white)",
                    border: "1px solid var(--rule)",
                    borderRadius: 10,
                    minWidth: 180,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                    overflow: "hidden",
                    zIndex: 200,
                  }}>
                    <div style={{
                      padding: "10px 16px",
                      borderBottom: "1px solid var(--rule)",
                      fontSize: "0.8125rem",
                      color: "var(--ink-muted)",
                    }}>
                      {user.email}
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setMenuOpen(false)}
                      style={{
                        display: "block",
                        padding: "10px 16px",
                        fontSize: "0.875rem",
                        color: "var(--ink-soft)",
                        textDecoration: "none",
                      }}
                    >
                      Settings
                    </Link>
                    <button
                      onClick={handleSignOut}
                      style={{
                        display: "block", width: "100%",
                        textAlign: "left",
                        padding: "10px 16px",
                        background: "none",
                        borderTop: "1px solid var(--rule)",
                        border: "none",
                        fontSize: "0.875rem", color: "var(--ink-soft)",
                        cursor: "pointer",
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Misafir de denemeleri gezebilir; kilitli olanlarda paywall çıkar. */}
              {/* Ana sayfadaki Lens kartlarina iner; masaustunde. */}
              <Link href="/#lenses" style={navLink} className="cg-navlinks">Lenses</Link>
              <Link href="/essays" style={navLink}>Essays</Link>
              {/* Dar ekranda yer yok: misafir menüsünde Support yalnızca masaüstünde. */}
              <Link href="/support" style={navLink} className="cg-navlinks">Support</Link>
              <Link href="/login" style={navLink}>Sign in</Link>
              <Link href="/register" style={navBtn}>Start reading</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

const navLink: React.CSSProperties = {
  fontSize: "0.875rem",
  color: "var(--ink-soft)",
  textDecoration: "none",
  fontFamily: "Inter, sans-serif",
};

const navBtn: React.CSSProperties = {
  fontSize: "0.875rem",
  fontWeight: 600,
  color: "var(--white)",
  background: "var(--ink)",
  padding: "8px 18px",
  borderRadius: 6,
  textDecoration: "none",
  fontFamily: "Inter, sans-serif",
};

const dropdownPanel: React.CSSProperties = {
  position: "absolute", top: "calc(100% + 8px)", right: 0,
  background: "var(--white)",
  border: "1px solid var(--rule)",
  borderRadius: 10,
  minWidth: 170,
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
  overflow: "hidden",
  zIndex: 200,
};

const dropdownItem: React.CSSProperties = {
  display: "block",
  padding: "11px 16px",
  fontSize: "0.9375rem",
  color: "var(--ink-soft)",
  textDecoration: "none",
  borderBottom: "1px solid var(--rule)",
  fontFamily: "Inter, sans-serif",
};
