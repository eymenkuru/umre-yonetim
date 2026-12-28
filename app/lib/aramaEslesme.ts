// =====================================================================
// ARAMA EŞLEŞMESİ
// ---------------------------------------------------------------------
// Aranan yazıyı bir kaydın alanlarıyla (ad, telefon, pasaport no…) karşılaştırır;
// ne kadar uyduğunu ve HANGİ alanın uyduğunu döndürür. Sonucun altında
// bulunan bilginin (telefon, pasaport no…) yazılabilmesi buna dayanır.
// =====================================================================

export interface AramaAlani {
  /** Alanın adı: "Telefon", "İçinde" */
  ad: string;
  deger: string;
  /** Aynı bilginin başka yazılışları (2027-01-26, 26 Ocak…) */
  es?: string[];
  /** 0-1 arası önem; büyük olan sonuç üstte çıkar */
  agirlik: number;
  /** Telefon, T.C. no gibi: boşluk ve baştaki 0 / 90 önemsenmez */
  rakam?: boolean;
  /** Yalnızca kelime başından eşleşir ("kar", "karta" içinde çıkar ama "zekâr"da çıkmaz) */
  siki?: boolean;
  /** Değer sonuçta zaten yazıyorsa nedende yinelenmez */
  gorunuyor?: boolean;
}

export interface AramaNedeni {
  ad: string;
  deger: string;
}

export interface AramaEslesmesi {
  puan: number;
  nedenler: AramaNedeni[];
  /** Ekranda işaretlenecek parçalar (sadeleştirilmiş) */
  vurgu: string[];
}

const HARF: Record<string, string> = {
  ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c", â: "a", î: "i", û: "u",
};

/** Harf harf sadeleştirir; boy değişmediği için konumlar aslıyla aynı kalır */
export const sadelestir = (metin: string): string =>
  Array.from(metin || "", (h) => {
    const k = h.toLocaleLowerCase("tr-TR");
    const sade = HARF[k] ?? k;
    return sade.length === h.length ? sade : h;
  }).join("");

const rakamlar = (metin: string) => metin.replace(/\D/g, "").replace(/^(?:00)?90(?=\d{10})|^0+/, "");
const harfMi = (h: string | undefined) => Boolean(h && /[a-z0-9]/.test(h));
const BAGLAC = new Set(["ve", "ile", "&", "-", "/"]);

export const kelimelereAyir = (sorgu: string): string[] => {
  const q = sadelestir(sorgu).trim();
  // Boşluklu yazılmış telefon ya da kimlik numarası tek parçadır
  if (/^[\d\s+()-]+$/.test(q) && rakamlar(q).length >= 7) return [rakamlar(q)];
  const hepsi = q
    .split(/\s+/)
    .map((k) => k.replace(/^[^a-z0-9&+$%]+|[^a-z0-9$%]+$/g, ""))
    .filter(Boolean);
  const anlamli = hepsi.filter((k) => !BAGLAC.has(k));
  return anlamli.length > 0 ? anlamli : hepsi;
};

/** Tam kelime 1, kelimenin başı 0.8, ortası 0.5, yok 0; metnin en başındaysa biraz önde */
const yerPuani = (metin: string, kelime: string, siki: boolean): number => {
  let ortada = false;
  let puan = 0;
  for (let i = metin.indexOf(kelime); i !== -1; i = metin.indexOf(kelime, i + 1)) {
    if (harfMi(metin[i - 1])) {
      ortada = true;
      continue;
    }
    const tam = !harfMi(metin[i + kelime.length]);
    puan = Math.max(puan, (tam ? 0.95 : 0.75) + (i === 0 ? 0.05 : 0));
  }
  if (puan > 0) return puan;
  return ortada && !siki && kelime.length >= 3 ? 0.5 : 0;
};

const kelimePuani = (alan: AramaAlani, kelime: string): number => {
  let puan = 0;
  for (const metin of [alan.deger, ...(alan.es ?? [])]) {
    if (metin) puan = Math.max(puan, yerPuani(sadelestir(metin), kelime, Boolean(alan.siki)));
  }
  if (alan.rakam && /^\d{3,}$/.test(kelime.replace(/^\+/, ""))) {
    const aranan = rakamlar(kelime);
    if (aranan && rakamlar(alan.deger).includes(aranan)) puan = Math.max(puan, 0.8);
  }
  return puan * alan.agirlik;
};

/** Bütün kelimeler bulunuyorsa eşleşmeyi, biri bile yoksa null döndürür */
export const eslestir = (kelimeler: string[], alanlar: AramaAlani[]): AramaEslesmesi | null => {
  if (kelimeler.length === 0) return null;
  const dolu = alanlar.filter((a) => a.deger);
  const tablo = dolu.map((alan) => kelimeler.map((k) => kelimePuani(alan, k)));

  // Önce bütün kelimeleri tek başına karşılayan alana bakılır; neden o zaman tek ve nettir
  let puan = 0;
  let secilen: AramaAlani[] = [];
  tablo.forEach((satir, i) => {
    if (satir.some((p) => p === 0)) return;
    const ort = satir.reduce((t, p) => t + p, 0) / satir.length;
    const tamAyni = sadelestir(dolu[i].deger).trim() === kelimeler.join(" ") ? 0.5 * dolu[i].agirlik : 0;
    if (ort + tamAyni > puan) {
      puan = ort + tamAyni;
      secilen = [dolu[i]];
    }
  });

  if (secilen.length === 0) {
    const enIyiler = kelimeler.map((_, s) =>
      tablo.reduce((en, satir, i) => (satir[s] > (tablo[en]?.[s] ?? 0) ? i : en), 0)
    );
    const puanlar = enIyiler.map((i, s) => tablo[i]?.[s] ?? 0);
    if (puanlar.some((p) => p === 0)) return null;
    puan = (puanlar.reduce((t, p) => t + p, 0) / puanlar.length) * 0.9;
    secilen = [...new Set(enIyiler)].map((i) => dolu[i]);
  }

  return {
    puan,
    nedenler: secilen.map((a) => ({ ad: a.ad, deger: a.gorunuyor ? "" : a.deger })),
    vurgu: kelimeler,
  };
};

/**
 * "ödemeleri" → "ödeme", "odalar" → "oda": ek almış kelimelerin kökünü alanlarda arar.
 * Yalnızca doğrudan sonuç çıkmadığında kullanılır.
 */
export const ekleriAt = (kelimeler: string[], sozluk: Set<string>): string[] =>
  kelimeler.map((k) => {
    // En kısa anlamlı kök seçilir; üç harfliler ("oda") en son denenir
    for (let boy = Math.max(4, k.length - 6); boy < k.length; boy++) {
      if (sozluk.has(k.slice(0, boy))) return k.slice(0, boy);
    }
    return k.length <= 9 && sozluk.has(k.slice(0, 3)) && k.length > 4 ? k.slice(0, 3) : k;
  });

/** Uzun metinde eşleşen yerin çevresini keser */
export const cevresiniKes = (metin: string, vurgu: string[], boy = 70): string => {
  if (metin.length <= boy) return metin;
  const sade = sadelestir(metin);
  const yerler = vurgu.map((v) => sade.indexOf(v)).filter((i) => i >= 0);
  const ilk = yerler.length > 0 ? Math.min(...yerler) : 0;
  if (ilk < boy - 25) return metin;
  const bosluk = metin.indexOf(" ", Math.max(0, ilk - 24));
  const bas = bosluk === -1 || bosluk > ilk ? ilk : bosluk + 1;
  return `…${metin.slice(bas)}`;
};

/** 2027-01-26 → 26/01/2027 */
export const isoTarihYaz = (iso: string, ayrac = "/"): string =>
  iso.slice(0, 10).split("-").reverse().join(ayrac);

/** 2027-01-26 → 26 Ocak 2027 */
export const uzunTarihYaz = (iso: string): string => {
  const [yil, ay, gun] = iso.slice(0, 10).split("-").map(Number);
  if (!yil || !ay || !gun) return "";
  return new Date(yil, ay - 1, gun).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};
