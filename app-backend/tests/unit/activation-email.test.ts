// app-backend/tests/unit/activation-email.test.ts
//
// Gün 3 aktivasyon e-postası — uygunluk penceresi ve metin (node:test).

import { test } from "node:test";
import assert from "node:assert/strict";
import { activationDue, buildActivationEmail, ACTIVATION_EMAIL_SINCE } from "../../lambdas/articles/daily-trigger/activation";

const DAY = 86_400_000;
const base = Date.parse("2027-02-01T09:30:00Z");
const user = (startOffsetDays: number, extra: Record<string, unknown> = {}) => ({
  email: "r@example.com",
  trialStartedAt: new Date(base - startOffsetDays * DAY).toISOString(),
  ...extra,
});

test("gonderim penceresi: 3. ve 4. gun evet, 2 ve 5 hayir", () => {
  assert.equal(activationDue(user(2.9), true, false, base), false);
  assert.equal(activationDue(user(3), true, false, base), true);
  assert.equal(activationDue(user(4.9), true, false, base), true);
  assert.equal(activationDue(user(5), true, false, base), false);
});

test("deneme aktif degil, odemis, e-postasi yok ya da zaten gonderilmis: hayir", () => {
  assert.equal(activationDue(user(3), false, false, base), false);
  assert.equal(activationDue(user(3), true, true, base), false);
  assert.equal(activationDue(user(3, { email: undefined }), true, false, base), false);
  assert.equal(activationDue(user(3, { activationEmailSentAt: "2027-01-30T00:00:00Z" }), true, false, base), false);
  assert.equal(activationDue({ email: "r@example.com" }, true, false, base), false);
});

test("esik tarihinden once baslayan denemelere geriye donuk gitmez", () => {
  const since = Date.parse(ACTIVATION_EMAIL_SINCE);
  const before = { email: "r@example.com", trialStartedAt: new Date(since - 1000).toISOString() };
  assert.equal(activationDue(before, true, false, since + 3.5 * DAY), false);
  const after = { email: "r@example.com", trialStartedAt: new Date(since + 1000).toISOString() };
  assert.equal(activationDue(after, true, false, since + 3.5 * DAY), true);
});

test("metin: dogru linkler, fiyat, imza; Pro yok", () => {
  const { subject, html, text } = buildActivationEmail("https://cogletta.com");
  assert.ok(subject.length > 0);
  for (const body of [html, text]) {
    assert.ok(body.includes("https://cogletta.com/interests/"));
    assert.ok(body.includes("https://cogletta.com/settings/"));
    assert.ok(body.includes("$36 a year"));
    assert.ok(!/\bPro\b/.test(body));
  }
  assert.ok(text.trim().endsWith("— Ismail"));
});
