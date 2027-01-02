// app-backend/lambdas/articles/daily-trigger/activation.ts
//
// Gün 3 aktivasyon e-postası — saf fonksiyonlar (test edilebilir, AWS'siz).

/** Gun 3 aktivasyon e-postasi: denemenin kacinci gununden itibaren, kacinci gunune kadar. */
export const ACTIVATION_MIN_DAY = 3;
export const ACTIVATION_MAX_DAY = 5; // haric — 1 gunluk cron aksamasini tolere eder, eskilere gitmez
/** Bu tarihten once baslayan denemelere Gun 3 e-postasi gitmez (geriye donuk gonderim yok). */
export const ACTIVATION_EMAIL_SINCE = "2027-01-02T00:00:00Z";

export function activationDue(u: {
  email?: string;
  trialStartedAt?: string;
  activationEmailSentAt?: string;
}, trialActive: boolean, paid: boolean, now: number): boolean {
  if (!trialActive || paid || !u.email || u.activationEmailSentAt || !u.trialStartedAt) return false;
  const started = Date.parse(u.trialStartedAt);
  if (!Number.isFinite(started) || started < Date.parse(ACTIVATION_EMAIL_SINCE)) return false;
  const day = Math.floor((now - started) / 86_400_000);
  return day >= ACTIVATION_MIN_DAY && day < ACTIVATION_MAX_DAY;
}

export function buildActivationEmail(appUrl: string): { subject: string; html: string; text: string } {
  const subject = "A small setting that makes Cogletta better";
  const paras = [
    "Hi,",
    "You&rsquo;ve had a few mornings with Cogletta now. One thing that&rsquo;s easy to miss: each lens has Focus Areas. Pick a few, and your daily selection leans toward what you actually care about within that lens.",
    `You can set them here: <a href="${appUrl}/interests/">${appUrl}/interests/</a>`,
    `And if Cogletta already feels like part of your morning, there&rsquo;s no need to wait for the trial to end. A Cogletta Reader membership is $36 a year, about $3 a month: <a href="${appUrl}/settings/">${appUrl}/settings/</a>`,
    "If something isn&rsquo;t clicking, or a lens feels off, just reply and tell me. I read every message.",
    "&mdash; Ismail",
  ];
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${subject}</title></head>
<body style="margin:0;padding:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#111827;">
<div style="max-width:560px;">
${paras.map(p => `<p style="margin:0 0 14px;">${p}</p>`).join("\n")}
</div>
</body></html>`;
  const text = `Hi,

You've had a few mornings with Cogletta now. One thing that's easy to miss: each lens has Focus Areas. Pick a few, and your daily selection leans toward what you actually care about within that lens.

You can set them here: ${appUrl}/interests/

And if Cogletta already feels like part of your morning, there's no need to wait for the trial to end. A Cogletta Reader membership is $36 a year, about $3 a month: ${appUrl}/settings/

If something isn't clicking, or a lens feels off, just reply and tell me. I read every message.

— Ismail`;
  return { subject, html, text };
}
