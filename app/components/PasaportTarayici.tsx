"use client";

import React, { useState, useRef } from "react";
import {
  ScanLine,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Users,
  ZoomIn,
  RotateCw,
  X,
  Link2,
} from "lucide-react";
import Tesseract from "tesseract.js";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import TurSecici from "./TurSecici";

export interface TarananKisi {
  geciciId: number;
  gorselUrl: string;
  adSoyad: string;
  pasaportNo: string;
  mrzCheckDigit: string;
  tcNo: string;
  telefon: string;
  yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek";
  odaTipi: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  hocaMi: boolean;
  referansHoca: string;
  pasaportDogrulandi: boolean;
  tcDogrulandi: boolean;
  eslesenUmreciId: number | "";
}

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  varsayilanTurId?: number;
  onTopluKaydet: (
    yeniUmreciler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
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
  const [seciliTurId, setSeciliTurId] = useState<number>(
    varsayilanTurId ?? turlar[0]?.id ?? 1
  );
  const [taslakListe, setTaslakListe] = useState<TarananKisi[]>([]);
  const [buyukGorselUrl, setBuyukGorselUrl] = useState<string | null>(null);
  const dosyaInputRef = useRef<HTMLInputElement>(null);

  const aktifHedefTurId = Number(varsayilanTurId ?? seciliTurId);
  const mevcutTurYolculari = umreciler.filter((u) => u.turId === aktifHedefTurId);
  const aktifTurObj = turlar.find((t) => t.id === aktifHedefTurId);

  // Sistemde hoca olarak işaretlenmiş kişiler + bu tarama oturumunda hoca işaretlenenler
  const secilebilirHocalar = Array.from(
    new Set([
      ...umreciler.filter((u) => u.hocaMi).map((u) => u.adSoyad.trim()),
      ...taslakListe
        .filter((t) => t.hocaMi && t.adSoyad.trim())
        .map((t) => t.adSoyad.toUpperCase().trim()),
    ])
  );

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

  const pasaportCanliDogrula = (pasaportNo: string, checkDigit: string): boolean => {
    const temiz = pasaportNo.toUpperCase().trim();
    const formatGecerli = /^[USPD][0-9]{8}$/.test(temiz);
    if (!formatGecerli) return false;
    if (checkDigit && /^[0-9]$/.test(checkDigit)) {
      return icaoCheckDigitHesapla(temiz) === checkDigit;
    }
    return true;
  };

  const tcKimlikDogrula = (tc: string): boolean => {
    if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
    const h = tc.split("").map(Number);
    const tekler = h[0] + h[2] + h[4] + h[6] + h[8];
    const ciftler = h[1] + h[3] + h[5] + h[7];
    const h10 = (tekler * 7 - ciftler) % 10;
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

  const bolgeHazirlaCanvas = (
    kaynakCanvas: HTMLCanvasElement,
    yOranBaslangic: number,
    yOranBitis: number,
    esikDegeri: number
  ): string => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const kesimY = Math.floor(kaynakCanvas.height * yOranBaslangic);
    const kesimYukseklik = Math.floor(
      kaynakCanvas.height * (yOranBitis - yOranBaslangic)
    );

    const olcek = 2.5;
    canvas.width = kaynakCanvas.width * olcek;
    canvas.height = kesimYukseklik * olcek;

    if (ctx) {
      ctx.drawImage(
        kaynakCanvas,
        0,
        kesimY,
        kaynakCanvas.width,
        kesimYukseklik,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gri = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const net = gri < esikDegeri ? 0 : 255;
        data[i] = net;
        data[i + 1] = net;
        data[i + 2] = net;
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
    const turIndex = satir1.indexOf("TUR");
    if (turIndex === -1) return "";

    let hamIsim = satir1.substring(turIndex + 3);
    hamIsim = hamIsim.replace(/[CKLS<]{3,}$/g, "");

    const ayiriciMatch = hamIsim.match(/(<{2,}|C<|<C|K<|<K|L<|<L|KK|CC|CK|KC)/);
    let soyadHam = "";
    let adlarHam = "";

    if (ayiriciMatch && ayiriciMatch.index !== undefined) {
      soyadHam = hamIsim.substring(0, ayiriciMatch.index);
      adlarHam = hamIsim.substring(ayiriciMatch.index + ayiriciMatch[0].length);
    } else {
      const parcalar = hamIsim.split("<").filter(Boolean);
      soyadHam = parcalar[0] || "";
      adlarHam = parcalar.slice(1).join(" ");
    }

    const temizSoyad = soyadHam
      .replace(/[CKLS<]{3,}$/g, "")
      .replace(/[^A-Z]/g, "")
      .trim();

    const temizAdBolumu = adlarHam
      .replace(/[CKLS<]{3,}/g, " ")
      .replace(/<+/g, " ")
      .replace(/[^A-Z\s]/g, " ")
      .trim();

    const adKelimeleri = temizAdBolumu
      .split(/\s+/)
      .filter((k) => k.length >= 2)
      .filter((k) => !/^[CKLS]{2,}$/.test(k))
      .map((kelime) => {
        if (
          kelime.length >= 5 &&
          ["C", "L"].includes(kelime[kelime.length - 1]) &&
          !/[AEIOU]/.test(kelime[kelime.length - 2]) &&
          kelime[kelime.length - 2] !== "L"
        ) {
          return kelime.slice(0, -1);
        }
        return kelime;
      })
      .filter((k) => k.length >= 2);

    if (adKelimeleri.length > 0 && temizSoyad) {
      return `${adKelimeleri.join(" ")} ${temizSoyad}`;
    }
    return temizSoyad || adKelimeleri.join(" ");
  };

  const metniCozumle = (mrzMetin: string, ustMetin: string, gidisTarihi?: string) => {
    const satirlar = mrzMetin
      .toUpperCase()
      .split("\n")
      .map((s) => s.replace(/\s+/g, "").trim())
      .filter((s) => s.length >= 20);

    let adSoyad = "";
    let pasaportNo = "";
    let mrzCheckDigit = "";
    let tcNo = "";
    let yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek" = "Yetişkin";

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
    const satir2 = satirlar.find((s) => s !== satir1 && s.includes("TUR"));
    if (satir2) {
      const turIndex = satir2.indexOf("TUR");

      if (turIndex >= 10) {
        const hamPasaport = satir2.substring(turIndex - 10, turIndex - 1);
        mrzCheckDigit = rakamDuzelt(satir2[turIndex - 1]);
        const seri = seriHarfiDuzelt(hamPasaport[0]);
        const no = rakamDuzelt(hamPasaport.substring(1, 9));
        mrzPasaport = `${seri}${no}`;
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

      if (satir2.length >= 19) {
        const dogumStr = satir2.substring(13, 19);
        yolcuTipi = yasaGoreYolcuTipiBelirle(dogumStr, gidisTarihi);
      }
    }

    if (mrzPasaport && mrzCheckDigit && icaoCheckDigitHesapla(mrzPasaport) === mrzCheckDigit) {
      pasaportNo = mrzPasaport;
    } else if (ustPasaport && mrzCheckDigit && icaoCheckDigitHesapla(ustPasaport) === mrzCheckDigit) {
      pasaportNo = ustPasaport;
    } else {
      pasaportNo = ustPasaport || mrzPasaport;
    }

    const pasaportDogrulandi = pasaportCanliDogrula(pasaportNo, mrzCheckDigit);
    const tcDogrulandi = tcKimlikDogrula(tcNo);

    return {
      adSoyad,
      pasaportNo,
      mrzCheckDigit,
      tcNo,
      yolcuTipi,
      pasaportDogrulandi,
      tcDogrulandi,
      basariliMi: Boolean(adSoyad || pasaportNo || tcNo),
    };
  };

  const tekAciTara = async (canvas: HTMLCanvasElement) => {
    const alt130 = bolgeHazirlaCanvas(canvas, 0.7, 1.0, 130);
    const ust145 = bolgeHazirlaCanvas(canvas, 0.05, 0.25, 145);

    const [mrz1, ust1] = await Promise.all([
      Tesseract.recognize(alt130, "eng", {
        tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
      } as Record<string, unknown>),
      Tesseract.recognize(ust145, "eng", {
        tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
      } as Record<string, unknown>),
    ]);

    const sonuc = metniCozumle(mrz1.data.text, ust1.data.text, aktifTurObj?.baslangicTarihi);

    if (!sonuc.pasaportDogrulandi || !sonuc.tcDogrulandi) {
      const altKoyu = bolgeHazirlaCanvas(canvas, 0.7, 1.0, 110);
      const altAcik = bolgeHazirlaCanvas(canvas, 0.7, 1.0, 155);

      const [mrzKoyu, mrzAcik] = await Promise.all([
        Tesseract.recognize(altKoyu, "eng", {
          tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
        } as Record<string, unknown>),
        Tesseract.recognize(altAcik, "eng", {
          tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
        } as Record<string, unknown>),
      ]);

      const aday1 = metniCozumle(mrzKoyu.data.text, ust1.data.text, aktifTurObj?.baslangicTarihi);
      const aday2 = metniCozumle(mrzAcik.data.text, ust1.data.text, aktifTurObj?.baslangicTarihi);

      for (const aday of [aday1, aday2]) {
        if (!sonuc.pasaportDogrulandi && aday.pasaportDogrulandi) {
          sonuc.pasaportNo = aday.pasaportNo;
          sonuc.mrzCheckDigit = aday.mrzCheckDigit;
          sonuc.pasaportDogrulandi = true;
        }
        if (!sonuc.tcDogrulandi && aday.tcDogrulandi) {
          sonuc.tcNo = aday.tcNo;
          sonuc.tcDogrulandi = true;
        }
        if (!sonuc.adSoyad && aday.adSoyad) {
          sonuc.adSoyad = aday.adSoyad;
        }
      }
    }

    return sonuc;
  };

  const cokluDosyaSecildi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosyalar = Array.from(e.target.files || []);
    if (dosyalar.length === 0) return;

    setTaraniyor(true);
    const yeniTarananlar: TarananKisi[] = [];

    for (let i = 0; i < dosyalar.length; i++) {
      const dosya = dosyalar[i];
      setIlerleme(`${i + 1} / ${dosyalar.length} pasaport taranıyor...`);

      try {
        const orijinalUrl = URL.createObjectURL(dosya);
        const img = await new Promise<HTMLImageElement>((resolve) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.src = orijinalUrl;
        });

        const dikeyMi = img.height > img.width;
        const denenecekAcilar = dikeyMi ? [90, 270, 0] : [0, 180, 90, 270];

        let enIyiSonuc: {
          adSoyad: string;
          pasaportNo: string;
          mrzCheckDigit: string;
          tcNo: string;
          yolcuTipi: "Yetişkin" | "Çocuk" | "Bebek";
          pasaportDogrulandi: boolean;
          tcDogrulandi: boolean;
          basariliMi: boolean;
        } = {
          adSoyad: "",
          pasaportNo: "",
          mrzCheckDigit: "",
          tcNo: "",
          yolcuTipi: "Yetişkin",
          pasaportDogrulandi: false,
          tcDogrulandi: false,
          basariliMi: false,
        };
        let enIyiGorselUrl = orijinalUrl;

        for (const aci of denenecekAcilar) {
          const dondurulmusCanvas = gorseliDondur(img, aci);
          const adaySonuc = await tekAciTara(dondurulmusCanvas);

          if (adaySonuc.basariliMi) {
            enIyiSonuc = adaySonuc;
            if (aci !== 0) {
              enIyiGorselUrl = dondurulmusCanvas.toDataURL("image/jpeg", 0.92);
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
          tcNo: enIyiSonuc.tcNo,
          telefon: "",
          yolcuTipi: enIyiSonuc.yolcuTipi,
          odaTipi: "2 Kişilik",
          hocaMi: false,
          referansHoca: "",
          pasaportDogrulandi: enIyiSonuc.pasaportDogrulandi,
          tcDogrulandi: enIyiSonuc.tcDogrulandi,
          eslesenUmreciId: olasiEslesme ? olasiEslesme.id : "",
        });
      } catch {
        // Atla
      }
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
          guncel.pasaportDogrulandi = pasaportCanliDogrula(
            String(deger).trim(),
            item.mrzCheckDigit
          );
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

  const tumunuKafileyeKaydet = () => {
    const hedefTur = turlar.find((t) => t.id === aktifHedefTurId) || turlar[0];
    if (!hedefTur || taslakListe.length === 0) return;

    const yeniEklenecekler: Umreci[] = [];
    const guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[] = [];

    taslakListe.forEach((t, index) => {
      if (t.eslesenUmreciId !== "") {
        guncellenecekler.push({
          id: Number(t.eslesenUmreciId),
          pasaportNo: t.pasaportNo.toUpperCase().trim(),
          tcNo: t.tcNo.trim(),
        });
      } else if (t.adSoyad.trim().length > 0) {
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

        yeniEklenecekler.push({
          id: Date.now() + index,
          adSoyad: t.adSoyad.toUpperCase().trim(),
          tcNo: t.tcNo.trim(),
          telefon: t.telefon.trim(),
          turId: hedefTur.id,
          odaTipi: t.odaTipi,
          yolcuTipi: t.yolcuTipi,
          hocaMi: t.hocaMi,
          referansHoca: t.hocaMi ? "" : t.referansHoca,
          pasaportNo: t.pasaportNo.toUpperCase().trim(),
          pasaportTeslim: t.pasaportNo.trim().length > 0,
          vizeDurumu: "Başvurulmadı",
          pnrKodu: "",
          toplamTutar: paketFiyati,
          odenenTutar: 0,
        });
      }
    });

    onTopluKaydet(yeniEklenecekler, guncellenecekler);
    setTaslakListe([]);
  };

  return (
    <div className="space-y-4">
      {buyukGorselUrl && (
        <div
          onClick={() => setBuyukGorselUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#141416] p-3 rounded-2xl border border-[#DFB468] shadow-2xl"
          >
            <button
              onClick={() => setBuyukGorselUrl(null)}
              className="absolute -top-3 -right-3 bg-[#DFB468] text-[#111113] p-2 rounded-full font-bold shadow-lg"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={buyukGorselUrl}
              alt="Büyük Pasaport Görseli"
              className="w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      <div className="bg-[#141416] text-stone-100 p-5 rounded-2xl border border-zinc-800 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3.5 min-w-[220px] flex-1">
          <div className="p-3 rounded-xl bg-[#1E1E22] text-[#DFB468] border border-zinc-700 shrink-0">
            <ScanLine className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-bold text-[#DFB468]">
              Toplu Pasaport Tarama & Akıllı Oda Tipi Atama
            </h4>
            <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">
              MRZ doğum tarihinden bebek/çocuk tespiti ve soyada göre otomatik oda tipi belirleme.
            </p>
          </div>
        </div>

        <label className="touch-manipulation cursor-pointer inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold px-5 py-3 rounded-xl text-xs transition shrink-0 shadow-sm">
          {taraniyor ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> {ilerleme}
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" /> Çoklu Pasaport Seç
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
        <div className="bg-white p-5 rounded-2xl border-2 border-[#DFB468] shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
            <h3 className="font-bold text-stone-800 flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-[#B88B4A]" /> Taranan Pasaportlar (
              {taslakListe.length} Kişi)
            </h3>

            {!varsayilanTurId && (
              <div className="flex items-center gap-2 min-w-[260px]">
                <span className="text-xs text-stone-500 font-medium shrink-0">Hedef Tur:</span>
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

          <div className="space-y-3">
            {taslakListe.map((kisi, index) => {
              const mevcutKaydaBagli = kisi.eslesenUmreciId !== "";
              return (
                <div
                  key={kisi.geciciId}
                  className="flex flex-col xl:flex-row gap-4 p-4 rounded-xl bg-stone-50 border border-stone-200 items-start xl:items-center"
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setBuyukGorselUrl(kisi.gorselUrl)}
                      title="Büyütmek için tıklayın"
                      className="relative group block w-40 h-28 rounded-lg overflow-hidden border border-stone-300 shadow-sm bg-stone-200 cursor-zoom-in"
                    >
                      <img
                        src={kisi.gorselUrl}
                        alt={`Pasaport ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-medium gap-1">
                        <ZoomIn className="w-4 h-4" /> Büyüt
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onizlemeDondur(kisi.geciciId, kisi.gorselUrl)}
                      title="Fotoğrafı 90° Döndür"
                      className="touch-manipulation p-2 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-stone-600 transition"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 w-full space-y-3">
                    <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-lg border border-stone-200">
                      <Link2 className="w-4 h-4 text-[#B88B4A] shrink-0" />
                      <span className="text-xs font-medium text-stone-600">Kayıt Şekli:</span>
                      <select
                        value={kisi.eslesenUmreciId}
                        onChange={(e) =>
                          taslakGuncelle(
                            kisi.geciciId,
                            "eslesenUmreciId",
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                        className={`flex-1 min-w-[200px] text-xs font-semibold rounded-md px-2.5 py-1 border ${
                          mevcutKaydaBagli
                            ? "bg-[#FBF6EC] border-[#DFB468] text-[#8C662E]"
                            : "bg-stone-50 border-stone-200 text-stone-800"
                        }`}
                      >
                        <option value="">+ Yeni Umreci Olarak Kaydet</option>
                        {mevcutTurYolculari.map((u) => (
                          <option key={u.id} value={u.id}>
                            Mevcut Kayda İşle → {u.adSoyad} ({u.odaTipi}
                            {u.pasaportNo ? ` • Mevcut Pasaport: ${u.pasaportNo}` : " • Pasaportsuz"})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-500 mb-1">
                          {mevcutKaydaBagli ? "Pasaporttaki İsim (Bilgi)" : "Ad Soyad *"}
                        </label>
                        <input
                          type="text"
                          disabled={mevcutKaydaBagli}
                          value={kisi.adSoyad}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "adSoyad", e.target.value)
                          }
                          className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-sm font-semibold bg-white uppercase disabled:bg-stone-100 disabled:text-stone-500"
                        />
                      </div>

                      <div>
                        <label className="flex items-center justify-between text-[11px] font-medium text-stone-500 mb-1">
                          <span>Pasaport No</span>
                          {kisi.pasaportDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> ICAO Onaylı
                            </span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-0.5 font-semibold">
                              <AlertTriangle className="w-3 h-3" /> Kontrol Et
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          maxLength={9}
                          value={kisi.pasaportNo}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "pasaportNo", e.target.value)
                          }
                          className={`w-full border rounded-lg px-3 py-1.5 text-sm font-mono font-bold bg-white uppercase ${
                            kisi.pasaportDogrulandi
                              ? "border-emerald-400"
                              : "border-amber-400 bg-amber-50/30"
                          }`}
                        />
                      </div>

                      <div>
                        <label className="flex items-center justify-between text-[11px] font-medium text-stone-500 mb-1">
                          <span>TC Kimlik No</span>
                          {kisi.tcDogrulandi ? (
                            <span className="text-emerald-600 flex items-center gap-0.5 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Geçerli TC
                            </span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-0.5 font-semibold">
                              <AlertTriangle className="w-3 h-3" /> Kontrol Et
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          maxLength={11}
                          value={kisi.tcNo}
                          onChange={(e) =>
                            taslakGuncelle(kisi.geciciId, "tcNo", e.target.value)
                          }
                          className={`w-full border rounded-lg px-3 py-1.5 text-sm font-mono font-bold bg-white ${
                            kisi.tcDogrulandi
                              ? "border-emerald-400"
                              : "border-amber-400 bg-amber-50/30"
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      {!mevcutKaydaBagli && (
                        <>
                          <div>
                            <label className="block text-[11px] text-stone-500 mb-1">
                              Yaş Grubu (Otomatik)
                            </label>
                            <select
                              value={kisi.yolcuTipi}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "yolcuTipi",
                                  e.target.value as "Yetişkin" | "Çocuk" | "Bebek"
                                )
                              }
                              className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                                kisi.yolcuTipi === "Bebek"
                                  ? "bg-pink-50 text-pink-700 border-pink-200"
                                  : kisi.yolcuTipi === "Çocuk"
                                  ? "bg-sky-50 text-sky-700 border-sky-200"
                                  : "bg-white border-stone-300 text-stone-700"
                              }`}
                            >
                              <option value="Yetişkin">Yetişkin</option>
                              <option value="Çocuk">Çocuk (2-11 Yaş)</option>
                              <option value="Bebek">Bebek (0-2 Yaş)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] text-stone-500 mb-1">
                              Oda Tipi (Soyada Göre)
                            </label>
                            <select
                              value={kisi.odaTipi}
                              onChange={(e) =>
                                taslakGuncelle(
                                  kisi.geciciId,
                                  "odaTipi",
                                  e.target.value as "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
                                )
                              }
                              className="w-full border border-[#DFB468] rounded-lg px-2.5 py-1.5 text-xs bg-[#FBF6EC]/50 font-semibold text-stone-800"
                            >
                              <option value="2 Kişilik">2 Kişilik Oda</option>
                              <option value="3 Kişilik">3 Kişilik Oda</option>
                              <option value="4 Kişilik">4 Kişilik Oda</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] text-stone-500 mb-1">
                              Rol / Referans Hoca
                            </label>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-700 bg-white border border-stone-300 px-2 py-1.5 rounded-lg cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={kisi.hocaMi}
                                  onChange={(e) =>
                                    taslakGuncelle(kisi.geciciId, "hocaMi", e.target.checked)
                                  }
                                />
                                Hoca
                              </label>
                              {!kisi.hocaMi && secilebilirHocalar.length > 0 && (
                                <select
                                  value={kisi.referansHoca}
                                  onChange={(e) =>
                                    taslakGuncelle(
                                      kisi.geciciId,
                                      "referansHoca",
                                      e.target.value
                                    )
                                  }
                                  className="flex-1 min-w-0 border border-stone-300 rounded-lg px-2 py-1.5 text-xs bg-white font-medium"
                                >
                                  <option value="">Referans Yok</option>
                                  {secilebilirHocalar.map((h) => (
                                    <option key={h} value={h}>
                                      {h}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      <div className={`flex justify-end ${mevcutKaydaBagli ? "sm:col-span-3" : "sm:col-span-3"}`}>
                        <button
                          type="button"
                          onClick={() => taslakSil(kisi.geciciId)}
                          className="touch-manipulation inline-flex items-center gap-1 text-xs text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Listeden Çıkar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={tumunuKafileyeKaydet}
              className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[#DFB468] font-bold px-6 py-3 rounded-xl text-sm transition shadow-sm"
            >
              ✓ {taslakListe.length} Pasaport İşlemini Onayla ve Kaydet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}