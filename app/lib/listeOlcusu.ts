// =====================================================================
// YOLCU LİSTESİ ÖLÇÜSÜ
// ---------------------------------------------------------------------
// Yazdırılan liste ile kaydedilen PDF aynı hesabı kullanır: her sütunun en
// uzun yazısı ölçülür, tablo sayfaya sığana kadar yazı küçülür. Sığmakta
// zorlanınca uzun adlar iki satıra iner; numara ve tarihler bölünmez.
// =====================================================================

export interface ListeSutunu<T> {
  baslik: string;
  deger: (satir: T, sira: number) => string;
  ortala?: boolean;
  kalin?: boolean;
  mono?: boolean;
  /** Yer daralınca iki satıra inebilir (ad soyad, tur adı) */
  ikiSatir?: boolean;
  /** Yazısı olmayan sütunun (imza) genişliği, yazı boyunun katı olarak */
  enAz?: number;
  /** Boş kalan yer bu sütuna dağıtılmaz (sıra no) */
  sabit?: boolean;
}

export interface ListeOlcusu {
  /** Hücre yazı boyu */
  punto: number;
  /** Hücrenin sağ ve sol iç boşluğu */
  bosluk: number;
  genislikler: number[];
}

export const LISTE_YAZI_TIPI = '"Segoe UI", Arial, sans-serif';
const REF = 100;
const EN_KUCUK = 5;

let olcucu: CanvasRenderingContext2D | null = null;
const metinOlc = (metin: string, kalinlik: number, mono: boolean): number => {
  if (typeof document === "undefined") return metin.length * REF * 0.6;
  olcucu ??= document.createElement("canvas").getContext("2d");
  if (!olcucu) return metin.length * REF * 0.6;
  olcucu.font = `${kalinlik} ${REF}px ${mono ? "monospace" : LISTE_YAZI_TIPI}`;
  return olcucu.measureText(metin).width;
};

/** Yazı en fazla iki satıra bölünürse gereken en dar genişlik */
const ikiSatirGenisligi = (metin: string, olc: (m: string) => number): number => {
  const kelimeler = metin.split(/\s+/).filter(Boolean);
  let enDar = olc(metin);
  for (let i = 1; i < kelimeler.length; i++) {
    enDar = Math.min(
      enDar,
      Math.max(olc(kelimeler.slice(0, i).join(" ")), olc(kelimeler.slice(i).join(" ")))
    );
  }
  return enDar;
};

export const listeOlcusuHesapla = <T,>(
  sutunlar: ListeSutunu<T>[],
  satirlar: T[],
  alan: number,
  enBuyukPunto: number,
  enBuyukBosluk: number
): ListeOlcusu => {
  // Genişlik yazı boyuyla doğru orantılı: bir kez ölçmek yeter
  const olculer = sutunlar.map((s) => {
    const baslikOlc = (m: string) => metinOlc(m, 800, false) + m.length * REF * 0.04;
    const degerOlc = (m: string) => metinOlc(m, s.kalin ? 700 : 400, Boolean(s.mono));
    let tam = (s.enAz ?? 0) * REF;
    let dar = tam;
    satirlar.forEach((satir, i) => {
      const metin = s.deger(satir, i);
      const g = degerOlc(metin);
      tam = Math.max(tam, g);
      dar = Math.max(dar, s.ikiSatir ? ikiSatirGenisligi(metin, degerOlc) : g);
    });
    const baslikDar = ikiSatirGenisligi(s.baslik, baslikOlc);
    return {
      tam: Math.max(tam, baslikDar),
      dar: Math.max(dar, baslikDar),
      rahat: Math.max(tam, baslikOlc(s.baslik)),
    };
  });

  let punto = enBuyukPunto;
  for (;;) {
    const p = punto;
    const bosluk = enBuyukBosluk * (p / enBuyukPunto) ** 1.5;
    const ek = 2 * bosluk + 2;
    // Önce yazı biraz küçülür; hâlâ sığmıyorsa uzun adlar iki satıra iner
    const daralt = p < enBuyukPunto * 0.85;
    const temel = olculer.map((o) => ((daralt ? o.dar : o.tam) * p) / REF + ek);
    const toplam = temel.reduce((a, b) => a + b, 0);
    if (toplam <= alan || p <= EN_KUCUK) {
      let kalan = Math.max(0, alan - toplam);
      // Artan yer önce iki satıra inmiş yazılara, sonra bütün sütunlara verilir
      const eksik = olculer.map((o, i) => Math.max(0, (o.rahat * p) / REF + ek - temel[i]));
      const toplamEksik = eksik.reduce((a, b) => a + b, 0);
      const oran = toplamEksik > 0 ? Math.min(1, kalan / toplamEksik) : 0;
      let genislikler = temel.map((g, i) => g + eksik[i] * oran);
      kalan -= toplamEksik * oran;
      const esnek = genislikler.reduce((a, g, i) => a + (sutunlar[i].sabit ? 0 : g), 0);
      if (esnek > 0) {
        genislikler = genislikler.map((g, i) =>
          sutunlar[i].sabit ? g : g + (g / esnek) * kalan
        );
      }
      const son = genislikler.reduce((a, b) => a + b, 0) || 1;
      return { punto: p, bosluk, genislikler: genislikler.map((g) => (g / son) * alan) };
    }
    punto = Math.max(EN_KUCUK, p - enBuyukPunto * 0.02);
  }
};

/** Yazıyı verilen genişlikte en fazla iki satıra böler (PDF çizimi için) */
export const ikiSatiraBol = (
  metin: string,
  genislik: number,
  olc: (m: string) => number
): string[] => {
  if (olc(metin) <= genislik) return [metin];
  const kelimeler = metin.split(/\s+/).filter(Boolean);
  let i = 1;
  while (i < kelimeler.length && olc(kelimeler.slice(0, i + 1).join(" ")) <= genislik) i++;
  return i < kelimeler.length
    ? [kelimeler.slice(0, i).join(" "), kelimeler.slice(i).join(" ")]
    : [metin];
};
