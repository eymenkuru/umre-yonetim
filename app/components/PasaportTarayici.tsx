"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ScanLine,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Users,
  ZoomIn,
  X,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Tesseract, { PSM } from "tesseract.js";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import TurSecici from "./TurSecici";
import OzelSecici from "./OzelSecici";
import OzelTarihSecici from "./OzelTarihSecici";

export interface TarananKisi {
  geciciId: number;
  gorselUrl: string;
  adSoyad: string;
  pasaportNo: string;
  mrzCheckDigit: string;
  ustPasaportNo?: string;
  tcNo: string;
  dogumTarihi: string;
  cinsiyet: "Erkek" | "Kadın" | "";
  uyruk: string;
  pasaportVerilisTarihi: string;
  pasaportGecerlilikTarihi: string;
  telefon: string;
  yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek";
  odaTipi: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  hocaMi: boolean;
  referansKisiMi: boolean;
  hocaOzelPrimUsd?: number;
  referansHoca: string;
  disReferansModu?: boolean;
  referansOzelPrimUsd?: number;
  ucretsizMi: boolean;
  indirimUsd: number;
  ozelAcik?: boolean;
  pasaportDogrulandi: boolean;
  pasaportManuelOnay?: boolean;
  caprazDogrulandi?: boolean;
  compositeDogrulandi?: boolean;
  tcDogrulandi: boolean;
  eslesenUmreciId: number | "";
}

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  varsayilanTurId?: number;
  onTopluKaydet: (
    yeniUmreciler: Umreci[],
    guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[]
  ) => void;
}

const AY_HARITASI: Record<string, string> = {
  OCK: "01", OCA: "01", JAN: "01",
  SUB: "02", FEB: "02",
  MAR: "03",
  NIS: "04", APR: "04",
  MAY: "05",
  HAZ: "06", JUN: "06",
  TEM: "07", JUL: "07",
  AGU: "08", AUG: "08",
  EYL: "09", SEP: "09",
  EKI: "10", OCT: "10",
  KAS: "11", NOV: "11",
  ARA: "12", DEC: "12",
};

function mrzTarihiIsoCevir(yymmdd: string, gelecekMi = false): string {
  if (!/^\d{6}$/.test(yymmdd)) return "";
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  const simdiYil = new Date().getFullYear() % 100;
  const tamYil = gelecekMi
    ? 2000 + yy
    : yy <= simdiYil
    ? 2000 + yy
    : 1900 + yy;
  return `${tamYil}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function govdedenVerilisTarihiBul(
  govdeMetin: string,
  dogumIso: string,
  bitisIso: string
): string {
  const temiz = (govdeMetin || "")
    .toUpperCase()
    .replace(/[İI]/g, "I")
    .replace(/[Ş]/g, "S")
    .replace(/[Ğ]/g, "G")
    .replace(/[Ü]/g, "U")
    .replace(/[Ö]/g, "O")
    .replace(/[Ç]/g, "C");

  const adaylar = new Set<string>();

  // 1) GG.AA.YYYY veya GG/AA/YYYY veya GG-AA-YYYY
  const sayisalEslesmeler = temiz.matchAll(/\b(\d{2})[./-](\d{2})[./-](20\d{2})\b/g);
  for (const m of sayisalEslesmeler) {
    const gun = Number(m[1]);
    const ay = Number(m[2]);
    const yil = Number(m[3]);
    if (gun >= 1 && gun <= 31 && ay >= 1 && ay <= 12) {
      adaylar.add(`${yil}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`);
    }
  }

  // 2) GG AY YYYY (Örn: 15 OCK 2022, 15 JAN 2022, 15 OCK/JAN 2022)
  const metinEslesmeler = temiz.matchAll(
    /\b(\d{2})\s*([A-Z]{3})(?:\/[A-Z]{3})?\s*(20\d{2})\b/g
  );
  for (const m of metinEslesmeler) {
    const gun = Number(m[1]);
    const ayKodu = AY_HARITASI[m[2]];
    const yil = Number(m[3]);
    if (ayKodu && gun >= 1 && gun <= 31) {
      adaylar.add(`${yil}-${ayKodu}-${String(gun).padStart(2, "0")}`);
    }
  }

  const bugunYil = new Date().getFullYear();
  const filtrelenmis = Array.from(adaylar).filter((iso) => {
    if (iso === dogumIso || iso === bitisIso) return false;
    const yil = Number(iso.slice(0, 4));
    if (yil > bugunYil || yil < 2010) return false;
    if (dogumIso && iso <= dogumIso) return false;
    if (bitisIso && iso >= bitisIso) return false;
    return true;
  });

  if (filtrelenmis.length === 0) return "";

  // Türk pasaportlarında veriliş tarihi genellikle bitiş tarihinin aynı gün/ay'ı ve 5 veya 10 yıl öncesidir
  if (bitisIso) {
    const bitisAyGun = bitisIso.slice(5);
    const tamUyum = filtrelenmis.find((iso) => iso.slice(5) === bitisAyGun);
    if (tamUyum) return tamUyum;
  }

  return filtrelenmis.sort().pop() || "";
}

function yasaGoreYolcuTipiBelirle(
  yymmdd: string,
  turGidisTarihiStr?: string
): "Yetişkin" | "Çocuk" | "Bebek" {
  if (!/^\d{6}$/.test(yymmdd)) return "Yetişkin";
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4)) - 1;
  const dd = Number(yymmdd.slice(4, 6));

  const simdiYil = new Date().getFullYear() % 100;
  const tamYil = yy <= simdiYil ? 2000 + yy : 1900 + yy;
  const dogumTarihi = new Date(tamYil, mm, dd);
  if (isNaN(dogumTarihi.getTime())) return "Yetişkin";

  const referansTarih = turGidisTarihiStr ? new Date(turGidisTarihiStr) : new Date();
  let yas = referansTarih.getFullYear() - dogumTarihi.getFullYear();
  const ayFarki = referansTarih.getMonth() - dogumTarihi.getMonth();
  if (
    ayFarki < 0 ||
    (ayFarki === 0 && referansTarih.getDate() < dogumTarihi.getDate())
  ) {
    yas--;
  }

  if (yas >= 0 && yas < 2) return "Bebek";
  if (yas >= 2 && yas < 12) return "Çocuk";
  return "Yetişkin";
}

export default function PasaportTarayici({
  turlar,
  umreciler,
  varsayilanTurId,
  onTopluKaydet,
}: Props) {
  const [taraniyor, setTaraniyor] = useState(false);
  const [ilerleme, setIlerleme] = useState("");
  const depolamaAnahtari = `ns_pasaport_taslak_${varsayilanTurId ?? "genel"}`;

  const [seciliTurId, setSeciliTurId] = useState<number>(
    varsayilanTurId ?? turlar[0]?.id ?? 1
  );
  const [taslakListe, setTaslakListe] = useState<TarananKisi[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const kayitli = sessionStorage.getItem(depolamaAnahtari);
      return kayitli ? JSON.parse(kayitli) : [];
    } catch {
      return [];
    }
  });
  const [buyukGorselUrl, setBuyukGorselUrl] = useState<string | null>(null);
  const [kayitBildirimi, setKayitBildirimi] = useState<string>("");
  const dosyaInputRef = useRef<HTMLInputElement>(null);

  const bildirimGoster = (mesaj: string) => {
    setKayitBildirimi(mesaj);
    setTimeout(() => setKayitBildirimi(""), 3500);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (taslakListe.length > 0) {
        sessionStorage.setItem(depolamaAnahtari, JSON.stringify(taslakListe));
      } else {
        sessionStorage.removeItem(depolamaAnahtari);
      }
    } catch {
      // Depolama doluysa sessizce devam et
    }
  }, [taslakListe, depolamaAnahtari]);

  const aktifHedefTurId = Number(varsayilanTurId ?? seciliTurId);
  const mevcutTurYolculari = umreciler.filter((u) => u.turId === aktifHedefTurId);
  const aktifTurObj = turlar.find((t) => t.id === aktifHedefTurId);

  const sabitTemsilciler = (() => {
    const varsayilan = ["ENVER SÜĞLÜN"];
    if (typeof window === "undefined") return varsayilan;
    try {
      const kayitli = JSON.parse(
        localStorage.getItem("nurusiyah_sabit_temsilciler_v1") || "[]"
      );
      const temiz = Array.isArray(kayitli)
        ? kayitli
            .map((s) => String(s || "").trim().toLocaleUpperCase("tr-TR"))
            .filter(Boolean)
        : [];
      return Array.from(new Set([...varsayilan, ...temiz]));
    } catch {
      return varsayilan;
    }
  })();

  const secilebilirReferanslar = Array.from(
    new Set([
      ...sabitTemsilciler,
      ...umreciler
        .filter((u) => u.hocaMi || u.referansKisiMi)
        .map((u) => u.adSoyad.trim()),
      ...taslakListe
        .filter((t) => (t.hocaMi || t.referansKisiMi) && t.adSoyad.trim())
        .map((t) => t.adSoyad.toLocaleUpperCase("tr-TR").trim()),
    ])
  ).filter(Boolean);

  const soyadinaGoreOdaAta = (liste: TarananKisi[]): TarananKisi[] => {
    const soyadGruplari: Record<string, number[]> = {};

    liste.forEach((kisi, idx) => {
      if (kisi.eslesenUmreciId !== "") return;
      const parcalar = kisi.adSoyad.trim().toUpperCase().split(/\s+/);
      const soyad = parcalar.length > 1 ? parcalar[parcalar.length - 1] : parcalar[0];
      if (!soyad || soyad.length < 2) return;

      if (!soyadGruplari[soyad]) soyadGruplari[soyad] = [];
      soyadGruplari[soyad].push(idx);
    });

    const guncelListe = [...liste];

    Object.values(soyadGruplari).forEach((indeksler) => {
      const toplam = indeksler.length;
      const dagilim: ("2 Kişilik" | "3 Kişilik" | "4 Kişilik")[] = [];

      if (toplam <= 2) {
        for (let i = 0; i < toplam; i++) dagilim.push("2 Kişilik");
      } else if (toplam === 3) {
        dagilim.push("3 Kişilik", "3 Kişilik", "3 Kişilik");
      } else if (toplam === 4) {
        dagilim.push("4 Kişilik", "4 Kişilik", "4 Kişilik", "4 Kişilik");
      } else if (toplam === 5) {
        dagilim.push("3 Kişilik", "3 Kişilik", "3 Kişilik", "2 Kişilik", "2 Kişilik");
      } else {
        let kalan = toplam;
        while (kalan > 0) {
          if (kalan === 5) {
            dagilim.push("3 Kişilik", "3 Kişilik", "3 Kişilik", "2 Kişilik", "2 Kişilik");
            kalan = 0;
          } else if (kalan === 3) {
            dagilim.push("3 Kişilik", "3 Kişilik", "3 Kişilik");
            kalan = 0;
          } else if (kalan <= 2) {
            for (let i = 0; i < kalan; i++) dagilim.push("2 Kişilik");
            kalan = 0;
          } else {
            dagilim.push("4 Kişilik", "4 Kişilik", "4 Kişilik", "4 Kişilik");
            kalan -= 4;
          }
        }
      }

      indeksler.forEach((listeIndex, i) => {
        if (dagilim[i]) {
          guncelListe[listeIndex] = {
            ...guncelListe[listeIndex],
            odaTipi: dagilim[i],
          };
        }
      });
    });

    return guncelListe;
  };

  const icaoCheckDigitHesapla = (veri: string): string => {
    const agirliklar = [7, 3, 1];
    let toplam = 0;
    for (let i = 0; i < veri.length; i++) {
      const ch = veri[i];
      let deger = 0;
      if (ch >= "0" && ch <= "9") deger = Number(ch);
      else if (ch >= "A" && ch <= "Z") deger = ch.charCodeAt(0) - 55;
      else if (ch === "<") deger = 0;
      toplam += deger * agirliklar[i % 3];
    }
    return String(toplam % 10);
  };

  const pasaportCanliDogrula = (
    pasaportNo: string,
    checkDigit: string,
    ustPasaport?: string
  ): { gecerli: boolean; capraz: boolean } => {
    const temiz = pasaportNo.toUpperCase().trim();
    const formatGecerli = /^[USPD][0-9]{8}$/.test(temiz);
    if (!formatGecerli) return { gecerli: false, capraz: false };

    const checkUygun =
      Boolean(checkDigit) &&
      /^[0-9]$/.test(checkDigit) &&
      icaoCheckDigitHesapla(temiz) === checkDigit;

    const ustTemiz = (ustPasaport || "").toUpperCase().trim();
    const capraz = Boolean(ustTemiz) && ustTemiz === temiz;

    // MRZ check digit doğruysa VEYA alt MRZ ile üst pasaport no birebir aynıysa onaylıdır
    return {
      gecerli: checkUygun || capraz,
      capraz,
    };
  };

  const tcKimlikDogrula = (tc: string): boolean => {
    if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
    const h = tc.split("").map(Number);
    const tekler = h[0] + h[2] + h[4] + h[6] + h[8];
    const ciftler = h[1] + h[3] + h[5] + h[7];
    const h10 = (((tekler * 7 - ciftler) % 10) + 10) % 10;
    const h11 = (tekler + ciftler + h[9]) % 10;
    return h10 === h[9] && h11 === h[10];
  };

  const gorseliDondur = (img: HTMLImageElement, derece: number): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const rad = (derece * Math.PI) / 180;

    if (derece === 90 || derece === 270) {
      canvas.width = img.height;
      canvas.height = img.width;
    } else {
      canvas.width = img.width;
      canvas.height = img.height;
    }

    if (ctx) {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
    }
    return canvas;
  };

  const otsuEsikHesapla = (griDizi: Uint8Array): number => {
    const hist = new Int32Array(256);
    for (let i = 0; i < griDizi.length; i++) hist[griDizi[i]]++;

    const toplam = griDizi.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];

    let sumB = 0;
    let wB = 0;
    let maxVar = 0;
    let esik = 128;

    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = toplam - wB;
      if (wF === 0) break;

      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const varBetween = wB * wF * (mB - mF) * (mB - mF);

      if (varBetween > maxVar) {
        maxVar = varBetween;
        esik = t;
      }
    }
    return esik;
  };

  const bolgeHazirlaCanvas = (
    kaynakCanvas: HTMLCanvasElement,
    yOranBaslangic: number,
    yOranBitis: number,
    esikModu: "otsu" | "gri" | number
  ): string => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const kesimY = Math.floor(kaynakCanvas.height * yOranBaslangic);
    const kesimYukseklik = Math.floor(
      kaynakCanvas.height * (yOranBitis - yOranBaslangic)
    );

    const olcek = kaynakCanvas.width < 900 ? 2.5 : 1.8;
    const w = Math.round(kaynakCanvas.width * olcek);
    const h = Math.round(kesimYukseklik * olcek);
    canvas.width = w;
    canvas.height = h;

    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        kaynakCanvas,
        0,
        kesimY,
        kaynakCanvas.width,
        kesimYukseklik,
        0,
        0,
        w,
        h
      );

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const pikselSayisi = w * h;
      const gri = new Uint8Array(pikselSayisi);

      let minG = 255;
      let maxG = 0;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        gri[p] = g;
        if (g < minG) minG = g;
        if (g > maxG) maxG = g;
      }

      // 1) Kontrast germe
      const aralik = Math.max(1, maxG - minG);
      for (let p = 0; p < pikselSayisi; p++) {
        gri[p] = Math.min(255, Math.max(0, Math.round(((gri[p] - minG) * 255) / aralik)));
      }

      // 2) Hafif 3x3 netleştirme (unsharp)
      const netGri = new Uint8Array(gri);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          const val =
            5 * gri[idx] -
            gri[idx - 1] -
            gri[idx + 1] -
            gri[idx - w] -
            gri[idx + w];
          netGri[idx] = val < 0 ? 0 : val > 255 ? 255 : val;
        }
      }

      // 3) Otsu adaptif eşikleme veya yüksek kontrastlı gri çıktı
      if (esikModu === "gri") {
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          const v = netGri[p];
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      } else {
        const esik = esikModu === "otsu" ? otsuEsikHesapla(netGri) : esikModu;
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          const v = netGri[p] < esik ? 0 : 255;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
        }
      }

      ctx.putImageData(imageData, 0, 0);
    }

    return canvas.toDataURL("image/png");
  };

  const rakamDuzelt = (str: string) => {
    return str
      .replace(/O/g, "0")
      .replace(/Q/g, "0")
      .replace(/D/g, "0")
      .replace(/I/g, "1")
      .replace(/Z/g, "2")
      .replace(/S/g, "5")
      .replace(/G/g, "6")
      .replace(/B/g, "8")
      .replace(/L/g, "4");
  };

  const seriHarfiDuzelt = (harf: string) => {
    if (["U", "S", "P", "D"].includes(harf)) return harf;
    if (["L", "V", "W", "O", "0"].includes(harf)) return "U";
    if (["5", "$"].includes(harf)) return "S";
    if (["R", "F"].includes(harf)) return "P";
    return "U";
  };

  const isimAyristir = (satir1: string): string => {
    const turMatch = satir1.match(/P[<A-Z0-9]?T[UV0O][RPK]/);
    const baslangicIdx = turMatch && turMatch.index !== undefined
      ? turMatch.index + turMatch[0].length
      : satir1.indexOf("TUR") !== -1
      ? satir1.indexOf("TUR") + 3
      : -1;
    if (baslangicIdx === -1) return "";

    // Sondaki gerçek '<' dolgularını ve 5+ karakterlik dolgu gürültüsünü kes
    const hamIsim = satir1
      .substring(baslangicIdx)
      .replace(/<+$/g, "")
      .replace(/[CKLES<]{5,}.*$/g, "");

    // Evrensel MRZ ayırıcısı: önce gerçek "<<" ara; soyadın son harfini yutmamak için
    // tek "<" veya "KK/CC" sadece "<<" yoksa devreye girer
    let ayiriciMatch = hamIsim.match(/<{2,}/);
    if (!ayiriciMatch) {
      ayiriciMatch = hamIsim.match(/(?:<K<|<C<|<S<|<L<|KK|CC|CK|KC)/);
    }
    if (!ayiriciMatch) {
      ayiriciMatch = hamIsim.match(/</);
    }

    let soyadHam = "";
    let adlarHam = "";

    if (ayiriciMatch && ayiriciMatch.index !== undefined) {
      soyadHam = hamIsim.substring(0, ayiriciMatch.index);
      adlarHam = hamIsim.substring(ayiriciMatch.index + ayiriciMatch[0].length);
    } else {
      const parcalar = hamIsim.split("<").filter(Boolean);
      soyadHam = parcalar[0] || "";
      adlarHam = parcalar.slice(1).join("<");
    }

    // Adlar bölümünde "<<" veya 4+ dolgu gürültüsü gördüğümüz an sonrasını kes
    const dolguMatch = adlarHam.match(/(?:<{2,}|[CKLES<]{4,})/);
    if (dolguMatch && dolguMatch.index !== undefined) {
      adlarHam = adlarHam.substring(0, dolguMatch.index);
    }

    const temizSoyad = soyadHam
      .replace(/<+/g, "")
      .replace(/[^A-Z]/g, "")
      .trim();

    const adKelimeleri = adlarHam
      .split(/<+/)
      .map((parca) => parca.replace(/[^A-Z]/g, "").trim())
      .filter(Boolean)
      .map((kelime) => {
        // Başta '<' yerine okunan yapışık K/S/C/L + ünsüz temizliği (KZEKI->ZEKI, KBILGE->BILGE, KRANA->RANA, SNUR->NUR)
        if (/^[KSCL][BCDFGHJKLMNPRSTVYZW]/.test(kelime) && kelime.length >= 4) {
          return kelime.slice(1);
        }
        return kelime;
      })
      .filter((k) => {
        if (k.length < 2) return false;
        // 3+ aynı harf tekrarı (EEES, KKK, LLL) dolgu gürültüsüdür
        if (/(.)\1{2,}/.test(k)) return false;
        // Sesli harf içermeyen 2-4 harfli gürültü parçaları (RS, KL, CK vb.)
        if (!/[AEIOU]/.test(k)) return false;
        return true;
      });

    if (adKelimeleri.length > 0 && temizSoyad) {
      return `${adKelimeleri.join(" ")} ${temizSoyad}`;
    }
    return temizSoyad || adKelimeleri.join(" ");
  };

  const metniCozumle = (
    mrzMetin: string,
    ustMetin: string,
    govdeMetin: string,
    gidisTarihi?: string
  ) => {
    const satirlar = mrzMetin
      .toUpperCase()
      .split("\n")
      .map((s) => s.replace(/\s+/g, "").trim())
      .filter((s) => s.length >= 20);

    let adSoyad = "";
    let pasaportNo = "";
    let mrzCheckDigit = "";
    let tcNo = "";
    let dogumTarihi = "";
    let cinsiyet: "Erkek" | "Kadın" | "" = "";
    let uyruk = "TR";
    let pasaportGecerlilikTarihi = "";
    let yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek" = "Yetişkin";
    let compositeDogrulandi = false;

    const satir1 = satirlar.find(
      (s) => s.includes("TUR") && (s.startsWith("P") || s.includes("<<") || s.includes("KK"))
    );
    if (satir1) {
      adSoyad = isimAyristir(satir1);
    }

    let ustPasaport = "";
    const ustTemiz = ustMetin.toUpperCase().replace(/\s+/g, "");
    const ustPasaportEslesme = ustTemiz.match(/([USPD])[0-9OIZSGBL]{8}/);
    if (ustPasaportEslesme) {
      const seri = ustPasaportEslesme[1];
      const no = rakamDuzelt(ustPasaportEslesme[0].substring(1));
      ustPasaport = `${seri}${no}`;
    }

    let mrzPasaport = "";
    const satir2 =
      satirlar.find((s) => s !== satir1 && s.includes("TUR")) ||
      satirlar.find(
        (s) => s !== satir1 && s.length >= 30 && /[USPD][0-9OIZSGBL]{8}/.test(s)
      );
    if (satir2) {
      const turMatch2 = satir2.match(/T[UV0O][RPK]/);
      const turIndex =
        satir2.indexOf("TUR") !== -1
          ? satir2.indexOf("TUR")
          : turMatch2 && turMatch2.index !== undefined
          ? turMatch2.index
          : 10;

      if (turIndex >= 10) {
        const hamPasaport = satir2.substring(turIndex - 10, turIndex - 1);
        mrzCheckDigit = rakamDuzelt(satir2[turIndex - 1]);
        const seri = seriHarfiDuzelt(hamPasaport[0]);
        const no = rakamDuzelt(hamPasaport.substring(1, 9));
        mrzPasaport = `${seri}${no}`;
      }

      // ICAO 9303 Satır 2 sabit indeksleri (turIndex = 10 referansıyla)
      const offset = turIndex - 10;
      const s2 = offset > 0 ? satir2.substring(offset) : satir2;

      if (s2.length >= 20) {
        const dogumStr = rakamDuzelt(s2.substring(13, 19));
        const dogumCheck = rakamDuzelt(s2[19]);
        if (icaoCheckDigitHesapla(dogumStr) === dogumCheck || /^\d{6}$/.test(dogumStr)) {
          dogumTarihi = mrzTarihiIsoCevir(dogumStr, false);
          yolcuTipi = yasaGoreYolcuTipiBelirle(dogumStr, gidisTarihi);
        }
      }

      if (s2.length >= 21) {
        const cHarf = s2[20];
        if (cHarf === "M") cinsiyet = "Erkek";
        else if (cHarf === "F") cinsiyet = "Kadın";
      }

      if (s2.length >= 28) {
        const bitisStr = rakamDuzelt(s2.substring(21, 27));
        const bitisCheck = rakamDuzelt(s2[27]);
        if (icaoCheckDigitHesapla(bitisStr) === bitisCheck || /^\d{6}$/.test(bitisStr)) {
          pasaportGecerlilikTarihi = mrzTarihiIsoCevir(bitisStr, true);
        }
      }

      const turSonrasi = satir2.substring(turIndex + 3);
      const temizRakamlar = rakamDuzelt(turSonrasi.replace(/[^A-Z0-9]/g, ""));
      if (temizRakamlar.length >= 26) {
        const adayTc = temizRakamlar.substring(15, 26);
        if (/^[1-9][0-9]{10}$/.test(adayTc)) {
          tcNo = adayTc;
        }
      }
      if (!tcNo) {
        const tcEslesme = temizRakamlar.match(/([1-9][0-9]{10})[0-9]{2}$/);
        if (tcEslesme) tcNo = tcEslesme[1];
      }

      // ICAO 9303 Composite Check Digit (44. karakter)
      if (s2.length >= 44) {
        const compVeri = s2.substring(0, 10) + s2.substring(13, 20) + s2.substring(21, 43);
        const compCheck = rakamDuzelt(s2[43]);
        if (icaoCheckDigitHesapla(compVeri) === compCheck) {
          compositeDogrulandi = true;
        }
      }

      if (satir2.includes("TUR")) {
        uyruk = "TR";
      }
    }

    if (mrzPasaport && mrzCheckDigit && icaoCheckDigitHesapla(mrzPasaport) === mrzCheckDigit) {
      pasaportNo = mrzPasaport;
    } else if (ustPasaport && mrzCheckDigit && icaoCheckDigitHesapla(ustPasaport) === mrzCheckDigit) {
      pasaportNo = ustPasaport;
    } else {
      pasaportNo = ustPasaport || mrzPasaport;
    }

    const dogrulama = pasaportCanliDogrula(pasaportNo, mrzCheckDigit, ustPasaport);
    const tcDogrulandi = tcKimlikDogrula(tcNo);
    const pasaportVerilisTarihi = govdedenVerilisTarihiBul(
      `${ustMetin}\n${govdeMetin}`,
      dogumTarihi,
      pasaportGecerlilikTarihi
    );

    return {
      adSoyad,
      pasaportNo,
      mrzCheckDigit,
      ustPasaportNo: ustPasaport,
      tcNo,
      dogumTarihi,
      cinsiyet,
      uyruk,
      pasaportVerilisTarihi,
      pasaportGecerlilikTarihi,
      yolcuTipi,
      pasaportDogrulandi: dogrulama.gecerli,
      caprazDogrulandi: dogrulama.capraz,
      compositeDogrulandi,
      tcDogrulandi,
      basariliMi: Boolean(adSoyad || pasaportNo || tcNo),
    };
  };

  const tekAciTara = async (
    canvas: HTMLCanvasElement,
    worker: Tesseract.Worker
  ) => {
    // 1) Önce SADECE alt MRZ şeridini tara (PSM 6: tek blok satır modu)
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
    });

    const altOtsu = bolgeHazirlaCanvas(canvas, 0.68, 1.0, "otsu");
    const mrz1 = await worker.recognize(altOtsu);
    let sonuc = metniCozumle(mrz1.data.text, "", "", aktifTurObj?.baslangicTarihi);

    // Otsu MRZ'yi tam okuyamadıysa yüksek kontrastlı gri ile 1 kez daha dene
    if (!sonuc.pasaportDogrulandi || !sonuc.tcDogrulandi || !sonuc.adSoyad) {
      const altGri = bolgeHazirlaCanvas(canvas, 0.68, 1.0, "gri");
      const mrzGri = await worker.recognize(altGri);
      const aday = metniCozumle(mrzGri.data.text, "", "", aktifTurObj?.baslangicTarihi);

      if (!sonuc.pasaportDogrulandi && aday.pasaportDogrulandi) {
        sonuc.pasaportNo = aday.pasaportNo;
        sonuc.mrzCheckDigit = aday.mrzCheckDigit;
        sonuc.pasaportDogrulandi = true;
        sonuc.compositeDogrulandi = aday.compositeDogrulandi;
      } else if (!sonuc.pasaportNo && aday.pasaportNo) {
        sonuc.pasaportNo = aday.pasaportNo;
        sonuc.mrzCheckDigit = aday.mrzCheckDigit;
      }
      if (!sonuc.tcDogrulandi && aday.tcDogrulandi) {
        sonuc.tcNo = aday.tcNo;
        sonuc.tcDogrulandi = true;
      }
      if (!sonuc.adSoyad && aday.adSoyad) sonuc.adSoyad = aday.adSoyad;
      if (!sonuc.dogumTarihi && aday.dogumTarihi) {
        sonuc.dogumTarihi = aday.dogumTarihi;
        sonuc.yolcuTipi = aday.yolcuTipi;
      }
      if (!sonuc.cinsiyet && aday.cinsiyet) sonuc.cinsiyet = aday.cinsiyet;
      if (!sonuc.pasaportGecerlilikTarihi && aday.pasaportGecerlilikTarihi) {
        sonuc.pasaportGecerlilikTarihi = aday.pasaportGecerlilikTarihi;
      }
      sonuc.basariliMi = Boolean(sonuc.adSoyad || sonuc.pasaportNo || sonuc.tcNo);
    }

    // Bu açıda MRZ bulunamadıysa hemen çık, sonraki açıya geç
    if (!sonuc.basariliMi) return sonuc;

    // 2) Doğru açı bulundu: Sadece veriliş tarihi (gövde) ve gerekirse üst pasaport no tara
    await worker.setParameters({
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./- ",
    });

    const govdeGri = bolgeHazirlaCanvas(canvas, 0.3, 0.72, "gri");
    const govdeRes = await worker.recognize(govdeGri);
    const verilis = govdedenVerilisTarihiBul(
      govdeRes.data.text,
      sonuc.dogumTarihi,
      sonuc.pasaportGecerlilikTarihi
    );
    if (verilis) sonuc.pasaportVerilisTarihi = verilis;

    if (!sonuc.pasaportDogrulandi) {
      const ustGri = bolgeHazirlaCanvas(canvas, 0.04, 0.3, "gri");
      const ustRes = await worker.recognize(ustGri);
      const ustTemiz = ustRes.data.text.toUpperCase().replace(/\s+/g, "");
      const ustMatch = ustTemiz.match(/([USPD])[0-9OIZSGBL]{8}/);
      if (ustMatch) {
        const ustNo = `${ustMatch[1]}${rakamDuzelt(ustMatch[0].substring(1))}`;
        sonuc.ustPasaportNo = ustNo;
        if (!sonuc.pasaportNo) sonuc.pasaportNo = ustNo;
        const dog = pasaportCanliDogrula(sonuc.pasaportNo, sonuc.mrzCheckDigit, ustNo);
        sonuc.pasaportDogrulandi = dog.gecerli;
        sonuc.caprazDogrulandi = dog.capraz;
      }
    }

    return sonuc;
  };

  const cokluDosyaSecildi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosyalar = Array.from(e.target.files || []);
    if (dosyalar.length === 0) return;

    setTaraniyor(true);
    setIlerleme("Tarayıcı hazırlanıyor...");
    const yeniTarananlar: TarananKisi[] = [];
    const worker = await Tesseract.createWorker("eng");

    try {
      for (let i = 0; i < dosyalar.length; i++) {
        const dosya = dosyalar[i];
        setIlerleme(`${i + 1} / ${dosyalar.length} pasaport taranıyor...`);

        try {
          const orijinalUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.readAsDataURL(dosya);
          });
          const img = await new Promise<HTMLImageElement>((resolve) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.src = orijinalUrl;
          });

          const gorselKucultDataUrl = (kaynak: HTMLImageElement | HTMLCanvasElement): string => {
            const maxGenislik = 1100;
            const oran = kaynak.width > maxGenislik ? maxGenislik / kaynak.width : 1;
            const c = document.createElement("canvas");
            c.width = Math.round(kaynak.width * oran);
            c.height = Math.round(kaynak.height * oran);
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.drawImage(kaynak, 0, 0, c.width, c.height);
            }
            return c.toDataURL("image/jpeg", 0.78);
          };

          const dikeyMi = img.height > img.width;
          const denenecekAcilar = dikeyMi ? [90, 270, 0] : [0, 180, 90, 270];

          let enIyiSonuc = {
            adSoyad: "",
            pasaportNo: "",
            mrzCheckDigit: "",
            ustPasaportNo: "",
            tcNo: "",
            dogumTarihi: "",
            cinsiyet: "" as "Erkek" | "Kadın" | "",
            uyruk: "TR",
            pasaportVerilisTarihi: "",
            pasaportGecerlilikTarihi: "",
            yolcuTipi: "Yetişkin" as "Yetişkin" | "Çocuk" | "Bebek",
            pasaportDogrulandi: false,
            caprazDogrulandi: false,
            compositeDogrulandi: false,
            tcDogrulandi: false,
            basariliMi: false,
          };
          let enIyiGorselUrl = gorselKucultDataUrl(img);

          for (const aci of denenecekAcilar) {
            const dondurulmusCanvas = gorseliDondur(img, aci);
            const adaySonuc = await tekAciTara(dondurulmusCanvas, worker);

            if (adaySonuc.basariliMi) {
              enIyiSonuc = adaySonuc;
              if (aci !== 0) {
                enIyiGorselUrl = gorselKucultDataUrl(dondurulmusCanvas);
              }
              if (adaySonuc.adSoyad && (adaySonuc.pasaportDogrulandi || adaySonuc.tcDogrulandi)) {
                break;
              }
            }
          }

        const soyad = enIyiSonuc.adSoyad.split(" ").pop() || "";
        const olasiEslesme =
          soyad.length >= 2
            ? mevcutTurYolculari.find(
                (u) => !u.pasaportNo && u.adSoyad.toUpperCase().includes(soyad)
              )
            : undefined;

        yeniTarananlar.push({
          geciciId: Date.now() + i,
          gorselUrl: enIyiGorselUrl,
          adSoyad: enIyiSonuc.adSoyad,
          pasaportNo: enIyiSonuc.pasaportNo,
          mrzCheckDigit: enIyiSonuc.mrzCheckDigit,
          ustPasaportNo: enIyiSonuc.ustPasaportNo,
          tcNo: enIyiSonuc.tcNo,
          dogumTarihi: enIyiSonuc.dogumTarihi,
          cinsiyet: enIyiSonuc.cinsiyet,
          uyruk: enIyiSonuc.uyruk || "TR",
          pasaportVerilisTarihi: enIyiSonuc.pasaportVerilisTarihi,
          pasaportGecerlilikTarihi: enIyiSonuc.pasaportGecerlilikTarihi,
          telefon: "",
          yolcuTipi: enIyiSonuc.yolcuTipi,
          odaTipi: "2 Kişilik",
          hocaMi: false,
          referansKisiMi: false,
          hocaOzelPrimUsd: undefined,
          referansHoca: "",
          disReferansModu: false,
          referansOzelPrimUsd: undefined,
          ucretsizMi: false,
          indirimUsd: 0,
          ozelAcik: false,
          pasaportDogrulandi: enIyiSonuc.pasaportDogrulandi,
          caprazDogrulandi: enIyiSonuc.caprazDogrulandi,
          compositeDogrulandi: enIyiSonuc.compositeDogrulandi,
          tcDogrulandi: enIyiSonuc.tcDogrulandi,
          eslesenUmreciId: olasiEslesme ? olasiEslesme.id : "",
        });
      } catch {
          // Atla
        }
      }
    } finally {
      await worker.terminate();
    }

    setTaslakListe((prev) => soyadinaGoreOdaAta([...prev, ...yeniTarananlar]));
    setTaraniyor(false);
    setIlerleme("");
    e.target.value = "";
  };

  const onizlemeDondur = async (id: number, mevcutUrl: string) => {
    const img = await new Promise<HTMLImageElement>((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.src = mevcutUrl;
    });
    const yeniCanvas = gorseliDondur(img, 90);
    const yeniUrl = yeniCanvas.toDataURL("image/jpeg", 0.92);
    setTaslakListe((prev) =>
      prev.map((item) => (item.geciciId === id ? { ...item, gorselUrl: yeniUrl } : item))
    );
  };

  const taslakGuncelle = <K extends keyof TarananKisi>(
    id: number,
    alan: K,
    deger: TarananKisi[K]
  ) => {
    setTaslakListe((prev) => {
      const guncellenen = prev.map((item) => {
        if (item.geciciId !== id) return item;
        const guncel = { ...item, [alan]: deger };
        if (alan === "tcNo") {
          guncel.tcDogrulandi = tcKimlikDogrula(String(deger).trim());
        }
        if (alan === "pasaportNo") {
          const dog = pasaportCanliDogrula(
            String(deger).trim(),
            item.mrzCheckDigit,
            item.ustPasaportNo
          );
          guncel.pasaportDogrulandi = dog.gecerli;
          guncel.caprazDogrulandi = dog.capraz;
          guncel.pasaportManuelOnay = false;
        }
        return guncel;
      });

      if (alan === "adSoyad") {
        return soyadinaGoreOdaAta(guncellenen);
      }
      return guncellenen;
    });
  };

  const taslakSil = (id: number) => {
    setTaslakListe((prev) => soyadinaGoreOdaAta(prev.filter((item) => item.geciciId !== id)));
  };

  const taslakOgesiniUmreciyeCevir = (
    t: TarananKisi,
    hedefTur: TurPaketi,
    index: number
  ): Umreci => {
    let paketFiyati =
      t.odaTipi === "2 Kişilik"
        ? hedefTur.fiyat2Li
        : t.odaTipi === "3 Kişilik"
        ? hedefTur.fiyat3Lu
        : hedefTur.fiyat4Lu;

    if (t.yolcuTipi === "Bebek") {
      paketFiyati = hedefTur.fiyatBebek ?? Math.round(hedefTur.fiyat4Lu * 0.45);
    } else if (t.yolcuTipi === "Çocuk") {
      paketFiyati = hedefTur.fiyatCocuk ?? Math.round(hedefTur.fiyat4Lu * 0.75);
    }

    if (t.ucretsizMi) {
      paketFiyati = 0;
    } else {
      paketFiyati = Math.max(0, paketFiyati - Number(t.indirimUsd || 0));
    }

    const rolSahibiMi = t.hocaMi || t.referansKisiMi;

    return {
      id: Date.now() + index,
      adSoyad: t.adSoyad.toLocaleUpperCase("tr-TR").trim(),
      tcNo: t.tcNo.trim(),
      telefon: t.telefon.trim(),
      turId: hedefTur.id,
      odaTipi: t.odaTipi,
      yolcuTipi: t.yolcuTipi,
      hocaMi: t.hocaMi,
      referansKisiMi: t.referansKisiMi,
      hocaOzelPrimUsd: rolSahibiMi ? t.hocaOzelPrimUsd : undefined,
      ucretsizMi: t.ucretsizMi,
      indirimUsd: t.ucretsizMi ? 0 : Number(t.indirimUsd || 0),
      referansHoca: t.hocaMi ? "" : t.referansHoca.trim().toLocaleUpperCase("tr-TR"),
      referansOzelPrimUsd:
        t.hocaMi || !t.referansHoca.trim() ? undefined : t.referansOzelPrimUsd,
      pasaportNo: t.pasaportNo.toUpperCase().trim(),
      dogumTarihi: t.dogumTarihi || undefined,
      cinsiyet: t.cinsiyet || undefined,
      uyruk: t.uyruk.toUpperCase().trim() || "TR",
      pasaportVerilisTarihi: t.pasaportVerilisTarihi || undefined,
      pasaportGecerlilikTarihi: t.pasaportGecerlilikTarihi || undefined,
      pasaportTeslim: t.pasaportNo.trim().length > 0,
      vizeDurumu: "Başvurulmadı",
      pnrKodu: "",
      toplamTutar: paketFiyati,
      odenenTutar: 0,
    };
  };

  const tekKisiKaydet = (kisi: TarananKisi) => {
    const hedefTur = turlar.find((t) => t.id === aktifHedefTurId) || turlar[0];
    if (!hedefTur) return;
    if (kisi.eslesenUmreciId === "" && !kisi.adSoyad.trim()) return;

    const kalanTaslak = soyadinaGoreOdaAta(
      taslakListe.filter((item) => item.geciciId !== kisi.geciciId)
    );

    if (typeof window !== "undefined") {
      try {
        if (kalanTaslak.length > 0) {
          sessionStorage.setItem(depolamaAnahtari, JSON.stringify(kalanTaslak));
        } else {
          sessionStorage.removeItem(depolamaAnahtari);
        }
      } catch {}
    }

    setTaslakListe(kalanTaslak);

    if (kisi.eslesenUmreciId !== "") {
      onTopluKaydet(
        [],
        [
          {
            id: Number(kisi.eslesenUmreciId),
            pasaportNo: kisi.pasaportNo.toUpperCase().trim(),
            tcNo: kisi.tcNo.trim(),
            dogumTarihi: kisi.dogumTarihi || undefined,
            cinsiyet: kisi.cinsiyet || undefined,
            uyruk: kisi.uyruk.toUpperCase().trim() || "TR",
            pasaportVerilisTarihi: kisi.pasaportVerilisTarihi || undefined,
            pasaportGecerlilikTarihi: kisi.pasaportGecerlilikTarihi || undefined,
          },
        ]
      );
      bildirimGoster("Pasaport bilgileri mevcut yolcu kaydına işlendi ✓");
    } else {
      const yeniKayit = taslakOgesiniUmreciyeCevir(kisi, hedefTur, 0);
      onTopluKaydet([yeniKayit], []);
      bildirimGoster(`${yeniKayit.adSoyad} kafileye kaydedildi ✓`);
    }
  };

  const tumunuKafileyeKaydet = () => {
    const hedefTur = turlar.find((t) => t.id === aktifHedefTurId) || turlar[0];
    if (!hedefTur || taslakListe.length === 0) return;

    const yeniEklenecekler: Umreci[] = [];
    const guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[] = [];

    taslakListe.forEach((t, index) => {
      if (t.eslesenUmreciId !== "") {
        guncellenecekler.push({
          id: Number(t.eslesenUmreciId),
          pasaportNo: t.pasaportNo.toUpperCase().trim(),
          tcNo: t.tcNo.trim(),
          dogumTarihi: t.dogumTarihi || undefined,
          cinsiyet: t.cinsiyet || undefined,
          uyruk: t.uyruk.toUpperCase().trim() || "TR",
          pasaportVerilisTarihi: t.pasaportVerilisTarihi || undefined,
          pasaportGecerlilikTarihi: t.pasaportGecerlilikTarihi || undefined,
        });
      } else if (t.adSoyad.trim().length > 0) {
        yeniEklenecekler.push(taslakOgesiniUmreciyeCevir(t, hedefTur, index));
      }
    });

    const toplamIslem = yeniEklenecekler.length + guncellenecekler.length;
    if (toplamIslem === 0) return;

    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(depolamaAnahtari);
      } catch {}
    }
    setTaslakListe([]);
    onTopluKaydet(yeniEklenecekler, guncellenecekler);
    bildirimGoster(`${toplamIslem} yolcu kaydı başarıyla tamamlandı ✓`);
  };

  return (
    <div className="space-y-4">
      {buyukGorselUrl &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setBuyukGorselUrl(null)}
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 animate-ns-pop"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#141416] p-3 sm:p-4 rounded-2xl border border-[var(--ns-accent,#DFB468)] shadow-2xl space-y-2.5"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                  Pasaport Tam Boyut Önizleme
                </span>
                <button
                  type="button"
                  onClick={() => setBuyukGorselUrl(null)}
                  className="touch-manipulation inline-flex items-center gap-1 bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] px-3 py-1.5 rounded-xl text-xs font-bold shadow-md"
                >
                  <X className="w-4 h-4" /> Kapat
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={buyukGorselUrl}
                alt="Büyük Pasaport Görseli"
                className="w-full max-h-[78vh] object-contain rounded-xl bg-black"
              />
            </div>
          </div>,
          document.body
        )}

      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-stone-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)] flex items-center justify-center shrink-0">
            <ScanLine className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-stone-800 leading-snug">
              Toplu Pasaport Tarama (ICAO 9303)
            </h4>
            <p className="text-[11px] text-stone-500 leading-snug mt-0.5">
              Ad, pasaport, T.C., doğum, cinsiyet, uyruk ve veriliş/bitiş tarihlerini çapraz doğrulamayla okur
            </p>
          </div>
        </div>

        <label className="touch-manipulation cursor-pointer inline-flex items-center justify-center gap-2 ns-grad-btn font-bold px-4 py-2.5 rounded-xl text-xs transition shrink-0 shadow-xs">
          {taraniyor ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> {ilerleme}
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" /> Pasaport Seç
            </>
          )}
          <input
            ref={dosyaInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={cokluDosyaSecildi}
            disabled={taraniyor}
            className="hidden"
          />
        </label>
      </div>

      {taslakListe.length > 0 && (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <h3 className="font-bold text-stone-800 flex items-center gap-2 text-sm md:text-base">
              <Users className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" /> Taranan Pasaportlar (
              {taslakListe.length} Kişi)
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 min-w-[210px]">
                <span className="text-[11px] text-stone-500 font-semibold shrink-0">
                  Toplu Ref:
                </span>
                <OzelSecici
                  compact={true}
                  secenekler={[
                    { value: "", label: "Tümüne Referans Ata..." },
                    ...secilebilirReferanslar.map((h) => ({ value: h, label: h })),
                  ]}
                  seciliDeger=""
                  onDegistir={(val) => {
                    if (!val) return;
                    setTaslakListe((prev) =>
                      prev.map((item) =>
                        item.hocaMi || item.referansKisiMi
                          ? item
                          : { ...item, referansHoca: val, disReferansModu: false }
                      )
                    );
                    bildirimGoster(`Tüm yolculara "${val}" referans olarak atandı ✓`);
                  }}
                />
              </div>

              {!varsayilanTurId && (
                <div className="flex items-center gap-1.5 min-w-[230px]">
                  <span className="text-[11px] text-stone-500 font-semibold shrink-0">Tur:</span>
                  <TurSecici
                    turlar={turlar}
                    umreciler={umreciler}
                    seciliDeger={seciliTurId}
                    onDegistir={(val) => setSeciliTurId(Number(val))}
                    compact={true}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {taslakListe.map((kisi, index) => {
              const mevcutKaydaBagli = kisi.eslesenUmreciId !== "";
              const kayitSecenekleri = [
                { value: "", label: "+ Yeni Kayıt" },
                ...mevcutTurYolculari.map((u) => ({
                  value: String(u.id),
                  label: `${u.adSoyad}${u.pasaportNo ? " ✓" : ""}`,
                })),
              ];

              const ozelTanimVar =
                kisi.hocaMi ||
                kisi.referansKisiMi ||
                kisi.ucretsizMi ||
                (kisi.indirimUsd || 0) > 0 ||
                Boolean(kisi.referansHoca) ||
                Boolean(kisi.telefon);

              return (
                <div
                  key={kisi.geciciId}
                  className={`relative flex flex-col lg:flex-row gap-3.5 p-3.5 rounded-2xl bg-stone-50 border border-stone-200/90 items-stretch overflow-visible ${
                    kisi.ozelAcik ? "z-50" : "z-0"
                  }`}
                >
                  {/* SAĞ ÜSTTE SABİT AÇ/KAPA EK SEÇENEKLER TUŞU */}
                  {!mevcutKaydaBagli && (
                    <button
                      type="button"
                      onClick={() =>
                        taslakGuncelle(kisi.geciciId, "ozelAcik", !kisi.ozelAcik)
                      }
                      title={kisi.ozelAcik ? "Ek Seçenekleri Kapat" : "Ek Seçenekleri Aç"}
                      className={`touch-manipulation absolute top-1 right-2 z-40 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9.5px] font-bold border shadow-2xs transition cursor-pointer ${
                        kisi.ozelAcik || ozelTanimVar
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                          : "bg-white hover:bg-stone-100 text-stone-700 border-stone-300"
                      }`}
                    >
                      <SlidersHorizontal className="w-2.5 h-2.5" />
                      <span>{ozelTanimVar ? "Ek Seçenekler •" : "Ek Seçenekler"}</span>
                    </button>
                  )}

                  {/* KARTIN SAĞ TARAFINA OTURAN KARE EK SEÇENEKLER PANELİ */}
                  {!mevcutKaydaBagli && kisi.ozelAcik && (
                    <div className="absolute top-0 bottom-0 right-0 z-30 w-full sm:w-72 rounded-2xl bg-white border border-stone-300 shadow-xl px-3 pb-3 pt-8 flex flex-col justify-center animate-ns-pop">
                      <div className="space-y-1.5 flex-1 flex flex-col justify-center">
                        <div>
                          <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            {kisi.referansKisiMi
                              ? "Prim Alıcısı / Temsilci"
                              : "Referans / Temsilci"}
                          </label>
                          <OzelSecici
                            compact={true}
                            disabled={kisi.hocaMi}
                            secenekler={[
                              {
                                value: "",
                                label: kisi.referansKisiMi
                                  ? "Primi Kendisi Alır"
                                  : "Referans Yok",
                              },
                              ...secilebilirReferanslar
                                .filter(
                                  (h) =>
                                    h.toLocaleLowerCase("tr-TR") !==
                                    kisi.adSoyad.trim().toLocaleLowerCase("tr-TR")
                                )
                                .map((h) => ({ value: h, label: h })),
                              {
                                value: "__DIS_REFERANS__",
                                label: "+ Yeni Temsilci Yaz",
                              },
                            ]}
                            seciliDeger={
                              kisi.disReferansModu
                                ? "__DIS_REFERANS__"
                                : kisi.hocaMi
                                ? ""
                                : kisi.referansHoca
                            }
                            onDegistir={(val) => {
                              if (val === "__DIS_REFERANS__") {
                                taslakGuncelle(kisi.geciciId, "disReferansModu", true);
                                taslakGuncelle(kisi.geciciId, "referansHoca", "");
                              } else {
                                taslakGuncelle(kisi.geciciId, "disReferansModu", false);
                                taslakGuncelle(kisi.geciciId, "referansHoca", val);
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "referansOzelPrimUsd",
                                  undefined
                                );
                              }
                            }}
                          />
                          {!kisi.hocaMi && kisi.disReferansModu && (
                            <div className="flex gap-1.5 mt-1.5">
                              <input
                                type="text"
                                placeholder="ENVER SÜĞLÜN"
                                value={kisi.referansHoca}
                                onChange={(e) =>
                                  taslakGuncelle(
                                    kisi.geciciId,
                                    "referansHoca",
                                    e.target.value
                                  )
                                }
                                className="flex-1 min-w-0 h-7 border border-stone-300 rounded-lg px-2 bg-white text-[11px] font-semibold uppercase"
                              />
                              <input
                                type="number"
                                min={0}
                                placeholder="$"
                                value={kisi.referansOzelPrimUsd || ""}
                                onChange={(e) =>
                                  taslakGuncelle(
                                    kisi.geciciId,
                                    "referansOzelPrimUsd",
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value)
                                  )
                                }
                                className="w-14 h-7 border border-stone-300 rounded-lg px-1.5 bg-white text-[11px] font-bold text-center"
                              />
                            </div>
                          )}
                        </div>

                        <div className="h-7 px-2 rounded-lg bg-stone-50 border border-stone-200/90 flex items-center justify-between gap-1.5">
                          <label className="touch-manipulation flex items-center gap-1.5 text-[11px] font-bold text-[var(--ns-accent-text,#8C662E)] cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={kisi.hocaMi}
                              onChange={(e) => {
                                taslakGuncelle(kisi.geciciId, "hocaMi", e.target.checked);
                                if (e.target.checked) {
                                  taslakGuncelle(kisi.geciciId, "referansKisiMi", false);
                                }
                              }}
                              className="w-3.5 h-3.5 accent-[#141416] shrink-0"
                            />
                            <span className="truncate">Kafile Hocası</span>
                          </label>
                          {kisi.hocaMi && (
                            <input
                              type="number"
                              min={0}
                              placeholder="$"
                              value={kisi.hocaOzelPrimUsd || ""}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "hocaOzelPrimUsd",
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value)
                                )
                              }
                              className="w-14 h-5.5 border border-stone-300 rounded-md px-1 bg-white text-[10px] font-bold text-center shrink-0"
                            />
                          )}
                        </div>

                        <div className="h-7 px-2 rounded-lg bg-stone-50 border border-stone-200/90 flex items-center justify-between gap-1.5">
                          <label className="touch-manipulation flex items-center gap-1.5 text-[11px] font-bold text-stone-800 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={kisi.referansKisiMi}
                              onChange={(e) => {
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "referansKisiMi",
                                  e.target.checked
                                );
                                if (e.target.checked) {
                                  taslakGuncelle(kisi.geciciId, "hocaMi", false);
                                }
                              }}
                              className="w-3.5 h-3.5 accent-[#141416] shrink-0"
                            />
                            <span className="truncate">Referans Kişi</span>
                          </label>
                          {kisi.referansKisiMi && (
                            <input
                              type="number"
                              min={0}
                              placeholder="$"
                              value={kisi.hocaOzelPrimUsd || ""}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "hocaOzelPrimUsd",
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value)
                                )
                              }
                              className="w-14 h-5.5 border border-stone-300 rounded-md px-1 bg-white text-[10px] font-bold text-center shrink-0"
                            />
                          )}
                        </div>

                        <div className="h-7 px-2 rounded-lg bg-stone-50 border border-stone-200/90 flex items-center justify-between gap-1.5">
                          <label className="touch-manipulation flex items-center gap-1.5 text-[11px] font-bold text-stone-800 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={kisi.ucretsizMi}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "ucretsizMi",
                                  e.target.checked
                                )
                              }
                              className="w-3.5 h-3.5 accent-[#141416] shrink-0"
                            />
                            <span className="truncate">Ücretsiz</span>
                          </label>
                          {!kisi.ucretsizMi && (
                            <input
                              type="number"
                              placeholder="İnd. $"
                              value={kisi.indirimUsd || ""}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "indirimUsd",
                                  e.target.value === "" ? 0 : Number(e.target.value)
                                )
                              }
                              className="w-14 h-5.5 border border-stone-300 rounded-md px-1 bg-white text-[10px] font-bold text-center shrink-0"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SOL SÜTUN: YARIM EKRAN/MOBİLDE YATAY (FOTOĞRAF YAYVANLAŞMAZ), MASAÜSTÜNDE DİKEY */}
                  <div className="flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-2.5 shrink-0 w-full lg:w-44 lg:border-r lg:border-stone-200/80 lg:pr-4">
                    <button
                      type="button"
                      onTouchStart={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setBuyukGorselUrl(kisi.gorselUrl);
                      }}
                      title="Pasaportu tam ekran büyüt"
                      className="touch-manipulation relative group block w-32 sm:w-36 lg:w-full aspect-[1.48/1] shrink-0 rounded-xl overflow-hidden border border-stone-300 hover:border-[var(--ns-accent,#DFB468)] shadow-2xs bg-stone-200 cursor-zoom-in lg:order-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={kisi.gorselUrl}
                        alt={`Pasaport ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 bg-black/75 text-[var(--ns-accent,#DFB468)] px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5">
                        <ZoomIn className="w-2.5 h-2.5" /> Büyüt
                      </span>
                    </button>

                    <div className="flex-1 lg:flex-none flex flex-col gap-1.5 min-w-0 lg:contents">
                      <div className="lg:order-1">
                        <OzelSecici
                          compact={true}
                          secenekler={kayitSecenekleri}
                          seciliDeger={
                            kisi.eslesenUmreciId === "" ? "" : String(kisi.eslesenUmreciId)
                          }
                          onDegistir={(val) =>
                            taslakGuncelle(
                              kisi.geciciId,
                              "eslesenUmreciId",
                              val === "" ? "" : Number(val)
                            )
                          }
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 lg:order-3">
                        <button
                          type="button"
                          onClick={() => taslakSil(kisi.geciciId)}
                          title="Listeden Çıkar"
                          className="touch-manipulation inline-flex items-center justify-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 py-1.5 px-2 rounded-xl border border-red-200 transition"
                        >
                          <Trash2 className="w-3 h-3" /> Çıkar
                        </button>

                        <button
                          type="button"
                          onClick={() => tekKisiKaydet(kisi)}
                          className="touch-manipulation inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] text-[10px] font-bold transition"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Kaydet
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ANA ALAN: BOŞLUKSUZ, FERAH 3 SATIR */}
                  <div className="flex-1 min-w-0 space-y-2.5 flex flex-col justify-center">
                    {/* SATIR 1: AD SOYAD + PASAPORT NO + TC NO */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          {mevcutKaydaBagli ? "Pasaporttaki İsim (Bilgi)" : "Ad Soyad *"}
                        </label>
                        <input
                          type="text"
                          disabled={mevcutKaydaBagli}
                          placeholder="AHMET YILMAZ"
                          value={kisi.adSoyad}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "adSoyad", e.target.value)
                          }
                          className={`w-full h-8 border rounded-xl px-2.5 text-xs font-bold uppercase disabled:opacity-60 transition ${
                            !kisi.adSoyad.trim()
                              ? "border-red-400 bg-red-50/50"
                              : "border-stone-300 bg-white"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="flex items-center justify-between text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          <span>Pasaport No</span>
                          {!kisi.pasaportNo.trim() ? null : kisi.pasaportManuelOnay ? (
                            <span className="text-emerald-700 flex items-center gap-0.5 font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Onaylı
                            </span>
                          ) : kisi.caprazDogrulandi ||
                            (kisi.pasaportDogrulandi && kisi.compositeDogrulandi) ? (
                            <span className="text-emerald-700 flex items-center gap-0.5 font-bold">
                              <ShieldCheck className="w-3 h-3" /> Çift Onaylı
                            </span>
                          ) : kisi.pasaportDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-bold">
                              <CheckCircle2 className="w-3 h-3" /> MRZ Onaylı
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                taslakGuncelle(kisi.geciciId, "pasaportManuelOnay", true)
                              }
                              title="Numara doğruysa tıklayıp onaylayın"
                              className="text-amber-700 hover:text-emerald-700 bg-amber-100/80 hover:bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold transition cursor-pointer"
                            >
                              <AlertTriangle className="w-2.5 h-2.5" /> Kontrol Et
                            </button>
                          )}
                        </label>
                        <input
                          type="text"
                          maxLength={9}
                          placeholder="U12345678"
                          value={kisi.pasaportNo}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "pasaportNo", e.target.value)
                          }
                          className={`w-full h-8 border rounded-xl px-2.5 text-xs font-mono font-bold uppercase transition ${
                            !kisi.pasaportNo.trim()
                              ? "border-red-400 bg-red-50/50"
                              : kisi.pasaportDogrulandi || kisi.pasaportManuelOnay
                              ? "border-emerald-400 bg-white"
                              : "border-amber-400 bg-white"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="flex items-center justify-between text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          <span>T.C. Kimlik No</span>
                          {!kisi.tcNo.trim() ? null : kisi.tcDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Geçerli
                            </span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-0.5 font-bold">
                              <AlertTriangle className="w-2.5 h-2.5" /> Kontrol Et
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          maxLength={11}
                          placeholder="11 Haneli TC"
                          value={kisi.tcNo}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "tcNo", e.target.value)
                          }
                          className={`w-full h-8 border rounded-xl px-2.5 text-xs font-mono font-bold bg-white transition ${
                            !(kisi.tcNo || "").trim()
                              ? "!border-red-300"
                              : kisi.tcDogrulandi
                              ? "border-emerald-400"
                              : "border-amber-400"
                          }`}
                        />
                      </div>
                    </div>

                    {/* SATIR 2: DOĞUM, CİNSİYET, UYRUK, VERİLİŞ, BİTİŞ */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-12 gap-2.5">
                      <div className="lg:col-span-3">
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Doğum Tarihi
                        </label>
                        <OzelTarihSecici
                          value={kisi.dogumTarihi}
                          eksikMi={!kisi.dogumTarihi}
                          onChange={(val) =>
                            taslakGuncelle(kisi.geciciId, "dogumTarihi", val)
                          }
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Cinsiyet
                        </label>
                        <div
                          className={`grid grid-cols-2 gap-1 h-8 p-0.5 rounded-xl border ${
                            !kisi.cinsiyet
                              ? "border-red-300 bg-red-50/40"
                              : "border-stone-300 bg-white"
                          }`}
                        >
                          {(
                            [
                              { val: "Erkek", etiket: "Bay" },
                              { val: "Kadın", etiket: "Bayan" },
                            ] as const
                          ).map((c) => (
                            <button
                              key={c.val}
                              type="button"
                              onClick={() =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "cinsiyet",
                                  kisi.cinsiyet === c.val ? "" : c.val
                                )
                              }
                              className={`touch-manipulation rounded-lg text-[10px] font-bold transition ${
                                kisi.cinsiyet === c.val
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              {c.etiket}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-1">
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Uyruk
                        </label>
                        <input
                          type="text"
                          maxLength={3}
                          value={kisi.uyruk}
                          onChange={(e) =>
                            taslakGuncelle(
                              kisi.geciciId,
                              "uyruk",
                              e.target.value.toUpperCase()
                            )
                          }
                          className={`w-full h-8 border rounded-xl px-1.5 text-[11px] font-mono uppercase text-center ${
                            !kisi.uyruk
                              ? "border-red-300 bg-red-50/40"
                              : "border-stone-300 bg-white"
                          }`}
                        />
                      </div>

                      <div className="lg:col-span-3">
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Pas. Veriliş
                        </label>
                        <OzelTarihSecici
                          value={kisi.pasaportVerilisTarihi}
                          eksikMi={!kisi.pasaportVerilisTarihi}
                          onChange={(val) =>
                            taslakGuncelle(kisi.geciciId, "pasaportVerilisTarihi", val)
                          }
                        />
                      </div>

                      <div className="lg:col-span-3">
                        <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Pas. Bitiş
                        </label>
                        <OzelTarihSecici
                          value={kisi.pasaportGecerlilikTarihi}
                          eksikMi={!kisi.pasaportGecerlilikTarihi}
                          onChange={(val) =>
                            taslakGuncelle(kisi.geciciId, "pasaportGecerlilikTarihi", val)
                          }
                        />
                      </div>
                    </div>

                    {/* SATIR 3: YAŞ, ODA & TELEFON */}
                    {!mevcutKaydaBagli && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            Yaş Kategorisi
                          </label>
                          <div className="grid grid-cols-3 gap-1 bg-white p-0.5 rounded-xl border border-stone-300 h-8 items-center">
                            {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => {
                              const secili = kisi.yolcuTipi === tip;
                              return (
                                <button
                                  key={tip}
                                  type="button"
                                  onClick={() =>
                                    taslakGuncelle(kisi.geciciId, "yolcuTipi", tip)
                                  }
                                  className={`touch-manipulation h-6.5 px-1 rounded-lg text-[10px] font-bold transition ${
                                    secili
                                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                      : "text-stone-600 hover:bg-stone-100"
                                  }`}
                                >
                                  {tip}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            Oda Tipi
                          </label>
                          <div className="grid grid-cols-3 gap-1 bg-white p-0.5 rounded-xl border border-stone-300 h-8 items-center">
                            {(
                              [
                                { val: "2 Kişilik", kisa: "2'li" },
                                { val: "3 Kişilik", kisa: "3'lü" },
                                { val: "4 Kişilik", kisa: "4'lü" },
                              ] as const
                            ).map((oda) => {
                              const secili = kisi.odaTipi === oda.val;
                              return (
                                <button
                                  key={oda.val}
                                  type="button"
                                  onClick={() =>
                                    taslakGuncelle(kisi.geciciId, "odaTipi", oda.val)
                                  }
                                  className={`touch-manipulation h-6.5 px-1 rounded-lg text-[10px] font-bold transition ${
                                    secili
                                      ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-2xs"
                                      : "text-stone-600 hover:bg-stone-100"
                                  }`}
                                >
                                  {oda.kisa}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            Telefon
                          </label>
                          <input
                            type="text"
                            placeholder="05XX XXX XX XX"
                            value={kisi.telefon}
                            onChange={(e) =>
                              taslakGuncelle(kisi.geciciId, "telefon", e.target.value)
                            }
                            className="w-full h-8 border border-stone-300 rounded-xl px-2.5 text-xs bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={tumunuKafileyeKaydet}
              className="touch-manipulation bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] hover:opacity-95 text-[var(--ns-accent-fg,#111113)] font-bold px-6 py-3 rounded-xl text-xs sm:text-sm transition shadow-sm"
            >
              ✓ {taslakListe.length} Pasaport İşlemini Onayla ve Kaydet
            </button>
          </div>
        </div>
      )}

      {kayitBildirimi && (
        <div className="flex justify-end">
          <div className="inline-flex items-center gap-2.5 bg-[#141416] text-emerald-300 border-2 border-emerald-500 px-4 py-3 rounded-2xl shadow-lg text-xs sm:text-sm font-bold animate-ns-pop">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{kayitBildirimi}</span>
            <button
              type="button"
              onClick={() => setKayitBildirimi("")}
              className="text-stone-400 hover:text-white ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}