// =====================================================================
// ANA SAYFA (page.tsx) TİPLERİ
// ---------------------------------------------------------------------
// Eskiden app/page.tsx dosyasının en üstündeydi. Ana sayfa ve ondan
// ayrılan parçalar (app/components/anasayfa/...) aynı tipleri kullanabilsin
// diye buraya taşındı. İçerikleri değişmedi.
// =====================================================================

import type { AramaNedeni } from "./aramaEslesme";
import type { LucideIcon } from "lucide-react";
import type { OnKayit } from "./onKayit";
import type { TurPaketi, Umreci } from "../components/TurHesaplayici";

export type AltBarStili =
  | "yuzen-kapsul"
  | "minimal-ada"
  | "klasik-serit"
  | "cam-kapsul"
  | "altin-serit";
export type VurguRengi =
  | "gold"
  | "emerald"
  | "sapphire"
  | "crimson"
  | "monochrome"
  | "amethyst"
  | "turquoise";
export type YaziBoyutuSecenegi = "kucuk" | "orta" | "buyuk" | "rahat";
export type GenelBakisStili =
  | "vitrin"
  | "minimal"
  | "aksiyon"
  | "finans"
  | "kompakt-kart"
  | "takvim-odakli";
export type YanPanelModu = "kapali" | "menu" | "notlar" | "doviz" | "rehber" | "hesap";

export interface OperasyonNotu {
  id: number;
  metin: string;
  tamamlandi: boolean;
}

export interface OtomatikYedekNoktasi {
  id: string;
  tarihEtiketi: string;
  zamanDamgasi: number;
  turSayisi: number;
  umreciSayisi: number;
  veri: {
    turlar: TurPaketi[];
    silinenTurlar: TurPaketi[];
    umreciler: Umreci[];
    kasa: unknown[];
    onKayitlar?: OnKayit[];
  };
}

// Ayarlar alt sayfaları (her biri tek bir konu)
export type AyarBolumu =
  | "tema" // Tema, renk, yazı boyutu
  | "duzen" // Ana sayfa düzeni, yan panel, alt menü, tam ekran
  | "acilis" // Açılış sayfası, sekme hafızası
  | "doviz" // Döviz birimi ve kurlar
  | "guvenlik" // PIN kilidi
  | "yedek" // Bulut, sürüm, yedekler
  | "gelismis"; // Kurulum sihirbazı, test özellikleri

// Eski adlar ("gorunum", "operasyon", "veri-bulut") kayıtlı gezinme geçmişinden
// gelebilir; ekranda yeni sayfalara yönlendirilir.
export type AyarlarAltSekme =
  | "menu"
  | AyarBolumu
  | "kilavuz"
  | "gorunum"
  | "operasyon"
  | "veri-bulut";

export interface NavigasyonDurumu {
  sekme: string;
  turDetayId: number | null;
  turAlt: "aktif" | "gecmis" | "yeni" | "arsiv";
  kasaAlt: "rapor" | "hareketler" | "islem-ekle";
  umreciMod: "liste" | "kayit-al";
  yeniAlt: "tur" | "yolcu";
  ayarlarAlt: AyarlarAltSekme;
  eksikFiltre: boolean;
}

// Hızlı arama penceresinde (Ctrl+K) listelenen her satır
export interface EvrenselAramaOgesi {
  id: string;
  grup: "Son Arananlar" | "Öneriler" | "Sayfalar & Ayarlar" | "Turlar" | "Umreciler" | "Ön Kayıt" | "Kasa Hareketleri" | "Kılavuz";
  baslik: string;
  altBilgi: string;
  etiket?: string;
  /** Aranan yazının bulunduğu alanlar; değeri sonucun altında yazar */
  nedenler?: AramaNedeni[];
  /** Sonuçta işaretlenecek harfler */
  vurgu?: string[];
  aksiyon: () => void;
}

/** Aramadan en son açılan sonuç; yalnızca bu cihazda saklanır */
export interface SonArama {
  id: string;
  /** Sonucu bulduran yazı; kişi ve kasa kayıtları bununla yeniden bulunur */
  sorgu: string;
}

// Yan panel menüsü, alt menü ve ayarlarda listelenen her sekme
export interface MenuElemani {
  id: string;
  ad: string;
  kisaAd: string;
  ikon: LucideIcon;
}
