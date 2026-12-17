// =====================================================================
// ORTAK BİÇİMLENDİRME YARDIMCILARI
// ---------------------------------------------------------------------
// Daha önce aynı kod parçaları birden fazla dosyada kopyala-yapıştır
// olarak duruyordu (TurDetay, UmreciTakip, TurHesaplayici, KasaYonetimi,
// page.tsx). Hepsi birebir aynı sonucu ürettiği için tek bir yere
// toplandı. Ekranda görünen yazılar değişmedi; sadece kod tek yerde.
// =====================================================================

export type DovizBirimi = "USD" | "SAR" | "TL";

/**
 * Sayıyı Türkçe biçimde yazar. Örnek: 1234.5 → "1.234,5"
 * (Eskiden her yerde `sayi.toLocaleString("tr-TR")` yazıyordu; aynısıdır.)
 */
export const trSayi = (sayi: number): string => sayi.toLocaleString("tr-TR");

/**
 * Sayıyı Türkçe biçimde, en fazla 2 ondalıkla yazar. Örnek: 3.14159 → "3,14"
 * (Eskiden `toLocaleString("tr-TR", { maximumFractionDigits: 2 })` idi.)
 */
export const trSayi2 = (sayi: number): string =>
  sayi.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

/** Seçili döviz biriminin ekranda görünen sembolü: TL → "₺", SAR → "SAR", USD → "$" */
export const dovizSembolu = (doviz?: DovizBirimi): string =>
  doviz === "TL" ? "₺" : doviz === "SAR" ? "SAR" : "$";

/**
 * USD tutarı, kullanıcının seçtiği para birimine çevirir.
 * TL  → usd × usdKur
 * SAR → (usd × usdKur) ÷ sarKur   (sarKur 0 ise 0)
 * USD → olduğu gibi
 *
 * NOT: page.tsx içindeki `usdToSeciliDoviz` bundan FARKLIDIR (sabit/canlı
 * USD-SAR kuru ayarını da hesaba katar). O yüzden o fonksiyon ayrı bırakıldı.
 */
export const usdTutariCevir = (
  usdTutar: number,
  doviz: DovizBirimi | undefined,
  usdKur: number,
  sarKur: number
): number =>
  doviz === "TL"
    ? usdTutar * usdKur
    : doviz === "SAR"
    ? sarKur > 0
      ? (usdTutar * usdKur) / sarKur
      : 0
    : usdTutar;

/**
 * USD tutarı seçili para birimine çevirip yuvarlar ve sembolüyle yazar.
 * Örnek: 1450 USD, TL seçili, kur 35 → "50.750 ₺"
 * `isaretli` true ise pozitif tutarların başına "+" konur (TurDetay'da kullanılıyor).
 *
 * Eskiden TurDetay, UmreciTakip ve TurHesaplayici içinde `paraGoster`
 * adıyla üç ayrı kopya halinde duruyordu.
 */
export const paraBicimle = (
  usdTutar: number,
  doviz: DovizBirimi | undefined,
  usdKur: number,
  sarKur: number,
  isaretli = false
): string => {
  const yuvarli = Math.round(usdTutariCevir(usdTutar, doviz, usdKur, sarKur));
  const onEk = isaretli && yuvarli > 0 ? "+" : "";
  return `${onEk}${trSayi(yuvarli)} ${dovizSembolu(doviz)}`;
};

/**
 * Cinsiyeti listelerde kullanılan kısa hale çevirir.
 * "Erkek"/"Bay" → "Bay", "Kadın"/"Bayan" → "Bayan", diğerleri → ""
 * (Eskiden TurDetay ve UmreciTakip içinde iki kopya vardı.)
 */
export const kisaCinsiyet = (c?: string): string =>
  c === "Erkek" || c === "Bay" ? "Bay" : c === "Kadın" || c === "Bayan" ? "Bayan" : "";
