// =====================================================================
// YOLCU TAHSİLATI ↔ KASA HAREKETİ EŞLEŞTİRME
// ---------------------------------------------------------------------
// Yolcu kartındaki "ödenen" tutar ile kasadaki "Tahsilat" hareketlerini
// birbirine bağlayan kurallar. Buradaki fonksiyonlar sadece hesap yapar;
// kaydetme işini page.tsx ve KasaYonetimi.tsx yapar.
// =====================================================================

import type { Islem } from "../components/KasaYonetimi";
import type { TurPaketi, Umreci } from "../components/TurHesaplayici";
import { yeniId } from "./kimlik";

export const kasaMetinNorm = (s: string) =>
  (s || "")
    .replace(/[İIı]/g, "i")
    .replace(/[Ğğ]/g, "g")
    .replace(/[Üü]/g, "u")
    .replace(/[Şş]/g, "s")
    .replace(/[Öö]/g, "o")
    .replace(/[Çç]/g, "c")
    .toLowerCase()
    .trim();

const aciklamadanAd = (aciklama: string) =>
  kasaMetinNorm(
    (aciklama || "")
      .replace(/\s+Tur Ödemesi$/i, "")
      .replace(/\s+Ödeme Düzeltme \/ İade$/i, "")
  );

/** Hareket bu yolcunun tahsilatı mı? Eski kayıtlarda umreciId yok; ad + tur ile bulunur. */
const yolcununTahsilatiMi = (
  islem: Islem,
  yolcuId: number,
  adlar: string[],
  turAdlari: string[]
): boolean => {
  if (islem.yontem !== "Tahsilat" && islem.kategori !== "Ödeme İadesi") return false;
  if (islem.umreciId !== undefined) return islem.umreciId === yolcuId;
  return (
    adlar.map(kasaMetinNorm).includes(aciklamadanAd(islem.aciklama)) &&
    turAdlari.map(kasaMetinNorm).includes(kasaMetinNorm(islem.tur))
  );
};

export const tahsilatKaydiUret = (
  yolcu: Umreci,
  turAdi: string,
  tutarUsd: number
): Islem => ({
  id: yeniId(),
  tarih: new Date().toLocaleDateString("tr-TR"),
  tip: "Gelir",
  kategori: "Umreci Tur Tahsilatı",
  aciklama: yolcu.adSoyad + " Tur Ödemesi",
  tur: turAdi,
  tutar: tutarUsd,
  doviz: "USD",
  yontem: "Tahsilat",
  umreciId: yolcu.id,
  arsivlendi: false,
});

/**
 * Yolcu kartındaki değişikliği (ödeme farkı, ad veya tur değişimi) kasa
 * listesine uygular ve yeni listeyi döndürür. Değişecek bir şey yoksa null.
 */
export const tahsilatEsitle = (
  kasa: Islem[],
  turlar: TurPaketi[],
  eskiYolcu: Umreci,
  yeniYolcu: Umreci,
  farkUsd: number,
  yoksaOlustur: boolean,
  usdKur: number,
  sarKur: number
): Islem[] | null => {
  const eskiTurAdi = turlar.find((t) => t.id === eskiYolcu.turId)?.ad || "Umre Turu";
  const yeniTurAdi = turlar.find((t) => t.id === yeniYolcu.turId)?.ad || eskiTurAdi;

  const eslesenler = kasa.filter((i) =>
    yolcununTahsilatiMi(
      i,
      eskiYolcu.id,
      [eskiYolcu.adSoyad, yeniYolcu.adSoyad],
      [eskiTurAdi, yeniTurAdi]
    )
  );

  if (eslesenler.length === 0) {
    if (!yoksaOlustur || farkUsd <= 0) return null;
    return [tahsilatKaydiUret(yeniYolcu, yeniTurAdi, farkUsd), ...kasa];
  }

  const mevcutNetUsd = eslesenler.reduce((acc, item) => {
    const tutarUsd =
      item.doviz === "TL"
        ? usdKur > 0
          ? item.tutar / usdKur
          : item.tutar
        : item.doviz === "SAR"
        ? usdKur > 0
          ? (item.tutar * sarKur) / usdKur
          : item.tutar
        : item.tutar;
    return acc + (item.tip === "Gelir" ? tutarUsd : -tutarUsd);
  }, 0);

  const hedefUsd = Math.max(0, Number((mevcutNetUsd + farkUsd).toFixed(2)));
  const sinirliHedefUsd =
    farkUsd < 0 ? Math.min(yeniYolcu.odenenTutar, hedefUsd) : hedefUsd;

  const eslesenIdler = new Set(eslesenler.map((x) => x.id));
  const anaKayit = eslesenler[0];
  const digerleri = kasa.filter((x) => !eslesenIdler.has(x.id));
  if (sinirliHedefUsd <= 0) return digerleri;

  const guncelKayit: Islem = {
    ...anaKayit,
    ...tahsilatKaydiUret(yeniYolcu, yeniTurAdi, sinirliHedefUsd),
    id: anaKayit.id,
    tarih: farkUsd !== 0 ? new Date().toLocaleDateString("tr-TR") : anaKayit.tarih,
    // Yeni ödeme geldiyse gizlenmiş kayıt hareketlerde tekrar görünsün
    arsivlendi: farkUsd > 0 ? false : anaKayit.arsivlendi,
  };
  const ilkIndex = kasa.findIndex((x) => x.id === anaKayit.id);
  const eklemeYeri = Math.min(ilkIndex, digerleri.length);
  return [
    ...digerleri.slice(0, eklemeYeri),
    guncelKayit,
    ...digerleri.slice(eklemeYeri),
  ];
};

/** Kartında ödeme görünen ama kasada hiç tahsilat hareketi olmayan yolcular (tur tur). */
export const kasadaEksikTahsilatlar = (
  kasa: Islem[],
  turlar: TurPaketi[],
  umreciler: Umreci[]
): { tur: TurPaketi; yolcular: Umreci[]; toplamUsd: number }[] =>
  turlar
    .map((tur) => {
      const yolcular = umreciler.filter(
        (u) =>
          u.turId === tur.id &&
          !u.ucretsizMi &&
          Number(u.odenenTutar || 0) > 0 &&
          !kasa.some((i) => yolcununTahsilatiMi(i, u.id, [u.adSoyad], [tur.ad]))
      );
      return {
        tur,
        yolcular,
        toplamUsd: yolcular.reduce((acc, u) => acc + Number(u.odenenTutar || 0), 0),
      };
    })
    .filter((g) => g.yolcular.length > 0);
