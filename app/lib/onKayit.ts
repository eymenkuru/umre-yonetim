// Ön kayıt: arayıp bilgi alan ama kaydı henüz kesin olmayan kişiler.
// Yolcu sayısına, kontenjana ve kasaya karışmaz; bulutta `onKayitlar` listesinde durur.

export type OnKayitDurumu = "aranacak" | "dusunuyor" | "kayit" | "vazgecti";

export interface OnKayit {
  id: number;
  adSoyad: string;
  telefon: string;
  turId: number | null; // null: tur belli değil
  kisi: number;
  digerIsimler?: string[]; // Yanındaki kişilerin adları (isteğe bağlı, eksik olabilir)
  kaydedilen?: number; // Kayda Çevir ile yolcu listesine eklenen kişi sayısı
  not: string;
  durum: OnKayitDurumu;
  tarih: string; // YYYY-MM-DD (aradığı gün)
}

/** Kayda Çevir ile yolcu formuna aktarılan ön kayıt (aile sırayla kaydedilir) */
export interface AktarilanOnKayit {
  id: number;
  sahip: string;
  adSoyad: string; // Forma yazılacak ad; ilk kişiden sonra boş
  telefon: string;
  turId: number | null;
  kisi: number;
  kaydedilen: number;
  digerIsimler: string[];
}

/** Ailede sıradaki (0'dan başlar) kişinin adı; bilinmiyorsa boş */
export const siradakiAd = (ilkAd: string, digerleri: string[] | undefined, sira: number) =>
  sira === 0 ? ilkAd : digerleri?.[sira - 1] || "";

export const ON_KAYIT_ANAHTARI = "nurusiyah_on_kayit_v1";

/** Bugün, cihaz saatine göre YYYY-MM-DD */
export const bugunIso = (): string => new Date().toLocaleDateString("sv-SE");

export const onKayitAcikMi = (k: OnKayit) =>
  k.durum === "aranacak" || k.durum === "dusunuyor";
