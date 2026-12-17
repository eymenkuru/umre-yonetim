// =====================================================================
// UYGULAMA SABİTLERİ
// ---------------------------------------------------------------------
// Bunlar eskiden app/page.tsx dosyasının en üstündeydi. Değerleri AYNEN
// buraya taşındı; hiçbiri değişmedi.
//
// NOT: MEVCUT_SURUM ve SURUM_KONTROL_URL bilerek page.tsx'te bırakıldı;
// sürüm yükseltirken alıştığınız yerde dursun diye.
// =====================================================================

import type { TurPaketi } from "../components/TurHesaplayici";

// Supabase bulut bağlantısı (ortak veri tablosu: app_state)
export const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
export const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

// Hiç kayıt yokken ilk açılışta gösterilen örnek turlar
export const VARSAYILAN_TURLAR: TurPaketi[] = [
  {
    id: 1,
    ad: "KASIM 14 GÜNLÜK EKONOMİK TUR",
    baslangicTarihi: "2026-11-20",
    mekkeOtel: "",
    medineOtel: "",
    mekkeGece: 12,
    medineGece: 2,
    kontenjan: 45,
    ucakBiletiUsd: 600,
    mekkeOdaGecelikSar: 100,
    medineOdaGecelikSar: 400,
    fiyat2Li: 1450,
    fiyat3Lu: 1350,
    fiyat4Lu: 1300,
  },
  {
    id: 2,
    ad: "ARALIK 14 GÜNLÜK ÖZEL KAFİLE",
    baslangicTarihi: "2026-12-12",
    mekkeOtel: "",
    medineOtel: "",
    mekkeGece: 12,
    medineGece: 2,
    kontenjan: 45,
    ucakBiletiUsd: 600,
    mekkeOdaGecelikSar: 100,
    medineOdaGecelikSar: 400,
    fiyat2Li: 1450,
    fiyat3Lu: 1350,
    fiyat4Lu: 1300,
  },
];

// Alt menüdeki sekmelerin sırası (Klasik düzen / Yeni düzen "+ Yeni" ortada)
export const KLASIK_SEKME_SIRASI = [
  "genel-bakis",
  "turlar",
  "umreciler",
  "yazdir",
  "kasa",
  "ayarlar",
] as const;

export const YENI_SEKME_SIRASI = [
  "genel-bakis",
  "turlar",
  "umreciler",
  "yeni",
  "yazdir",
  "kasa",
  "ayarlar",
] as const;

// Masaüstünde sol yan panelin piksel genişliği
export const PANEL_GENISLIK = 272;
