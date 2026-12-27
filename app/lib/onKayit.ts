// Ön kayıt: arayıp bilgi alan ama kaydı henüz kesin olmayan kişiler.
// Yolcu sayısına, kontenjana ve kasaya karışmaz; bulutta `onKayitlar` listesinde durur.

// "aranacak" ekranda "Bilgi aldı" yazar; kayıtlı veriler bozulmasın diye kodu değişmedi
export type OnKayitDurumu = "aranacak" | "dusunuyor" | "kayit" | "vazgecti";

export interface OnKayit {
  id: number;
  adSoyad: string;
  telefon: string;
  turId: number | null; // null: tur belli değil
  donem?: string | null; // YYYY-MM: turu henüz açılmamış ay (tura bağlanınca da durur)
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

/** "2027-03" → "Mart 2027" */
export const donemAdi = (donem: string): string => {
  const [yil, ay] = donem.split("-").map(Number);
  const ad = new Date(yil, ay - 1, 1).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  return ad.charAt(0).toLocaleUpperCase("tr-TR") + ad.slice(1);
};

/** Önümüzdeki 12 ay, YYYY-MM */
export const gelecekAylar = (): string[] => {
  const b = new Date();
  return Array.from({ length: 12 }, (_, i) =>
    new Date(b.getFullYear(), b.getMonth() + 1 + i, 1).toLocaleDateString("sv-SE").slice(0, 7)
  );
};

/**
 * Bu turun ayını bekleyen ön kayıtlar. Önce gidiş ayına, orada bekleyen yoksa dönüş
 * ayına bakılır (şubat sonunda çıkan tur mart isteyenlere de uyabilir).
 */
export const turuBekleyenler = (
  kayitlar: OnKayit[],
  tur: { baslangicTarihi?: string; donusTarihi?: string },
  mevcutTurIdleri: number[]
): { donem: string; idler: number[] } | null => {
  for (const tarih of [tur.baslangicTarihi, tur.donusTarihi]) {
    const donem = (tarih || "").slice(0, 7);
    if (!donem) continue;
    const idler = kayitlar
      .filter(
        (k) =>
          onKayitAcikMi(k) &&
          k.donem === donem &&
          (k.turId === null || !mevcutTurIdleri.includes(k.turId))
      )
      .map((k) => k.id);
    if (idler.length > 0) return { donem, idler };
  }
  return null;
};

export const onKayitAcikMi = (k: OnKayit) =>
  k.durum === "aranacak" || k.durum === "dusunuyor";
