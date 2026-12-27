// =====================================================================
// PASAPORT SÜRESİ
// ---------------------------------------------------------------------
// Pasaport, turun gidiş tarihinden sonra en az 6 ay geçerli olmalı.
// Biten turlarda uyarı verilmez.
// =====================================================================

import { turGecmisMi, type TurPaketi } from "../components/TurHesaplayici";

const EN_AZ_AY = 6;

const isoYaz = (y: number, a: number, g: number) =>
  `${y}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`;

/** Kısa uyarı metni; sorun yoksa boş döner */
export const pasaportSureUyarisi = (
  bitis: string | undefined,
  tur: TurPaketi | undefined
): "" | "süresi dolmuş" | "süre yetmiyor" => {
  const bitisIso = (bitis || "").match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (!bitisIso || (tur && turGecmisMi(tur))) return "";

  const b = new Date();
  if (bitisIso < isoYaz(b.getFullYear(), b.getMonth() + 1, b.getDate())) return "süresi dolmuş";

  const g = (tur?.baslangicTarihi || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!g) return "";
  const ayToplam = Number(g[2]) - 1 + EN_AZ_AY;
  const yil = Number(g[1]) + Math.floor(ayToplam / 12);
  const ay = (ayToplam % 12) + 1;
  // 31 Ağustos + 6 ay = Şubat'ın son günü
  const gun = Math.min(Number(g[3]), new Date(yil, ay, 0).getDate());
  return bitisIso < isoYaz(yil, ay, gun) ? "süre yetmiyor" : "";
};
