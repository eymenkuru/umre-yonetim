// =====================================================================
// GÜVENLİ YEREL HAFIZA (localStorage) OKUMA
// ---------------------------------------------------------------------
// Tarayıcı/uygulama hafızasındaki bir kayıt bozulursa (yarım kalmış
// yazma, eski sürümden kalma veri vb.) `JSON.parse` hata fırlatır.
// Bu hata yakalanmazsa uygulama AÇILIŞTA çöküp beyaz ekran verebilir.
//
// `depoJsonOku` kaydı okur; kayıt yoksa ya da bozuksa uygulamayı
// çökertmek yerine verdiğiniz varsayılan değeri döndürür ve konsola
// bir uyarı yazar.
//
// ÖNEMLİ: Bu fonksiyon BİLEREK sadece "ekrana veri yükleme" yerlerinde
// kullanılıyor. Buluta yazma, kasa eşitleme, yedek indirme gibi yerlerde
// eski davranış korunuyor: orada bozuk veri görülürse işlem DURMALI ki
// buluttaki sağlam veri boş bir listeyle ezilmesin.
// =====================================================================

import { hataKaydet } from "./hataKaydi";
import type { OdaKarti } from "../components/TurDetay";

export const depoJsonOku = <T>(anahtar: string, varsayilan: T): T => {
  if (typeof window === "undefined") return varsayilan;
  const ham = localStorage.getItem(anahtar);
  if (ham === null || ham === "") return varsayilan;
  try {
    return JSON.parse(ham) as T;
  } catch (hata) {
    hataKaydet(`Yerel hafızadaki "${anahtar}" kaydı okunamadı`, hata);
    return varsayilan;
  }
};

// =====================================================================
// ODA YERLEŞİMİ KAYITLARI (eskiden app/page.tsx'in en üstündeydi; aynen taşındı)
// Tüm turların oda yerleşimlerini ve kilitli odalarını yerel hafızadan
// okur / yazar. Anahtarlar: nurusiyah_odalar_v2_<turId>, nurusiyah_kilitli_odalar_v2_<turId>
// =====================================================================

export const yerelOdalariOku = () => {
  const odalama: Record<string, OdaKarti[]> = {};
  const kilitler: Record<string, Record<number, boolean>> = {};
  if (typeof window === "undefined") return { odalama, kilitler };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith("nurusiyah_odalar_v2_")) {
        const turIdKey = key.replace("nurusiyah_odalar_v2_", "");
        const parsed = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(parsed)) odalama[turIdKey] = parsed;
      } else if (key.startsWith("nurusiyah_kilitli_odalar_v2_")) {
        const turIdKey = key.replace("nurusiyah_kilitli_odalar_v2_", "");
        const parsed = JSON.parse(localStorage.getItem(key) || "{}");
        if (parsed && typeof parsed === "object") kilitler[turIdKey] = parsed;
      }
    }
  } catch (hata) {
    hataKaydet("Yerel oda yerleşim kayıtları okunamadı", hata);
  }
  return { odalama, kilitler };
};

export const yerelOdalariYaz = (
  odalama: Record<string, OdaKarti[]>,
  kilitler: Record<string, Record<number, boolean>>
) => {
  if (typeof window === "undefined") return;
  try {
    const mevcutAnahtarlar: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith("nurusiyah_odalar_v2_") ||
          key.startsWith("nurusiyah_kilitli_odalar_v2_"))
      ) {
        mevcutAnahtarlar.push(key);
      }
    }
    mevcutAnahtarlar.forEach((k) => localStorage.removeItem(k));

    Object.entries(odalama).forEach(([turIdKey, liste]) => {
      localStorage.setItem(
        `nurusiyah_odalar_v2_${turIdKey}`,
        JSON.stringify(Array.isArray(liste) ? liste : [])
      );
    });
    Object.entries(kilitler).forEach(([turIdKey, kObj]) => {
      localStorage.setItem(
        `nurusiyah_kilitli_odalar_v2_${turIdKey}`,
        JSON.stringify(kObj && typeof kObj === "object" ? kObj : {})
      );
    });
  } catch (hata) {
    hataKaydet("Yerel oda yerleşim kayıtları yazılamadı", hata);
  }
};
