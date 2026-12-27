// =====================================================================
// KASA KAYITLARINI CANLI OKUMA
// ---------------------------------------------------------------------
// Kasa hareketleri ve elle değiştirilen kalem adetleri cihaz hafızasında
// durur. Kasa dışındaki sayfalar bu kancayla güncel halini alır.
// =====================================================================

import { useMemo, useSyncExternalStore } from "react";
import type { Islem } from "../components/KasaYonetimi";
import { hataKaydet } from "./hataKaydi";

/** Kasa sayfası kayıt değiştirince yayınlanır */
export const KASA_DEGISTI = "nurusiyah:kasa-hesabi-degisti";

const OLAYLAR = [
  KASA_DEGISTI,
  "nurusiyah:kasa-guncellendi",
  "nurusiyah:kasa-senkron",
  "nurusiyah:kalem-adet-senkron",
  "storage",
];

const dinle = (degisti: () => void) => {
  OLAYLAR.forEach((o) => window.addEventListener(o, degisti));
  return () => OLAYLAR.forEach((o) => window.removeEventListener(o, degisti));
};

const coz = <T,>(metin: string, bos: T): T => {
  if (!metin) return bos;
  try {
    return (JSON.parse(metin) as T) ?? bos;
  } catch (hata) {
    hataKaydet("Kasa kaydı okunamadı", hata);
    return bos;
  }
};

export const useKasaKayitlari = (): {
  islemler: Islem[];
  kalemAdetleri: Record<string, number>;
} => {
  const kasa = useSyncExternalStore(
    dinle,
    () => localStorage.getItem("nurusiyah_kasa_v2") || "",
    () => ""
  );
  const adet = useSyncExternalStore(
    dinle,
    () => localStorage.getItem("nurusiyah_kalem_adet_v1") || "",
    () => ""
  );
  return useMemo(() => {
    const liste = coz<Islem[]>(kasa, []);
    return {
      islemler: Array.isArray(liste) ? liste : [],
      kalemAdetleri: coz<Record<string, number>>(adet, {}),
    };
  }, [kasa, adet]);
};
