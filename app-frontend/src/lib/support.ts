// src/lib/support.ts
// Patron desteği. Ödeme şimdilik Kreosus kampanyasında alınıyor; seviyeler oradaki
// ödüllerle aynı tutulmalı (https://kreosus.com/cogletta/about).
// Patron statüsü abonelikten bağımsızdır: bir okur hem Pro hem Patron olabilir.

export const KREOSUS_URL = "https://kreosus.com/cogletta";

export const SUPPORT_TIERS = [
  { name: "Patron", price: "$100", perk: "3 years of Cogletta Pro" },
  { name: "Founding Patron", price: "$500", perk: "3 years of Pro & Hall of Fame" },
] as const;
