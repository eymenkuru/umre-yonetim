// =====================================================================
// TUR FİYATI VE EKSİK FİYAT TAHMİNİ
// ---------------------------------------------------------------------
// Fiyatı henüz girilmemiş yolcu için beklenen fiyatı bulur. Kasa'daki
// öngörülen kâr bunu kullanır: maliyet herkes için hesaplandığından
// ciro da herkes için hesaplanmazsa kâr yanlışlıkla eksiye düşer.
// =====================================================================

import type { TurPaketi, Umreci } from "../components/TurHesaplayici";

/** Turun liste fiyatı (oda tipine, çocuk ve bebekte yaş grubuna göre). Bulunamazsa 0. */
export const turListeFiyati = (
  tur: TurPaketi,
  odaTipi: Umreci["odaTipi"] | undefined,
  yolcuTipi: Umreci["yolcuTipi"] | ""
): number => {
  const fiyat =
    yolcuTipi === "Bebek"
      ? tur.fiyatBebek ?? Math.round(tur.fiyat4Lu * 0.45)
      : yolcuTipi === "Çocuk"
      ? tur.fiyatCocuk ?? Math.round(tur.fiyat4Lu * 0.75)
      : odaTipi === "2 Kişilik"
      ? tur.fiyat2Li
      : odaTipi === "3 Kişilik"
      ? tur.fiyat3Lu
      : odaTipi === "4 Kişilik"
      ? tur.fiyat4Lu
      : 0;
  return Math.max(0, Number(fiyat) || 0);
};

export interface BeklenenCiro {
  /** Fiyatı girilmiş yolcuların toplamı */
  girilen: number;
  /** Fiyatı girilmemiş yolcular için tahmin edilen toplam */
  tahmini: number;
  /** Fiyatı tahmin edilen yolcu sayısı */
  tahminiYolcu: number;
  /** Ne tur fiyatı ne de başka yolcu fiyatı olduğu için tahmin edilemeyen yolcu sayısı */
  tahminsizYolcu: number;
}

/**
 * Turun beklenen cirosu. Eksik fiyat için sırayla: turun liste fiyatı (oda seçilmemişse
 * 3 kişilik), o da yoksa fiyatı girilmiş yolcuların ortalaması alınır. Yolcu tahminden
 * fazlasını ödemişse ödediği tutar geçerlidir.
 */
export const beklenenCiroHesapla = (tur: TurPaketi, yolcular: Umreci[]): BeklenenCiro => {
  const ucretliler = yolcular.filter((u) => !u.ucretsizMi);
  const fiyatlilar = ucretliler.filter((u) => Number(u.toplamTutar) > 0);
  const girilen = fiyatlilar.reduce((acc, u) => acc + Number(u.toplamTutar), 0);
  const ortalama = fiyatlilar.length > 0 ? Math.round(girilen / fiyatlilar.length) : 0;

  const sonuc: BeklenenCiro = { girilen, tahmini: 0, tahminiYolcu: 0, tahminsizYolcu: 0 };
  ucretliler.forEach((u) => {
    if (Number(u.toplamTutar) > 0) return;
    const tahmin = turListeFiyati(tur, u.odaTipi || "3 Kişilik", u.yolcuTipi) || ortalama;
    if (tahmin <= 0) {
      sonuc.tahminsizYolcu += 1;
      return;
    }
    sonuc.tahmini += Math.max(tahmin, Number(u.odenenTutar) || 0);
    sonuc.tahminiYolcu += 1;
  });
  return sonuc;
};
