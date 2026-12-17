// Yaka kartı sayfa üreticisi.
//
// Her A4 sayfa, milimetre birimli tek bir SVG olarak üretilir (viewBox 0 0 210 297).
// Böylece önizleme, telefon ve masaüstü çıktısı birebir aynı olur; yazıcı kenar
// boşlukları ya da tarayıcı ölçeklemesi kartların yerini kaydıramaz.
//
// Sayfalar sırayla [ön, arka, ön, arka, ...] döner. Arka sayfada sütunlar ayna
// çevrilir (uzun kenardan çevirmeli çift taraflı baskı için) ve isteğe bağlı
// milimetre ofseti yalnızca arka sayfaya uygulanır.

import {
  LOGO_VB,
  LOGO_ORAN,
  LOGO_D,
  YAZI_VB,
  YAZI_ORAN,
  YAZI_NURUSIYAH_D,
  YAZI_TURIZM_D,
  YAZI_TURIZM_DONUSUM,
  TURSAB_VB,
  TURSAB_ORAN,
  TURSAB_IC,
  BAYRAK_AY_YILDIZ_D,
} from "./yakaKartiSekilleri";

export type YakaKartTuru = "umreci" | "bos" | "gorevli" | "test";

export interface YakaKarti {
  tur: YakaKartTuru;
  ad?: string;
  pasaport?: string;
  tc?: string;
  /** Görevli kartı: isim satırı olmadan, yalnızca "GÖREVLİ" yazar */
  isimsiz?: boolean;
}

export interface YakaKartiAyari {
  /** Açık: kartlar bitişik, dış kenarlarda 1,5 mm taşma ve kesim işaretleri. Kapalı: kartlar arası boşluk + ince çerçeve. */
  kesimPayi: boolean;
  /** Arka sayfanın yatay kaydırması (mm, + sağa). Yazıcının kaçırmasını düzeltmek için. */
  arkaOfsetX: number;
  /** Arka sayfanın dikey kaydırması (mm, + aşağı). */
  arkaOfsetY: number;
}

export const KART_W = 85;
export const KART_H = 54;
export const SAYFA_BASINA_KART = 10;
const TASMA = 1.5;
const SUTUN = 2;
const SATIR = 5;
const SAYFA_W = 210;
const SAYFA_H = 297;
const PT = 0.352778; // 1 punto = 0,352778 mm

const RENK = {
  koyu: "#141416",
  altin: "#DFB468",
  koyuAltin: "#A67C37",
  cizgi: "#C8C3BC",
  noktaCizgi: "#9E9891",
  kutuKenar: "#9E9891",
  cerceve: "#78716C",
  isaret: "#57534E",
};

const FONT = "'Segoe UI', Roboto, Arial, sans-serif";
// Segoe UI dikey ölçüleri (yazı boyuna oranla); CSS'teki yerleşimi taklit etmek için
const UST_PAY = 1.079;
const ALT_PAY = 0.251;

interface Olcu {
  kesimPayi: boolean;
  boslukX: number;
  boslukY: number;
  kenarX: number;
  kenarY: number;
}

const olcuHesapla = (kesimPayi: boolean): Olcu => {
  const boslukX = kesimPayi ? 0 : 6;
  const boslukY = kesimPayi ? 0 : 3;
  return {
    kesimPayi,
    boslukX,
    boslukY,
    kenarX: (SAYFA_W - (SUTUN * KART_W + (SUTUN - 1) * boslukX)) / 2,
    kenarY: (SAYFA_H - (SATIR * KART_H + (SATIR - 1) * boslukY)) / 2,
  };
};

const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string
  );

const s2 = (v: number) => String(Math.round(v * 1000) / 1000);

// ---------- Yazı ölçme ----------
let olcmeBaglami: CanvasRenderingContext2D | null = null;
// Aynı yazı (ör. arka yüz başlıkları) her kartta tekrar ölçülmesin diye 100px genişlikleri saklanır
const genislikOnbellegi = new Map<string, number>();
const yaziGenisligi = (
  metin: string,
  boyutMm: number,
  agirlik: number,
  harfAraligi: number
): number => {
  const harfSayisi = [...metin].length;
  const anahtar = agirlik + "|" + metin;
  let w100 = genislikOnbellegi.get(anahtar);
  if (w100 === undefined) {
    if (!olcmeBaglami && typeof document !== "undefined") {
      olcmeBaglami = document.createElement("canvas").getContext("2d");
    }
    if (olcmeBaglami) {
      olcmeBaglami.font = `${agirlik} 100px ${FONT}`;
      w100 = olcmeBaglami.measureText(metin).width;
      if (genislikOnbellegi.size > 2000) genislikOnbellegi.clear();
      genislikOnbellegi.set(anahtar, w100);
    } else {
      w100 = harfSayisi * 62;
    }
  }
  return (w100 / 100) * boyutMm + harfAraligi * harfSayisi;
};

interface YaziSecenek {
  pt: number;
  minPt?: number;
  agirlik?: number;
  renk?: string;
  harfAraligi?: number;
  /** Verilirse yazı bu genişliğe sığdırılır (önce küçültülür, en sonda sıkıştırılır). */
  maxW?: number;
  hiza?: "sol" | "orta";
}

/** x: sol kenar (hiza=sol) ya da orta nokta (hiza=orta); taban: yazının taban çizgisi */
const yazi = (x: number, taban: number, metin: string, o: YaziSecenek): string => {
  const agirlik = o.agirlik ?? 800;
  const ls = o.harfAraligi ?? 0;
  let pt = o.pt;
  const minPt = o.minPt ?? o.pt;
  let w = yaziGenisligi(metin, pt * PT, agirlik, ls);
  if (o.maxW !== undefined) {
    while (w > o.maxW && pt > minPt) {
      pt = Math.max(minPt, pt - 0.25);
      w = yaziGenisligi(metin, pt * PT, agirlik, ls);
    }
  }
  // Harf aralığı son harften sonra da eklendiği için görünen genişlik w - ls
  const gorunenW = w - ls;
  let sikistir = "";
  let gercekW = gorunenW;
  if (o.maxW !== undefined && gorunenW > o.maxW) {
    gercekW = o.maxW;
    sikistir = ` textLength="${s2(o.maxW)}" lengthAdjust="spacingAndGlyphs"`;
  }
  const solX = o.hiza === "orta" ? x - gercekW / 2 : x;
  return `<text x="${s2(solX)}" y="${s2(taban)}" font-family="${FONT}" font-size="${s2(pt * PT)}" font-weight="${agirlik}" fill="${o.renk ?? RENK.koyu}"${ls ? ` letter-spacing="${s2(ls)}"` : ""}${sikistir}>${esc(metin)}</text>`;
};

/** CSS'teki "top" + satır yüksekliğinden taban çizgisini hesaplar */
const tabanUstten = (ust: number, pt: number, satirYuksekligi?: number) => {
  const fs = pt * PT;
  const lh = satirYuksekligi ?? UST_PAY + ALT_PAY;
  return ust + ((lh - (UST_PAY + ALT_PAY)) / 2) * fs + UST_PAY * fs;
};
/** Dikey ortalama: kutunun orta noktasına göre taban çizgisi */
const tabanOrtadan = (orta: number, pt: number) =>
  orta + ((UST_PAY - ALT_PAY) / 2) * pt * PT;

// ---------- Kart çizim yardımcıları (kart içi koordinatlar, mm) ----------
class KartCizici {
  parcalar: string[] = [];
  constructor(private tasmaVar: boolean) {}

  /** Zemin: kart kenarına değen tarafta (kesim payı açıksa) 1,5 mm dışarı taşar */
  zemin(x: number, y: number, w: number, h: number, renk: string) {
    const b = this.tasmaVar ? TASMA : 0;
    const x0 = x <= 0 ? -b : x;
    const y0 = y <= 0 ? -b : y;
    const x1 = x + w >= KART_W ? KART_W + b : x + w;
    const y1 = y + h >= KART_H ? KART_H + b : y + h;
    this.parcalar.push(
      `<rect x="${s2(x0)}" y="${s2(y0)}" width="${s2(x1 - x0)}" height="${s2(y1 - y0)}" fill="${renk}"/>`
    );
  }
  ekle(svg: string) {
    this.parcalar.push(svg);
  }
  kullan(id: string, x: number, y: number, w: number, h: number) {
    this.parcalar.push(
      `<use href="#${id}" x="${s2(x)}" y="${s2(y)}" width="${s2(w)}" height="${s2(h)}"/>`
    );
  }
  cizgi(x: number, ust: number, w: number, noktali: boolean) {
    const kalin = noktali ? 0.3 : 0.25;
    const y = ust + kalin / 2;
    this.parcalar.push(
      `<line x1="${s2(x)}" y1="${s2(y)}" x2="${s2(x + w)}" y2="${s2(y)}" stroke="${noktali ? RENK.noktaCizgi : RENK.cizgi}" stroke-width="${kalin}"${noktali ? ` stroke-dasharray="0.3 0.3"` : ""}/>`
    );
  }
}

const ustSerit = (k: KartCizici, tursabli: boolean) => {
  k.zemin(0, 0, KART_W, 15, RENK.koyu);
  k.zemin(0, 15, KART_W, 0.8, RENK.altin);
  k.kullan("nsLogo", 5, 3.2, 8.6 * LOGO_ORAN, 8.6);
  if (tursabli) {
    // TÜRSAB logosu doğrudan koyu şeridin üstünde; sağ kenarı bayrakla aynı hizada
    const lh = 6.6;
    const lw = lh * TURSAB_ORAN;
    k.kullan("tursab", KART_W - 5 - lw, (15 - lh) / 2, lw, lh);
  } else {
    k.kullan("bayrak", KART_W - 5 - 12.6, 3.3, 12.6, 8.4);
  }
};

const ETIKET_PT = 5.6;
const etiket = (k: KartCizici, x: number, ust: number, metin: string, hiza: "sol" | "orta" = "sol") => {
  k.ekle(
    yazi(x, tabanUstten(ust, ETIKET_PT), metin, {
      pt: ETIKET_PT,
      agirlik: 800,
      harfAraligi: 0.25,
      renk: RENK.koyuAltin,
      hiza,
    })
  );
};

const alan = (
  k: KartCizici,
  x: number,
  y: number,
  w: number,
  etiketMetni: string,
  deger: string | undefined,
  buyuk: boolean,
  bos: boolean
) => {
  etiket(k, x, y, etiketMetni);
  if (!bos) {
    const pt = buyuk ? 11.5 : 9.5;
    // Taban çizgisi en büyük yazı boyuna göre sabit: küçülen uzun isim de çizginin üstünde durur
    k.ekle(yazi(x, tabanUstten(y + 2.6, pt, 1.15), deger || "", { pt, minPt: 6, maxW: w }));
  }
  k.cizgi(x, y + (buyuk ? 8.6 : 7.6), w, bos);
};

const umreciOn = (k: KartCizici, kart: YakaKarti, bos: boolean) => {
  ustSerit(k, false);
  k.zemin(0, 15.8, 2.4, KART_H - 15.8, RENK.altin);
  k.zemin(0, KART_H - 3.4, KART_W, 3.4, RENK.koyu);
  k.ekle(
    yazi(7, tabanUstten(18.3, 6.4), "UMRE KİMLİK KARTI", {
      pt: 6.4,
      agirlik: 800,
      harfAraligi: 0.55,
    })
  );
  alan(k, 7, 23.6, 73, "ADI SOYADI", kart.ad, true, bos);
  alan(k, 7, 35.4, 31, "PASAPORT NO", kart.pasaport, false, bos);
  alan(k, 42, 35.4, 38, "T.C. KİMLİK NO", kart.tc, false, bos);
};

const gorevliOn = (k: KartCizici, kart: YakaKarti) => {
  ustSerit(k, true);
  // İsimsiz kartta altın bant, üst şerit ile alt şerit arasında tam ortada durur
  const bantY = kart.isimsiz ? (15.8 + (KART_H - 3.4)) / 2 - 7 : 20.5;
  k.zemin(0, bantY, KART_W, 14, RENK.altin);
  k.ekle(
    yazi(KART_W / 2, tabanOrtadan(bantY + 7, 21), "GÖREVLİ", {
      pt: 21,
      agirlik: 900,
      harfAraligi: 2.6,
      hiza: "orta",
    })
  );
  if (kart.isimsiz) {
    // isim alanı yok
  } else if (kart.ad) {
    k.ekle(
      yazi(KART_W / 2, tabanUstten(38.6, 11, 1.15), kart.ad, {
        pt: 11,
        minPt: 6,
        maxW: 71,
        hiza: "orta",
      })
    );
  } else {
    etiket(k, KART_W / 2, 38, "ADI SOYADI", "orta");
    k.cizgi(14, 46, 57, true);
  }
  k.zemin(0, KART_H - 3.4, KART_W, 3.4, RENK.koyu);
};

const ARKA_KUTULAR: { bas: string; tel: string }[] = [
  { bas: "TÜRSAB MEKKE TEMSİLCİLİĞİ", tel: "+966 54 068 03 19" },
  { bas: "TÜRSAB MEDİNE TEMSİLCİLİĞİ", tel: "+966 53 641 32 37" },
  { bas: "NURUSİYAH TURİZM İRTİBAT · WHATSAPP", tel: "+90 510 220 72 54" },
];

const arkaYuz = (k: KartCizici) => {
  k.zemin(0, 0, KART_W, 10.5, RENK.koyu);
  k.zemin(0, 10.5, KART_W, 0.8, RENK.altin);
  const yh = 4.3;
  const yw = yh * YAZI_ORAN;
  k.kullan("nsYazi", (KART_W - yw) / 2, (10.5 - yh) / 2, yw, yh);

  const X0 = 5;
  const X1 = KART_W - 5;
  const ARA = 3;
  const KH = 15.2;
  const BH = 5.4;
  const R = 1.6;
  const Y1 = 14.3;
  const Y2 = Y1 + KH + ARA;
  const yarim = (X1 - X0 - ARA) / 2;
  const kutu = (x: number, y: number, w: number, bas: string, tel: string) => {
    // Beyaz kutu + üstü yuvarlak koyu başlık şeridi + kenarlık
    k.ekle(`<rect x="${s2(x)}" y="${s2(y)}" width="${s2(w)}" height="${s2(KH)}" rx="${R}" fill="#fff"/>`);
    k.ekle(
      `<path d="M${s2(x)} ${s2(y + BH)}V${s2(y + R)}A${R} ${R} 0 0 1 ${s2(x + R)} ${s2(y)}H${s2(x + w - R)}A${R} ${R} 0 0 1 ${s2(x + w)} ${s2(y + R)}V${s2(y + BH)}Z" fill="${RENK.koyu}"/>`
    );
    k.ekle(
      `<rect x="${s2(x + 0.15)}" y="${s2(y + 0.15)}" width="${s2(w - 0.3)}" height="${s2(KH - 0.3)}" rx="${R - 0.15}" fill="none" stroke="${RENK.kutuKenar}" stroke-width="0.3"/>`
    );
    k.ekle(
      yazi(x + w / 2, tabanOrtadan(y + BH / 2, 5.3), bas, {
        pt: 5.3,
        minPt: 4.2,
        agirlik: 800,
        harfAraligi: 0.15,
        renk: RENK.altin,
        maxW: w - 3.2,
        hiza: "orta",
      })
    );
    k.ekle(
      yazi(x + w / 2, tabanOrtadan(y + BH + (KH - BH) / 2, 9.5), tel, {
        pt: 9.5,
        minPt: 6,
        maxW: w - 2,
        hiza: "orta",
      })
    );
  };
  kutu(X0, Y1, yarim, ARKA_KUTULAR[0].bas, ARKA_KUTULAR[0].tel);
  kutu(X0 + yarim + ARA, Y1, yarim, ARKA_KUTULAR[1].bas, ARKA_KUTULAR[1].tel);
  // Alt kutu: tüm altı kaplamaz; 50 mm genişlikte, kartın tam ortasında
  const altW = 50;
  kutu((KART_W - altW) / 2, Y2, altW, ARKA_KUTULAR[2].bas, ARKA_KUTULAR[2].tel);

  k.zemin(0, KART_H - 4.2, KART_W, 0.8, RENK.altin);
  k.zemin(0, KART_H - 3.4, KART_W, 3.4, RENK.koyu);
};

/** Hizalama testi: ön ve arkada aynı yerde artı işareti; ışığa tutunca üst üste binmeli */
const testYuzu = (k: KartCizici, no: number, arkaMi: boolean) => {
  const cx = KART_W / 2;
  const cy = KART_H / 2;
  const renk = arkaMi ? "#2563EB" : "#DC2626";
  k.ekle(`<rect x="0.15" y="0.15" width="${KART_W - 0.3}" height="${KART_H - 0.3}" fill="none" stroke="${renk}" stroke-width="0.3"/>`);
  k.ekle(`<line x1="${cx - 12}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="${renk}" stroke-width="0.25"/>`);
  k.ekle(`<line x1="${cx}" y1="${cy - 12}" x2="${cx}" y2="${cy + 12}" stroke="${renk}" stroke-width="0.25"/>`);
  k.ekle(`<circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="${renk}" stroke-width="0.25"/>`);
  // Köşe işaretleri: kart köşelerinden 5 mm içeride
  for (const [x, y] of [[5, 5], [KART_W - 5, 5], [5, KART_H - 5], [KART_W - 5, KART_H - 5]]) {
    k.ekle(`<line x1="${x - 2}" y1="${y}" x2="${x + 2}" y2="${y}" stroke="${renk}" stroke-width="0.2"/>`);
    k.ekle(`<line x1="${x}" y1="${y - 2}" x2="${x}" y2="${y + 2}" stroke="${renk}" stroke-width="0.2"/>`);
  }
  k.ekle(
    yazi(cx, 10.5, `${arkaMi ? "ARKA" : "ÖN"} · KART ${no}`, {
      pt: 7,
      agirlik: 700,
      renk,
      hiza: "orta",
    })
  );
};

// ---------- Sayfa yerleşimi ----------
interface Konum {
  x: number;
  y: number;
  dis: { sol: boolean; sag: boolean; ust: boolean; alt: boolean };
}

/** i. kartın sayfadaki yeri; arka sayfada sütun ayna çevrilir ve ofset eklenir */
const konum = (i: number, arkaMi: boolean, o: Olcu, ayar: YakaKartiAyari): Konum => {
  const satir = Math.floor(i / SUTUN);
  const sutunOn = i % SUTUN;
  const sutun = arkaMi ? SUTUN - 1 - sutunOn : sutunOn;
  return {
    dis: { sol: sutun === 0, sag: sutun === SUTUN - 1, ust: satir === 0, alt: satir === SATIR - 1 },
    x: o.kenarX + sutun * (KART_W + o.boslukX) + (arkaMi ? ayar.arkaOfsetX : 0),
    y: o.kenarY + satir * (KART_H + o.boslukY) + (arkaMi ? ayar.arkaOfsetY : 0),
  };
};

const kartSvg = (
  kart: YakaKarti,
  yuz: "on" | "arka",
  p: Konum,
  o: Olcu,
  clipId: string,
  no: number
): string => {
  const testMi = kart.tur === "test";
  const tasmaVar = o.kesimPayi && !testMi;
  const k = new KartCizici(tasmaVar);
  if (testMi) testYuzu(k, no, yuz === "arka");
  else if (yuz === "arka") arkaYuz(k);
  else if (kart.tur === "gorevli") gorevliOn(k, kart);
  else umreciOn(k, kart, kart.tur === "bos");
  if (!o.kesimPayi && !testMi) {
    k.ekle(
      `<rect x="0.125" y="0.125" width="${KART_W - 0.25}" height="${KART_H - 0.25}" fill="none" stroke="${RENK.cerceve}" stroke-width="0.25"/>`
    );
  }
  // Kırpma: kart alanı; kesim payı açıksa yalnızca sayfanın dış tarafında 1,5 mm taşma
  const b = TASMA;
  const l = tasmaVar && p.dis.sol ? b : 0;
  const r = tasmaVar && p.dis.sag ? b : 0;
  const t = tasmaVar && p.dis.ust ? b : 0;
  const a = tasmaVar && p.dis.alt ? b : 0;
  return `<clipPath id="${clipId}"><rect x="${s2(-l)}" y="${s2(-t)}" width="${s2(KART_W + l + r)}" height="${s2(KART_H + t + a)}"/></clipPath><g transform="translate(${s2(p.x)} ${s2(p.y)})" clip-path="url(#${clipId})">${k.parcalar.join("")}</g>`;
};

const kesimIsaretleri = (o: Olcu, ox: number, oy: number): string => {
  const kalin = 0.2;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let c = 0; c < SUTUN; c++) {
    const x = o.kenarX + c * (KART_W + o.boslukX) + ox;
    xs.push(x, x + KART_W);
  }
  for (let r = 0; r < SATIR; r++) {
    const y = o.kenarY + r * (KART_H + o.boslukY) + oy;
    ys.push(y, y + KART_H);
  }
  const ilkY = ys[0];
  const sonY = ys[ys.length - 1];
  const ilkX = xs[0];
  const sonX = xs[xs.length - 1];
  const cizgi = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${s2(x1)}" y1="${s2(y1)}" x2="${s2(x2)}" y2="${s2(y2)}" stroke="${RENK.isaret}" stroke-width="${kalin}"/>`;
  const d: string[] = [];
  const ara = TASMA + 0.8;
  // Kart köşelerine yakın kesim işaretleri (kesim payı açıkken)
  if (o.kesimPayi) {
    const uz = 2.5;
    for (const x of new Set(xs)) {
      d.push(cizgi(x, ilkY - ara - uz, x, ilkY - ara));
      d.push(cizgi(x, sonY + ara, x, sonY + ara + uz));
    }
    for (const y of new Set(ys)) {
      d.push(cizgi(ilkX - ara - uz, y, ilkX - ara, y));
      d.push(cizgi(sonX + ara, y, sonX + ara + uz, y));
    }
  }
  // Sayfa kenarına değen kısa kılavuzlar (her iki modda): kenardan bakıp cetveli oturtmak için
  const KENAR_UZ = 3;
  for (const x of new Set(xs)) {
    d.push(cizgi(x, 0, x, KENAR_UZ));
    d.push(cizgi(x, SAYFA_H - KENAR_UZ, x, SAYFA_H));
  }
  for (const y of new Set(ys)) {
    d.push(cizgi(0, y, KENAR_UZ, y));
    d.push(cizgi(SAYFA_W - KENAR_UZ, y, SAYFA_W, y));
  }
  // Kartlar arasındaki kesim çizgileri üzerinde ince, silik kılavuz: tam kesim hattında olduğu için
  // makas/giyotin çizginin üstünden geçer ve kesilen kartta iz kalmaz
  const kilavuz = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${s2(x1)}" y1="${s2(y1)}" x2="${s2(x2)}" y2="${s2(y2)}" stroke="#8A8580" stroke-opacity="0.55" stroke-width="0.1"/>`;
  for (const x of new Set(xs)) {
    if (o.kesimPayi && x > ilkX && x < sonX) d.push(kilavuz(x, ilkY, x, sonY));
  }
  for (const y of new Set(ys)) {
    if (o.kesimPayi && y > ilkY && y < sonY) d.push(kilavuz(ilkX, y, sonX, y));
  }
  return d.join("");
};

const TANIMLAR = `<defs>
<symbol id="nsLogo" viewBox="${LOGO_VB}"><path fill="${RENK.altin}" fill-rule="evenodd" d="${LOGO_D}"/></symbol>
<symbol id="nsYazi" viewBox="${YAZI_VB}"><path fill="${RENK.altin}" fill-rule="evenodd" d="${YAZI_NURUSIYAH_D}"/><g transform="${YAZI_TURIZM_DONUSUM}"><path fill="${RENK.altin}" fill-rule="evenodd" d="${YAZI_TURIZM_D}"/></g></symbol>
<symbol id="tursab" viewBox="${TURSAB_VB}"><g fill-rule="evenodd" clip-rule="evenodd">${TURSAB_IC}</g></symbol>
<symbol id="bayrak" viewBox="0 -30000 90000 60000" preserveAspectRatio="none"><path fill="#E30A17" d="M0-30000h90000v60000H0z"/><path fill="#fff" d="${BAYRAK_AY_YILDIZ_D}"/></symbol>
</defs>`;

const sayfaSvg = (icerik: string, alt: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SAYFA_W}mm" height="${SAYFA_H}mm" viewBox="0 0 ${SAYFA_W} ${SAYFA_H}">${TANIMLAR}<rect width="${SAYFA_W}" height="${SAYFA_H}" fill="#fff"/>${icerik}${alt}</svg>`;

/** Kartları A4 sayfalara dizer: [ön1, arka1, ön2, arka2, ...] (SVG metinleri) */
export const yakaKartiSayfalari = (kartlar: YakaKarti[], ayar: YakaKartiAyari): string[] => {
  const o = olcuHesapla(ayar.kesimPayi);
  const testVar = kartlar.some((k) => k.tur === "test");
  const sayfalar: string[] = [];
  for (let s = 0; s < kartlar.length; s += SAYFA_BASINA_KART) {
    const grup = kartlar.slice(s, s + SAYFA_BASINA_KART);
    const sayfaNo = s / SAYFA_BASINA_KART + 1;
    const on: string[] = [];
    const arka: string[] = [];
    grup.forEach((kart, i) => {
      on.push(kartSvg(kart, "on", konum(i, false, o, ayar), o, `o${i}`, s + i + 1));
      arka.push(kartSvg(kart, "arka", konum(i, true, o, ayar), o, `a${i}`, s + i + 1));
    });
    if (!testVar) {
      on.push(kesimIsaretleri(o, 0, 0));
      arka.push(kesimIsaretleri(o, ayar.arkaOfsetX, ayar.arkaOfsetY));
    }
    // Yalnız test sayfasında sayfa altına küçük bir açıklama yazılır
    const testNotu = (yuz: string) =>
      testVar
        ? yazi(SAYFA_W / 2, SAYFA_H - 1.6, `Hizalama testi · ${yuz} · arka ofset X ${ayar.arkaOfsetX} mm, Y ${ayar.arkaOfsetY} mm · %100 ölçekle basın`, {
            pt: 5.5,
            agirlik: 600,
            renk: RENK.isaret,
            hiza: "orta",
          })
        : "";
    sayfalar.push(sayfaSvg(on.join(""), testNotu(`sayfa ${sayfaNo} ön`)));
    sayfalar.push(sayfaSvg(arka.join(""), testNotu(`sayfa ${sayfaNo} arka`)));
  }
  return sayfalar;
};

export const svgDataUrl = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const svgYukle = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Yaka kartı sayfası çizilemedi"));
    img.src = svgDataUrl(svg);
  });

const tuvaldenJpeg = (c: HTMLCanvasElement) =>
  new Promise<Uint8Array>((resolve, reject) => {
    c.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("JPEG oluşturulamadı"));
        blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject);
      },
      "image/jpeg",
      0.95
    );
  });

/**
 * SVG sayfaları sırayla JPEG'e çevirir (300 dpi A4 = 2480 px genişlik).
 * - Aynı içerikli sayfalar (dolu yaprakların arka yüzleri hep aynıdır) bir kez çizilir.
 * - Tek bir tuval tekrar kullanılır; telefonda bellek şişmez.
 * - JPEG kodlaması toBlob ile yapılır (toDataURL + base64'ten belirgin hızlı).
 */
export const svgSayfalariniJpegYap = async (
  svgler: string[],
  genislikPx = 2480
): Promise<{ w: number; h: number; bytes: Uint8Array }[]> => {
  const w = genislikPx;
  const h = Math.round((genislikPx * SAYFA_H) / SAYFA_W);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Tuval oluşturulamadı");
  const hazir = new Map<string, Uint8Array>();
  const sonuc: { w: number; h: number; bytes: Uint8Array }[] = [];
  // Bir sonraki sayfanın görüntüsü, önceki kodlanırken arka planda yüklenir
  let siradaki: Promise<HTMLImageElement> | null = null;
  for (let i = 0; i < svgler.length; i++) {
    const svg = svgler[i];
    let bytes = hazir.get(svg);
    if (!bytes) {
      const img = await (siradaki ?? svgYukle(svg));
      siradaki = null;
      const sonraki = svgler.slice(i + 1).find((s) => !hazir.has(s) && s !== svg);
      if (sonraki) siradaki = svgYukle(sonraki);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      bytes = await tuvaldenJpeg(c);
      hazir.set(svg, bytes);
    } else if (siradaki === null) {
      const sonraki = svgler.slice(i + 1).find((s) => !hazir.has(s));
      if (sonraki) siradaki = svgYukle(sonraki);
    }
    sonuc.push({ w, h, bytes });
  }
  c.width = 1;
  c.height = 1;
  return sonuc;
};
