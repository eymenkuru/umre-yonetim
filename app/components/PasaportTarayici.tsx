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
  RotateCw,
  CheckSquare,
  Square,
  UserCheck,
  FlaskConical,
  Terminal,
} from "lucide-react";
import Tesseract, { PSM } from "tesseract.js";
import { TurPaketi, Umreci, turGecmisMi } from "./TurHesaplayici";
import OzelSecici from "./OzelSecici";
import OzelTarihSecici from "./OzelTarihSecici";
import { yeniId } from "../lib/kimlik";
import { isimNotunuAyikla } from "../lib/isimNotu";
import { hataKaydet } from "../lib/hataKaydi";
import PasaportBitisEtiketi from "./PasaportBitisEtiketi";

import BildirimKutusu from "./BildirimKutusu";
import SilDugmesi from "./SilDugmesi";
import { buyukYaz } from "../lib/buyukHarf";
const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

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
  yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek" | "";
  odaTipi: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "";
  hocaMi: boolean;
  referansKisiMi: boolean;
  hocaOzelPrimUsd?: number;
  referansHoca: string;
  disReferansModu?: boolean;
  referansOzelPrimUsd?: number;
  ucretsizMi: boolean;
  ozelTutarUsd: string;
  ozelAcik?: boolean;
  pasaportDogrulandi: boolean;
  pasaportManuelOnay?: boolean;
  caprazDogrulandi?: boolean;
  compositeDogrulandi?: boolean;
  tcDogrulandi: boolean;
  eslesenUmreciId: number | "";
  hamTarama?: {
    adSoyad: string;
    pasaportNo: string;
    tcNo: string;
    dogumTarihi: string;
    cinsiyet: "Erkek" | "Kadın" | "";
    uyruk: string;
    pasaportVerilisTarihi: string;
    pasaportGecerlilikTarihi: string;
    yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek" | "";
    pasaportDogrulandi: boolean;
    caprazDogrulandi: boolean;
    compositeDogrulandi: boolean;
    tcDogrulandi: boolean;
    hamMrz?: string;
    hamViz?: string;
  };
}

export type TopluIslemModu = "hepsi" | "sadece-yeni" | "sadece-guncelle";

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  varsayilanTurId?: number;
  varsayilanIslemModu?: TopluIslemModu;
  onTopluKaydet: (
    yeniUmreciler: Umreci[],
    guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[],
    secenekler?: { sayfadaKal?: boolean }
  ) => void;
}

interface TaramaSonucu {
  adSoyad: string;
  adGuven: number;
  pasaportNo: string;
  mrzCheckDigit: string;
  ustPasaportNo: string;
  tcNo: string;
  dogumTarihi: string;
  dogumDogrulandi: boolean;
  cinsiyet: "Erkek" | "Kadın" | "";
  uyruk: string;
  pasaportVerilisTarihi: string;
  pasaportGecerlilikTarihi: string;
  bitisDogrulandi: boolean;
  yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek" | "";
  pasaportDogrulandi: boolean;
  caprazDogrulandi: boolean;
  compositeDogrulandi: boolean;
  tcDogrulandi: boolean;
  basariliMi: boolean;
  hamMrz: string;
  hamViz: string;
}

const AY_HARITASI: Record<string, string> = {
  OCK: "01",
  OCA: "01",
  JAN: "01",
  SUB: "02",
  FEB: "02",
  MAR: "03",
  NIS: "04",
  APR: "04",
  MAY: "05",
  HAZ: "06",
  JUN: "06",
  TEM: "07",
  JUL: "07",
  AGU: "08",
  AUG: "08",
  EYL: "09",
  SEP: "09",
  EKI: "10",
  OCT: "10",
  KAS: "11",
  NOV: "11",
  ARA: "12",
  DEC: "12",
};

const RAKAM_KARISIKLIK: Record<string, string[]> = {
  "0": ["8", "9", "6"],
  "1": ["7", "4"],
  "2": ["7", "3"],
  "3": ["8", "5", "9", "2"],
  "4": ["1", "9"],
  "5": ["6", "8", "3"],
  "6": ["5", "8", "0"],
  "7": ["1", "2"],
  "8": ["0", "3", "6", "5", "9"],
  "9": ["0", "4", "8", "3"],
};

function gecerliTakvimTarihiMi(yil: number, ay: number, gun: number): boolean {
  if (ay < 1 || ay > 12 || gun < 1 || gun > 31) return false;
  const d = new Date(yil, ay - 1, gun);
  return d.getFullYear() === yil && d.getMonth() === ay - 1 && d.getDate() === gun;
}

function icaoCheckDigitHesapla(veri: string): string {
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
}

function tcKimlikDogrula(tc: string): boolean {
  if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
  const h = tc.split("").map(Number);
  const tekler = h[0] + h[2] + h[4] + h[6] + h[8];
  const ciftler = h[1] + h[3] + h[5] + h[7];
  const h10 = (((tekler * 7 - ciftler) % 10) + 10) % 10;
  const h11 = (tekler + ciftler + h[9]) % 10;
  return h10 === h[9] && h11 === h[10];
}

function rakamDuzelt(str: string): string {
  return (str || "")
    .toUpperCase()
    .replace(/[OQDU]/g, "0")
    .replace(/[IL|!]/g, "1")
    .replace(/Z/g, "2")
    .replace(/S/g, "5")
    .replace(/G/g, "6")
    .replace(/T/g, "7")
    .replace(/B/g, "8");
}

function harfDuzelt(str: string): string {
  return (str || "")
    .toUpperCase()
    .replace(/0/g, "O")
    .replace(/1/g, "I")
    .replace(/2/g, "Z")
    .replace(/4/g, "A")
    .replace(/5/g, "S")
    .replace(/6/g, "G")
    .replace(/8/g, "B");
}

const VIZ_ETIKET_YASAK = new Set([
  "TURKIYE",
  "CUMHURIYETI",
  "REPUBLIC",
  "TURKEY",
  "PASAPORT",
  "PASSPORT",
  "SOYADI",
  "SOYAD",
  "SURNAME",
  "ADI",
  "GIVEN",
  "NAME",
  "NAMES",
  "UYRUGU",
  "NATIONALITY",
  "DOGUM",
  "TARIHI",
  "DATE",
  "BIRTH",
  "PLACE",
  "YERI",
  "CINSIYET",
  "CINSIYETI",
  "SEX",
  "VERILIS",
  "ISSUE",
  "GECERLILIK",
  "EXPIRY",
  "MAKAM",
  "AUTHORITY",
  "CODE",
  "KODU",
  "TYPE",
  "TURU",
  "TUR",
  "TC",
  "NO",
  "KIMLIK",
  "PERSONAL",
  "IDENTITY",
]);

function vizIsimSatiriTemizle(satir: string): string {
  return harfDuzelt(satir)
    .replace(/[^A-Z\s]/g, " ")
    .split(/\s+/)
    .map((k) => k.trim())
    .filter(
      (k) =>
        k.length >= 2 &&
        /[AEIOU]/.test(k) &&
        !/(.)\1{2,}/.test(k) &&
        !VIZ_ETIKET_YASAK.has(k)
    )
    .join(" ");
}

// MRZ'de '<' karakterinin kelime başına/sonuna K, C, L olarak yapışmasını
// yalnızca Türkçe'de imkansız ünsüz kümelerinde temizler (BURAK, OZTURK, AYSE, KESKIN bozulmaz)
function mrzKelimeTemizle(ham: string): string {
  let k = harfDuzelt(ham).replace(/[^A-Z]/g, "").trim();
  if (k.length < 2) return "";

  // Başta '<' yerine yapışan K/C/L + ünsüz (KZEKI->ZEKI, LMEHMET->MEHMET)
  if (
    k.length >= 4 &&
    /^[KCL][BCDFGHJKLMNPRSTVYZW]/.test(k) &&
    !/^(?:KR|KL|CL|CH)/.test(k)
  ) {
    k = k.slice(1);
  }

  // Sonda '<' yerine yapışan imkansız ünsüz çifti (YILMAZK->YILMAZ, AHMETK->AHMET, MEHMETC->MEHMET)
  if (k.length >= 4) {
    if (/[BCDFGHJMPSTVYZ]K$/.test(k) && !/[RLNS]K$/.test(k)) {
      k = k.slice(0, -1);
    } else if (/[BCDFGHJKMPSTVYZ]C$/.test(k) && !/[NRL]C$/.test(k)) {
      k = k.slice(0, -1);
    } else if (/[BCDFGHJKMNPRSTVYZ]L$/.test(k)) {
      k = k.slice(0, -1);
    }
  }

  return k;
}

// VIZ sadece MRZ eksikse doldurur veya MRZ kenarındaki K/L ('<' gürültüsü) karakterini doğrular.
// Türkçe karakter içeren O, U, S, C, G, I harflerini asla VIZ lehine silmez.
function isimCaprazDuzelt(
  mrzAdSoyad: string,
  vizAd: string,
  vizSoyad: string
): string {
  const temizMrz = (mrzAdSoyad || "").trim();
  const temizVizAd = (vizAd || "").trim();
  const temizVizSoyad = (vizSoyad || "").trim();
  const vizTam = [temizVizAd, temizVizSoyad].filter(Boolean).join(" ").trim();

  if (!temizMrz) return vizTam;
  if (!vizTam) return temizMrz;

  const mrzParcalar = temizMrz.split(/\s+/).filter(Boolean);

  // MRZ tek kelime okuyabildiyse eksik tarafı VIZ'den tamamla
  if (mrzParcalar.length === 1) {
    const tek = mrzParcalar[0];
    if (temizVizSoyad && tek === temizVizSoyad && temizVizAd) {
      return `${temizVizAd} ${tek}`;
    }
    if (temizVizAd && temizVizAd.split(/\s+/).includes(tek) && temizVizSoyad) {
      return `${temizVizAd} ${temizVizSoyad}`;
    }
    return temizMrz;
  }

  const klKenarTemizle = (mrzKelime: string, vizKelime?: string): string => {
    if (!vizKelime || vizKelime.length < 3) return mrzKelime;
    // Sadece MRZ başında veya sonunda fazladan 1 adet K veya L varsa kırp
    if (
      mrzKelime.length === vizKelime.length + 1 &&
      ((mrzKelime.startsWith("K") || mrzKelime.startsWith("L")) &&
        mrzKelime.slice(1) === vizKelime)
    ) {
      return vizKelime;
    }
    if (
      mrzKelime.length === vizKelime.length + 1 &&
      ((mrzKelime.endsWith("K") || mrzKelime.endsWith("L")) &&
        mrzKelime.slice(0, -1) === vizKelime)
    ) {
      return vizKelime;
    }
    return mrzKelime;
  };

  const mrzSoyad = mrzParcalar[mrzParcalar.length - 1];
  const mrzAdlar = mrzParcalar.slice(0, -1);
  const vizSoyadIlk = temizVizSoyad.split(/\s+/)[0] || "";
  const vizAdParcalar = temizVizAd.split(/\s+/).filter(Boolean);

  const finalSoyad = klKenarTemizle(mrzSoyad, vizSoyadIlk);
  const finalAdlar = mrzAdlar.map((m, i) => klKenarTemizle(m, vizAdParcalar[i]));

  return [...finalAdlar, finalSoyad].filter(Boolean).join(" ").trim();
}

function seriHarfiDuzelt(harf: string): string {
  const h = (harf || "").toUpperCase();
  if (["U", "S", "P", "D"].includes(h)) return h;
  if (["L", "V", "W", "O", "0", "J"].includes(h)) return "U";
  if (["5", "$"].includes(h)) return "S";
  if (["R", "F", "B"].includes(h)) return "P";
  return "U";
}

function mrzTarihiIsoCevir(yymmdd: string, gelecekMi = false): string {
  if (!/^\d{6}$/.test(yymmdd)) return "";
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4, 6));
  const simdiTam = new Date().getFullYear();
  const simdiYil = simdiTam % 100;

  let tamYil = gelecekMi
    ? 2000 + yy
    : yy <= simdiYil
    ? 2000 + yy
    : 1900 + yy;

  if (gelecekMi && (tamYil < 2018 || tamYil > simdiTam + 20)) return "";
  if (!gelecekMi && (tamYil < 1915 || tamYil > simdiTam)) return "";
  if (!gecerliTakvimTarihiMi(tamYil, mm, dd)) return "";

  const iso = `${tamYil}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
  if (!gelecekMi) {
    const bugunIso = new Date().toISOString().slice(0, 10);
    if (iso > bugunIso) {
      tamYil -= 100;
      if (!gecerliTakvimTarihiMi(tamYil, mm, dd)) return "";
      return `${tamYil}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    }
  }
  return iso;
}

function tarihOnar(
  ham6: string,
  checkChar: string,
  gelecekMi: boolean
): { iso: string; yymmdd: string; dogrulandi: boolean } {
  const temiz = rakamDuzelt(ham6);
  const check = rakamDuzelt(checkChar);

  if (/^\d{6}$/.test(temiz)) {
    const iso = mrzTarihiIsoCevir(temiz, gelecekMi);
    if (iso && /^[0-9]$/.test(check) && icaoCheckDigitHesapla(temiz) === check) {
      return { iso, yymmdd: temiz, dogrulandi: true };
    }
  }

  // 1 karakterlik OCR karışıklığını check digit + takvim kuralı ile onar
  if (/^\d{6}$/.test(temiz) && /^[0-9]$/.test(check)) {
    const gecerliAdaylar: { iso: string; yymmdd: string }[] = [];
    for (let i = 0; i < 6; i++) {
      const alternatifler = RAKAM_KARISIKLIK[temiz[i]] || [];
      for (const alt of alternatifler) {
        const aday = temiz.slice(0, i) + alt + temiz.slice(i + 1);
        if (icaoCheckDigitHesapla(aday) !== check) continue;
        const iso = mrzTarihiIsoCevir(aday, gelecekMi);
        if (iso) gecerliAdaylar.push({ iso, yymmdd: aday });
      }
    }
    if (gecerliAdaylar.length === 1) {
      return { ...gecerliAdaylar[0], dogrulandi: true };
    }
  }

  // Check digit tutmasa da geçerli takvim tarihiyse düşük güvenle döndür
  if (/^\d{6}$/.test(temiz)) {
    const iso = mrzTarihiIsoCevir(temiz, gelecekMi);
    if (iso) return { iso, yymmdd: temiz, dogrulandi: false };
  }

  return { iso: "", yymmdd: "", dogrulandi: false };
}

function tcOnar(
  ham11: string,
  personalCheck?: string
): { tc: string; dogrulandi: boolean } {
  const temiz = rakamDuzelt(ham11);
  if (tcKimlikDogrula(temiz)) {
    return { tc: temiz, dogrulandi: true };
  }
  if (!/^\d{11}$/.test(temiz)) return { tc: "", dogrulandi: false };

  const pCheck = personalCheck ? rakamDuzelt(personalCheck) : "";
  const pCheckGecerli = /^[0-9]$/.test(pCheck);
  const adaylar: string[] = [];

  for (let i = 0; i < 11; i++) {
    const alternatifler = RAKAM_KARISIKLIK[temiz[i]] || [];
    for (const alt of alternatifler) {
      const aday = temiz.slice(0, i) + alt + temiz.slice(i + 1);
      if (!tcKimlikDogrula(aday)) continue;
      if (pCheckGecerli && icaoCheckDigitHesapla(aday) !== pCheck) continue;
      adaylar.push(aday);
    }
  }

  if (adaylar.length === 1) {
    return { tc: adaylar[0], dogrulandi: true };
  }

  return { tc: /^[1-9]\d{10}$/.test(temiz) ? temiz : "", dogrulandi: false };
}

function pasaportOnar(
  ham9: string,
  checkChar: string
): { pasaportNo: string; dogrulandi: boolean } {
  const check = rakamDuzelt(checkChar);
  const checkGecerli = /^[0-9]$/.test(check);

  // Eğer satır başı kırpıldığı için 8 haneli saf rakam geldiyse seri harfini check digit ile bul
  const sadeceRakam = rakamDuzelt(ham9);
  if (ham9.length === 8 && /^\d{8}$/.test(sadeceRakam) && checkGecerli) {
    for (const seri of ["U", "S", "P", "D"]) {
      const aday = `${seri}${sadeceRakam}`;
      if (icaoCheckDigitHesapla(aday) === check) {
        return { pasaportNo: aday, dogrulandi: true };
      }
    }
  }

  if (ham9.length < 9) return { pasaportNo: "", dogrulandi: false };
  const seri = seriHarfiDuzelt(ham9[0]);
  const no = rakamDuzelt(ham9.slice(1, 9));
  const adayAna = `${seri}${no}`;

  if (/^[USPD]\d{8}$/.test(adayAna)) {
    if (checkGecerli && icaoCheckDigitHesapla(adayAna) === check) {
      return { pasaportNo: adayAna, dogrulandi: true };
    }

    // 1 karakterlik rakam karışıklığını ICAO check digit ile onar
    if (checkGecerli) {
      const eslesenler: string[] = [];
      for (let i = 0; i < 8; i++) {
        const altlar = RAKAM_KARISIKLIK[no[i]] || [];
        for (const alt of altlar) {
          const deneme = `${seri}${no.slice(0, i)}${alt}${no.slice(i + 1)}`;
          if (icaoCheckDigitHesapla(deneme) === check) {
            eslesenler.push(deneme);
          }
        }
      }
      if (eslesenler.length === 1) {
        return { pasaportNo: eslesenler[0], dogrulandi: true };
      }
    }

    return { pasaportNo: adayAna, dogrulandi: false };
  }

  return { pasaportNo: "", dogrulandi: false };
}

function ayKoduBul(hamKod: string): string {
  const temiz = (hamKod || "")
    .toUpperCase()
    .replace(/[İI1|]/g, "I")
    .replace(/0/g, "O")
    .replace(/5/g, "S")
    .replace(/8/g, "B")
    .replace(/[Ş]/g, "S")
    .replace(/[Ğ]/g, "G")
    .replace(/[Ü]/g, "U")
    .replace(/[Ö]/g, "O")
    .replace(/[Ç]/g, "C")
    .replace(/[^A-Z]/g, "");

  if (temiz.length < 3) return "";
  const uc = temiz.slice(0, 3);
  if (AY_HARITASI[uc]) return AY_HARITASI[uc];

  // 1 harf OCR hatasına tolerans (ör. 0CK -> OCK, N1S -> NIS, EYL -> EYL)
  let bulunan = "";
  for (const [anahtar, deger] of Object.entries(AY_HARITASI)) {
    let fark = 0;
    for (let i = 0; i < 3; i++) {
      if (uc[i] !== anahtar[i]) fark++;
    }
    if (fark === 1) {
      if (bulunan && bulunan !== deger) return "";
      bulunan = deger;
    }
  }
  return bulunan;
}

function vizVeriCikar(vizMetin: string): {
  tarihler: string[];
  tcler: string[];
  pasaportlar: string[];
  cinsiyet: "Erkek" | "Kadın" | "";
  vizSoyad: string;
  vizAd: string;
} {
  const temiz = (vizMetin || "")
    .toUpperCase()
    .replace(/[İ]/g, "I")
    .replace(/[Ş]/g, "S")
    .replace(/[Ğ]/g, "G")
    .replace(/[Ü]/g, "U")
    .replace(/[Ö]/g, "O")
    .replace(/[Ç]/g, "C");

  const tarihSet = new Set<string>();
  const bugunYil = new Date().getFullYear();

  const tarihEkle = (yil: number, ay: number, gun: number) => {
    if (yil < 1915 || yil > bugunYil + 20) return;
    if (!gecerliTakvimTarihiMi(yil, ay, gun)) return;
    tarihSet.add(
      `${yil}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`
    );
  };

  // 1) Sayısal tarihler: DD.MM.YYYY, DD/MM/YYYY, DD-MM-YYYY, DD MM YYYY
  const sayisalRe = /\b([0-9OISBZ]{2})[.\-/\s]+([0-9OISBZ]{2})[.\-/\s]+((?:19|20)[0-9OISBZ]{2})\b/g;
  for (const m of temiz.matchAll(sayisalRe)) {
    const g = Number(rakamDuzelt(m[1]));
    const a = Number(rakamDuzelt(m[2]));
    const y = Number(rakamDuzelt(m[3]));
    tarihEkle(y, a, g);
  }

  // 2) Çift dilli veya tek dilli pasaport tarihleri:
  // "15 OCK/JAN 2022", "15 SUB / FEB 2023", "15 EYL1SEP 2024", "15 NIS APR 2024", "15 JAN 2022"
  const metinRe =
    /\b([0-9OISBZ]{2})\s*([A-Z0-9]{3})(?:\s*[\/\\|1I\-\s]\s*([A-Z0-9]{3}))?\s*((?:19|20)[0-9OISBZ]{2})\b/g;
  for (const m of temiz.matchAll(metinRe)) {
    const g = Number(rakamDuzelt(m[1]));
    const y = Number(rakamDuzelt(m[4]));
    const ay1 = ayKoduBul(m[2]);
    const ay2 = m[3] ? ayKoduBul(m[3]) : "";
    const ayStr = ay2 || ay1;
    if (ayStr) {
      tarihEkle(y, Number(ayStr), g);
    }
  }

  // 3) 2 haneli yıl içeren ay formatı (bazı eski/kısa baskılar): "15 JAN 28"
  const kisaYilRe =
    /\b([0-9OISBZ]{2})\s*([A-Z0-9]{3})\s*[\/\\|1I]\s*([A-Z0-9]{3})\s*([0-9OISBZ]{2})\b/g;
  for (const m of temiz.matchAll(kisaYilRe)) {
    const g = Number(rakamDuzelt(m[1]));
    const yy = Number(rakamDuzelt(m[4]));
    const ayStr = ayKoduBul(m[3]) || ayKoduBul(m[2]);
    if (ayStr && !isNaN(yy)) {
      const y = yy <= (bugunYil % 100) + 15 ? 2000 + yy : 1900 + yy;
      tarihEkle(y, Number(ayStr), g);
    }
  }

  // 4) Gövdeden geçerli 11 haneli T.C. Kimlik No yakalama (boşluklu, bitişik veya 1 karakter hatalı)
  const tcSet = new Set<string>();
  const tcAdayRe = /(?<![0-9])([1-9OISBZGTQDL][0-9OISBZGTQDL\s.-]{9,15}[0-9OISBZGTQDL])(?![0-9])/g;
  for (const m of temiz.matchAll(tcAdayRe)) {
    const saf = rakamDuzelt(m[1].replace(/[\s.-]+/g, ""));
    if (saf.length === 11) {
      if (tcKimlikDogrula(saf)) {
        tcSet.add(saf);
      } else {
        const onarilan = tcOnar(saf);
        if (onarilan.dogrulandi) tcSet.add(onarilan.tc);
      }
    }
  }

  // 5) Gövdeden Pasaport No yakalama
  const pasSet = new Set<string>();
  const bosluksuzSatirlar = temiz.split("\n").map((s) => s.replace(/\s+/g, ""));
  for (const s of bosluksuzSatirlar) {
    for (const m of s.matchAll(/([USPDV])[0-9OIZSGBLTQD]{8}/g)) {
      const seri = m[1] === "V" ? "U" : m[1];
      const aday = `${seri}${rakamDuzelt(m[0].slice(1))}`;
      if (/^[USPD]\d{8}$/.test(aday)) pasSet.add(aday);
    }
  }

  // 6) Gövdeden cinsiyet ipucu (E/M, K/F ve yaygın OCR bozulmaları dahil)
  let cinsiyet: "Erkek" | "Kadın" | "" = "";
  if (
    /\bE\s*[\/\\|1Il-]\s*M\b/.test(temiz) ||
    /\bERKEK\b/.test(temiz) ||
    /(?:CINSIYET|SEX)[^\n]{0,20}\n?[^\n]{0,12}\b(?:E\s*M|M)\b/.test(temiz)
  ) {
    cinsiyet = "Erkek";
  } else if (
    /\bK\s*[\/\\|1Il-]\s*F\b/.test(temiz) ||
    /\bKADIN\b/.test(temiz) ||
    /(?:CINSIYET|SEX)[^\n]{0,20}\n?[^\n]{0,12}\b(?:K\s*F|F)\b/.test(temiz)
  ) {
    cinsiyet = "Kadın";
  }

  // 7) Gövdeden Soyadı ve Adı satırlarını etiketlere göre yakala
  let vizSoyad = "";
  let vizAd = "";
  const hamSatirlar = temiz
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = 0; i < hamSatirlar.length; i++) {
    const s = hamSatirlar[i];
    if (!vizSoyad && /(?:SOYAD|SURNAME)/.test(s)) {
      const sonraki = hamSatirlar[i + 1] || "";
      if (!/[\d/]/.test(sonraki)) {
        const aday = vizIsimSatiriTemizle(sonraki);
        if (aday && aday.length >= 2) vizSoyad = aday;
      }
    } else if (
      !vizAd &&
      /(?:GIVEN|NAME\(?S?\)?|ADI\s*[\/\\|])/.test(s) &&
      !/SURNAME|SOYAD/.test(s)
    ) {
      const sonraki = hamSatirlar[i + 1] || "";
      if (!/[\d/]/.test(sonraki)) {
        const aday = vizIsimSatiriTemizle(sonraki);
        if (aday && aday.length >= 2) vizAd = aday;
      }
    }
  }

  return {
    tarihler: Array.from(tarihSet).sort(),
    tcler: Array.from(tcSet),
    pasaportlar: Array.from(pasSet),
    cinsiyet,
    vizSoyad,
    vizAd,
  };
}

function vizdenVerilisTarihiSec(
  vizTarihler: string[],
  dogumIso: string,
  bitisIso: string
): string {
  const bugunIso = new Date().toISOString().slice(0, 10);
  const adaylar = vizTarihler.filter((iso) => {
    if (iso === dogumIso || iso === bitisIso) return false;
    const yil = Number(iso.slice(0, 4));
    if (yil < 2012 || iso > bugunIso) return false;
    if (dogumIso && iso <= dogumIso) return false;
    if (bitisIso && iso >= bitisIso) return false;
    return true;
  });

  if (adaylar.length === 0) return "";

  // Türk pasaportlarında veriliş tarihi neredeyse her zaman bitişle aynı gün/ay'dır (veya 1 gün farkla)
  if (bitisIso) {
    const bitisAyGun = bitisIso.slice(5);
    const tamUyum = adaylar.find((iso) => iso.slice(5) === bitisAyGun);
    if (tamUyum) return tamUyum;

    const bitisAy = bitisIso.slice(5, 7);
    const bitisGun = Number(bitisIso.slice(8, 10));
    const yakinUyum = adaylar.find(
      (iso) =>
        iso.slice(5, 7) === bitisAy &&
        Math.abs(Number(iso.slice(8, 10)) - bitisGun) <= 1
    );
    if (yakinUyum) return yakinUyum;
  }

  return adaylar[adaylar.length - 1] || "";
}

function yasaGoreYolcuTipiBelirle(
  dogumIso: string,
  turGidisTarihiStr?: string
): "Yetişkin" | "Çocuk" | "Bebek" {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dogumIso)) return "Yetişkin";
  const [y, m, d] = dogumIso.split("-").map(Number);
  const dogumTarihi = new Date(y, m - 1, d);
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

function bosSonuc(): TaramaSonucu {
  return {
    adSoyad: "",
    adGuven: 0,
    pasaportNo: "",
    mrzCheckDigit: "",
    ustPasaportNo: "",
    tcNo: "",
    dogumTarihi: "",
    dogumDogrulandi: false,
    cinsiyet: "",
    uyruk: "TR",
    pasaportVerilisTarihi: "",
    pasaportGecerlilikTarihi: "",
    bitisDogrulandi: false,
    yolcuTipi: "",
    pasaportDogrulandi: false,
    caprazDogrulandi: false,
    compositeDogrulandi: false,
    tcDogrulandi: false,
    basariliMi: false,
    hamMrz: "",
    hamViz: "",
  };
}

function sonucPuani(s: TaramaSonucu): number {
  let p = 0;
  if (s.pasaportDogrulandi) p += 30;
  else if (s.pasaportNo) p += 10;
  if (s.tcDogrulandi) p += 30;
  else if (s.tcNo) p += 8;
  if (s.dogumDogrulandi) p += 20;
  else if (s.dogumTarihi) p += 8;
  if (s.bitisDogrulandi) p += 20;
  else if (s.pasaportGecerlilikTarihi) p += 8;
  if (s.pasaportVerilisTarihi) p += 12;
  if (s.adSoyad && s.adSoyad.includes(" ")) p += 15;
  else if (s.adSoyad) p += 5;
  if (s.cinsiyet) p += 5;
  if (s.compositeDogrulandi) p += 15;
  return p;
}

function sonuclariBirlestir(
  ana: TaramaSonucu,
  aday: TaramaSonucu,
  gidisTarihi?: string
): TaramaSonucu {
  const s = { ...ana };

  if (
    (!s.pasaportDogrulandi && aday.pasaportDogrulandi) ||
    (!s.pasaportNo && aday.pasaportNo)
  ) {
    s.pasaportNo = aday.pasaportNo;
    s.mrzCheckDigit = aday.mrzCheckDigit || s.mrzCheckDigit;
    s.pasaportDogrulandi = aday.pasaportDogrulandi;
  }
  if (!s.ustPasaportNo && aday.ustPasaportNo) s.ustPasaportNo = aday.ustPasaportNo;
  if (aday.compositeDogrulandi) s.compositeDogrulandi = true;
  if (aday.caprazDogrulandi) s.caprazDogrulandi = true;

  if ((!s.tcDogrulandi && aday.tcDogrulandi) || (!s.tcNo && aday.tcNo)) {
    s.tcNo = aday.tcNo;
    s.tcDogrulandi = aday.tcDogrulandi;
  }

  if (
    (!s.dogumDogrulandi && aday.dogumDogrulandi) ||
    (!s.dogumTarihi && aday.dogumTarihi)
  ) {
    s.dogumTarihi = aday.dogumTarihi;
    s.dogumDogrulandi = aday.dogumDogrulandi;
    if (s.dogumTarihi) {
      s.yolcuTipi = yasaGoreYolcuTipiBelirle(s.dogumTarihi, gidisTarihi);
    }
  }

  if (
    (!s.bitisDogrulandi && aday.bitisDogrulandi) ||
    (!s.pasaportGecerlilikTarihi && aday.pasaportGecerlilikTarihi)
  ) {
    s.pasaportGecerlilikTarihi = aday.pasaportGecerlilikTarihi;
    s.bitisDogrulandi = aday.bitisDogrulandi;
  }

  if (!s.pasaportVerilisTarihi && aday.pasaportVerilisTarihi) {
    s.pasaportVerilisTarihi = aday.pasaportVerilisTarihi;
  }

  if (!s.cinsiyet && aday.cinsiyet) s.cinsiyet = aday.cinsiyet;
  if (aday.adSoyad && (!s.adSoyad || aday.adGuven > s.adGuven)) {
    s.adSoyad = aday.adSoyad;
    s.adGuven = aday.adGuven;
  }

  if (s.uyruk === "TR" && aday.uyruk && aday.uyruk !== "TR") {
    s.uyruk = aday.uyruk;
  }

  if (aday.hamMrz && aday.hamMrz.length > s.hamMrz.length) {
    s.hamMrz = aday.hamMrz;
  }
  if (aday.hamViz && aday.hamViz.length > s.hamViz.length) {
    s.hamViz = aday.hamViz;
  }

  s.basariliMi = Boolean(
    s.adSoyad || s.pasaportNo || s.tcNo || s.dogumTarihi || s.pasaportGecerlilikTarihi
  );
  return s;
}

interface ArkaPlanTaramaDurumu {
  taraniyor: boolean;
  ilerleme: string;
  taramaDurum: {
    yuzde: number;
    mesaj: string;
    altBilgi: string;
    kalanAdet?: number;
  } | null;
}

interface ArkaPlanKontrol {
  iptalEdildi: boolean;
  controllers: Set<AbortController>;
}

interface ArkaPlanStoreKok {
  durum: Record<string, ArkaPlanTaramaDurumu>;
  taslak: Record<string, TarananKisi[]>;
  kontrol: Record<string, ArkaPlanKontrol>;
}

const arkaPlanKokGetir = (): ArkaPlanStoreKok => {
  const g = globalThis as unknown as { __nsPasaportArkaPlan?: ArkaPlanStoreKok };
  if (!g.__nsPasaportArkaPlan) {
    g.__nsPasaportArkaPlan = { durum: {}, taslak: {}, kontrol: {} };
  }
  return g.__nsPasaportArkaPlan;
};

const arkaPlanDurumStore = arkaPlanKokGetir().durum;
const arkaPlanTaslakStore = arkaPlanKokGetir().taslak;
const arkaPlanKontrolStore = arkaPlanKokGetir().kontrol;

const arkaPlanDurumBildir = (anahtar: string) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("ns:pasaport-durum-degisti", { detail: anahtar })
    );
  }
};

const arkaPlanTaslakBildir = (anahtar: string) => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("ns:pasaport-taslak-degisti", { detail: anahtar })
    );
  }
};

export function pasaportTaramaAktifVeyaTaslakVarMi(
  varsayilanTurId?: number
): boolean {
  const anahtar = `ns_pasaport_taslak_${varsayilanTurId ?? "genel"}`;
  const kok = arkaPlanKokGetir();
  if (kok.durum[anahtar]?.taraniyor) return true;
  if ((kok.taslak[anahtar]?.length ?? 0) > 0) return true;
  if (typeof window !== "undefined") {
    try {
      const kayitli = sessionStorage.getItem(anahtar);
      if (kayitli && kayitli !== "[]") {
        const parsed = JSON.parse(kayitli);
        if (Array.isArray(parsed) && parsed.length > 0) return true;
      }
    } catch (hata) {
      hataKaydet("Pasaport taslağı oturum hafızasından okunamadı", hata);
    }
  }
  return false;
}

export default function PasaportTarayici({
  turlar,
  umreciler,
  varsayilanTurId,
  varsayilanIslemModu = "hepsi",
  onTopluKaydet,
}: Props) {
  const depolamaAnahtari = `ns_pasaport_taslak_${varsayilanTurId ?? "genel"}`;
  const [islemModu, setIslemModu] = useState<TopluIslemModu>(varsayilanIslemModu);

  // Dışarıdan gelen işlem modu değişince içerideki seçimi de güncelle
  // (eskiden useEffect ile ikinci bir çizimde yapılıyordu).
  const [oncekiVarsayilanMod, setOncekiVarsayilanMod] = useState(varsayilanIslemModu);
  if (varsayilanIslemModu !== oncekiVarsayilanMod) {
    setOncekiVarsayilanMod(varsayilanIslemModu);
    setIslemModu(varsayilanIslemModu);
  }
  const [taraniyor, setTaraniyor] = useState<boolean>(
    () => arkaPlanDurumStore[depolamaAnahtari]?.taraniyor ?? false
  );
  const [ilerleme, setIlerleme] = useState<string>(
    () => arkaPlanDurumStore[depolamaAnahtari]?.ilerleme ?? ""
  );
  const [taramaDurum, setTaramaDurum] = useState<{
    yuzde: number;
    mesaj: string;
    altBilgi: string;
    kalanAdet?: number;
  } | null>(() => arkaPlanDurumStore[depolamaAnahtari]?.taramaDurum ?? null);
  const [tekrarTarananId, setTekrarTarananId] = useState<number | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState<boolean>(false);
  const [taslakListe, _setTaslakListe] = useState<TarananKisi[]>(() => {
    if (arkaPlanTaslakStore[depolamaAnahtari]) {
      return arkaPlanTaslakStore[depolamaAnahtari];
    }
    if (typeof window === "undefined") return [];
    try {
      const kayitli = sessionStorage.getItem(depolamaAnahtari);
      const parsed = kayitli ? JSON.parse(kayitli) : [];
      arkaPlanTaslakStore[depolamaAnahtari] = parsed;
      return parsed;
    } catch {
      return [];
    }
  });

  const turDepolamaAnahtari = `ns_pasaport_secili_tur_${varsayilanTurId ?? "genel"}`;

  const [seciliTurId, setSeciliTurId] = useState<number | "">(() => {
    if (varsayilanTurId !== undefined) return varsayilanTurId;
    if (typeof window === "undefined") return "";
    try {
      const aktifTaslakVar = pasaportTaramaAktifVeyaTaslakVarMi(varsayilanTurId);
      const kayitli = sessionStorage.getItem(turDepolamaAnahtari);
      if (aktifTaslakVar && kayitli && kayitli !== "") {
        const num = Number(kayitli);
        if (!Number.isNaN(num)) return num;
      }
      sessionStorage.removeItem(turDepolamaAnahtari);
    } catch (hata) {
      hataKaydet("Pasaport hedef tur hafızası okunamadı", hata);
    }
    return "";
  });

  useEffect(() => {
    if (varsayilanTurId !== undefined || typeof window === "undefined") return;
    try {
      const aktifTaslakVar = taraniyor || taslakListe.length > 0;
      if (seciliTurId !== "" && aktifTaslakVar) {
        sessionStorage.setItem(turDepolamaAnahtari, String(seciliTurId));
      } else {
        sessionStorage.removeItem(turDepolamaAnahtari);
      }
    } catch (hata) {
      hataKaydet("Pasaport hedef tur hafızası kaydedilemedi", hata);
    }
  }, [seciliTurId, varsayilanTurId, turDepolamaAnahtari, taraniyor, taslakListe.length]);

  const [turSecimUyarisi, setTurSecimUyarisi] = useState<boolean>(false);
  const [turUyariMesaji, setTurUyariMesaji] = useState<string>("");
  const turUyariTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const turUyarisiTetikle = (
    mesaj = "Pasaport yüklemeden önce hedef turu seçmelisiniz."
  ) => {
    setTurSecimUyarisi(true);
    setTurUyariMesaji(mesaj);
    if (turUyariTimerRef.current) clearTimeout(turUyariTimerRef.current);
    turUyariTimerRef.current = setTimeout(() => {
      setTurSecimUyarisi(false);
    }, 3000);
  };

  const setTaslakListe = (
    guncelleyici:
      | TarananKisi[]
      | ((prev: TarananKisi[]) => TarananKisi[])
  ) => {
    const mevcut = arkaPlanTaslakStore[depolamaAnahtari] ?? [];
    const sonraki =
      typeof guncelleyici === "function"
        ? guncelleyici(mevcut)
        : guncelleyici;
    arkaPlanTaslakStore[depolamaAnahtari] = sonraki;
    if (typeof window !== "undefined") {
      try {
        if (sonraki.length > 0) {
          sessionStorage.setItem(depolamaAnahtari, JSON.stringify(sonraki));
        } else {
          sessionStorage.removeItem(depolamaAnahtari);
        }
      } catch (hata) {
        hataKaydet("Pasaport taslağı kaydedilemedi", hata);
      }
    }
    _setTaslakListe([...sonraki]);
    arkaPlanTaslakBildir(depolamaAnahtari);
  };

  useEffect(() => {
    const durumSenkronla = (ev?: Event) => {
      if (ev && (ev as CustomEvent).detail !== depolamaAnahtari) return;
      const d = arkaPlanDurumStore[depolamaAnahtari];
      if (d) {
        setTaraniyor(d.taraniyor);
        setIlerleme(d.ilerleme);
        setTaramaDurum(d.taramaDurum);
      }
    };
    const taslakSenkronla = (ev?: Event) => {
      if (ev && (ev as CustomEvent).detail !== depolamaAnahtari) return;
      if (arkaPlanTaslakStore[depolamaAnahtari]) {
        _setTaslakListe([...arkaPlanTaslakStore[depolamaAnahtari]]);
      }
    };
    window.addEventListener("ns:pasaport-durum-degisti", durumSenkronla);
    window.addEventListener("ns:pasaport-taslak-degisti", taslakSenkronla);
    durumSenkronla();
    taslakSenkronla();
    return () => {
      window.removeEventListener("ns:pasaport-durum-degisti", durumSenkronla);
      window.removeEventListener("ns:pasaport-taslak-degisti", taslakSenkronla);
    };
  }, [depolamaAnahtari]);

  const taramayiDurdur = () => {
    const kontrol = arkaPlanKontrolStore[depolamaAnahtari];
    if (kontrol) {
      kontrol.iptalEdildi = true;
      kontrol.controllers.forEach((c) => {
        try {
          c.abort();
        } catch {
          // Zaten bitmiş bir isteği durdurmak hata verebilir; bilerek sessiz bırakıldı.
        }
      });
      kontrol.controllers.clear();
    }
    arkaPlanDurumStore[depolamaAnahtari] = {
      taraniyor: false,
      ilerleme: "",
      taramaDurum: null,
    };
    setTaraniyor(false);
    setIlerleme("");
    setTaramaDurum(null);
    arkaPlanDurumBildir(depolamaAnahtari);
    bildirimGoster("Tarama durduruldu (okunan pasaportlar korundu).");
  };
  const [buyukGorselId, setBuyukGorselId] = useState<number | null>(null);
  const buyukKisi =
    buyukGorselId !== null
      ? taslakListe.find((k) => k.geciciId === buyukGorselId) || null
      : null;
  const [kayitBildirimi, setKayitBildirimi] = useState<string>("");
  const [topluRefModu, setTopluRefModu] = useState(false);
  const [seciliRefIds, setSeciliRefIds] = useState<number[]>([]);
  const [topluRefSecimi, setTopluRefSecimi] = useState("");
  const [topluDisRefModu, setTopluDisRefModu] = useState(false);
  const [testModuAcik, setTestModuAcik] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("nurusiyah_test_ozellikleri_v1") === "1";
  });
  const [hamOcrGoster, setHamOcrGoster] = useState(false);
  const [cevrimiciMi, setCevrimiciMi] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const dosyaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const guncelle = () => setCevrimiciMi(navigator.onLine);
    window.addEventListener("online", guncelle);
    window.addEventListener("offline", guncelle);
    return () => {
      window.removeEventListener("online", guncelle);
      window.removeEventListener("offline", guncelle);
    };
  }, []);

  useEffect(() => {
    const durumuOku = () => {
      const aktif = localStorage.getItem("nurusiyah_test_ozellikleri_v1") === "1";
      setTestModuAcik(aktif);
      if (!aktif) setHamOcrGoster(false);
    };
    window.addEventListener("ns:test-modu-degisti", durumuOku);
    window.addEventListener("storage", durumuOku);
    return () => {
      window.removeEventListener("ns:test-modu-degisti", durumuOku);
      window.removeEventListener("storage", durumuOku);
    };
  }, []);

  const topluRefModuAc = () => {
    const uygunIds = taslakListe
      .filter((k) => !k.hocaMi && !k.referansKisiMi)
      .map((k) => k.geciciId);
    setSeciliRefIds(uygunIds);
    setTopluRefSecimi("");
    setTopluDisRefModu(false);
    setTopluRefModu(true);
  };

  const topluRefSecimDegistir = (id: number) => {
    setSeciliRefIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const secilenlereReferansUygula = () => {
    const temizRef = topluRefSecimi.trim().toLocaleUpperCase("tr-TR");
    if (!temizRef || seciliRefIds.length === 0) return;

    const seciliSet = new Set(seciliRefIds);
    setTaslakListe((prev) =>
      prev.map((item) =>
        seciliSet.has(item.geciciId) && !item.hocaMi
          ? {
              ...item,
              referansHoca: temizRef,
              disReferansModu: false,
              referansOzelPrimUsd: undefined,
            }
          : item
      )
    );
    bildirimGoster(
      `${seciliRefIds.length} yolcuya "${temizRef}" referans atandı ✓`
    );
    setTopluRefModu(false);
    setSeciliRefIds([]);
    setTopluRefSecimi("");
    setTopluDisRefModu(false);
  };

  const bildirimGoster = (mesaj: string) => {
    setKayitBildirimi(mesaj);
    setTimeout(() => setKayitBildirimi(""), 3500);
  };

  const aktifHedefTurId =
    varsayilanTurId !== undefined
      ? Number(varsayilanTurId)
      : seciliTurId !== ""
      ? Number(seciliTurId)
      : null;
  const aktifTurObj =
    aktifHedefTurId !== null
      ? turlar.find((t) => t.id === aktifHedefTurId)
      : undefined;
  const hedefTurSeciliMi = Boolean(aktifTurObj);
  const mevcutTurYolculari = aktifTurObj
    ? umreciler.filter((u) => u.turId === aktifTurObj.id)
    : [];

  const hedefTurDegistir = (yeniVal: string) => {
    const yeniId = yeniVal === "" ? "" : Number(yeniVal);
    setSeciliTurId(yeniId);
    setTurSecimUyarisi(false);
    if (yeniVal) setTurUyariMesaji("");
    setTaslakListe((prev) =>
      prev.map((item) =>
        item.eslesenUmreciId !== "" ? hamTaramayaDon(item) : item
      )
    );
  };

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

  const soyadinaGoreOdaAta = (liste: TarananKisi[]): TarananKisi[] => liste;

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

    return {
      gecerli: checkUygun || capraz,
      capraz,
    };
  };

  const gorseliDondurVeNormalizeEt = (
    img: HTMLImageElement,
    derece: number
  ): HTMLCanvasElement => {
    const hamW = derece === 90 || derece === 270 ? img.height : img.width;
    const hamH = derece === 90 || derece === 270 ? img.width : img.height;

    // Kenar boşluklu/WhatsApp fotoğrafları için ideal çalışma genişliği: 1600–1900px
    const hedefGenislik = hamW > 1950 ? 1850 : hamW < 1300 ? 1600 : hamW;
    const olcek = hedefGenislik / Math.max(1, hamW);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(hamW * olcek);
    canvas.height = Math.round(hamH * olcek);
    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((derece * Math.PI) / 180);
      ctx.scale(olcek, olcek);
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

  // Bradley-Roth integral-image tabanlı lokal adaptif eşikleme (gölge & parlama bağışıklığı)
  const lokalAdaptifEsikle = (
    gri: Uint8Array,
    w: number,
    h: number,
    yaricap: number,
    tolerans: number
  ): Uint8Array => {
    const stride = w + 1;
    const integral = new Float64Array(stride * (h + 1));

    for (let y = 0; y < h; y++) {
      let satirToplam = 0;
      const rowOff = y * w;
      const intRow = (y + 1) * stride;
      const prevRow = y * stride;
      for (let x = 0; x < w; x++) {
        satirToplam += gri[rowOff + x];
        integral[intRow + x + 1] = integral[prevRow + x + 1] + satirToplam;
      }
    }

    const sonuc = new Uint8Array(w * h);
    const carpan = 1 - tolerans;
    for (let y = 0; y < h; y++) {
      const y1 = Math.max(0, y - yaricap);
      const y2 = Math.min(h - 1, y + yaricap);
      const rowOff = y * w;
      const iy1 = y1 * stride;
      const iy2 = (y2 + 1) * stride;

      for (let x = 0; x < w; x++) {
        const x1 = Math.max(0, x - yaricap);
        const x2 = Math.min(w - 1, x + yaricap);
        const alan = (x2 - x1 + 1) * (y2 - y1 + 1);
        const toplam =
          integral[iy2 + x2 + 1] -
          integral[iy1 + x2 + 1] -
          integral[iy2 + x1] +
          integral[iy1 + x1];

        sonuc[rowOff + x] = gri[rowOff + x] * alan < toplam * carpan ? 0 : 255;
      }
    }
    return sonuc;
  };

  const bolgeHazirlaCanvas = (
    kaynakCanvas: HTMLCanvasElement,
    xOranBas: number,
    xOranBit: number,
    yOranBas: number,
    yOranBit: number,
    mod: "adaptive" | "adaptive-acik" | "otsu" | "gri"
  ): HTMLCanvasElement => {
    const kesimX = Math.floor(kaynakCanvas.width * xOranBas);
    const kesimY = Math.floor(kaynakCanvas.height * yOranBas);
    const kesimW = Math.max(20, Math.floor(kaynakCanvas.width * (xOranBit - xOranBas)));
    const kesimH = Math.max(20, Math.floor(kaynakCanvas.height * (yOranBit - yOranBas)));

    const pad = 24;
    const canvas = document.createElement("canvas");
    canvas.width = kesimW + pad * 2;
    canvas.height = kesimH + pad * 2;
    const ctx = canvas.getContext("2d");

    if (ctx) {
      // Tesseract LSTM kenarlara yapışık yazıyı kötü okur -> temiz beyaz çerçeve ekle
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        kaynakCanvas,
        kesimX,
        kesimY,
        kesimW,
        kesimH,
        pad,
        pad,
        kesimW,
        kesimH
      );

      const imageData = ctx.getImageData(pad, pad, kesimW, kesimH);
      const data = imageData.data;
      const pikselSayisi = kesimW * kesimH;
      const gri = new Uint8Array(pikselSayisi);

      // %2 - %98 yüzdelik kontrast germe (aşırı parlama/koyu kenardan etkilenmez)
      const hist = new Int32Array(256);
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const g = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        gri[p] = g;
        hist[g]++;
      }

      let altSinir = 0;
      let ustSinir = 255;
      let biriken = 0;
      const altHedef = pikselSayisi * 0.02;
      const ustHedef = pikselSayisi * 0.98;
      for (let v = 0; v < 256; v++) {
        biriken += hist[v];
        if (biriken < altHedef) altSinir = v;
        if (biriken < ustHedef) ustSinir = v;
      }
      const aralik = Math.max(10, ustSinir - altSinir);
      for (let p = 0; p < pikselSayisi; p++) {
        const norm = Math.round(((gri[p] - altSinir) * 255) / aralik);
        gri[p] = norm < 0 ? 0 : norm > 255 ? 255 : norm;
      }

      let islenmis: Uint8Array;
      if (mod === "gri") {
        islenmis = gri;
      } else if (mod === "otsu") {
        const esik = otsuEsikHesapla(gri);
        islenmis = new Uint8Array(pikselSayisi);
        for (let p = 0; p < pikselSayisi; p++) {
          islenmis[p] = gri[p] < esik ? 0 : 255;
        }
      } else {
        const yaricap = Math.max(12, Math.round(Math.min(kesimW, kesimH) * 0.06));
        const tolerans = mod === "adaptive-acik" ? 0.09 : 0.15;
        islenmis = lokalAdaptifEsikle(gri, kesimW, kesimH, yaricap, tolerans);
      }

      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const v = islenmis[p];
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      }
      ctx.putImageData(imageData, pad, pad);
    }

    return canvas;
  };

  const isimAyristir = (satir1: string): { adSoyad: string; guven: number } => {
    // Başlangıç önekini (P<TUR, PKTUR, <TUR, TUR veya P<XXX) sadece satır başından yakala
    const onEkTur = satir1.match(/^[A-Z0-9]?[PRBF][<KCLES0-9][7T][UV0O][RPK]/);
    const kisaTur = satir1.match(/^[<KCLES]?[7T][UV0O][RPK]/);
    const genelOnEk = satir1.match(/^P[<KCL][A-Z]{3}/);

    let baslangicIdx = -1;
    let guven = 0;

    if (onEkTur) {
      baslangicIdx = onEkTur[0].length;
      guven += 4;
    } else if (kisaTur) {
      baslangicIdx = kisaTur[0].length;
      guven += 2;
    } else if (genelOnEk && satir1.includes("<<")) {
      baslangicIdx = genelOnEk[0].length;
      guven += 3;
    }

    if (baslangicIdx === -1) return { adSoyad: "", guven: 0 };

    // Sondaki MRZ dolgu kuyruğunu gerçek isim harflerine dokunmadan adım adım soy
    let hamIsim = satir1.substring(baslangicIdx);
    let onceki = "";
    while (hamIsim !== onceki) {
      onceki = hamIsim;
      hamIsim = hamIsim
        .replace(/<+$/g, "")
        .replace(/<[KCLSX]{1,2}$/g, "")
        .replace(/(?:K{3,}|C{3,}|L{3,}|S{3,}|X{3,}|[KCLX]{4,})$/g, "");
    }

    if (hamIsim.length < 3) return { adSoyad: "", guven: 0 };

    // Soyad | Ad ayırıcısı: gerçek harfleri yutmadan sadece '<' tabanlı ayırıcıları ara
    let ayiriciMatch = hamIsim.match(/<{2,}/);
    if (ayiriciMatch) {
      guven += 12;
    } else {
      // İki '<' arasında 1-2 adet gürültü harfi (örn. DEMIR<K<FATMA)
      ayiriciMatch = hamIsim.match(/<[KCLSEX]{1,2}</);
      if (ayiriciMatch) {
        guven += 8;
      } else {
        ayiriciMatch = hamIsim.match(/</);
        if (ayiriciMatch) {
          guven += 4;
        } else {
          // Hiç '<' okunamadıysa yalnızca 3+ uzunlukta bariz dolgu bloğundan böl
          ayiriciMatch = hamIsim.match(/(?:K{3,}|C{3,}|[KCLX]{4,})/);
          if (ayiriciMatch) guven += 2;
        }
      }
    }

    let soyadHam = "";
    let adlarHam = "";

    if (ayiriciMatch && ayiriciMatch.index !== undefined) {
      soyadHam = hamIsim.substring(0, ayiriciMatch.index);
      adlarHam = hamIsim.substring(ayiriciMatch.index + ayiriciMatch[0].length);
    } else {
      soyadHam = hamIsim;
    }

    // Adlar bölümünde tekrar '<<' veya '<X<' görülürse sonrası dolgu kuyruğudur
    const icDolgu = adlarHam.match(/(?:<{2,}|<[KCLSEX]{1,2}<)/);
    if (icDolgu && icDolgu.index !== undefined) {
      adlarHam = adlarHam.substring(0, icDolgu.index);
    }

    const soyadKelimeleri = soyadHam
      .split(/<+/)
      .map((p) => mrzKelimeTemizle(p))
      .filter((k) => k.length >= 2 && /[AEIOU]/.test(k) && !/(.)\1{2,}/.test(k));

    const adKelimeleri = adlarHam
      .split(/<+/)
      .map((p) => mrzKelimeTemizle(p))
      .filter((k) => k.length >= 2 && /[AEIOU]/.test(k) && !/(.)\1{2,}/.test(k));

    const temizSoyad = soyadKelimeleri.join(" ");

    if (adKelimeleri.length > 0 && temizSoyad) {
      guven += 10 + Math.min(4, adKelimeleri.length * 2);
      return { adSoyad: `${adKelimeleri.join(" ")} ${temizSoyad}`, guven };
    }
    const tek = temizSoyad || adKelimeleri.join(" ");
    return { adSoyad: tek, guven: tek ? guven + 2 : 0 };
  };

  // Skorlu ICAO 9303 Satır 2 çözücü: baş/son kaymalarında dahi tam hizalamayı kilitler
  const mrzCozumle = (mrzMetin: string, gidisTarihi?: string): TaramaSonucu => {
    const sonuc = bosSonuc();
    const satirlar = (mrzMetin || "")
      .toUpperCase()
      .split("\n")
      .map((s) => s.replace(/[^A-Z0-9<]/g, "").trim())
      .filter((s) => s.length >= 16);

    // Satır 1'de neredeyse hiç rakam olmaz; Satır 2'nin yanlışlıkla isim olarak okunmasını engelle
    const satir1Adaylari = satirlar.filter((s) => {
      const rakamSayisi = (s.match(/[0-9]/g) || []).length;
      if (rakamSayisi > 5 || rakamSayisi / s.length >= 0.2) return false;
      return (
        /^[A-Z0-9]?[PRBF][<KCLES0-9][7T][UV0O][RPK]/.test(s) ||
        /^[<KCLES]?[7T][UV0O][RPK]/.test(s) ||
        /^P[<KCL][A-Z]{3}/.test(s)
      );
    });

    let enIyiSatir1: string | undefined;
    for (const aday1 of satir1Adaylari) {
      const ayr = isimAyristir(aday1);
      if (ayr.adSoyad && ayr.guven > sonuc.adGuven) {
        sonuc.adSoyad = ayr.adSoyad;
        sonuc.adGuven = ayr.guven;
        enIyiSatir1 = aday1;
      }
    }
    const satir1 = enIyiSatir1 || satir1Adaylari[0];

    // Satır 2 adaylarını en iyi ICAO skoruna göre değerlendir
    const adaySatir2ler = satirlar.filter((s) => s !== satir1 && s.length >= 24);
    let enIyiPuan = -1;

    for (const s2 of adaySatir2ler) {
      // Uyruk başlangıcı (p) için geniş pencere dene (kırpılma ve baş gürültüsü toleransı)
      const pMin = 3;
      const pMax = Math.min(22, s2.length - 14);

      for (let p = pMin; p <= pMax; p++) {
        let puan = 0;
        const nat = s2.slice(p, p + 3);
        if (nat === "TUR") puan += 8;
        else if (/^T[UV0O][RPK]$/.test(nat) || /^[7T][U0O]R$/.test(nat)) puan += 5;
        else if (/^[A-Z]{3}$/.test(nat)) puan += 2;

        const dobSonuc = tarihOnar(s2.slice(p + 3, p + 9), s2[p + 9] || "", false);
        if (dobSonuc.dogrulandi) puan += 15;
        else if (dobSonuc.iso) puan += 5;

        const cHam = s2[p + 10] || "";
        let cinsiyet: "Erkek" | "Kadın" | "" = "";
        if (cHam === "M") {
          cinsiyet = "Erkek";
          puan += 4;
        } else if (cHam === "F") {
          cinsiyet = "Kadın";
          puan += 4;
        } else if (cHam === "H" || cHam === "N" || cHam === "W") {
          cinsiyet = "Erkek";
          puan += 1;
        } else if (cHam === "E" || cHam === "P") {
          cinsiyet = "Kadın";
          puan += 1;
        }

        const expSonuc = tarihOnar(s2.slice(p + 11, p + 17), s2[p + 17] || "", true);
        if (expSonuc.dogrulandi) puan += 15;
        else if (expSonuc.iso) puan += 5;

        // Pasaport No (p-10 .. p-2) ve check digit (p-1)
        const pasBas = Math.max(0, p - 10);
        const pasHam = s2.slice(pasBas, p - 1);
        const pasCheck = rakamDuzelt(s2[p - 1] || "");
        const pasSonuc = pasaportOnar(pasHam, pasCheck);
        if (pasSonuc.dogrulandi) puan += 15;
        else if (pasSonuc.pasaportNo) puan += 4;

        // T.C. Kimlik No (p+18 .. p+28) + kişisel check digit (p+32)
        let tcSonuc = { tc: "", dogrulandi: false };
        if (s2.length >= p + 29) {
          const pCheck = s2[p + 32] || "";
          tcSonuc = tcOnar(s2.slice(p + 18, p + 29), pCheck);
        }
        // Sabit offset'te çıkmadıysa bitiş sonrası kısımda önce kesin, sonra 1-hata onarımlı T.C. ara
        if (!tcSonuc.dogrulandi) {
          const kalanHam = s2.slice(p + 16);
          const kalan = rakamDuzelt(kalanHam.replace(/[^A-Z0-9]/g, ""));
          for (let k = 0; k <= kalan.length - 11; k++) {
            const pencere = kalan.slice(k, k + 11);
            if (tcKimlikDogrula(pencere)) {
              tcSonuc = { tc: pencere, dogrulandi: true };
              break;
            }
          }
          if (!tcSonuc.dogrulandi) {
            const tcBlokMatch = kalanHam.match(/([A-Z0-9]{11})<{1,5}([0-9A-Z])?/);
            if (tcBlokMatch) {
              const aday = tcOnar(tcBlokMatch[1], tcBlokMatch[2]);
              if (aday.dogrulandi) tcSonuc = aday;
            }
          }
          if (!tcSonuc.dogrulandi) {
            for (let k = 0; k <= kalan.length - 11; k++) {
              const aday = tcOnar(kalan.slice(k, k + 11));
              if (aday.dogrulandi) {
                tcSonuc = aday;
                break;
              }
            }
          }
        }
        if (tcSonuc.dogrulandi) puan += 15;
        else if (tcSonuc.tc) puan += 3;

        // Composite check digit (p+33 -> standart 43. indeks)
        let compositeDogrulandi = false;
        if (p >= 10 && s2.length >= p + 34) {
          const hizali = s2.slice(p - 10, p + 34);
          const compVeri =
            hizali.slice(0, 10) + hizali.slice(13, 20) + hizali.slice(21, 43);
          const compCheck = rakamDuzelt(hizali[43]);
          if (icaoCheckDigitHesapla(compVeri) === compCheck) {
            compositeDogrulandi = true;
            puan += 10;
          }
        }

        if (puan > enIyiPuan && puan >= 10) {
          enIyiPuan = puan;
          sonuc.pasaportNo = pasSonuc.pasaportNo;
          sonuc.mrzCheckDigit = /^[0-9]$/.test(pasCheck) ? pasCheck : "";
          sonuc.pasaportDogrulandi = pasSonuc.dogrulandi;
          sonuc.dogumTarihi = dobSonuc.iso;
          sonuc.dogumDogrulandi = dobSonuc.dogrulandi;
          sonuc.yolcuTipi = dobSonuc.iso
            ? yasaGoreYolcuTipiBelirle(dobSonuc.iso, gidisTarihi)
            : "";
          sonuc.cinsiyet = cinsiyet;
          sonuc.pasaportGecerlilikTarihi = expSonuc.iso;
          sonuc.bitisDogrulandi = expSonuc.dogrulandi;
          sonuc.tcNo = tcSonuc.tc;
          sonuc.tcDogrulandi = tcSonuc.dogrulandi;
          sonuc.compositeDogrulandi = compositeDogrulandi;
          sonuc.uyruk = nat === "TUR" || /^T[UV0O][RPK]$/.test(nat) ? "TR" : nat.slice(0, 2);
        }
      }
    }

    // Bağımsız çapa kurtarma: Satır 2 ortasında karakter kayması olduysa [Doğum6+Check][M/F][Bitiş6+Check] desenini doğrudan yakala
    if (!sonuc.dogumDogrulandi || !sonuc.cinsiyet || !sonuc.bitisDogrulandi || !sonuc.tcDogrulandi) {
      for (const s2 of adaySatir2ler) {
        const blokRe = /([0-9OQDUILZSGTB]{6})([0-9OQDUILZSGTB])([MFHNWEP<])([0-9OQDUILZSGTB]{6})([0-9OQDUILZSGTB])/g;
        for (const m of s2.matchAll(blokRe)) {
          const dob = tarihOnar(m[1], m[2], false);
          const exp = tarihOnar(m[4], m[5], true);
          if (!dob.dogrulandi && !exp.dogrulandi) continue;

          if (dob.iso && (!sonuc.dogumDogrulandi || !sonuc.dogumTarihi)) {
            sonuc.dogumTarihi = dob.iso;
            sonuc.dogumDogrulandi = dob.dogrulandi;
            sonuc.yolcuTipi = yasaGoreYolcuTipiBelirle(dob.iso, gidisTarihi);
          }
          if (exp.iso && (!sonuc.bitisDogrulandi || !sonuc.pasaportGecerlilikTarihi)) {
            sonuc.pasaportGecerlilikTarihi = exp.iso;
            sonuc.bitisDogrulandi = exp.dogrulandi;
          }
          if (!sonuc.cinsiyet) {
            const c = m[3];
            if (c === "M" || c === "H" || c === "N" || c === "W") sonuc.cinsiyet = "Erkek";
            else if (c === "F" || c === "E" || c === "P") sonuc.cinsiyet = "Kadın";
          }
          if (!sonuc.tcDogrulandi && m.index !== undefined) {
            const kuyruk = rakamDuzelt(
              s2.slice(m.index + m[0].length).replace(/[^A-Z0-9]/g, "")
            );
            for (let k = 0; k <= kuyruk.length - 11; k++) {
              const onar = tcOnar(kuyruk.slice(k, k + 11));
              if (onar.dogrulandi) {
                sonuc.tcNo = onar.tc;
                sonuc.tcDogrulandi = true;
                break;
              }
            }
          }
        }
      }
    }

    sonuc.basariliMi = Boolean(
      sonuc.adSoyad ||
        sonuc.pasaportNo ||
        sonuc.tcNo ||
        sonuc.dogumTarihi ||
        sonuc.pasaportGecerlilikTarihi
    );
    return sonuc;
  };

  const tekAciTara = async (
    canvas: HTMLCanvasElement,
    worker: Tesseract.Worker
  ): Promise<TaramaSonucu> => {
    const gidisTarihi = aktifTurObj?.baslangicTarihi;
    let sonuc = bosSonuc();

    // 1) MRZ ÇOKLU GEÇİŞ + İSİM OYLAMASI (Kenar boşluklu ve açık 2 sayfa çekimler dahil)
    const mrzGecisleri: {
      yBas: number;
      yBit: number;
      mod: "adaptive" | "adaptive-acik" | "otsu" | "gri";
      psm: PSM;
    }[] = [
      { yBas: 0.65, yBit: 1.0, mod: "gri", psm: PSM.SINGLE_BLOCK },
      { yBas: 0.65, yBit: 1.0, mod: "adaptive", psm: PSM.SINGLE_BLOCK },
      { yBas: 0.5, yBit: 1.0, mod: "gri", psm: PSM.AUTO },
      { yBas: 0.5, yBit: 1.0, mod: "adaptive-acik", psm: PSM.AUTO },
      { yBas: 0.72, yBit: 1.0, mod: "otsu", psm: PSM.SINGLE_BLOCK },
    ];

    const isimOylari = new Map<string, { oy: number; maxGuven: number }>();
    let sonPsm: PSM | null = null;

    for (let gIdx = 0; gIdx < mrzGecisleri.length; gIdx++) {
      const gecis = mrzGecisleri[gIdx];
      if (sonPsm !== gecis.psm) {
        await worker.setParameters({
          tessedit_pageseg_mode: gecis.psm,
          tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
        });
        sonPsm = gecis.psm;
      }

      const mrzGorsel = bolgeHazirlaCanvas(
        canvas,
        0.0,
        1.0,
        gecis.yBas,
        gecis.yBit,
        gecis.mod
      );
      const res = await worker.recognize(mrzGorsel);
      const aday = {
        ...mrzCozumle(res.data.text, gidisTarihi),
        hamMrz: res.data.text.trim(),
      };
      sonuc = sonuclariBirlestir(sonuc, aday, gidisTarihi);

      if (aday.adSoyad) {
        const mevcut = isimOylari.get(aday.adSoyad);
        isimOylari.set(aday.adSoyad, {
          oy: (mevcut?.oy || 0) + 1,
          maxGuven: Math.max(mevcut?.maxGuven || 0, aday.adGuven),
        });
      }

      // İlk 3 geçişte (geniş PSM.AUTO dahil) hiçbir MRZ izi yoksa bu açı yanlıştır
      if (gIdx === 2 && !sonuc.basariliMi) {
        return sonuc;
      }

      // En az 2 geçişin aynı tam isimde uzlaşması + tüm satır 2 doğrulamaları tamamsa erken çık
      const enYuksekOy = Math.max(
        0,
        ...Array.from(isimOylari.values()).map((v) => v.oy)
      );
      if (
        enYuksekOy >= 2 &&
        sonuc.adSoyad.includes(" ") &&
        sonuc.pasaportDogrulandi &&
        sonuc.tcDogrulandi &&
        sonuc.dogumDogrulandi &&
        sonuc.bitisDogrulandi
      ) {
        break;
      }
    }

    // Oylama sonucuna göre en tutarlı ve en yüksek güvenli MRZ ismini seç
    if (isimOylari.size > 0) {
      let enIyiIsim = sonuc.adSoyad;
      let enIyiSkor = -1;
      for (const [isim, stat] of isimOylari.entries()) {
        const tamIsimBonusu = isim.includes(" ") ? 12 : 0;
        const skor = stat.oy * 20 + stat.maxGuven + tamIsimBonusu;
        if (skor > enIyiSkor) {
          enIyiSkor = skor;
          enIyiIsim = isim;
          sonuc.adGuven = stat.maxGuven;
        }
      }
      sonuc.adSoyad = enIyiIsim;
    }

    if (!sonuc.basariliMi) return sonuc;

    // 1.5) Hafif eğik (yamuk) telefon çekimlerinde eksik kritik alan kaldıysa -3° / +3° mikro düzeltme dene
    if (
      !sonuc.tcDogrulandi ||
      !sonuc.pasaportDogrulandi ||
      !sonuc.cinsiyet ||
      !sonuc.dogumDogrulandi ||
      !sonuc.bitisDogrulandi
    ) {
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
      });
      for (const egim of [-3, 3]) {
        const egikCanvas = document.createElement("canvas");
        egikCanvas.width = canvas.width;
        egikCanvas.height = canvas.height;
        const eCtx = egikCanvas.getContext("2d");
        if (eCtx) {
          eCtx.fillStyle = "#FFFFFF";
          eCtx.fillRect(0, 0, egikCanvas.width, egikCanvas.height);
          eCtx.translate(egikCanvas.width / 2, egikCanvas.height / 2);
          eCtx.rotate((egim * Math.PI) / 180);
          eCtx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
        }
        const egikMrz = bolgeHazirlaCanvas(egikCanvas, 0.0, 1.0, 0.6, 1.0, "adaptive");
        const resEgik = await worker.recognize(egikMrz);
        const adayEgik = {
          ...mrzCozumle(resEgik.data.text, gidisTarihi),
          hamMrz: resEgik.data.text.trim(),
        };
        sonuc = sonuclariBirlestir(sonuc, adayEgik, gidisTarihi);
        if (
          sonuc.tcDogrulandi &&
          sonuc.pasaportDogrulandi &&
          sonuc.cinsiyet &&
          sonuc.dogumDogrulandi &&
          sonuc.bitisDogrulandi
        ) {
          break;
        }
      }
    }

    // 2) SAĞ GÖVDE (VIZ) TARAMASI: Vesikalığı dışarıda bırakıp PSM.AUTO ile tarih, T.C., cinsiyet ve pasaport oku
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./- ",
    });

    const vizGorsel1 = bolgeHazirlaCanvas(canvas, 0.22, 0.99, 0.04, 0.78, "gri");
    const vizRes1 = await worker.recognize(vizGorsel1);
    sonuc.hamViz = vizRes1.data.text.trim();
    let vizVeri = vizVeriCikar(vizRes1.data.text);

    // Eksik alan varsa adaptif eşikleme + alt gövde (açık 2 sayfa pasaportlar için) geçişlerini tara
    const vizEksikVar = () =>
      !vizdenVerilisTarihiSec(
        vizVeri.tarihler,
        sonuc.dogumTarihi,
        sonuc.pasaportGecerlilikTarihi
      ) ||
      !sonuc.tcDogrulandi ||
      !sonuc.pasaportDogrulandi ||
      !sonuc.cinsiyet ||
      !sonuc.dogumTarihi ||
      !sonuc.pasaportGecerlilikTarihi;

    if (vizEksikVar()) {
      const ekVizGecisleri: {
        xBas: number;
        yBas: number;
        yBit: number;
        mod: "adaptive" | "adaptive-acik";
      }[] = [
        { xBas: 0.22, yBas: 0.04, yBit: 0.78, mod: "adaptive" },
        { xBas: 0.16, yBas: 0.28, yBit: 0.86, mod: "adaptive-acik" },
      ];
      for (const vg of ekVizGecisleri) {
        const vizGorselEk = bolgeHazirlaCanvas(
          canvas,
          vg.xBas,
          0.99,
          vg.yBas,
          vg.yBit,
          vg.mod
        );
        const vizResEk = await worker.recognize(vizGorselEk);
        if (vizResEk.data.text.trim().length > sonuc.hamViz.length) {
          sonuc.hamViz = vizResEk.data.text.trim();
        }
        const vizVeri2 = vizVeriCikar(vizResEk.data.text);
        vizVeri = {
          tarihler: Array.from(new Set([...vizVeri.tarihler, ...vizVeri2.tarihler])).sort(),
          tcler: Array.from(new Set([...vizVeri.tcler, ...vizVeri2.tcler])),
          pasaportlar: Array.from(new Set([...vizVeri.pasaportlar, ...vizVeri2.pasaportlar])),
          cinsiyet: vizVeri.cinsiyet || vizVeri2.cinsiyet,
          vizSoyad: vizVeri.vizSoyad || vizVeri2.vizSoyad,
          vizAd: vizVeri.vizAd || vizVeri2.vizAd,
        };
        if (!vizEksikVar()) break;
      }
    }

    // VIZ + MRZ Çapraz İsim Doğrulama (yapışık '<' gürültülerini ve eksik ikinci adları düzeltir)
    if (vizVeri.vizAd || vizVeri.vizSoyad) {
      const duzeltilmisIsim = isimCaprazDuzelt(
        sonuc.adSoyad,
        vizVeri.vizAd,
        vizVeri.vizSoyad
      );
      if (duzeltilmisIsim) {
        sonuc.adSoyad = duzeltilmisIsim;
      }
    }

    // VIZ + MRZ Çapraz Tamamlama & Doğrulama
    if (!sonuc.tcDogrulandi && vizVeri.tcler.length > 0) {
      sonuc.tcNo = vizVeri.tcler[0];
      sonuc.tcDogrulandi = true;
    }

    if (vizVeri.pasaportlar.length > 0) {
      const checkUyusan = sonuc.mrzCheckDigit
        ? vizVeri.pasaportlar.find(
            (p) => icaoCheckDigitHesapla(p) === sonuc.mrzCheckDigit
          )
        : undefined;
      const ustPas = checkUyusan || vizVeri.pasaportlar[0];
      sonuc.ustPasaportNo = ustPas;

      if (!sonuc.pasaportDogrulandi && checkUyusan) {
        sonuc.pasaportNo = checkUyusan;
        sonuc.pasaportDogrulandi = true;
      } else if (!sonuc.pasaportNo) {
        sonuc.pasaportNo = ustPas;
      }

      const dog = pasaportCanliDogrula(sonuc.pasaportNo, sonuc.mrzCheckDigit, ustPas);
      sonuc.pasaportDogrulandi = dog.gecerli;
      sonuc.caprazDogrulandi = dog.capraz;
    }

    if (!sonuc.cinsiyet && vizVeri.cinsiyet) {
      sonuc.cinsiyet = vizVeri.cinsiyet;
    }

    // MRZ tarihlerinden biri eksikse VIZ tarihlerinden kronolojik olarak tamamla
    const bugunIso = new Date().toISOString().slice(0, 10);
    if (!sonuc.dogumTarihi && vizVeri.tarihler.length > 0) {
      const enEski = vizVeri.tarihler.find(
        (t) => t < bugunIso && t !== sonuc.pasaportGecerlilikTarihi
      );
      if (enEski) {
        sonuc.dogumTarihi = enEski;
        sonuc.yolcuTipi = yasaGoreYolcuTipiBelirle(enEski, gidisTarihi);
      }
    }

    if (!sonuc.pasaportGecerlilikTarihi && vizVeri.tarihler.length > 0) {
      const gelecekTarihler = vizVeri.tarihler.filter((t) => t > bugunIso);
      if (gelecekTarihler.length > 0) {
        sonuc.pasaportGecerlilikTarihi = gelecekTarihler[gelecekTarihler.length - 1];
      }
    }

    const verilis = vizdenVerilisTarihiSec(
      vizVeri.tarihler,
      sonuc.dogumTarihi,
      sonuc.pasaportGecerlilikTarihi
    );
    if (verilis) {
      sonuc.pasaportVerilisTarihi = verilis;
    }

    return sonuc;
  };

  const trNorm = (metin: string) =>
    (metin || "")
      .replace(/[İIı]/g, "i")
      .replace(/[Ğğ]/g, "g")
      .replace(/[Üü]/g, "u")
      .replace(/[Şş]/g, "s")
      .replace(/[Öö]/g, "o")
      .replace(/[Çç]/g, "c")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const kelimeBenzerligi = (a: string, b: string): number => {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const m = a.length;
    const n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () =>
      Array(n + 1).fill(0)
    );
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const maliyet = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + maliyet
        );
      }
    }
    return 1 - dp[m][n] / Math.max(m, n);
  };

  const olasiKayitBul = (
    adSoyad: string,
    tcNo: string,
    pasaportNo: string
  ): Umreci | undefined => {
    const temizTc = (tcNo || "").trim();
    const temizPas = (pasaportNo || "").toUpperCase().trim();

    if (temizTc) {
      const tcEslesme = mevcutTurYolculari.find((u) => u.tcNo === temizTc);
      if (tcEslesme) return tcEslesme;
    }
    if (temizPas) {
      const pasEslesme = mevcutTurYolculari.find(
        (u) => (u.pasaportNo || "").toUpperCase().trim() === temizPas
      );
      if (pasEslesme) return pasEslesme;
    }

    const parcalar = trNorm(adSoyad).split(" ").filter(Boolean);
    if (parcalar.length < 2) return undefined;

    const okunanSoyad = parcalar[parcalar.length - 1];
    const okunanAd = parcalar[0];

    let enIyiAday: Umreci | undefined;
    let enIyiSkor = 0;

    for (const u of mevcutTurYolculari) {
      if (u.pasaportNo) continue;
      const uParcalar = trNorm(isimNotunuAyikla(u.adSoyad)).split(" ").filter(Boolean);
      if (uParcalar.length < 2) continue;

      const uSoyad = uParcalar[uParcalar.length - 1];
      const uAd = uParcalar[0];

      const adSkor = kelimeBenzerligi(okunanAd, uAd);
      let soyadSkor = kelimeBenzerligi(okunanSoyad, uSoyad);
      // Soyaddan sonra not yazılmış olabilir ("AYBÜKE YAZICI YEĞENİ"): yalnızca birebir tutarsa
      if (soyadSkor < 0.8 && adSkor === 1 && uParcalar.slice(1).includes(okunanSoyad)) {
        soyadSkor = 0.8;
      }

      if (soyadSkor >= 0.8 && adSkor >= 0.72) {
        const toplamSkor = soyadSkor + adSkor;
        if (toplamSkor > enIyiSkor) {
          enIyiSkor = toplamSkor;
          enIyiAday = u;
        }
      }
    }

    return enIyiAday;
  };

  /** Kayıttaki addan notları çıkarır; eksik ya da fazla kelimede pasaporttan okunan ada bakar */
  const kayitAdiniDuzelt = (mevcut: Umreci, okunan: string): string => {
    // Hoca ve referansların adı başka yolcularda ve kasada geçer, kendiliğinden değişmez
    if (mevcut.hocaMi || mevcut.referansKisiMi) return mevcut.adSoyad;
    const kelimeler = isimNotunuAyikla(mevcut.adSoyad).split(" ");
    const okunanlar = trNorm(okunan).split(" ").filter(Boolean);
    let sonuc = kelimeler;
    if (
      okunanlar.length >= 2 &&
      kelimeBenzerligi(okunanlar[0], trNorm(kelimeler[0])) >= 0.72
    ) {
      if (kelimeler.length === 1) {
        sonuc = okunan.trim().split(/\s+/);
      } else {
        const soyadSirasi = kelimeler.map(trNorm).lastIndexOf(okunanlar[okunanlar.length - 1]);
        if (soyadSirasi >= 1) sonuc = kelimeler.slice(0, soyadSirasi + 1);
      }
    }
    return sonuc.join(" ").toLocaleUpperCase("tr-TR");
  };

  const mevcutKayitlaHarmanla = (
    kisi: TarananKisi,
    mevcut: Umreci
  ): TarananKisi => ({
    ...kisi,
    eslesenUmreciId: mevcut.id,
    adSoyad: kayitAdiniDuzelt(mevcut, kisi.hamTarama?.adSoyad || kisi.adSoyad),
    pasaportNo: kisi.pasaportNo || mevcut.pasaportNo || "",
    tcNo: kisi.tcNo || mevcut.tcNo || "",
    dogumTarihi: kisi.dogumTarihi || mevcut.dogumTarihi || "",
    cinsiyet: mevcut.cinsiyet || kisi.cinsiyet || "",
    uyruk: kisi.uyruk || mevcut.uyruk || "TR",
    pasaportVerilisTarihi:
      kisi.pasaportVerilisTarihi || mevcut.pasaportVerilisTarihi || "",
    pasaportGecerlilikTarihi:
      kisi.pasaportGecerlilikTarihi || mevcut.pasaportGecerlilikTarihi || "",
    telefon: mevcut.telefon || kisi.telefon || "",
    yolcuTipi: mevcut.yolcuTipi || kisi.yolcuTipi || "",
    odaTipi:
      mevcut.odaTipi === "2 Kişilik" ||
      mevcut.odaTipi === "3 Kişilik" ||
      mevcut.odaTipi === "4 Kişilik"
        ? mevcut.odaTipi
        : kisi.odaTipi,
    hocaMi: Boolean(mevcut.hocaMi),
    referansKisiMi: Boolean(mevcut.referansKisiMi),
    hocaOzelPrimUsd: mevcut.hocaOzelPrimUsd,
    referansHoca: mevcut.referansHoca || "",
    referansOzelPrimUsd: mevcut.referansOzelPrimUsd,
    ucretsizMi: Boolean(mevcut.ucretsizMi),
    ozelTutarUsd: mevcut.toplamTutar > 0 ? String(mevcut.toplamTutar) : "",
  });

  const gorselKucultDataUrl = (kaynak: HTMLImageElement | HTMLCanvasElement): string => {
    const maxGenislik = 900;
    const oran = kaynak.width > maxGenislik ? maxGenislik / kaynak.width : 1;
    const c = document.createElement("canvas");
    c.width = Math.round(kaynak.width * oran);
    c.height = Math.round(kaynak.height * oran);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.drawImage(kaynak, 0, 0, c.width, c.height);
    }
    return c.toDataURL("image/jpeg", 0.72);
  };

  const gorselBase64Hazirla = (
    kaynak: HTMLImageElement | HTMLCanvasElement,
    maxGen = 1350,
    kalite = 0.86
  ): string => {
    const enBuyuk = Math.max(kaynak.width, kaynak.height);
    const oran = enBuyuk > maxGen ? maxGen / enBuyuk : 1;
    const c = document.createElement("canvas");
    c.width = Math.round(kaynak.width * oran);
    c.height = Math.round(kaynak.height * oran);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(kaynak, 0, 0, c.width, c.height);
    }
    return c.toDataURL("image/jpeg", kalite).split(",")[1] || "";
  };

  const aiVerisiniSonucaCevir = (
    d: Record<string, unknown>,
    kaynak: HTMLImageElement | HTMLCanvasElement,
    gidisTarihi?: string,
    modelAdi?: string,
    dondurmeUygula = true
  ): { sonuc: TaramaSonucu; gorselUrl: string; derece: number } | null => {
    if (!d) return null;
    const adSoyad = String(d.adSoyad || "").trim().toLocaleUpperCase("tr-TR");
    const pasaportNo = String(d.pasaportNo || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 9);
    const ustPasaportNo = String(d.ustPasaportNo || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 9);
    const mrzCheckDigit = String(d.mrzCheckDigit || "")
      .replace(/\D/g, "")
      .slice(0, 1);
    const tcNo = String(d.tcNo || "").replace(/\D/g, "").slice(0, 11);

    const isoKontrol = (v: unknown) => {
      const s = String(v || "").trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
    };

    const dogumTarihi = isoKontrol(d.dogumTarihi);
    const pasaportVerilisTarihi = isoKontrol(d.pasaportVerilisTarihi);
    const pasaportGecerlilikTarihi = isoKontrol(d.pasaportGecerlilikTarihi);
    const cinsiyet: "Erkek" | "Kadın" | "" =
      d.cinsiyet === "Erkek" || d.cinsiyet === "Kadın" ? d.cinsiyet : "";
    const uyruk =
      String(d.uyruk || "TR")
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, 3) || "TR";

    if (!adSoyad && !pasaportNo && !tcNo) return null;

    const pasDog = pasaportCanliDogrula(pasaportNo, mrzCheckDigit, ustPasaportNo);
    const tcDog = tcKimlikDogrula(tcNo);

    const derece = Number(d.derece);
    const gecerliDerece = [0, 90, 180, 270].includes(derece) ? derece : 0;
    const gorselUrl =
      dondurmeUygula && gecerliDerece !== 0 && kaynak instanceof HTMLImageElement
        ? gorselKucultDataUrl(gorseliDondurVeNormalizeEt(kaynak, gecerliDerece))
        : gorselKucultDataUrl(kaynak);

    const sonuc: TaramaSonucu = {
      adSoyad,
      adGuven: adSoyad ? 100 : 0,
      pasaportNo,
      mrzCheckDigit,
      ustPasaportNo: ustPasaportNo || pasaportNo,
      tcNo,
      dogumTarihi,
      dogumDogrulandi: Boolean(dogumTarihi),
      cinsiyet,
      uyruk,
      pasaportVerilisTarihi,
      pasaportGecerlilikTarihi,
      bitisDogrulandi: Boolean(pasaportGecerlilikTarihi),
      yolcuTipi: dogumTarihi
        ? yasaGoreYolcuTipiBelirle(dogumTarihi, gidisTarihi)
        : "",
      pasaportDogrulandi: pasDog.gecerli || /^[USPD]\d{8}$/.test(pasaportNo),
      caprazDogrulandi: pasDog.capraz,
      compositeDogrulandi: pasDog.gecerli && tcDog,
      tcDogrulandi: tcDog,
      basariliMi: true,
      hamMrz: `[Bulut: ${modelAdi || "Gemini"}] ${adSoyad} | ${pasaportNo} | ${tcNo}`,
      hamViz: JSON.stringify(d),
    };

    return { sonuc, gorselUrl, derece: gecerliDerece };
  };

  const geminiPaketOku = async (
    paket: { index: number; imageBase64: string }[],
    kontrol?: ArkaPlanKontrol
  ): Promise<{
    items: Record<string, unknown>[];
    model?: string;
    gunlukKotaDoldu?: boolean;
  }> => {
    const bekle = (ms: number) =>
      new Promise<void>((resolve) => {
        if (kontrol?.iptalEdildi) return resolve();
        const t = setTimeout(resolve, ms);
        const check = setInterval(() => {
          if (kontrol?.iptalEdildi) {
            clearTimeout(t);
            clearInterval(check);
            resolve();
          }
        }, 150);
        setTimeout(() => clearInterval(check), ms + 200);
      });

    for (let deneme = 1; deneme <= 4; deneme++) {
      if (kontrol?.iptalEdildi) return { items: [] };
      const controller = new AbortController();
      kontrol?.controllers.add(controller);
      const timer = setTimeout(() => controller.abort(), 45000);

      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/pasaport-oku`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          body: JSON.stringify({
            images: paket.map((p) => ({
              index: p.index,
              imageBase64: p.imageBase64,
              mimeType: "image/jpeg",
            })),
          }),
          signal: controller.signal,
        });

        clearTimeout(timer);
        kontrol?.controllers.delete(controller);
        if (kontrol?.iptalEdildi) return { items: [] };

        if (res.ok) {
          const json = await res.json();
          if (json?.ok && Array.isArray(json.items)) {
            return { items: json.items, model: json.model };
          }
          if (json?.ok && json.data) {
            return { items: [json.data], model: json.model };
          }
        } else {
          let errJson: { gunlukKotaDoldu?: boolean } | null = null;
          try {
            errJson = await res.json();
          } catch {
            // Sunucu hata cevabı JSON değilse okunamaz; bu durumda genel hata mesajı kullanılıyor.
          }

          if (errJson?.gunlukKotaDoldu) {
            return { items: [], gunlukKotaDoldu: true };
          }

          // Dakikalık hız sınırı (429) veya anlık yoğunluk (503/502) -> bekle ve tekrar dene
          if ([429, 502, 503, 504].includes(res.status) && deneme < 4) {
            await bekle(deneme * 3500);
            continue;
          }
        }
      } catch {
        clearTimeout(timer);
        kontrol?.controllers.delete(controller);
        if (kontrol?.iptalEdildi) return { items: [] };
        if (deneme < 4) {
          await bekle(deneme * 2500);
          continue;
        }
      }
    }

    return { items: [] };
  };

const cokluDosyaSecildi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosyalar = Array.from(e.target.files || []);
    e.target.value = "";
    if (dosyalar.length === 0) return;

    if (!hedefTurSeciliMi || !aktifTurObj) {
      turUyarisiTetikle();
      return;
    }

    const kontrol: ArkaPlanKontrol = {
      iptalEdildi: false,
      controllers: new Set<AbortController>(),
    };
    arkaPlanKontrolStore[depolamaAnahtari] = kontrol;

    const durumYayinla = (kismi: Partial<ArkaPlanTaramaDurumu>) => {
      if (kontrol.iptalEdildi && kismi.taraniyor !== false) return;
      const mevcut = arkaPlanDurumStore[depolamaAnahtari] || {
        taraniyor: false,
        ilerleme: "",
        taramaDurum: null,
      };
      const guncel = { ...mevcut, ...kismi };
      arkaPlanDurumStore[depolamaAnahtari] = guncel;
      setTaraniyor(guncel.taraniyor);
      setIlerleme(guncel.ilerleme);
      setTaramaDurum(guncel.taramaDurum);
      arkaPlanDurumBildir(depolamaAnahtari);
    };

    const cevrimiciBaslangic =
      typeof navigator !== "undefined" ? navigator.onLine : true;
    const toplamDosya = dosyalar.length;

    const baslangicDurum = {
      yuzde: 5,
      mesaj: "Hazırlanıyor",
      altBilgi: `${toplamDosya} pasaport`,
      kalanAdet: toplamDosya,
    };
    durumYayinla({
      taraniyor: true,
      ilerleme: "Hazırlanıyor • %5",
      taramaDurum: baslangicDurum,
    });

    const sonuclar: (TarananKisi | null)[] = Array(toplamDosya).fill(null);
    const bazId = Date.now();
    let tamamlanan = 0;

    const akis = {
      faz: "hazirlama" as "hazirlama" | "okuma" | "dogrulama",
      baslangic: Date.now(),
      fazBaslangic: Date.now(),
      aktifPaketMetni: "",
      aktifBatchBoyut: Math.min(4, toplamDosya),
      toplamPaket: Math.ceil(toplamDosya / 4),
      bitenPaket: 0,
    };

    const guncelleDurumBar = () => {
      const gecenSn = Math.max(1, Math.floor((Date.now() - akis.baslangic) / 1000));
      const fazSn = (Date.now() - akis.fazBaslangic) / 1000;

      if (akis.faz === "hazirlama") {
        const yuzde = Math.min(18, Math.round(6 + (1 - Math.exp(-fazSn / 1.5)) * 12));
        durumYayinla({
          ilerleme: `Hazırlanıyor • %${yuzde}`,
          taramaDurum: {
            yuzde,
            mesaj: "Hazırlanıyor",
            altBilgi: `${toplamDosya} pasaport • ${gecenSn} sn`,
            kalanAdet: toplamDosya,
          },
        });
        return;
      }

      if (akis.faz === "dogrulama") {
        const yuzde = Math.min(98, Math.round(92 + (1 - Math.exp(-fazSn / 3)) * 6));
        durumYayinla({
          ilerleme: `Doğrulanıyor • %${yuzde}`,
          taramaDurum: {
            yuzde,
            mesaj: "Doğrulanıyor",
            altBilgi: `${tamamlanan} / ${toplamDosya} • ${gecenSn} sn`,
            kalanAdet: Math.max(0, toplamDosya - tamamlanan),
          },
        });
        return;
      }

      const tabanYuzde = 15 + (tamamlanan / Math.max(1, toplamDosya)) * 77;
      const paketPayi = (akis.aktifBatchBoyut / Math.max(1, toplamDosya)) * 77;
      const tahminiIlerleme =
        tamamlanan < toplamDosya ? (1 - Math.exp(-fazSn / 4.5)) * paketPayi * 0.82 : 0;
      const yuzde = Math.min(95, Math.max(16, Math.round(tabanYuzde + tahminiIlerleme)));

      durumYayinla({
        ilerleme:
          tamamlanan > 0
            ? `Taranıyor • ${tamamlanan} / ${toplamDosya}`
            : `Taranıyor • %${yuzde}`,
        taramaDurum: {
          yuzde,
          mesaj: "Taranıyor",
          altBilgi: `${tamamlanan} / ${toplamDosya} • ${gecenSn} sn`,
          kalanAdet: Math.max(0, toplamDosya - tamamlanan),
        },
      });
    };

    const durumTimer = setInterval(guncelleDurumBar, 400);

    const gorselYukle = (dosya: File): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const objUrl = URL.createObjectURL(dosya);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(objUrl);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(objUrl);
          const reader = new FileReader();
          reader.onload = () => {
            const yedekImg = new Image();
            yedekImg.onload = () => resolve(yedekImg);
            yedekImg.onerror = () => reject(new Error("Görsel okunamadı"));
            yedekImg.src = String(reader.result || "");
          };
          reader.onerror = () => reject(new Error("Dosya okunamadı"));
          reader.readAsDataURL(dosya);
        };
        image.src = objUrl;
      });

    const sonucTaslakOlustur = (
      idx: number,
      enIyiSonuc: TaramaSonucu,
      enIyiGorselUrl: string
    ): TarananKisi => {
      const olasiEslesme = olasiKayitBul(
        enIyiSonuc.adSoyad,
        enIyiSonuc.tcNo,
        enIyiSonuc.pasaportNo
      );

      const hamTaslak: TarananKisi = {
        geciciId: bazId + idx,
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
        odaTipi: "",
        hocaMi: false,
        referansKisiMi: false,
        hocaOzelPrimUsd: undefined,
        referansHoca: "",
        disReferansModu: false,
        referansOzelPrimUsd: undefined,
        ucretsizMi: false,
        ozelTutarUsd: "",
        ozelAcik: false,
        pasaportDogrulandi: enIyiSonuc.pasaportDogrulandi,
        caprazDogrulandi: enIyiSonuc.caprazDogrulandi,
        compositeDogrulandi: enIyiSonuc.compositeDogrulandi,
        tcDogrulandi: enIyiSonuc.tcDogrulandi,
        eslesenUmreciId: "",
        hamTarama: {
          adSoyad: enIyiSonuc.adSoyad,
          pasaportNo: enIyiSonuc.pasaportNo,
          tcNo: enIyiSonuc.tcNo,
          dogumTarihi: enIyiSonuc.dogumTarihi,
          cinsiyet: enIyiSonuc.cinsiyet,
          uyruk: enIyiSonuc.uyruk || "TR",
          pasaportVerilisTarihi: enIyiSonuc.pasaportVerilisTarihi,
          pasaportGecerlilikTarihi: enIyiSonuc.pasaportGecerlilikTarihi,
          yolcuTipi: enIyiSonuc.yolcuTipi,
          pasaportDogrulandi: enIyiSonuc.pasaportDogrulandi,
          caprazDogrulandi: enIyiSonuc.caprazDogrulandi,
          compositeDogrulandi: enIyiSonuc.compositeDogrulandi,
          tcDogrulandi: enIyiSonuc.tcDogrulandi,
          hamMrz: enIyiSonuc.hamMrz,
          hamViz: enIyiSonuc.hamViz,
        },
      };

      return olasiEslesme
        ? mevcutKayitlaHarmanla(hamTaslak, olasiEslesme)
        : hamTaslak;
    };

    const canliKartEkle = (yeniKartlar: TarananKisi[]) => {
      if (yeniKartlar.length === 0 || kontrol.iptalEdildi) return;
      const mevcut = arkaPlanTaslakStore[depolamaAnahtari] || [];
      const mevcutIds = new Set(mevcut.map((p) => p.geciciId));
      const eklenecek = yeniKartlar.filter((k) => !mevcutIds.has(k.geciciId));
      if (eklenecek.length === 0) return;
      const guncel = soyadinaGoreOdaAta([...mevcut, ...eklenecek]);
      arkaPlanTaslakStore[depolamaAnahtari] = guncel;
      try {
        sessionStorage.setItem(depolamaAnahtari, JSON.stringify(guncel));
      } catch (hata) {
        hataKaydet("Pasaport taslağı kaydedilemedi", hata);
      }
      _setTaslakListe([...guncel]);
      arkaPlanTaslakBildir(depolamaAnahtari);
    };

    const canliKartGuncelle = (guncelKart: TarananKisi) => {
      if (kontrol.iptalEdildi) return;
      const mevcut = arkaPlanTaslakStore[depolamaAnahtari] || [];
      const guncel = mevcut.map((item) =>
        item.geciciId === guncelKart.geciciId ? guncelKart : item
      );
      arkaPlanTaslakStore[depolamaAnahtari] = guncel;
      try {
        sessionStorage.setItem(depolamaAnahtari, JSON.stringify(guncel));
      } catch (hata) {
        hataKaydet("Pasaport taslağı kaydedilemedi", hata);
      }
      _setTaslakListe([...guncel]);
      arkaPlanTaslakBildir(depolamaAnahtari);
    };

    // 5+ görselde ilk sonuçların 2-3 saniyede gelmesi için küçük kalan paketi öne al, kalanları 4'lü grupla
    const grupIndeksleriOlustur = (adet: number): number[][] => {
      const boyutlar: number[] = [];
      if (adet <= 4) {
        boyutlar.push(adet);
      } else {
        const kalan = adet % 4;
        const ilkBoyut = kalan === 1 || kalan === 2 ? kalan : kalan === 3 ? 3 : 2;
        boyutlar.push(ilkBoyut);
        let geriye = adet - ilkBoyut;
        while (geriye > 0) {
          boyutlar.push(Math.min(4, geriye));
          geriye -= 4;
        }
      }
      const gruplar: number[][] = [];
      let cursor = 0;
      for (const b of boyutlar) {
        gruplar.push(Array.from({ length: b }, (_, k) => cursor + k));
        cursor += b;
      }
      return gruplar;
    };

    try {
      if (cevrimiciBaslangic) {
        const gruplar = grupIndeksleriOlustur(toplamDosya);
        akis.toplamPaket = gruplar.length;
        akis.aktifBatchBoyut = gruplar[0]?.length || 1;

        const gorselMap = new Map<number, HTMLImageElement>();
        const yukluIndeksler: number[] = [];
        const tersGelenler: { idx: number; duzCanvas: HTMLCanvasElement }[] = [];
        let kotaDoldu = false;
        let siradakiGrup = 0;
        const paralelWorker = Math.min(2, gruplar.length);

        const grupIsle = async (grupIndeksleri: number[], paketNo: number) => {
          const yuklenenler = await Promise.all(
            grupIndeksleri.map(async (idx) => {
              try {
                const img = await gorselYukle(dosyalar[idx]);
                gorselMap.set(idx, img);
                yukluIndeksler.push(idx);
                const b64 = gorselBase64Hazirla(img, 1250, 0.78);
                return b64 ? { index: idx, imageBase64: b64 } : null;
              } catch {
                return null;
              }
            })
          );

          const hazirListe = yuklenenler.filter(
            (x): x is { index: number; imageBase64: string } => x !== null
          );
          if (hazirListe.length === 0 || kotaDoldu) return;

          // 1.25 MB sınırını aşarsa alt paketlere böl
          const altPaketler: { index: number; imageBase64: string }[][] = [];
          let cur: { index: number; imageBase64: string }[] = [];
          let curBoyut = 0;
          for (const oge of hazirListe) {
            if (cur.length > 0 && curBoyut + oge.imageBase64.length > 1_250_000) {
              altPaketler.push(cur);
              cur = [];
              curBoyut = 0;
            }
            cur.push(oge);
            curBoyut += oge.imageBase64.length;
          }
          if (cur.length > 0) altPaketler.push(cur);

          if (akis.faz === "hazirlama") {
            akis.faz = "okuma";
            akis.fazBaslangic = Date.now();
          }

          for (const paket of altPaketler) {
            if (kotaDoldu || kontrol.iptalEdildi) break;
            akis.aktifBatchBoyut = paket.length;
            akis.aktifPaketMetni =
              gruplar.length > 1
                ? `Paket ${paketNo}/${gruplar.length} okunuyor (${paket.length} pasaport)...`
                : `${paket.length} pasaport okunuyor...`;
            guncelleDurumBar();

            const yanit = await geminiPaketOku(paket, kontrol);
            if (kontrol.iptalEdildi) break;
            if (yanit.gunlukKotaDoldu) {
              kotaDoldu = true;
              break;
            }

            const yeniKartlar: TarananKisi[] = [];
            const paketIndeksSet = new Set(paket.map((p) => p.index));
            for (let pos = 0; pos < yanit.items.length; pos++) {
              const item = yanit.items[pos];
              const hamIdx = Number(item.index);
              const idx = paketIndeksSet.has(hamIdx)
                ? hamIdx
                : paket[pos]?.index ?? -1;
              const img = gorselMap.get(idx);
              if (idx < 0 || !img || sonuclar[idx]) continue;

              const cevrilmis = aiVerisiniSonucaCevir(
                item,
                img,
                aktifTurObj.baslangicTarihi,
                yanit.model
              );
              if (cevrilmis) {
                const kart = sonucTaslakOlustur(
                  idx,
                  cevrilmis.sonuc,
                  cevrilmis.gorselUrl
                );
                sonuclar[idx] = kart;
                yeniKartlar.push(kart);
                if (cevrilmis.derece !== 0) {
                  tersGelenler.push({
                    idx,
                    duzCanvas: gorseliDondurVeNormalizeEt(img, cevrilmis.derece),
                  });
                }
                tamamlanan++;
              }
            }

            canliKartEkle(yeniKartlar);
            akis.bitenPaket++;
            akis.fazBaslangic = Date.now();
            guncelleDurumBar();
          }
        };

        await Promise.all(
          Array.from({ length: paralelWorker }, async (_, wIdx) => {
            if (wIdx > 0) await new Promise((r) => setTimeout(r, 250));
            while (siradakiGrup < gruplar.length && !kotaDoldu && !kontrol.iptalEdildi) {
              const no = siradakiGrup;
              siradakiGrup++;
              await grupIsle(gruplar[no], no + 1);
            }
          })
        );

        // Pakette eksik dönen tekil görseller varsa yüksek netlikte (1600px) tekli dene
        if (!kotaDoldu && !kontrol.iptalEdildi) {
          const eksikler = yukluIndeksler.filter((idx) => !sonuclar[idx]);
          for (const idx of eksikler) {
            if (kotaDoldu || kontrol.iptalEdildi) break;
            const img = gorselMap.get(idx);
            if (!img) continue;
            akis.aktifBatchBoyut = 1;
            akis.aktifPaketMetni = "Eksik kalan pasaport yüksek netlikte tekrar okunuyor...";
            akis.fazBaslangic = Date.now();
            guncelleDurumBar();

            const b64 = gorselBase64Hazirla(img, 1600, 0.9);
            if (!b64) continue;
            const yanit = await geminiPaketOku([{ index: idx, imageBase64: b64 }], kontrol);
            if (kontrol.iptalEdildi) break;
            if (yanit.gunlukKotaDoldu) {
              kotaDoldu = true;
              break;
            }
            const ilk = yanit.items[0];
            const cevrilmis = ilk
              ? aiVerisiniSonucaCevir(
                  ilk,
                  img,
                  aktifTurObj.baslangicTarihi,
                  yanit.model
                )
              : null;
            if (cevrilmis) {
              const kart = sonucTaslakOlustur(
                idx,
                cevrilmis.sonuc,
                cevrilmis.gorselUrl
              );
              sonuclar[idx] = kart;
              canliKartEkle([kart]);
              if (cevrilmis.derece !== 0) {
                tersGelenler.push({
                  idx,
                  duzCanvas: gorseliDondurVeNormalizeEt(img, cevrilmis.derece),
                });
              }
              tamamlanan++;
              guncelleDurumBar();
            }
          }
        }

        // Ters veya yan çekilmiş pasaportları düz çevrilmiş haliyle 1 kez daha doğrula
        if (!kotaDoldu && !kontrol.iptalEdildi && tersGelenler.length > 0) {
          akis.faz = "dogrulama";
          akis.fazBaslangic = Date.now();
          akis.aktifPaketMetni = `${tersGelenler.length} ters pasaport düzeltilip doğrulanıyor...`;
          guncelleDurumBar();

          const duzMap = new Map(tersGelenler.map((t) => [t.idx, t.duzCanvas]));
          for (let i = 0; i < tersGelenler.length; i += 4) {
            if (kotaDoldu || kontrol.iptalEdildi) break;
            const grup = tersGelenler.slice(i, i + 4);
            const paket = grup.map((g) => ({
              index: g.idx,
              imageBase64: gorselBase64Hazirla(g.duzCanvas, 1500, 0.9),
            }));
            const yanit = await geminiPaketOku(paket, kontrol);
            if (kontrol.iptalEdildi) break;
            if (yanit.gunlukKotaDoldu) {
              kotaDoldu = true;
              break;
            }
            for (const item of yanit.items) {
              const idx = Number(item.index);
              const duzCanvas = duzMap.get(idx);
              if (!duzCanvas) continue;
              const cevrilmis = aiVerisiniSonucaCevir(
                item,
                duzCanvas,
                aktifTurObj.baslangicTarihi,
                yanit.model,
                false
              );
              if (cevrilmis) {
                const guncelKart = sonucTaslakOlustur(
                  idx,
                  cevrilmis.sonuc,
                  gorselKucultDataUrl(duzCanvas)
                );
                sonuclar[idx] = guncelKart;
                canliKartGuncelle(guncelKart);
              }
            }
          }
        }

        // Okunamayan görsel kaldıysa fotoğrafıyla boş kart ekle ki hiçbir pasaport kaybolmasın
        const halaEksikler = yukluIndeksler.filter((idx) => !sonuclar[idx]);
        if (halaEksikler.length > 0 && !kotaDoldu && !kontrol.iptalEdildi) {
          const yedekKartlar: TarananKisi[] = [];
          for (const idx of halaEksikler) {
            const img = gorselMap.get(idx);
            if (!img) continue;
            const kart = sonucTaslakOlustur(
              idx,
              bosSonuc(),
              gorselKucultDataUrl(img)
            );
            sonuclar[idx] = kart;
            yedekKartlar.push(kart);
            tamamlanan++;
          }
          canliKartEkle(yedekKartlar);
        }

        if (kotaDoldu) {
          const kalanSayi = yukluIndeksler.filter((idx) => !sonuclar[idx]).length;
          bildirimGoster(
            `Günlük ücretsiz API kotası doldu (${kalanSayi} pasaport okunamadı). Google AI Studio'dan faturalandırmayı aktif edin.`
          );
        }
      } else {
        // ÇEVRİMDIŞI: YEREL TESSERACT (Canlı kart eklemeli)
        const yukluGorseller: { idx: number; img: HTMLImageElement }[] = [];
        await Promise.all(
          dosyalar.map(async (dosya, idx) => {
            try {
              const img = await gorselYukle(dosya);
              yukluGorseller.push({ idx, img });
            } catch (hata) {
              hataKaydet("Pasaport görseli yüklenemedi", hata);
            }
          })
        );
        yukluGorseller.sort((a, b) => a.idx - b.idx);

        akis.faz = "okuma";
        akis.fazBaslangic = Date.now();
        akis.aktifBatchBoyut = 1;
        guncelleDurumBar();

        const mobilMi =
          typeof navigator !== "undefined" &&
          /android|iphone|ipad|mobile/i.test(navigator.userAgent);
        const cekirdek =
          typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
        const workerSayisi = Math.min(
          yukluGorseller.length,
          mobilMi ? 2 : Math.min(3, Math.max(2, cekirdek - 1))
        );

        const workers = await Promise.all(
          Array.from({ length: workerSayisi }, () => Tesseract.createWorker("eng"))
        );

        let tSiradaki = 0;
        try {
          await Promise.all(
            workers.map(async (worker) => {
              while (tSiradaki < yukluGorseller.length) {
                const { idx, img } = yukluGorseller[tSiradaki++];
                try {
                  const dikeyMi = img.height > img.width;
                  const denenecekAcilar = dikeyMi
                    ? [0, 90, 270, 180]
                    : [0, 180, 90, 270];

                  let enIyiSonuc = bosSonuc();
                  let enIyiSkor = -1;
                  let enIyiGorselUrl = gorselKucultDataUrl(img);

                  for (const aci of denenecekAcilar) {
                    const dondurulmusCanvas = gorseliDondurVeNormalizeEt(img, aci);
                    const adaySonuc = await tekAciTara(dondurulmusCanvas, worker);
                    const skor = sonucPuani(adaySonuc);

                    if (adaySonuc.basariliMi && skor > enIyiSkor) {
                      enIyiSkor = skor;
                      enIyiSonuc = adaySonuc;
                      enIyiGorselUrl =
                        aci === 0
                          ? gorselKucultDataUrl(img)
                          : gorselKucultDataUrl(dondurulmusCanvas);

                      if (
                        adaySonuc.adSoyad &&
                        adaySonuc.pasaportDogrulandi &&
                        (adaySonuc.tcDogrulandi || adaySonuc.dogumDogrulandi)
                      ) {
                        break;
                      }
                    }
                  }

                  const kart = sonucTaslakOlustur(idx, enIyiSonuc, enIyiGorselUrl);
                  sonuclar[idx] = kart;
                  canliKartEkle([kart]);
                } catch (hata) {
                  hataKaydet("Pasaport görseli okunamadı (OCR)", hata);
                } finally {
                  tamamlanan++;
                  akis.fazBaslangic = Date.now();
                  guncelleDurumBar();
                }
              }
            })
          );
        } finally {
          await Promise.all(workers.map((w) => w.terminate().catch(() => {})));
        }
      }
    } finally {
      clearInterval(durumTimer);
      durumYayinla({
        taraniyor: false,
        ilerleme: "",
        taramaDurum: null,
      });
      e.target.value = "";
    }
  };

  // Tek bir kartı 90° döndürüp yeniden tara
  const tekKartDondurVeTara = async (id: number, mevcutUrl: string) => {
    if (tekrarTarananId !== null || taraniyor) return;
    setTekrarTarananId(id);

    let worker: Tesseract.Worker | null = null;
    try {
      const img = await new Promise<HTMLImageElement>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.src = mevcutUrl;
      });
      const yeniCanvas = gorseliDondurVeNormalizeEt(img, 90);
      const yeniUrl = gorselKucultDataUrl(yeniCanvas);

      let sonuc: TaramaSonucu = bosSonuc();
      const onlineMi = typeof navigator !== "undefined" ? navigator.onLine : true;

      if (onlineMi) {
        const b64 = gorselBase64Hazirla(yeniCanvas, 1600, 0.92);
        const yanit = b64 ? await geminiPaketOku([{ index: 0, imageBase64: b64 }]) : { items: [] };
        const ilk = yanit.items[0];
        const cevrilmis = ilk
          ? aiVerisiniSonucaCevir(
              ilk,
              yeniCanvas,
              aktifTurObj?.baslangicTarihi,
              yanit.model,
              false
            )
          : null;
        if (cevrilmis) {
          sonuc = cevrilmis.sonuc;
        }
      } else {
        worker = await Tesseract.createWorker("eng");
        sonuc = await tekAciTara(yeniCanvas, worker);
      }

      setTaslakListe((prev) =>
        soyadinaGoreOdaAta(
          prev.map((item) => {
            if (item.geciciId !== id) return item;
            if (!sonuc.basariliMi) {
              return { ...item, gorselUrl: yeniUrl };
            }
            return {
              ...item,
              gorselUrl: yeniUrl,
              adSoyad: sonuc.adSoyad || item.adSoyad,
              pasaportNo: sonuc.pasaportNo || item.pasaportNo,
              mrzCheckDigit: sonuc.mrzCheckDigit || item.mrzCheckDigit,
              ustPasaportNo: sonuc.ustPasaportNo || item.ustPasaportNo,
              tcNo: sonuc.tcNo || item.tcNo,
              dogumTarihi: sonuc.dogumTarihi || item.dogumTarihi,
              cinsiyet: sonuc.cinsiyet || item.cinsiyet,
              uyruk: sonuc.uyruk || item.uyruk,
              pasaportVerilisTarihi:
                sonuc.pasaportVerilisTarihi || item.pasaportVerilisTarihi,
              pasaportGecerlilikTarihi:
                sonuc.pasaportGecerlilikTarihi || item.pasaportGecerlilikTarihi,
              yolcuTipi: sonuc.dogumTarihi ? sonuc.yolcuTipi : item.yolcuTipi,
              pasaportDogrulandi: sonuc.pasaportDogrulandi || item.pasaportDogrulandi,
              caprazDogrulandi: sonuc.caprazDogrulandi || item.caprazDogrulandi,
              compositeDogrulandi: sonuc.compositeDogrulandi || item.compositeDogrulandi,
              tcDogrulandi: sonuc.tcDogrulandi || item.tcDogrulandi,
            };
          })
        )
      );
    } catch {
      bildirimGoster("Görsel yeniden taranırken hata oluştu.");
    } finally {
      if (worker) await worker.terminate();
      setTekrarTarananId(null);
    }
  };

  const hamTaramayaDon = (item: TarananKisi): TarananKisi => {
    const ham = item.hamTarama;
    if (!ham) {
      return { ...item, eslesenUmreciId: "" as const };
    }
    return {
      ...item,
      eslesenUmreciId: "" as const,
      adSoyad: ham.adSoyad,
      pasaportNo: ham.pasaportNo,
      tcNo: ham.tcNo,
      dogumTarihi: ham.dogumTarihi,
      cinsiyet: ham.cinsiyet,
      uyruk: ham.uyruk,
      pasaportVerilisTarihi: ham.pasaportVerilisTarihi,
      pasaportGecerlilikTarihi: ham.pasaportGecerlilikTarihi,
      yolcuTipi: ham.yolcuTipi,
      pasaportDogrulandi: ham.pasaportDogrulandi,
      caprazDogrulandi: ham.caprazDogrulandi,
      compositeDogrulandi: ham.compositeDogrulandi,
      tcDogrulandi: ham.tcDogrulandi,
      pasaportManuelOnay: false,
      telefon: "",
      odaTipi: "",
      hocaMi: false,
      referansKisiMi: false,
      hocaOzelPrimUsd: undefined,
      referansHoca: "",
      disReferansModu: false,
      referansOzelPrimUsd: undefined,
      ucretsizMi: false,
      ozelTutarUsd: "",
    };
  };

  const taslakGuncelle = <K extends keyof TarananKisi>(
    id: number,
    alan: K,
    deger: TarananKisi[K]
  ) => {
    setTaslakListe((prev) => {
      const guncellenen = prev.map((item): TarananKisi => {
        if (item.geciciId !== id) return item;

        if (alan === "eslesenUmreciId") {
          if (String(deger) === "") {
            return hamTaramayaDon(item);
          }
          const secilen = mevcutTurYolculari.find((u) => u.id === Number(deger));
          if (secilen) {
            return mevcutKayitlaHarmanla(item, secilen);
          }
        }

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

      if (alan === "adSoyad" || alan === "eslesenUmreciId") {
        return soyadinaGoreOdaAta(guncellenen);
      }
      return guncellenen;
    });
  };

  const taslakSil = (id: number) => {
    setSeciliRefIds((prev) => prev.filter((x) => x !== id));
    setTaslakListe((prev) => soyadinaGoreOdaAta(prev.filter((item) => item.geciciId !== id)));
  };

  const enterIleSonrakiKutu = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter") return;
    const hedef = e.target as HTMLElement;
    if (hedef.tagName !== "INPUT") return;
    const inputEl = hedef as HTMLInputElement;
    if (inputEl.type === "checkbox" || inputEl.type === "file") return;

    e.preventDefault();
    const kutular = Array.from(
      e.currentTarget.querySelectorAll<HTMLInputElement>(
        'input:not([type="hidden"]):not([type="checkbox"]):not([type="file"]):not(:disabled)'
      )
    ).filter((el) => el.offsetParent !== null);

    const idx = kutular.indexOf(inputEl);
    if (idx >= 0 && idx < kutular.length - 1) {
      kutular[idx + 1].focus();
      kutular[idx + 1].select?.();
    } else {
      inputEl.blur();
    }
  };

  const taslakOgesiniUmreciyeCevir = (
    t: TarananKisi,
    hedefTur: TurPaketi
  ): Umreci => {
    let paketFiyati =
      t.odaTipi === "2 Kişilik"
        ? hedefTur.fiyat2Li
        : t.odaTipi === "3 Kişilik"
        ? hedefTur.fiyat3Lu
        : t.odaTipi === "4 Kişilik"
        ? hedefTur.fiyat4Lu
        : 0;

    if (t.yolcuTipi === "Bebek") {
      paketFiyati = hedefTur.fiyatBebek ?? Math.round(hedefTur.fiyat4Lu * 0.45);
    } else if (t.yolcuTipi === "Çocuk") {
      paketFiyati = hedefTur.fiyatCocuk ?? Math.round(hedefTur.fiyat4Lu * 0.75);
    }

    const ozelTutar =
      (t.ozelTutarUsd || "").trim() !== "" && !isNaN(Number(t.ozelTutarUsd))
        ? Math.max(0, Number(t.ozelTutarUsd))
        : null;

    if (t.ucretsizMi) {
      paketFiyati = 0;
    } else if (ozelTutar !== null) {
      paketFiyati = ozelTutar;
    }

    const rolSahibiMi = t.hocaMi || t.referansKisiMi;

    return {
      id: yeniId(),
      adSoyad: t.adSoyad.toLocaleUpperCase("tr-TR").trim(),
      tcNo: t.tcNo.trim(),
      telefon: t.telefon.trim(),
      turId: hedefTur.id,
      odaTipi: t.odaTipi,
      yolcuTipi: t.yolcuTipi || undefined,
      hocaMi: t.hocaMi,
      referansKisiMi: t.referansKisiMi,
      hocaOzelPrimUsd: rolSahibiMi ? t.hocaOzelPrimUsd : undefined,
      ucretsizMi: t.ucretsizMi,
      indirimUsd: 0,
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
    if (kaydediliyor) return;
    if (!aktifTurObj) {
      turUyarisiTetikle("Kaydetmeden önce hedef turu seçmelisiniz.");
      return;
    }
    if (kisi.eslesenUmreciId === "" && !kisi.adSoyad.trim()) return;

    setKaydediliyor(true);
    try {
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
        } catch (hata) {
          hataKaydet("Kalan pasaport taslağı kaydedilemedi", hata);
        }
      }

      setTaslakListe(kalanTaslak);

      const eslesenBuTurde =
        kisi.eslesenUmreciId !== "" &&
        mevcutTurYolculari.some((u) => u.id === Number(kisi.eslesenUmreciId));

      if (eslesenBuTurde) {
        const rolSahibiMi = kisi.hocaMi || kisi.referansKisiMi;
        onTopluKaydet(
          [],
          [
            {
              id: Number(kisi.eslesenUmreciId),
              turId: aktifTurObj.id,
              adSoyad: kisi.adSoyad.toLocaleUpperCase("tr-TR").trim(),
              pasaportNo: kisi.pasaportNo.toUpperCase().trim(),
              tcNo: kisi.tcNo.trim(),
              telefon: kisi.telefon.trim(),
              odaTipi: kisi.odaTipi || undefined,
              yolcuTipi: kisi.yolcuTipi || undefined,
              dogumTarihi: kisi.dogumTarihi || undefined,
              cinsiyet: kisi.cinsiyet || undefined,
              uyruk: kisi.uyruk.toUpperCase().trim() || "TR",
              pasaportVerilisTarihi: kisi.pasaportVerilisTarihi || undefined,
              pasaportGecerlilikTarihi: kisi.pasaportGecerlilikTarihi || undefined,
              hocaMi: kisi.hocaMi,
              referansKisiMi: kisi.referansKisiMi,
              hocaOzelPrimUsd: rolSahibiMi ? kisi.hocaOzelPrimUsd : undefined,
              referansHoca: kisi.hocaMi
                ? ""
                : kisi.referansHoca.trim().toLocaleUpperCase("tr-TR"),
              referansOzelPrimUsd:
                kisi.hocaMi || !kisi.referansHoca.trim()
                  ? undefined
                  : kisi.referansOzelPrimUsd,
              ucretsizMi: kisi.ucretsizMi,
              toplamTutar: kisi.ucretsizMi
                ? 0
                : (kisi.ozelTutarUsd || "").trim() !== "" &&
                  !isNaN(Number(kisi.ozelTutarUsd))
                ? Math.max(0, Number(kisi.ozelTutarUsd))
                : undefined,
            },
          ],
          { sayfadaKal: true }
        );
        bildirimGoster(`"${aktifTurObj.ad}" kaydına pasaport işlendi ✓`);
      } else {
        const yeniKayit = taslakOgesiniUmreciyeCevir(kisi, aktifTurObj);
        onTopluKaydet([yeniKayit], [], { sayfadaKal: true });
        bildirimGoster(`${yeniKayit.adSoyad} → "${aktifTurObj.ad}" turuna kaydedildi ✓`);
      }
    } finally {
      setTimeout(() => setKaydediliyor(false), 350);
    }
  };

  const tumunuKafileyeKaydet = () => {
    if (kaydediliyor) return;
    if (!aktifTurObj) {
      turUyarisiTetikle("Kaydetmeden önce hedef turu seçmelisiniz.");
      return;
    }
    if (taslakListe.length === 0) return;

    setKaydediliyor(true);
    try {
      const yeniEklenecekler: Umreci[] = [];
      const guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[] = [];
      const islenenIdSet = new Set<number>();

      taslakListe.forEach((t) => {
        const eslesenBuTurde =
          t.eslesenUmreciId !== "" &&
          mevcutTurYolculari.some((u) => u.id === Number(t.eslesenUmreciId));

        if (eslesenBuTurde) {
          if (islemModu === "sadece-yeni") return;
          const rolSahibiMi = t.hocaMi || t.referansKisiMi;
          islenenIdSet.add(t.geciciId);
          guncellenecekler.push({
            id: Number(t.eslesenUmreciId),
            turId: aktifTurObj.id,
            adSoyad: t.adSoyad.toLocaleUpperCase("tr-TR").trim(),
            pasaportNo: t.pasaportNo.toUpperCase().trim(),
            tcNo: t.tcNo.trim(),
            telefon: t.telefon.trim(),
            odaTipi: t.odaTipi || undefined,
            yolcuTipi: t.yolcuTipi || undefined,
            dogumTarihi: t.dogumTarihi || undefined,
            cinsiyet: t.cinsiyet || undefined,
            uyruk: t.uyruk.toUpperCase().trim() || "TR",
            pasaportVerilisTarihi: t.pasaportVerilisTarihi || undefined,
            pasaportGecerlilikTarihi: t.pasaportGecerlilikTarihi || undefined,
            hocaMi: t.hocaMi,
            referansKisiMi: t.referansKisiMi,
            hocaOzelPrimUsd: rolSahibiMi ? t.hocaOzelPrimUsd : undefined,
            referansHoca: t.hocaMi
              ? ""
              : t.referansHoca.trim().toLocaleUpperCase("tr-TR"),
            referansOzelPrimUsd:
              t.hocaMi || !t.referansHoca.trim() ? undefined : t.referansOzelPrimUsd,
            ucretsizMi: t.ucretsizMi,
            toplamTutar: t.ucretsizMi
              ? 0
              : (t.ozelTutarUsd || "").trim() !== "" &&
                !isNaN(Number(t.ozelTutarUsd))
              ? Math.max(0, Number(t.ozelTutarUsd))
              : undefined,
          });
        } else if (t.adSoyad.trim().length > 0) {
          if (islemModu === "sadece-guncelle") return;
          islenenIdSet.add(t.geciciId);
          yeniEklenecekler.push(taslakOgesiniUmreciyeCevir(t, aktifTurObj));
        }
      });

      const toplamIslem = yeniEklenecekler.length + guncellenecekler.length;
      if (toplamIslem === 0) return;

      const kalanTaslak = taslakListe.filter((t) => !islenenIdSet.has(t.geciciId));
      setTaslakListe(kalanTaslak);
      onTopluKaydet(yeniEklenecekler, guncellenecekler, {
        sayfadaKal: kalanTaslak.length > 0,
      });

      const parcalar: string[] = [];
      if (yeniEklenecekler.length > 0) parcalar.push(`${yeniEklenecekler.length} yeni eklendi`);
      if (guncellenecekler.length > 0) parcalar.push(`${guncellenecekler.length} kayıt güncellendi`);
      const atlananNot =
        kalanTaslak.length > 0 ? ` (${kalanTaslak.length} taslakta bırakıldı)` : "";
      bildirimGoster(`"${aktifTurObj.ad}": ${parcalar.join(", ")} ✓${atlananNot}`);
    } finally {
      setTimeout(() => setKaydediliyor(false), 350);
    }
  };

  return (
    <div className="space-y-4">
      {buyukKisi &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setBuyukGorselId(null)}
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-ns-pop"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full max-h-[94vh] overflow-y-auto bg-[#141416] p-3 sm:p-4 rounded-2xl border border-[var(--ns-accent,#DFB468)] shadow-2xl space-y-3"
            >
              {/* ÜST BAR */}
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-bold text-[var(--ns-accent,#DFB468)] truncate">
                  Pasaport Önizleme &amp; Hızlı Düzenleme — {buyukKisi.adSoyad || "Yeni Kayıt"}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={tekrarTarananId === buyukKisi.geciciId}
                    onClick={() =>
                      tekKartDondurVeTara(buyukKisi.geciciId, buyukKisi.gorselUrl)
                    }
                    className="touch-manipulation inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition disabled:opacity-50"
                  >
                    {tekrarTarananId === buyukKisi.geciciId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCw className="w-3.5 h-3.5" />
                    )}
                    90° Döndür &amp; Tara
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      tekKisiKaydet(buyukKisi);
                      setBuyukGorselId(null);
                    }}
                    className="touch-manipulation inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-md transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Kaydet
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyukGorselId(null)}
                    className="touch-manipulation inline-flex items-center gap-1 bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] px-3 py-1.5 rounded-xl text-xs font-bold shadow-md"
                  >
                    <X className="w-4 h-4" /> Kapat
                  </button>
                </div>
              </div>

              {/* ÜSTTE BÜYÜK PASAPORT FOTOĞRAFI */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={buyukKisi.gorselUrl}
                alt="Büyük Pasaport Görseli"
                className="w-full max-h-[42vh] sm:max-h-[48vh] object-contain rounded-xl bg-black"
              />

              {/* ALTTA FOTOĞRAFIN SAHİBİNİN DÜZENLENEBİLİR KARTI */}
              <div
                onKeyDown={enterIleSonrakiKutu}
                className="bg-stone-50 text-stone-800 p-3 sm:p-3.5 rounded-xl border border-stone-200 space-y-2.5"
              >
                {/* SATIR 1: AD SOYAD + PASAPORT NO + TC NO */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      Ad Soyad
                    </label>
                    <input
                      type="text"
                      placeholder="AHMET YILMAZ"
                      autoCapitalize="characters"
                      value={buyukKisi.adSoyad}
                      onChange={(e) =>
                        taslakGuncelle(buyukKisi.geciciId, "adSoyad", buyukYaz(e))
                      }
                      className={`w-full h-8 border rounded-xl px-2.5 text-xs font-bold uppercase transition ${
                        !buyukKisi.adSoyad.trim()
                          ? "border-red-400 bg-red-50/50"
                          : "border-stone-300 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      <span>Pasaport No</span>
                      {!buyukKisi.pasaportNo.trim() ? null : buyukKisi.pasaportDogrulandi ||
                        buyukKisi.pasaportManuelOnay ? (
                        <span className="text-emerald-600 flex items-center gap-0.5 font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Onaylı
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            taslakGuncelle(
                              buyukKisi.geciciId,
                              "pasaportManuelOnay",
                              true
                            )
                          }
                          className="text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-bold cursor-pointer"
                        >
                          <AlertTriangle className="w-2.5 h-2.5" /> Kontrol Et
                        </button>
                      )}
                    </label>
                    <input
                      type="text"
                      maxLength={9}
                      placeholder="U12345678"
                      autoCapitalize="characters"
                      value={buyukKisi.pasaportNo}
                      onChange={(e) =>
                        taslakGuncelle(buyukKisi.geciciId, "pasaportNo", buyukYaz(e, "en"))
                      }
                      className={`w-full h-8 border rounded-xl px-2.5 text-xs font-mono font-bold uppercase transition ${
                        !buyukKisi.pasaportNo.trim()
                          ? "border-red-400 bg-red-50/50"
                          : buyukKisi.pasaportDogrulandi || buyukKisi.pasaportManuelOnay
                          ? "border-emerald-400 bg-white"
                          : "border-amber-400 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      <span>T.C. Kimlik No</span>
                      {!buyukKisi.tcNo.trim() ? null : buyukKisi.tcDogrulandi ? (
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
                      value={buyukKisi.tcNo}
                      onChange={(e) =>
                        taslakGuncelle(buyukKisi.geciciId, "tcNo", e.target.value)
                      }
                      className={`w-full h-8 border rounded-xl px-2.5 text-xs font-mono font-bold bg-white transition ${
                        !(buyukKisi.tcNo || "").trim()
                          ? "!border-red-300"
                          : buyukKisi.tcDogrulandi
                          ? "border-emerald-400"
                          : "border-amber-400"
                      }`}
                    />
                  </div>
                </div>

                {/* SATIR 2: DOĞUM, PAS. VERİLİŞ, PAS. BİTİŞ */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      Doğum Tarihi
                    </label>
                    <OzelTarihSecici
                      value={buyukKisi.dogumTarihi}
                      eksikMi={!buyukKisi.dogumTarihi}
                      onChange={(val) =>
                        taslakGuncelle(buyukKisi.geciciId, "dogumTarihi", val)
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      Pas. Veriliş
                    </label>
                    <OzelTarihSecici
                      value={buyukKisi.pasaportVerilisTarihi}
                      eksikMi={!buyukKisi.pasaportVerilisTarihi}
                      onChange={(val) =>
                        taslakGuncelle(
                          buyukKisi.geciciId,
                          "pasaportVerilisTarihi",
                          val
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      <PasaportBitisEtiketi
                        bitis={buyukKisi.pasaportGecerlilikTarihi}
                        tur={turlar.find((t) => t.id === aktifHedefTurId)}
                      />
                    </label>
                    <OzelTarihSecici
                      value={buyukKisi.pasaportGecerlilikTarihi}
                      eksikMi={!buyukKisi.pasaportGecerlilikTarihi}
                      onChange={(val) =>
                        taslakGuncelle(
                          buyukKisi.geciciId,
                          "pasaportGecerlilikTarihi",
                          val
                        )
                      }
                    />
                  </div>
                </div>

                {/* SATIR 3: YAŞ KATEGORİSİ, CİNSİYET + UYRUK, ODA TİPİ */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      Yaş Kategorisi
                    </label>
                    <div className="ns-kutu grid grid-cols-3 gap-1 p-0.5 rounded-xl border h-8 items-center">
                      {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => (
                        <button
                          key={tip}
                          type="button"
                          onClick={() =>
                            taslakGuncelle(
                              buyukKisi.geciciId,
                              "yolcuTipi",
                              buyukKisi.yolcuTipi === tip ? "" : tip
                            )
                          }
                          className={`touch-manipulation h-6.5 px-1 rounded-lg text-[10px] font-bold transition ${
                            buyukKisi.yolcuTipi === tip
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          {tip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 items-end">
                    <div className="col-span-2">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                        Cinsiyet
                      </label>
                      <div
                        className={`grid grid-cols-2 gap-1 h-8 p-0.5 rounded-xl border items-center ${
                          !buyukKisi.cinsiyet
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
                                buyukKisi.geciciId,
                                "cinsiyet",
                                buyukKisi.cinsiyet === c.val ? "" : c.val
                              )
                            }
                            className={`touch-manipulation h-6.5 px-1 rounded-lg text-[10px] font-bold transition ${
                              buyukKisi.cinsiyet === c.val
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {c.etiket}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="col-span-1">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                        Uyruk
                      </label>
                      <input
                        type="text"
                        maxLength={3}
                        value={buyukKisi.uyruk}
                        onChange={(e) =>
                          taslakGuncelle(
                            buyukKisi.geciciId,
                            "uyruk",
                            e.target.value.toUpperCase()
                          )
                        }
                        className={`w-full h-8 border rounded-xl px-1.5 text-[11px] font-mono uppercase text-center ${
                          !buyukKisi.uyruk
                            ? "border-red-300 bg-red-50/40"
                            : "border-stone-300 bg-white"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                      Oda Tipi
                    </label>
                    <div className="ns-kutu grid grid-cols-3 gap-1 p-0.5 rounded-xl border h-8 items-center">
                      {(
                        [
                          { val: "2 Kişilik", kisa: "2'li" },
                          { val: "3 Kişilik", kisa: "3'lü" },
                          { val: "4 Kişilik", kisa: "4'lü" },
                        ] as const
                      ).map((oda) => (
                        <button
                          key={oda.val}
                          type="button"
                          onClick={() =>
                            taslakGuncelle(
                              buyukKisi.geciciId,
                              "odaTipi",
                              buyukKisi.odaTipi === oda.val ? "" : oda.val
                            )
                          }
                          className={`touch-manipulation h-6.5 px-1 rounded-lg text-[10px] font-bold transition ${
                            buyukKisi.odaTipi === oda.val
                              ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-2xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          {oda.kisa}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {!(taraniyor || taslakListe.length > 0) && (
        <div className="w-full bg-white p-4 sm:px-5 sm:py-4 min-h-[124px] sm:min-h-[84px] rounded-2xl border border-stone-200/90 shadow-xs flex flex-col justify-center space-y-3 transition-opacity duration-200">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <ScanLine className="w-7 h-7 text-[var(--ns-accent-text,#9E7538)] shrink-0" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-stone-800 leading-snug">
                    Toplu Pasaport Tarama
                  </h4>
                  <span
                    title={
                      cevrimiciMi
                        ? "Yapay zeka destekli yüksek doğruluklu pasaport tarama aktif"
                        : "İnternet yok — pasaportlar çevrimdışı yerel tarayıcı ile okunur"
                    }
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        cevrimiciMi ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span>{cevrimiciMi ? "Yapay Zeka" : "Çevrimdışı"}</span>
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 leading-snug line-clamp-2 min-h-[28px] mt-0.5">
                  Pasaport fotoğraflarını toplu yükleyin; ad soyad, pasaport no, T.C., cinsiyet ve tarihler otomatik okunsun.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              {!varsayilanTurId && (
                <div
                  onMouseDown={() => setTurSecimUyarisi(false)}
                  className={`w-full sm:w-64 rounded-xl transition ${
                    turSecimUyarisi && !hedefTurSeciliMi
                      ? "ring-2 ring-red-400"
                      : ""
                  }`}
                >
                  <OzelSecici
                    compact={true}
                    secenekler={[
                      { value: "", label: "Hedef Turu Seçin" },
                      ...turlar.filter((t) => !turGecmisMi(t) || t.id === seciliTurId).map((t) => ({
                        value: String(t.id),
                        label: `${t.ad} (${
                          umreciler.filter((u) => u.turId === t.id).length
                        }/${t.kontenjan})`,
                      })),
                    ]}
                    seciliDeger={seciliTurId === "" ? "" : String(seciliTurId)}
                    onDegistir={hedefTurDegistir}
                  />
                </div>
              )}

              {hedefTurSeciliMi ? (
                <label className="touch-manipulation cursor-pointer w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 ns-grad-btn font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 shadow-xs">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Pasaport Seç</span>
                  <input
                    ref={dosyaInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={cokluDosyaSecildi}
                    className="hidden"
                  />
                </label>
              ) : (
                <button
                  type="button"
                  onClick={() => turUyarisiTetikle()}
                  className="touch-manipulation w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-500 border border-stone-200 font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 cursor-not-allowed"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Pasaport Seç</span>
                </button>
              )}
            </div>
          </div>

          {turUyariMesaji && !hedefTurSeciliMi && !varsayilanTurId && (
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl">
              <span>{turUyariMesaji}</span>
              <button
                type="button"
                onClick={() => {
                  setTurUyariMesaji("");
                  setTurSecimUyarisi(false);
                }}
                className="text-red-600 hover:text-red-900 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {(taslakListe.length > 0 || taraniyor) && (
        <div className="w-full space-y-3 transition-opacity duration-200">
          <div className="w-full bg-white p-4 sm:px-5 sm:py-4 min-h-[84px] rounded-2xl border border-stone-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
              <h3 className="font-bold text-stone-800 text-xs sm:text-sm md:text-base truncate">
                Taranan Pasaportlar
              </h3>
              <span className="px-2 py-0.5 rounded-lg bg-stone-100 text-stone-700 text-[10.5px] sm:text-xs font-extrabold shrink-0">
                {taslakListe.length} Kişi
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              <div
                className={`grid grid-cols-2 sm:flex items-center gap-1.5 transition-opacity duration-300 ${
                  taslakListe.length > 0
                    ? "opacity-100"
                    : "opacity-40 pointer-events-none"
                }`}
              >
                <SilDugmesi
                  title="Tümünü Çıkar"
                  soru={`Taranan ${taslakListe.length} pasaport listeden çıkarılsın mı?`}
                  onayEtiketi="Çıkar"
                  disabled={taslakListe.length === 0}
                  onOnayla={() => {
                    setTaslakListe([]);
                    setSeciliRefIds([]);
                    setTopluRefModu(false);
                    bildirimGoster("Taranan tüm pasaportlar listeden çıkarıldı.");
                  }}
                  className="touch-manipulation h-9 inline-flex items-center justify-center gap-1 px-2.5 rounded-xl border border-stone-200 bg-white hover:bg-red-50 hover:border-red-200 text-stone-500 hover:text-red-600 text-[10.5px] sm:text-[11px] font-semibold transition cursor-pointer whitespace-nowrap min-w-0 sm:min-w-[136px] disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="truncate">Tümünü Çıkar</span>
                </SilDugmesi>

                <button
                  type="button"
                  disabled={taslakListe.length === 0}
                  onClick={() =>
                    topluRefModu ? setTopluRefModu(false) : topluRefModuAc()
                  }
                  className={`touch-manipulation h-9 inline-flex items-center justify-center gap-1 px-2.5 rounded-xl border text-[10.5px] sm:text-[11px] font-bold transition cursor-pointer whitespace-nowrap min-w-0 disabled:cursor-not-allowed ${
                    topluRefModu
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] min-w-[116px] sm:w-[136px] sm:min-w-[136px]"
                      : "bg-stone-50 hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border-stone-200 hover:border-[#141416] sm:min-w-[136px]"
                  }`}
                >
                  <UserCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>{topluRefModu ? "Kapat" : "Toplu Referans"}</span>
                </button>
              </div>

              {taraniyor ? (
                <button
                  type="button"
                  onClick={taramayiDurdur}
                  title="Taramayı durdurmak için tıklayın"
                  className="touch-manipulation group relative overflow-hidden w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 shadow-xs cursor-pointer bg-white border border-[var(--ns-accent,#DFB468)] text-stone-900 hover:border-red-400"
                >
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] transition-[width] duration-300 ease-out"
                    style={{
                      width: `${Math.max(4, Math.min(100, taramaDurum?.yuzde ?? 5))}%`,
                    }}
                  />
                  <span className="relative z-10 inline-flex items-center justify-center gap-1.5 min-w-0">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 group-hover:hidden" />
                    <X className="w-3.5 h-3.5 shrink-0 hidden group-hover:block text-red-700" />
                    <span className="truncate">{ilerleme}</span>
                  </span>
                </button>
              ) : (
                <label className="touch-manipulation cursor-pointer w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 ns-grad-btn font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 shadow-xs">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Pasaport Ekle</span>
                  <input
                    ref={dosyaInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={cokluDosyaSecildi}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          {testModuAcik && (
            <div className="p-2.5 rounded-2xl bg-amber-50/90 border border-amber-300/90 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-900 px-1">
                <FlaskConical className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                Test Araçları
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setTaslakListe((prev) =>
                      soyadinaGoreOdaAta(prev.map(hamTaramayaDon))
                    );
                    bildirimGoster(
                      "Tüm kartlar ham OCR verisiyle 'Yeni Kayıt' yapıldı ✓"
                    );
                  }}
                  className="touch-manipulation px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold transition"
                >
                  Hepsini Yeni Kayıt Yap
                </button>

                <button
                  type="button"
                  onClick={() => setHamOcrGoster((p) => !p)}
                  className={`touch-manipulation inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                    hamOcrGoster
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                      : "bg-white hover:bg-amber-100 text-amber-900 border-amber-300"
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  <span>{hamOcrGoster ? "Ham OCR Gizle" : "Ham OCR Göster"}</span>
                </button>
              </div>
            </div>
          )}

          {topluRefModu && (
            <div className="relative z-40 p-3 rounded-2xl bg-white border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-ns-pop">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const uygunIds = taslakListe
                      .filter((k) => !k.hocaMi)
                      .map((k) => k.geciciId);
                    const hepsiSecili =
                      uygunIds.length > 0 &&
                      uygunIds.every((id) => seciliRefIds.includes(id));
                    setSeciliRefIds(hepsiSecili ? [] : uygunIds);
                  }}
                  className="touch-manipulation inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 text-[11px] font-bold transition"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                  <span>
                    {seciliRefIds.length ===
                    taslakListe.filter((k) => !k.hocaMi).length
                      ? "Seçimi Temizle"
                      : "Tümünü Seç"}
                  </span>
                </button>
                <span className="text-[11px] font-bold text-stone-600">
                  {seciliRefIds.length} kişi seçildi
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-[200px]">
                  <OzelSecici
                    compact={true}
                    secenekler={[
                      { value: "", label: "Referans / Temsilci Seç..." },
                      ...secilebilirReferanslar.map((h) => ({ value: h, label: h })),
                      { value: "__DIS_REFERANS__", label: "+ Yeni Temsilci Yaz" },
                    ]}
                    seciliDeger={
                      topluDisRefModu ? "__DIS_REFERANS__" : topluRefSecimi
                    }
                    onDegistir={(val) => {
                      if (val === "__DIS_REFERANS__") {
                        setTopluDisRefModu(true);
                        setTopluRefSecimi("");
                      } else {
                        setTopluDisRefModu(false);
                        setTopluRefSecimi(val);
                      }
                    }}
                  />
                </div>

                {topluDisRefModu && (
                  <input
                    type="text"
                    placeholder="TEMSİLCİ ADI SOYADI"
                    autoCapitalize="characters"
                    value={topluRefSecimi}
                    onChange={(e) => setTopluRefSecimi(buyukYaz(e))}
                    className="h-8 border border-stone-300 rounded-xl px-2.5 bg-white text-xs font-semibold uppercase"
                  />
                )}

                <button
                  type="button"
                  disabled={!topluRefSecimi.trim() || seciliRefIds.length === 0}
                  onClick={secilenlereReferansUygula}
                  className="touch-manipulation ns-grad-btn disabled:opacity-45 font-bold px-3.5 py-1.5 rounded-xl text-[11px] shadow-2xs transition"
                >
                  Seçilenlere Uygula ({seciliRefIds.length})
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {taslakListe.map((kisi, index) => {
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
                Boolean((kisi.ozelTutarUsd || "").trim()) ||
                Boolean(kisi.referansHoca) ||
                Boolean(kisi.telefon);

              const refSecili = topluRefModu && seciliRefIds.includes(kisi.geciciId);
              const eslesenBuTurdeKart =
                kisi.eslesenUmreciId !== "" &&
                mevcutTurYolculari.some((u) => u.id === Number(kisi.eslesenUmreciId));
              const islemDisi =
                (islemModu === "sadece-yeni" && eslesenBuTurdeKart) ||
                (islemModu === "sadece-guncelle" && !eslesenBuTurdeKart);

              return (
                <div
                  key={kisi.geciciId}
                  onKeyDown={enterIleSonrakiKutu}
                  className={`relative flex flex-col lg:flex-row gap-3.5 p-3.5 sm:p-4 rounded-2xl border items-stretch overflow-visible transition-all ${
                    refSecili
                      ? "bg-white border-[#141416] ring-1 ring-[#141416]/15 shadow-md"
                      : "bg-white border-stone-200/90 shadow-xs hover:border-stone-300 hover:shadow-sm"
                  } ${islemDisi ? "opacity-55" : ""} ${kisi.ozelAcik ? "z-50" : "z-0"}`}
                >
                  {islemDisi && (
                    <span className="pointer-events-none absolute -top-2.5 left-4 z-30 px-2 py-0.5 rounded-md bg-stone-700 text-white text-[10px] font-bold shadow-2xs">
                      Seçili modda atlanacak
                    </span>
                  )}
                  {topluRefModu && (
                    <button
                      type="button"
                      disabled={kisi.hocaMi}
                      onClick={() => topluRefSecimDegistir(kisi.geciciId)}
                      title={
                        kisi.hocaMi
                          ? "Kafile hocasına referans atanmaz"
                          : refSecili
                          ? "Seçimi kaldır"
                          : "Referans atamak için seç"
                      }
                      className={`touch-manipulation flex lg:flex-col items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        refSecili
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                          : "bg-white hover:bg-stone-100 text-stone-500 border-stone-200"
                      }`}
                    >
                      {refSecili ? (
                        <CheckSquare className="w-4 h-4 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      <span>{kisi.hocaMi ? "Hoca" : refSecili ? "Seçili" : "Seç"}</span>
                    </button>
                  )}

                  {/* SAĞ ÜSTTE SABİT AÇ/KAPA EK SEÇENEKLER TUŞU */}
                  <button
                    type="button"
                    onClick={() =>
                      taslakGuncelle(kisi.geciciId, "ozelAcik", !kisi.ozelAcik)
                    }
                    title={kisi.ozelAcik ? "Ek Seçenekleri Kapat" : "Ek Seçenekleri Aç"}
                    className={`touch-manipulation absolute top-1.5 right-2.5 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold tracking-tight border shadow-2xs transition cursor-pointer ${
                      kisi.ozelAcik
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                        : "bg-white/95 hover:bg-stone-100 text-stone-700 border-stone-200 hover:border-stone-300"
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3 shrink-0" />
                    <span>{ozelTanimVar ? "Ek Seçenekler •" : "Ek Seçenekler"}</span>
                  </button>

                  {/* KARTIN SAĞ TARAFINA OTURAN KARE EK SEÇENEKLER PANELİ */}
                  {kisi.ozelAcik && (
                    <div className="absolute top-0 bottom-0 right-0 z-30 w-[54%] max-w-[235px] sm:w-72 sm:max-w-none rounded-2xl bg-white border border-stone-300 shadow-xl px-2.5 sm:px-3 pb-2.5 sm:pb-3 pt-8 flex flex-col justify-center animate-ns-pop">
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
                                autoCapitalize="characters"
                                value={kisi.referansHoca}
                                onChange={(e) =>
                                  taslakGuncelle(
                                    kisi.geciciId,
                                    "referansHoca",
                                    buyukYaz(e)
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
                              min={0}
                              placeholder="Tutar $"
                              title="Anlaşılan Toplam Tutar ($)"
                              value={kisi.ozelTutarUsd || ""}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "ozelTutarUsd",
                                  e.target.value
                                )
                              }
                              className="w-16 h-5.5 border border-stone-300 rounded-md px-1 bg-white text-[10px] font-bold text-center shrink-0"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SOL SÜTUN */}
                  <div className="relative z-20 flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-2.5 shrink-0 w-full lg:w-44 lg:border-r lg:border-stone-200/80 lg:pr-4">
                    <div className="relative w-32 sm:w-36 lg:w-full aspect-[1.48/1] shrink-0 lg:order-2">
                      <button
                        type="button"
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setBuyukGorselId(kisi.geciciId);
                        }}
                        title="Pasaportu tam ekran büyüt"
                        className="touch-manipulation relative group block w-full h-full rounded-xl overflow-hidden border border-stone-300 hover:border-[var(--ns-accent,#DFB468)] shadow-2xs bg-stone-200 cursor-zoom-in"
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

                      <button
                        type="button"
                        disabled={tekrarTarananId === kisi.geciciId}
                        onClick={(e) => {
                          e.stopPropagation();
                          tekKartDondurVeTara(kisi.geciciId, kisi.gorselUrl);
                        }}
                        title="90° döndür ve yeniden tara"
                        className="touch-manipulation absolute top-1 left-1 bg-black/75 hover:bg-black text-white p-1 rounded-lg transition disabled:opacity-50"
                      >
                        {tekrarTarananId === kisi.geciciId ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RotateCw className="w-3 h-3" />
                        )}
                      </button>

                      <span className="pointer-events-none absolute top-1 right-1 bg-black/70 text-white px-1.5 py-0.5 rounded-md text-[9.5px] font-bold font-mono">
                        #{index + 1}
                      </span>
                    </div>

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

                  {/* ANA ALAN: 3 SATIR */}
                  <div className="flex-1 min-w-0 space-y-2 sm:space-y-2.5 flex flex-col justify-center">
                    {/* SATIR 1: AD SOYAD + PASAPORT NO + TC NO */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Ad Soyad
                        </label>
                        <input
                          type="text"
                          placeholder="AHMET YILMAZ"
                          autoCapitalize="characters"
                          value={kisi.adSoyad}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "adSoyad", buyukYaz(e))
                          }
                          className={`w-full h-8 border rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold uppercase disabled:opacity-60 transition ${
                            !kisi.adSoyad.trim()
                              ? "border-red-400 bg-red-50/50"
                              : "border-stone-300 bg-white"
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          <span className="truncate">Pasaport No</span>
                          {!kisi.pasaportNo.trim() ? null : kisi.pasaportManuelOnay ? (
                            <span className="text-emerald-700 flex items-center gap-0.5 font-bold shrink-0">
                              <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span className="hidden sm:inline">Onaylı</span>
                            </span>
                          ) : kisi.caprazDogrulandi ||
                            (kisi.pasaportDogrulandi && kisi.compositeDogrulandi) ? (
                            <span className="text-emerald-700 flex items-center gap-0.5 font-bold shrink-0">
                              <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span className="hidden sm:inline">Çift Onaylı</span>
                            </span>
                          ) : kisi.pasaportDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-bold shrink-0">
                              <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span className="hidden sm:inline">MRZ Onaylı</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                taslakGuncelle(kisi.geciciId, "pasaportManuelOnay", true)
                              }
                              title="Numara doğruysa tıklayıp onaylayın"
                              className="text-amber-700 hover:text-emerald-700 bg-amber-100/80 hover:bg-emerald-50 px-1 py-0.5 rounded flex items-center gap-0.5 font-bold transition cursor-pointer shrink-0"
                            >
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span className="hidden sm:inline">Kontrol Et</span>
                            </button>
                          )}
                        </label>
                        <input
                          type="text"
                          maxLength={9}
                          placeholder="U12345678"
                          autoCapitalize="characters"
                          value={kisi.pasaportNo}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "pasaportNo", buyukYaz(e, "en"))
                          }
                          className={`w-full h-8 border rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold uppercase transition ${
                            !kisi.pasaportNo.trim()
                              ? "border-red-400 bg-red-50/50"
                              : kisi.pasaportDogrulandi || kisi.pasaportManuelOnay
                              ? "border-emerald-400 bg-white"
                              : "border-amber-400 bg-white"
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <label className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          <span className="truncate">T.C. No</span>
                          {!kisi.tcNo.trim() ? null : kisi.tcDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-bold shrink-0">
                              <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span className="hidden sm:inline">Geçerli</span>
                            </span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-0.5 font-bold shrink-0">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span className="hidden sm:inline">Kontrol</span>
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
                          className={`w-full h-8 border rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold bg-white transition ${
                            !(kisi.tcNo || "").trim()
                              ? "!border-red-300"
                              : kisi.tcDogrulandi
                              ? "border-emerald-400"
                              : "border-amber-400"
                          }`}
                        />
                      </div>
                    </div>

                    {/* SATIR 2: DOĞUM, PAS. VERİLİŞ, PAS. BİTİŞ */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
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

                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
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

                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          <PasaportBitisEtiketi
                            bitis={kisi.pasaportGecerlilikTarihi}
                            tur={turlar.find((t) => t.id === aktifHedefTurId)}
                          />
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

                    {/* SATIR 3: YAŞ KATEGORİSİ, CİNSİYET + UYRUK, ODA TİPİ */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Yaş Kategorisi
                        </label>
                        <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                          {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => {
                            const secili = kisi.yolcuTipi === tip;
                            return (
                              <button
                                key={tip}
                                type="button"
                                onClick={() =>
                                  taslakGuncelle(
                                    kisi.geciciId,
                                    "yolcuTipi",
                                    kisi.yolcuTipi === tip ? "" : tip
                                  )
                                }
                                className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition truncate ${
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

                      <div className="grid grid-cols-3 gap-1 sm:gap-1.5 items-end min-w-0">
                        <div className="col-span-2 min-w-0">
                          <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Cinsiyet
                          </label>
                          <div
                            className={`grid grid-cols-2 gap-0.5 sm:gap-1 h-8 p-0.5 rounded-xl border items-center ${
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
                                className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition truncate ${
                                  kisi.cinsiyet === c.val
                                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                    : "text-stone-600 hover:bg-stone-100"
                                }`}
                              >
                                {c.etiket}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="col-span-1 min-w-0">
                          <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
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
                            className={`w-full h-8 border rounded-xl px-1 text-[10.5px] sm:text-[11px] font-mono uppercase text-center ${
                              !kisi.uyruk
                                ? "border-red-300 bg-red-50/40"
                                : "border-stone-300 bg-white"
                            }`}
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <label className="block text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Oda Tipi
                        </label>
                        <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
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
                                  taslakGuncelle(
                                    kisi.geciciId,
                                    "odaTipi",
                                    kisi.odaTipi === oda.val ? "" : oda.val
                                  )
                                }
                                className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition truncate ${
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
                    </div>

                    {testModuAcik && hamOcrGoster && kisi.hamTarama && (
                      <div className="p-2.5 rounded-xl bg-[#141416] text-stone-200 font-mono text-[10px] space-y-1.5 overflow-x-auto">
                        <div>
                          <span className="text-[var(--ns-accent,#DFB468)] font-bold">
                            MRZ HAM:{" "}
                          </span>
                          <pre className="whitespace-pre-wrap break-all text-stone-300 mt-0.5">
                            {kisi.hamTarama.hamMrz || "(Boş)"}
                          </pre>
                        </div>
                        <div className="border-t border-white/10 pt-1.5">
                          <span className="text-[var(--ns-accent,#DFB468)] font-bold">
                            GÖVDE (VIZ) HAM:{" "}
                          </span>
                          <pre className="whitespace-pre-wrap break-all text-stone-400 mt-0.5 max-h-24 overflow-y-auto">
                            {kisi.hamTarama.hamViz || "(Boş)"}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          {taraniyor && (
              <div className="relative overflow-hidden rounded-2xl border border-dashed border-[var(--ns-accent,#DFB468)]/70 bg-white/85 p-3.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-stone-700">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                    <span>
                      {taramaDurum?.kalanAdet
                        ? `${taramaDurum.kalanAdet} pasaport daha yapay zeka ile okunuyor...`
                        : "Pasaportlar yapay zeka ile okunuyor..."}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--ns-accent-soft,rgba(223,180,104,0.18))] text-[var(--ns-accent-text,#9E7538)] text-[10.5px] font-bold">
                    Canlı Akış
                  </span>
                </div>

                <div className="flex flex-col lg:flex-row gap-3.5 animate-pulse">
                  <div className="w-32 sm:w-36 lg:w-44 aspect-[1.48/1] rounded-xl bg-stone-200/80 shrink-0" />
                  <div className="flex-1 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="h-8 rounded-xl bg-stone-200/75" />
                      <div className="h-8 rounded-xl bg-stone-200/75" />
                      <div className="h-8 rounded-xl bg-stone-200/75" />
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="h-8 rounded-xl bg-stone-200/60" />
                      <div className="h-8 rounded-xl bg-stone-200/60" />
                      <div className="h-8 rounded-xl bg-stone-200/60" />
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="h-8 rounded-xl bg-stone-200/50" />
                      <div className="h-8 rounded-xl bg-stone-200/50" />
                      <div className="h-8 rounded-xl bg-stone-200/50" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {taslakListe.length > 0 && (() => {
            const guncelleSayisi = taslakListe.filter(
              (t) =>
                t.eslesenUmreciId !== "" &&
                mevcutTurYolculari.some((u) => u.id === Number(t.eslesenUmreciId))
            ).length;
            const yeniSayisi = taslakListe.filter(
              (t) =>
                !(
                  t.eslesenUmreciId !== "" &&
                  mevcutTurYolculari.some((u) => u.id === Number(t.eslesenUmreciId))
                ) && t.adSoyad.trim().length > 0
            ).length;
            const islenecekYeni = islemModu === "sadece-guncelle" ? 0 : yeniSayisi;
            const islenecekGuncelle = islemModu === "sadece-yeni" ? 0 : guncelleSayisi;
            const toplamIslenecek = islenecekYeni + islenecekGuncelle;
            const atlananSayi =
              islemModu === "sadece-guncelle"
                ? yeniSayisi
                : islemModu === "sadece-yeni"
                ? guncelleSayisi
                : 0;

            const butonMetni =
              toplamIslenecek === 0
                ? "Bu modda işlenecek pasaport yok"
                : islenecekYeni > 0 && islenecekGuncelle > 0
                ? `✓ ${islenecekYeni} Yeni Ekle • ${islenecekGuncelle} Kayıt Güncelle`
                : islenecekYeni > 0
                ? `✓ ${islenecekYeni} Yeni Yolcu Ekle${
                    atlananSayi > 0 ? ` (${atlananSayi} Mevcut Atlanacak)` : ""
                  }`
                : `✓ ${islenecekGuncelle} Kaydı Güncelle${
                    atlananSayi > 0 ? ` (${atlananSayi} Yeni Atlanacak)` : ""
                  }`;

            return (
              <div className="bg-white p-3 sm:px-4 rounded-2xl border border-stone-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200/80">
                  {(
                    [
                      { id: "hepsi", etiket: `Hepsi (${yeniSayisi + guncelleSayisi})` },
                      { id: "sadece-yeni", etiket: `Yeniler (${yeniSayisi})` },
                      { id: "sadece-guncelle", etiket: `Güncelle (${guncelleSayisi})` },
                    ] as const
                  ).map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => setIslemModu(mod.id)}
                      className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                        islemModu === mod.id
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                          : "text-stone-600 hover:bg-white/80"
                      }`}
                    >
                      {mod.etiket}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={toplamIslenecek === 0}
                  onClick={tumunuKafileyeKaydet}
                  className="touch-manipulation disabled:opacity-45 disabled:cursor-not-allowed bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] hover:opacity-95 text-[var(--ns-accent-fg,#111113)] font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-sm cursor-pointer"
                >
                  {butonMetni}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      <BildirimKutusu mesaj={kayitBildirimi} onKapat={() => setKayitBildirimi("")} />
    </div>
  );
}