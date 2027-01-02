// app-frontend/src/lib/next-path.ts
//
// Giriş sonrası dönüş adresi (?next=). E-postadaki /settings/ veya /interests/
// linkine oturumu kapalıyken tıklayan okur, girişten sonra o sayfaya döner.
// Yalnızca site içi yollar kabul edilir (açık yönlendirme yok).

const ALLOWED = ["/settings", "/interests", "/dashboard", "/checkout-complete"];

export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  const path = raw.split(/[?#]/)[0];
  return ALLOWED.some(p => path === p || path === `${p}/`) ? raw : null;
}

export function nextFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

export function loginUrlFor(pathWithSearch: string): string {
  const next = safeNextPath(pathWithSearch);
  return next ? `/login/?next=${encodeURIComponent(next)}` : "/login/";
}
