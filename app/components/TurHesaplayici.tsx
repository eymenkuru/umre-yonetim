"use client";

import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  Plus,
  Trash2,
  RotateCcw,
  Users,
  Calendar,
  Calculator,
  Edit3,
  ChevronRight,
  Plane,
  Building2,
  Baby,
  ChevronDown,
  ChevronUp,
  Receipt,
  Lock,
  Unlock,
  CheckCircle2,
  FileSpreadsheet,
  Upload,
  X,
  Check,
} from "lucide-react";
import OzelSecici from "./OzelSecici";

export interface SabitGiderKalemi {
  id: string;
  ad: string;
  tutarUsd: number;
  orijinalTutar?: number;
  doviz?: "USD" | "SAR" | "TL";
  hesapTipi?: "kisi-basi" | "kafile-toplam";
}

export interface TurPaketi {
  id: number;
  ad: string;
  baslangicTarihi: string;
  donusTarihi?: string;
  mekkeOtel: string;
  medineOtel: string;
  mekkeGece: number;
  medineGece: number;
  kontenjan: number;
  ucakBiletiUsd: number;
  mekkeOdaGecelikSar: number;
  medineOdaGecelikSar: number;
  fiyat2Li: number;
  fiyat3Lu: number;
  fiyat4Lu: number;
  fiyatCocuk?: number;
  fiyatBebek?: number;
  hocaPrimUsd?: number;
  kilitliEkstraGiderler?: SabitGiderKalemi[];
}

export interface TaksitKalemi {
  id: number;
  vadeTarihi: string;
  tutar: number;
  odendi: boolean;
}

export interface Umreci {
  id: number;
  adSoyad: string;
  tcNo: string;
  telefon: string;
  turId: number;
  odaTipi: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  yolcuTipi?: "Yetişkin" | "Çocuk" | "Bebek";
  hocaMi?: boolean;
  hocaOzelPrimUsd?: number;
  referansKisiMi?: boolean;
  ucretsizMi?: boolean;
  indirimUsd?: number;
  referansHoca?: string;
  referansOzelPrimUsd?: number;
  taksitPlani?: TaksitKalemi[];
  pasaportNo: string;
  pasaportTeslim: boolean;
  vizeDurumu: "Başvurulmadı" | "Bekliyor" | "Onaylandı";
  pnrKodu: string;
  toplamTutar: number;
  odenenTutar: number;
}

interface Props {
  aktifSekme?: string;
  disAltSekme?: "aktif" | "gecmis" | "yeni" | "arsiv";
  onAltSekmeDegistir?: (sekme: "aktif" | "gecmis" | "yeni" | "arsiv") => void;
  usdKur: number;
  sarKur: number;
  turlar: TurPaketi[];
  silinenTurlar: TurPaketi[];
  umreciler: Umreci[];
  onTurKaydet: (paket: TurPaketi, duzenlemeMi: boolean) => void;
  onTurSil: (turId: number) => void;
  onTurGeriYukle: (turId: number) => void;
  onTurKaliciSil: (turId: number) => void;
  onTurDetayAc: (turId: number) => void;
  onTopluUmreciEkle?: (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
}

interface ExcelEsleme {
  adSoyad: string;
  ad: string;
  soyad: string;
  tcNo: string;
  pasaportNo: string;
  telefon: string;
  odaTipi: string;
  pnrKodu: string;
  referansHoca: string;
  odenenTutar: string;
}

export const turGecmisMi = (tur: TurPaketi): boolean => {
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);

  let bitisZamani = 0;
  if (tur.donusTarihi) {
    const d = new Date(tur.donusTarihi);
    d.setHours(0, 0, 0, 0);
    bitisZamani = d.getTime();
  } else if (tur.baslangicTarihi) {
    const bas = new Date(tur.baslangicTarihi);
    bas.setHours(0, 0, 0, 0);
    const toplamGun = (Number(tur.mekkeGece) || 0) + (Number(tur.medineGece) || 0);
    bas.setDate(bas.getDate() + toplamGun);
    bitisZamani = bas.getTime();
  }

  return bitisZamani > 0 && bitisZamani < bugun.getTime();
};

const normMetin = (metin: string): string =>
  (metin || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]/g, "");

const HAZIR_GIDER_SECENEKLERI: {
  ad: string;
  varsayilanTutar: number;
  doviz: "USD" | "SAR" | "TL";
  hesapTipi: "kisi-basi" | "kafile-toplam";
}[] = [
  { ad: "Vize & Sigorta", varsayilanTutar: 120, doviz: "USD", hesapTipi: "kisi-basi" },
  { ad: "Otobüs (Sakarya - İstanbul)", varsayilanTutar: 40000, doviz: "TL", hesapTipi: "kafile-toplam" },
  { ad: "Çanta / Bagaj Seti", varsayilanTutar: 20, doviz: "USD", hesapTipi: "kisi-basi" },
  { ad: "Zemzem Suyu (5 Lt)", varsayilanTutar: 12.5, doviz: "SAR", hesapTipi: "kisi-basi" },
  { ad: "Suudi Arabistan İçi Ulaşım (Mekke-Medine & Harem)", varsayilanTutar: 3500, doviz: "SAR", hesapTipi: "kafile-toplam" },
];

const VARSAYILAN_SABIT_GIDERLER: SabitGiderKalemi[] = [
  { id: "sg-vize", ad: "Vize & Sigorta", tutarUsd: 120, orijinalTutar: 120, doviz: "USD", hesapTipi: "kisi-basi" },
  { id: "sg-otobus", ad: "Otobüs (Sakarya - İstanbul)", tutarUsd: 25.4, orijinalTutar: 40000, doviz: "TL", hesapTipi: "kafile-toplam" },
  { id: "sg-canta", ad: "Çanta / Bagaj Seti", tutarUsd: 20, orijinalTutar: 20, doviz: "USD", hesapTipi: "kisi-basi" },
  { id: "sg-zemzem", ad: "Zemzem Suyu (5 Lt)", tutarUsd: 3.33, orijinalTutar: 12.5, doviz: "SAR", hesapTipi: "kisi-basi" },
  { id: "sg-arabistan-ulasim", ad: "Suudi Arabistan İçi Ulaşım (Mekke-Medine & Harem)", tutarUsd: 20.74, orijinalTutar: 3500, doviz: "SAR", hesapTipi: "kafile-toplam" },
];

const SABIT_GIDER_STORAGE_KEY = "nurusiyah_sabit_ekstra_giderler_v3";
const SABIT_GIDER_KILIT_KEY = "nurusiyah_sabit_gider_kilitli_v3";

export default function TurHesaplayici({
  disAltSekme,
  onAltSekmeDegistir,
  usdKur,
  sarKur,
  turlar,
  silinenTurlar,
  umreciler,
  onTurKaydet,
  onTurGeriYukle,
  onTurKaliciSil,
  onTurDetayAc,
  onTopluUmreciEkle,
}: Props) {
  const [altSekme, setAltSekmeState] = useState<
    "aktif" | "gecmis" | "yeni" | "arsiv"
  >(disAltSekme ?? "aktif");

  const setAltSekme = (yeni: "aktif" | "gecmis" | "yeni" | "arsiv") => {
    setAltSekmeState(yeni);
    if (onAltSekmeDegistir) onAltSekmeDegistir(yeni);
  };

  useEffect(() => {
    if (disAltSekme && disAltSekme !== altSekme) {
      setAltSekmeState(disAltSekme);
    }
  }, [disAltSekme]);

  const aktifTurlarListesi = [...turlar]
    .filter((t) => !turGecmisMi(t))
    .sort((a, b) => {
      const tarihA = a.baslangicTarihi
        ? new Date(a.baslangicTarihi).getTime()
        : Number.MAX_SAFE_INTEGER;
      const tarihB = b.baslangicTarihi
        ? new Date(b.baslangicTarihi).getTime()
        : Number.MAX_SAFE_INTEGER;
      return tarihA - tarihB;
    });

  const gecmisTurlarListesi = [...turlar]
    .filter((t) => turGecmisMi(t))
    .sort((a, b) => {
      const tarihA = a.baslangicTarihi ? new Date(a.baslangicTarihi).getTime() : 0;
      const tarihB = b.baslangicTarihi ? new Date(b.baslangicTarihi).getTime() : 0;
      return tarihB - tarihA;
    });

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [ekFiyatlarAcik, setEkFiyatlarAcik] = useState<boolean>(false);

  // Akıllı Excel Aktarım State'leri
  const [excelPaneliAcik, setExcelPaneliAcik] = useState<boolean>(false);
  const [excelDosyaAdi, setExcelDosyaAdi] = useState<string>("");
  const [excelHedefTurId, setExcelHedefTurId] = useState<string>("yeni");
  const [excelSutunlar, setExcelSutunlar] = useState<string[]>([]);
  const [excelSatirlar, setExcelSatirlar] = useState<Record<string, string>[]>([]);
  const [excelEsleme, setExcelEsleme] = useState<ExcelEsleme>({
    adSoyad: "",
    ad: "",
    soyad: "",
    tcNo: "",
    pasaportNo: "",
    telefon: "",
    odaTipi: "",
    pnrKodu: "",
    referansHoca: "",
    odenenTutar: "",
  });
  const [bekleyenExcelYolculari, setBekleyenExcelYolculari] = useState<
    Omit<Umreci, "id" | "turId" | "toplamTutar">[]
  >([]);
  const [excelDurumMesaji, setExcelDurumMesaji] = useState<string>("");

  const [ad, setAd] = useState("");
  const [baslangicTarihi, setBaslangicTarihi] = useState("2026-11-25");
  const [donusTarihi, setDonusTarihi] = useState("2026-12-09");
  const [mekkeOtel, setMekkeOtel] = useState("");
  const [medineOtel, setMedineOtel] = useState("");
  const [mekkeGece, setMekkeGece] = useState(12);
  const [medineGece, setMedineGece] = useState(2);
  const [kontenjan, setKontenjan] = useState(45);

  const [ucakBiletiUsd, setUcakBiletiUsd] = useState(600);
  const [mekkeOdaGecelikSar, setMekkeOdaGecelikSar] = useState(100);
  const [medineOdaGecelikSar, setMedineOdaGecelikSar] = useState(400);

  const [fiyat2Li, setFiyat2Li] = useState(1450);
  const [fiyat3Lu, setFiyat3Lu] = useState(1350);
  const [fiyat4Lu, setFiyat4Lu] = useState(1300);

  const [fiyatCocuk, setFiyatCocuk] = useState<number>(950);
  const [fiyatBebek, setFiyatBebek] = useState<number>(550);
  const [ornekHocaPrimi, setOrnekHocaPrimi] = useState<number>(50);

  const [ekstraGiderler, setEkstraGiderler] = useState<SabitGiderKalemi[]>(VARSAYILAN_SABIT_GIDERLER);
  const [sablonKilitli, setSablonKilitli] = useState<boolean>(false);
  const [yeniGiderAd, setYeniGiderAd] = useState<string>("");
  const [yeniGiderTutar, setYeniGiderTutar] = useState<string>("");
  const [yeniGiderDoviz, setYeniGiderDoviz] = useState<"USD" | "SAR" | "TL">("USD");
  const [yeniGiderTip, setYeniGiderTip] = useState<"kisi-basi" | "kafile-toplam">("kisi-basi");
  const [sablonKayitMesaji, setSablonKayitMesaji] = useState<string>("");

  const sabitSablonuYukle = (): SabitGiderKalemi[] => {
    if (typeof window === "undefined") return VARSAYILAN_SABIT_GIDERLER;
    try {
      const kayitli = localStorage.getItem(SABIT_GIDER_STORAGE_KEY);
      if (kayitli) {
        const parsed = JSON.parse(kayitli);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return VARSAYILAN_SABIT_GIDERLER;
  };

  useEffect(() => {
    setEkstraGiderler(sabitSablonuYukle());
    if (typeof window !== "undefined") {
      setSablonKilitli(localStorage.getItem(SABIT_GIDER_KILIT_KEY) === "true");
    }
  }, []);

  const sarToUsdOrani = usdKur > 0 ? sarKur / usdKur : 0.2666;
  const aktifKontenjan = Math.max(1, Number(kontenjan) || 45);

  const kalemKisiBasiUsdHesapla = (kalem: SabitGiderKalemi): number => {
    const tutar = Number(kalem.orijinalTutar ?? kalem.tutarUsd) || 0;
    const doviz = kalem.doviz || "USD";
    const tip = kalem.hesapTipi || "kisi-basi";

    let usdTutar = tutar;
    if (doviz === "SAR") usdTutar = tutar * sarToUsdOrani;
    else if (doviz === "TL") usdTutar = usdKur > 0 ? tutar / usdKur : 0;

    if (tip === "kafile-toplam") return usdTutar / aktifKontenjan;
    return usdTutar;
  };

  const kisiBasiEkstraGiderUsd = ekstraGiderler.reduce((acc, k) => acc + kalemKisiBasiUsdHesapla(k), 0);
  const toplamOdaSar = mekkeGece * mekkeOdaGecelikSar + medineGece * medineOdaGecelikSar;
  const toplamOdaUsd = toplamOdaSar * sarToUsdOrani;

  const maliyet2Li = Math.round(ucakBiletiUsd + toplamOdaUsd / 2 + kisiBasiEkstraGiderUsd);
  const maliyet3Lu = Math.round(ucakBiletiUsd + toplamOdaUsd / 3 + kisiBasiEkstraGiderUsd);
  const maliyet4Lu = Math.round(ucakBiletiUsd + toplamOdaUsd / 4 + kisiBasiEkstraGiderUsd);

  const takvimGeceFarki = (() => {
    if (!baslangicTarihi || !donusTarihi) return null;
    const [y1, m1, d1] = baslangicTarihi.split("-").map(Number);
    const [y2, m2, d2] = donusTarihi.split("-").map(Number);
    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return null;
    const utc1 = Date.UTC(y1, m1 - 1, d1);
    const utc2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
  })();

  const toplamGirilenGece = (Number(mekkeGece) || 0) + (Number(medineGece) || 0);

  const tarihGeceHatasi = (() => {
    if (takvimGeceFarki === null) return "";
    if (takvimGeceFarki < 0) {
      return "Dönüş tarihi, gidiş tarihinden önce olamaz.";
    }
    if (toplamGirilenGece !== takvimGeceFarki) {
      return `Tarih aralığı ${takvimGeceFarki} gece, ancak Mekke + Medine toplamı ${toplamGirilenGece} gece görünüyor. Lütfen tarihleri veya gece sayılarını eşitleyin.`;
    }
    return "";
  })();

  // --- AKILLI EXCEL OKUMA VE SÜTUN EŞLEŞTİRME ---
  const sutunBul = (basliklar: string[], anahtarlar: string[]): string => {
    for (const anahtar of anahtarlar) {
      const eslesen = basliklar.find((b) => normMetin(b) === anahtar);
      if (eslesen) return eslesen;
    }
    for (const anahtar of anahtarlar) {
      const eslesen = basliklar.find((b) => normMetin(b).includes(anahtar));
      if (eslesen) return eslesen;
    }
    return "";
  };

  const odaTipiCozumle = (ham: string): "2 Kişilik" | "3 Kişilik" | "4 Kişilik" => {
    const n = normMetin(ham);
    if (n.includes("2") || n.includes("iki") || n.includes("dbl") || n.includes("double")) {
      return "2 Kişilik";
    }
    if (n.includes("3") || n.includes("uc") || n.includes("trp") || n.includes("triple")) {
      return "3 Kişilik";
    }
    if (n.includes("4") || n.includes("dort") || n.includes("quad")) {
      return "4 Kişilik";
    }
    return "2 Kişilik";
  };

  const handleExcelDosyaSec = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;

    try {
      const buffer = await dosya.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const ilkSayfaAdi = workbook.SheetNames[0];
      const sayfa = workbook.Sheets[ilkSayfaAdi];
      const hamMatris = XLSX.utils.sheet_to_json<unknown[]>(sayfa, {
        header: 1,
        defval: "",
      });

      // Başlık satırını otomatik tespit et (en az 2 dolu hücresi olan ilk anlamlı satır)
      let baslikIndeks = 0;
      for (let i = 0; i < Math.min(10, hamMatris.length); i++) {
        const satir = hamMatris[i] || [];
        const doluSayisi = satir.filter((h) => String(h ?? "").trim() !== "").length;
        if (doluSayisi >= 2) {
          baslikIndeks = i;
          break;
        }
      }

      const hamBasliklar = (hamMatris[baslikIndeks] || []).map((h, idx) => {
        const metin = String(h ?? "").trim();
        return metin || `Sütun ${idx + 1}`;
      });

      const veriSatirlari: Record<string, string>[] = [];
      for (let r = baslikIndeks + 1; r < hamMatris.length; r++) {
        const hamSatir = hamMatris[r] || [];
        const obje: Record<string, string> = {};
        let bosMu = true;
        hamBasliklar.forEach((baslik, cIdx) => {
          const deger = String(hamSatir[cIdx] ?? "").trim();
          if (deger) bosMu = false;
          obje[baslik] = deger;
        });
        if (!bosMu) veriSatirlari.push(obje);
      }

      if (veriSatirlari.length === 0) {
        setExcelDurumMesaji("Excel dosyasında okunabilir veri satırı bulunamadı.");
        return;
      }

      const adSoyadSutun = sutunBul(hamBasliklar, [
        "adsoyad",
        "adisoyadi",
        "yolcu",
        "umreci",
        "passenger",
        "fullname",
        "isimsoyisim",
      ]);
      const adSutun = adSoyadSutun
        ? ""
        : sutunBul(hamBasliklar, ["ad", "adi", "isim", "name", "firstname", "givenname"]);
      const soyadSutun = adSoyadSutun
        ? ""
        : sutunBul(hamBasliklar, ["soyad", "soyadi", "soyisim", "surname", "lastname"]);

      const yeniEsleme: ExcelEsleme = {
        adSoyad: adSoyadSutun,
        ad: adSutun,
        soyad: soyadSutun,
        tcNo: sutunBul(hamBasliklar, ["tc", "tckimlik", "tckn", "kimlik", "idno", "nationalid"]),
        pasaportNo: sutunBul(hamBasliklar, ["pasaport", "passport", "passno", "belgeno"]),
        telefon: sutunBul(hamBasliklar, ["telefon", "tel", "gsm", "cep", "phone", "mobile"]),
        odaTipi: sutunBul(hamBasliklar, ["odatipi", "oda", "room", "konaklama"]),
        pnrKodu: sutunBul(hamBasliklar, ["pnr", "rezervasyon", "bilet", "ucus"]),
        referansHoca: sutunBul(hamBasliklar, ["referans", "hoca", "grup", "kafilebaskani"]),
        odenenTutar: sutunBul(hamBasliklar, ["odenen", "odeme", "tahsilat", "kapora", "paid"]),
      };

      // Eğer dosya tek satırlık veya tur bilgisi içeren bir tabloysa form alanlarını da besle
      const ilk = veriSatirlari[0];
      const turAdSutun = sutunBul(hamBasliklar, ["turadi", "kafileadi", "paketadi"]);
      if (turAdSutun && ilk[turAdSutun] && !ad.trim()) {
        setAd(ilk[turAdSutun].toLocaleUpperCase("tr-TR"));
      }
      const mekkeOtelSutun = sutunBul(hamBasliklar, ["mekkeotel"]);
      if (mekkeOtelSutun && ilk[mekkeOtelSutun]) setMekkeOtel(ilk[mekkeOtelSutun]);
      const medineOtelSutun = sutunBul(hamBasliklar, ["medineotel"]);
      if (medineOtelSutun && ilk[medineOtelSutun]) setMedineOtel(ilk[medineOtelSutun]);

      setExcelDosyaAdi(dosya.name);
      setExcelSutunlar(hamBasliklar);
      setExcelSatirlar(veriSatirlari);
      setExcelEsleme(yeniEsleme);
      setExcelPaneliAcik(true);
      setExcelDurumMesaji(
        `"${dosya.name}" okundu (${veriSatirlari.length} satır). Sütun eşleşmelerini kontrol edip aktarabilirsiniz.`
      );
    } catch {
      setExcelDurumMesaji(
        "Excel dosyası okunamadı. Lütfen geçerli bir .xlsx, .xls veya .csv dosyası seçin."
      );
    } finally {
      e.target.value = "";
    }
  };

  const excelYolculariniOlustur = () => {
    const sonuc: Omit<Umreci, "id" | "turId" | "toplamTutar">[] = [];
    excelSatirlar.forEach((satir) => {
      const tamAd = excelEsleme.adSoyad
        ? (satir[excelEsleme.adSoyad] || "").trim()
        : `${excelEsleme.ad ? satir[excelEsleme.ad] || "" : ""} ${
            excelEsleme.soyad ? satir[excelEsleme.soyad] || "" : ""
          }`.trim();

      if (!tamAd) return;

      const pasaport = (excelEsleme.pasaportNo ? satir[excelEsleme.pasaportNo] || "" : "")
        .trim()
        .toUpperCase();
      const tc = (excelEsleme.tcNo ? satir[excelEsleme.tcNo] || "" : "")
        .replace(/\D/g, "")
        .slice(0, 11);
      const tel = (excelEsleme.telefon ? satir[excelEsleme.telefon] || "" : "").trim();
      const oda = odaTipiCozumle(excelEsleme.odaTipi ? satir[excelEsleme.odaTipi] || "" : "");
      const pnr = (excelEsleme.pnrKodu ? satir[excelEsleme.pnrKodu] || "" : "")
        .trim()
        .toUpperCase();
      const ref = (excelEsleme.referansHoca ? satir[excelEsleme.referansHoca] || "" : "").trim();
      const odenenHam = excelEsleme.odenenTutar ? satir[excelEsleme.odenenTutar] || "" : "";
      const odenenSayi = Number(odenenHam.replace(",", ".").replace(/[^\d.]/g, "")) || 0;

      sonuc.push({
        adSoyad: tamAd.toLocaleUpperCase("tr-TR"),
        tcNo: tc,
        telefon: tel,
        odaTipi: oda,
        yolcuTipi: "Yetişkin",
        pasaportNo: pasaport,
        pasaportTeslim: pasaport.length > 0,
        vizeDurumu: "Başvurulmadı",
        pnrKodu: pnr,
        referansHoca: ref,
        odenenTutar: odenenSayi,
      });
    });
    return sonuc;
  };

  const handleExcelAktarimiOnayla = () => {
    const hazirYolcular = excelYolculariniOlustur();
    if (hazirYolcular.length === 0) {
      setExcelDurumMesaji(
        "Aktarılacak geçerli yolcu bulunamadı. Lütfen en azından Ad Soyad (veya Ad/Soyad) sütununu eşleştirin."
      );
      return;
    }

    if (excelHedefTurId !== "yeni") {
      const hedefTur = turlar.find((t) => t.id === Number(excelHedefTurId));
      if (!hedefTur) return;

      if (!onTopluUmreciEkle) {
        setExcelDurumMesaji(
          "Mevcut tura yolcu aktarmak için page.tsx üzerinden onTopluUmreciEkle bağlantısı gereklidir."
        );
        return;
      }

      const simdi = Date.now();
      const yeniler: Umreci[] = [];
      const guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[] = [];

      hazirYolcular.forEach((y, idx) => {
        const mevcut = umreciler.find(
          (u) =>
            u.turId === hedefTur.id &&
            ((y.tcNo && u.tcNo === y.tcNo) ||
              (y.pasaportNo && u.pasaportNo === y.pasaportNo) ||
              normMetin(u.adSoyad) === normMetin(y.adSoyad))
        );

        if (mevcut) {
          guncellenecekler.push({
            id: mevcut.id,
            pasaportNo: y.pasaportNo || mevcut.pasaportNo,
            tcNo: y.tcNo || mevcut.tcNo,
          });
        } else {
          const fiyat =
            y.odaTipi === "2 Kişilik"
              ? hedefTur.fiyat2Li
              : y.odaTipi === "3 Kişilik"
              ? hedefTur.fiyat3Lu
              : hedefTur.fiyat4Lu;
          yeniler.push({
            ...y,
            id: simdi + idx,
            turId: hedefTur.id,
            toplamTutar: fiyat,
            odenenTutar: Math.min(fiyat, y.odenenTutar),
          });
        }
      });

      onTopluUmreciEkle(yeniler, guncellenecekler);
      setExcelDurumMesaji(
        `"${hedefTur.ad}" turuna ${yeniler.length} yeni yolcu eklendi, ${guncellenecekler.length} mevcut kayıt güncellendi ✓`
      );
      setExcelSatirlar([]);
      setExcelSutunlar([]);
      setExcelDosyaAdi("");
    } else {
      // Yeni tur oluşturulurken otomatik eklenmek üzere kuyruğa al
      setBekleyenExcelYolculari(hazirYolcular);
      if (hazirYolcular.length > Number(kontenjan)) {
        setKontenjan(hazirYolcular.length);
      }
      setExcelDurumMesaji(
        `${hazirYolcular.length} yolcu hazırlandı! Aşağıdaki tur bilgilerini doldurup "Turu Yayınla ve Kaydet" dediğinizde hepsi otomatik eklenecek.`
      );
      setExcelSatirlar([]);
      setExcelSutunlar([]);
    }
  };

  const hazirSecenekEkle = (secenek: (typeof HAZIR_GIDER_SECENEKLERI)[number]) => {
    if (sablonKilitli) return;
    const mevcutVarMi = ekstraGiderler.some((k) => k.ad.toLowerCase() === secenek.ad.toLowerCase());
    if (mevcutVarMi) return;

    const yeniKalem: SabitGiderKalemi = {
      id: `sg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ad: secenek.ad,
      tutarUsd: 0,
      orijinalTutar: secenek.varsayilanTutar,
      doviz: secenek.doviz,
      hesapTipi: secenek.hesapTipi,
    };
    yeniKalem.tutarUsd = Number(kalemKisiBasiUsdHesapla(yeniKalem).toFixed(2));
    setEkstraGiderler((prev) => [...prev, yeniKalem]);
  };

  const ozelGiderEkle = () => {
    if (sablonKilitli) return;
    const miktar = Number(String(yeniGiderTutar).replace(",", "."));
    if (!yeniGiderAd.trim() || isNaN(miktar) || miktar <= 0) return;

    const yeniKalem: SabitGiderKalemi = {
      id: `sg-${Date.now()}`,
      ad: yeniGiderAd.trim(),
      tutarUsd: 0,
      orijinalTutar: miktar,
      doviz: yeniGiderDoviz,
      hesapTipi: yeniGiderTip,
    };
    yeniKalem.tutarUsd = Number(kalemKisiBasiUsdHesapla(yeniKalem).toFixed(2));

    setEkstraGiderler((prev) => [...prev, yeniKalem]);
    setYeniGiderAd("");
    setYeniGiderTutar("");
  };

  const giderKalemiGuncelle = (id: string, alan: "orijinalTutar" | "doviz" | "hesapTipi", deger: number | string) => {
    if (sablonKilitli) return;
    setEkstraGiderler((prev) =>
      prev.map((k) => {
        if (k.id !== id) return k;
        const guncel = { ...k, [alan]: deger };
        guncel.tutarUsd = Number(kalemKisiBasiUsdHesapla(guncel).toFixed(2));
        return guncel;
      })
    );
  };

  const giderKalemiSil = (id: string) => {
    if (sablonKilitli) return;
    setEkstraGiderler((prev) => prev.filter((k) => k.id !== id));
  };

  const sablonKilidiToggle = () => {
    if (typeof window === "undefined") return;
    const yeniKilit = !sablonKilitli;
    setSablonKilitli(yeniKilit);
    localStorage.setItem(SABIT_GIDER_KILIT_KEY, String(yeniKilit));

    if (yeniKilit) {
      const normalizeListe = ekstraGiderler.map((k) => ({
        ...k,
        tutarUsd: Number(kalemKisiBasiUsdHesapla(k).toFixed(2)),
      }));
      localStorage.setItem(SABIT_GIDER_STORAGE_KEY, JSON.stringify(normalizeListe));
      setSablonKayitMesaji("Şablon kilitlendi ve sabitlendi! Yeni turlara otomatik uygulanacak.");
    } else {
      setSablonKayitMesaji("Şablon kilidi açıldı. Kalemleri düzenleyebilir veya ekleyip çıkarabilirsiniz.");
    }
    setTimeout(() => setSablonKayitMesaji(""), 3500);
  };

  const formuSifirla = () => {
    setDuzenlenenId(null);
    setAd("");
    setBaslangicTarihi("2026-11-25");
    setDonusTarihi("2026-12-09");
    setMekkeOtel("");
    setMedineOtel("");
    setMekkeGece(12);
    setMedineGece(2);
    setKontenjan(45);
    setUcakBiletiUsd(600);
    setMekkeOdaGecelikSar(100);
    setMedineOdaGecelikSar(400);
    setFiyat2Li(1450);
    setFiyat3Lu(1350);
    setFiyat4Lu(1300);
    setFiyatCocuk(950);
    setFiyatBebek(550);
    setEkstraGiderler(sabitSablonuYukle());
    setEkFiyatlarAcik(false);
    setBekleyenExcelYolculari([]);
    setExcelSatirlar([]);
    setExcelSutunlar([]);
    setExcelDosyaAdi("");
    setExcelDurumMesaji("");
  };

  const duzenlemeBaslat = (tur: TurPaketi, e: React.MouseEvent) => {
    e.stopPropagation();
    setDuzenlenenId(tur.id);
    setAd(tur.ad);
    setBaslangicTarihi(tur.baslangicTarihi);
    setDonusTarihi(tur.donusTarihi || "");
    setMekkeOtel(tur.mekkeOtel || "");
    setMedineOtel(tur.medineOtel || "");
    setMekkeGece(tur.mekkeGece);
    setMedineGece(tur.medineGece);
    setKontenjan(tur.kontenjan);
    setUcakBiletiUsd(tur.ucakBiletiUsd);
    setMekkeOdaGecelikSar(tur.mekkeOdaGecelikSar);
    setMedineOdaGecelikSar(tur.medineOdaGecelikSar);
    setFiyat2Li(tur.fiyat2Li);
    setFiyat3Lu(tur.fiyat3Lu);
    setFiyat4Lu(tur.fiyat4Lu);
    setFiyatCocuk(tur.fiyatCocuk ?? Math.round(tur.fiyat4Lu * 0.75));
    setFiyatBebek(tur.fiyatBebek ?? Math.round(tur.fiyat4Lu * 0.45));
    setEkstraGiderler(
      tur.kilitliEkstraGiderler && tur.kilitliEkstraGiderler.length > 0
        ? tur.kilitliEkstraGiderler
        : sabitSablonuYukle()
    );
    setAltSekme("yeni");
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ad.trim() || tarihGeceHatasi) return;

    const hesaplanmisGiderler: SabitGiderKalemi[] = ekstraGiderler.map((k) => ({
      ...k,
      tutarUsd: Number(kalemKisiBasiUsdHesapla(k).toFixed(2)),
    }));

    const yeniTurId = duzenlenenId ?? Date.now();

    const paket: TurPaketi = {
      id: yeniTurId,
      ad: ad.trim(),
      baslangicTarihi,
      donusTarihi: donusTarihi || undefined,
      mekkeOtel: mekkeOtel.trim(),
      medineOtel: medineOtel.trim(),
      mekkeGece: Number(mekkeGece),
      medineGece: Number(medineGece),
      kontenjan: Number(kontenjan),
      ucakBiletiUsd: Number(ucakBiletiUsd),
      mekkeOdaGecelikSar: Number(mekkeOdaGecelikSar),
      medineOdaGecelikSar: Number(medineOdaGecelikSar),
      fiyat2Li: Number(fiyat2Li),
      fiyat3Lu: Number(fiyat3Lu),
      fiyat4Lu: Number(fiyat4Lu),
      fiyatCocuk: Number(fiyatCocuk),
      fiyatBebek: Number(fiyatBebek),
      kilitliEkstraGiderler: hesaplanmisGiderler,
    };

    onTurKaydet(paket, duzenlenenId !== null);

    if (bekleyenExcelYolculari.length > 0 && onTopluUmreciEkle) {
      const simdi = Date.now() + 10;
      const yeniUmreciler: Umreci[] = bekleyenExcelYolculari.map((y, idx) => {
        const fiyat =
          y.odaTipi === "2 Kişilik"
            ? paket.fiyat2Li
            : y.odaTipi === "3 Kişilik"
            ? paket.fiyat3Lu
            : paket.fiyat4Lu;
        return {
          ...y,
          id: simdi + idx,
          turId: yeniTurId,
          toplamTutar: fiyat,
          odenenTutar: Math.min(fiyat, y.odenenTutar),
        };
      });
      onTopluUmreciEkle(yeniUmreciler, []);
    }

    formuSifirla();
    setAltSekme("aktif");
  };

  // Üst sekme sayısı: 2 (Aktif + Yeni), 3 (Geçmiş veya Silinen varsa), 4 (İkisi de varsa)
  const gecmisVar = gecmisTurlarListesi.length > 0;
  const silinenVar = silinenTurlar.length > 0;
  const sekmeGridSinifi =
    gecmisVar && silinenVar
      ? "grid-cols-2 md:grid-cols-4"
      : gecmisVar || silinenVar
      ? "grid-cols-3"
      : "grid-cols-2";

  const excelSutunSecenekleri = [
    { value: "", label: "— Eşleştirme Yok —" },
    ...excelSutunlar.map((s) => ({ value: s, label: s })),
  ];

  const onizlemeYolculari = excelSatirlar.length > 0 ? excelYolculariniOlustur().slice(0, 3) : [];

  return (
    <div className="space-y-6 animate-ns-enter">
      {/* ÜST SEKME ÇUBUĞU: SİYAH → TEMA → SİYAH → TEMA DÜZENİ */}
      <div
        className={`bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid gap-1.5 ${sekmeGridSinifi}`}
      >
        <button
          type="button"
          onClick={() => setAltSekme("aktif")}
          className={`touch-manipulation flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "aktif"
              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Plane className="w-4 h-4 shrink-0" />
          <span className="truncate">Aktif ({aktifTurlarListesi.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (duzenlenenId) formuSifirla();
            setAltSekme("yeni");
          }}
          className={`touch-manipulation flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "yeni"
              ? "ns-grad-btn shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {duzenlenenId ? "Düzenle" : "+ Yeni Tur"}
          </span>
        </button>

        {gecmisVar && (
          <button
            type="button"
            onClick={() => setAltSekme("gecmis")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-xs md:text-sm font-bold transition ${
              altSekme === "gecmis"
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="truncate">Geçmiş ({gecmisTurlarListesi.length})</span>
          </button>
        )}

        {silinenVar && (
          <button
            type="button"
            onClick={() => setAltSekme("arsiv")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs md:text-sm font-bold transition ${
              altSekme === "arsiv"
                ? "ns-grad-btn shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span className="truncate">Silinen ({silinenTurlar.length})</span>
          </button>
        )}
      </div>

      {/* SEKME 1: AKTİF TURLAR */}
      {altSekme === "aktif" && (
        <div key="turlar-aktif" className="space-y-5 animate-ns-enter">

          {aktifTurlarListesi.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center space-y-2.5">
              <p className="text-sm text-stone-500">
                Aktif veya yaklaşan bir kafile bulunmuyor.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {aktifTurlarListesi.map((tur) => {
                const kayitliSayisi = umreciler.filter((u) => u.turId === tur.id).length;
                const dolulukOrani = Math.min(
                  100,
                  Math.round((kayitliSayisi / Math.max(1, tur.kontenjan)) * 100)
                );
                const bosKoltuk = Math.max(0, tur.kontenjan - kayitliSayisi);
                const toplamGece = (tur.mekkeGece || 0) + (tur.medineGece || 0);
                const bugun = new Date();
                bugun.setHours(0, 0, 0, 0);
                const kalanGun = Math.ceil(
                  (new Date(tur.baslangicTarihi).getTime() - bugun.getTime()) /
                    (1000 * 60 * 60 * 24)
                );

                return (
                  <div
                    key={tur.id}
                    onClick={() => onTurDetayAc(tur.id)}
                    className="ns-kart-tipografi bg-white rounded-2xl border border-stone-200/90 shadow-xs hover:border-[var(--ns-accent,#DFB468)] hover:shadow-md transition-all cursor-pointer group overflow-hidden flex flex-col justify-between"
                  >
                    {/* ÜST BÖLÜM: ÇİZGİSİZ TEMİZ BAŞLIK & DOLU TEMA GÜN SAYACI */}
                    <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-stone-100">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-stone-500">
                          <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                            {toplamGece} Gece
                          </span>
                          <span>•</span>
                          <span>
                            {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                          </span>
                        </div>

                        <h4 className="ns-kart-baslik text-stone-900 text-base md:text-lg font-bold uppercase break-words leading-snug">
                          {tur.ad.toLocaleUpperCase("tr-TR")}
                        </h4>
                      </div>

                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          style={{
                            backgroundColor: "var(--ns-accent, #DFB468)",
                            color: "var(--ns-accent-fg, #111113)",
                          }}
                          className="px-3 py-1.5 rounded-xl text-center min-w-[66px] shadow-2xs"
                        >
                          {kalanGun > 0 ? (
                            <>
                              <span className="block text-sm font-extrabold leading-none">
                                {kalanGun}
                              </span>
                              <span className="block text-[9px] font-bold uppercase tracking-wider opacity-85 mt-0.5">
                                Gün Kaldı
                              </span>
                            </>
                          ) : (
                            <span className="block text-[10px] font-extrabold uppercase tracking-wider py-0.5">
                              {kalanGun === 0 ? "Bugün" : "Aktif"}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => duzenlemeBaslat(tur, e)}
                          title="Turu Düzenle"
                          className="touch-manipulation p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* ORTA & ALT BÖLÜM: SEFER TARİHLERİ, OTELLER, DOLULUK & FİYATLAR */}
                    <div className="p-5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-2xl bg-stone-50/90 border border-stone-200/80 space-y-2.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 pb-1.5 border-b border-stone-200/70">
                            <Calendar className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                            <span>Sefer Tarihleri</span>
                          </span>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-stone-500 shrink-0">
                                Gidiş
                              </span>
                              <span className="font-bold text-stone-900 tabular-nums">
                                {tur.baslangicTarihi.split("-").reverse().join("/")}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-stone-500 shrink-0">
                                Dönüş
                              </span>
                              <span className="font-bold text-stone-900 tabular-nums">
                                {tur.donusTarihi
                                  ? tur.donusTarihi.split("-").reverse().join("/")
                                  : "Belirtilmedi"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-stone-50/90 border border-stone-200/80 space-y-2.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 pb-1.5 border-b border-stone-200/70">
                            <Building2 className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" />
                            <span>Konaklama Otelleri</span>
                          </span>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-stone-500 shrink-0">
                                Mekke
                              </span>
                              <span className="font-bold text-stone-900 truncate text-right">
                                {tur.mekkeOtel || "Belirtilmedi"}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-stone-500 shrink-0">
                                Medine
                              </span>
                              <span className="font-bold text-stone-900 truncate text-right">
                                {tur.medineOtel || "Belirtilmedi"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-stone-700 flex items-center gap-1 font-bold">
                            <Users className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" /> {kayitliSayisi} / {tur.kontenjan} Yolcu Kayıtlı
                          </span>
                          <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                            {bosKoltuk > 0 ? `${bosKoltuk} Boş Koltuk (%${dolulukOrani})` : "Kontenjan Dolu (%100)"}
                          </span>
                        </div>
                        <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden border border-stone-200/60">
                          <div
                            className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all duration-300"
                            style={{ width: `${dolulukOrani}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-100 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="ns-tur-kutu px-2 py-2 rounded-xl bg-stone-50 border border-stone-200/80 min-w-0">
                            <span className="text-[10px] font-medium text-stone-500 block truncate">
                              2 Kişilik
                            </span>
                            <span className="ns-kart-fiyat text-stone-900 text-xs sm:text-sm whitespace-nowrap">
                              {tur.fiyat2Li.toLocaleString("tr-TR")} $
                            </span>
                          </div>
                          <div className="ns-tur-kutu px-2 py-2 rounded-xl bg-stone-50 border border-stone-200/80 min-w-0">
                            <span className="text-[10px] font-medium text-stone-500 block truncate">
                              3 Kişilik
                            </span>
                            <span className="ns-kart-fiyat text-stone-900 text-xs sm:text-sm whitespace-nowrap">
                              {tur.fiyat3Lu.toLocaleString("tr-TR")} $
                            </span>
                          </div>
                          <div className="ns-tur-kutu px-2 py-2 rounded-xl bg-stone-50 border border-stone-200/80 min-w-0">
                            <span className="text-[10px] font-medium text-stone-500 block truncate">
                              4 Kişilik
                            </span>
                            <span className="ns-kart-fiyat text-stone-900 text-xs sm:text-sm whitespace-nowrap">
                              {tur.fiyat4Lu.toLocaleString("tr-TR")} $
                            </span>
                          </div>
                        </div>

                        <div className="w-full py-2.5 px-4 rounded-xl bg-[#141416] hover:bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent,#DFB468)] hover:text-[var(--ns-accent-fg,#111113)] text-xs font-bold transition-colors duration-200 flex items-center justify-center gap-1">
                          <span>Yolcular &amp; Odalar</span>
                          <ChevronRight className="w-4 h-4 transition-transform duration-200 hover:translate-x-0.5" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SEKME 2: GEÇMİŞ TURLAR */}
      {altSekme === "gecmis" && (
        <div key="turlar-gecmis" className="space-y-4 animate-ns-enter">

          {gecmisTurlarListesi.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center text-sm text-stone-500">
              Dönüş tarihi geçmiş bir tur kaydı bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
              {gecmisTurlarListesi.map((tur) => {
                const kayitliSayisi = umreciler.filter((u) => u.turId === tur.id).length;
                return (
                  <div
                    key={tur.id}
                    onClick={() => onTurDetayAc(tur.id)}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] cursor-pointer transition flex items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-bold uppercase">
                          Tamamlandı
                        </span>
                        <span className="text-[11px] text-stone-500 tabular-nums">
                          {tur.baslangicTarihi.split("-").reverse().join("/")}
                          {tur.donusTarihi
                            ? ` - ${tur.donusTarihi.split("-").reverse().join("/")}`
                            : ""}
                        </span>
                      </div>
                      <h4 className="font-bold text-stone-900 text-sm sm:text-base uppercase truncate">
                        {tur.ad.toLocaleUpperCase("tr-TR")}
                      </h4>
                      <p className="text-[11px] text-stone-500">
                        {kayitliSayisi} Yolcu • {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                      </p>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => duzenlemeBaslat(tur, e)}
                        title="Turu Düzenle"
                        className="touch-manipulation p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTurDetayAc(tur.id)}
                        className="touch-manipulation px-3 py-2 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
                      >
                        İncele →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SEKME 3: YENİ TUR & MALİYET HESAPLAYICI */}
      {altSekme === "yeni" && (
        <form
          key="turlar-yeni"
          onSubmit={kaydet}
          className="animate-ns-enter w-full space-y-4"
        >
          {/* SADE VE ŞIK ÜST BAŞLIK ŞERİDİ */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              <h3 className="font-bold text-stone-800 text-sm sm:text-base">
                {duzenlenenId ? "Tur Paketi Düzenle" : "Yeni Tur & Maliyet Hesaplayıcı"}
              </h3>
            </div>
            <div className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-stone-200/90 text-[11px] font-bold text-stone-600 shadow-2xs">
              <span>1$ = {usdKur.toFixed(2)}₺</span>
              <span className="text-stone-300">|</span>
              <span>1 SAR = {sarKur.toFixed(2)}₺</span>
            </div>
          </div>

{/* 1. VE 2. BÖLÜM: MASAÜSTÜNDE 3'ER SATIR EŞİT YÜKSEKLİK, MOBİLDE KOMPAKT */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-8 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 pb-2">
                1. Kafile &amp; Konaklama Bilgileri
              </h4>

              <div className="space-y-3 flex-1 flex flex-col justify-between">
                {/* Satır 1: Tur Adı */}
                <div>
                  <label className="block text-[11px] sm:text-xs font-bold text-stone-700 mb-1">
                    Tur / Kafile Adı *
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Ramazan 15 Günlük Özel Kafile"
                    value={ad}
                    onChange={(e) => setAd(e.target.value.toLocaleUpperCase("tr-TR"))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-sm font-semibold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    required
                  />
                </div>

                {/* Satır 2: Tarihler + Gece/Kontenjan */}
                <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3">
                  <div className="md:col-span-3">
                    <label className="block text-[11px] sm:text-xs font-bold text-stone-700 mb-1">
                      Gidiş Tarihi
                    </label>
                    <input
                      type="date"
                      value={baslangicTarihi}
                      onChange={(e) => setBaslangicTarihi(e.target.value)}
                      className="w-full h-10 border border-stone-300 rounded-xl px-2.5 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[11px] sm:text-xs font-bold text-stone-700 mb-1">
                      Dönüş Tarihi
                    </label>
                    <input
                      type="date"
                      value={donusTarihi}
                      onChange={(e) => setDonusTarihi(e.target.value)}
                      className="w-full h-10 border border-stone-300 rounded-xl px-2.5 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    />
                  </div>
                  <div className="col-span-2 md:col-span-6 grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-bold text-stone-500 mb-1 truncate">
                        Mekke (Gece)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={mekkeGece || ""}
                        onChange={(e) => setMekkeGece(e.target.value === "" ? 0 : Number(e.target.value))}
                        className="w-full h-10 border border-stone-300 rounded-xl px-2 text-xs sm:text-sm font-bold text-center bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-bold text-stone-500 mb-1 truncate">
                        Medine (Gece)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={medineGece || ""}
                        onChange={(e) => setMedineGece(e.target.value === "" ? 0 : Number(e.target.value))}
                        className="w-full h-10 border border-stone-300 rounded-xl px-2 text-xs sm:text-sm font-bold text-center bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-bold text-stone-500 mb-1 truncate">
                        Kontenjan
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder="45"
                        value={kontenjan || ""}
                        onChange={(e) => setKontenjan(e.target.value === "" ? 0 : Number(e.target.value))}
                        className="w-full h-10 border border-stone-300 rounded-xl px-2 text-xs sm:text-sm font-bold text-center bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                      />
                    </div>
                  </div>
                </div>

                {/* Satır 3: Oteller */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-stone-700 mb-1">
                      Mekke Oteli
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Four Points"
                      value={mekkeOtel}
                      onChange={(e) => setMekkeOtel(e.target.value)}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] sm:text-xs font-bold text-stone-700 mb-1">
                      Medine Oteli
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Taj Ward"
                      value={medineOtel}
                      onChange={(e) => setMedineOtel(e.target.value)}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-sm font-medium bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    />
                  </div>
                </div>

                {tarihGeceHatasi && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                    ⚠️ {tarihGeceHatasi}
                  </div>
                )}
              </div>
            </div>

            <div className="xl:col-span-4 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 pb-2">
                2. Temel Birim Maliyetleri
              </h4>
              <div className="grid grid-cols-3 xl:grid-cols-1 gap-2 sm:gap-3 flex-1">
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-stone-700 mb-1 truncate">
                    Uçak Bileti ($)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={ucakBiletiUsd || ""}
                    onChange={(e) => setUcakBiletiUsd(e.target.value === "" ? 0 : Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-stone-700 mb-1 truncate">
                    Mekke Oda (SAR)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={mekkeOdaGecelikSar || ""}
                    onChange={(e) => setMekkeOdaGecelikSar(e.target.value === "" ? 0 : Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-stone-700 mb-1 truncate">
                    Medine Oda (SAR)
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={medineOdaGecelikSar || ""}
                    onChange={(e) => setMedineOdaGecelikSar(e.target.value === "" ? 0 : Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

<div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                  3. Ekstra &amp; Sabit Operasyon Giderleri
                </h4>
                <p className="text-[11px] text-stone-500 mt-1">
                  Kişi Başı Toplam Yansıma:{" "}
                  <strong className="text-[var(--ns-accent-text,#9E7538)] text-xs">
                    +{kisiBasiEkstraGiderUsd.toFixed(1)} $
                  </strong>
                </p>
              </div>

              </div>

            {!sablonKilitli &&
              HAZIR_GIDER_SECENEKLERI.some(
                (sec) => !ekstraGiderler.some((k) => k.ad.toLowerCase() === sec.ad.toLowerCase())
              ) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-stone-400 mr-1">
                    Hızlı Ekle:
                  </span>
                  {HAZIR_GIDER_SECENEKLERI.filter(
                    (sec) => !ekstraGiderler.some((k) => k.ad.toLowerCase() === sec.ad.toLowerCase())
                  ).map((sec) => (
                    <button
                      key={sec.ad}
                      type="button"
                      onClick={() => hazirSecenekEkle(sec)}
                      className="touch-manipulation px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 hover:border-[#141416] transition"
                    >
                      + {sec.ad}
                    </button>
                  ))}
                </div>
              )}

            <div className="divide-y divide-stone-100 border border-stone-200/80 rounded-xl overflow-visible bg-white">
              {ekstraGiderler.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400 font-medium">
                  Ekstra gider bulunmuyor. Aşağıdan yeni kalem ekleyebilirsiniz.
                </div>
              ) : (
                ekstraGiderler.map((kalem) => {
                  const kisiBasiUsd = kalemKisiBasiUsdHesapla(kalem);
                  return (
                    <div
                      key={kalem.id}
                      className={`px-3.5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 transition-colors ${
                        sablonKilitli ? "opacity-80" : "hover:bg-stone-50/40"
                      }`}
                    >
                      <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-2.5">
                        <span className="font-bold text-stone-800 text-xs sm:text-sm truncate">
                          {kalem.ad}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--ns-accent-text,#9E7538)] whitespace-nowrap">
                          +{kisiBasiUsd.toFixed(1)} $ / kişi
                        </span>
                      </div>

                      <div className="flex flex-nowrap items-center gap-1.5 w-full md:w-auto">
                        <input
                          type="number"
                          step="any"
                          min={0}
                          placeholder="0"
                          disabled={sablonKilitli}
                          value={(kalem.orijinalTutar ?? kalem.tutarUsd) || ""}
                          onChange={(e) => {
                            const temiz = e.target.value.replace(",", ".");
                            giderKalemiGuncelle(
                              kalem.id,
                              "orijinalTutar",
                              temiz === "" ? 0 : Number(temiz)
                            );
                          }}
                          className="w-[70px] sm:w-24 shrink-0 h-8 px-2 rounded-lg border border-stone-200 bg-white text-stone-900 font-bold text-xs focus:outline-none focus:border-[var(--ns-accent,#DFB468)] disabled:opacity-60 transition"
                        />
                        <div className="w-[82px] sm:w-24 shrink-0">
                          <OzelSecici
                            compact={true}
                            disabled={sablonKilitli}
                            secenekler={[
                              { value: "USD", label: "USD" },
                              { value: "SAR", label: "SAR" },
                              { value: "TL", label: "TL" },
                            ]}
                            seciliDeger={kalem.doviz || "USD"}
                            onDegistir={(val) => giderKalemiGuncelle(kalem.id, "doviz", val)}
                          />
                        </div>
                        <div className="flex-1 min-w-[96px] md:flex-none md:w-32">
                          <OzelSecici
                            compact={true}
                            disabled={sablonKilitli}
                            secenekler={[
                              { value: "kisi-basi", label: "Kişi Başı" },
                              { value: "kafile-toplam", label: `Toplam (/${aktifKontenjan})` },
                            ]}
                            seciliDeger={kalem.hesapTipi || "kisi-basi"}
                            onDegistir={(val) => giderKalemiGuncelle(kalem.id, "hesapTipi", val)}
                          />
                        </div>
                        {!sablonKilitli && (
                          <button
                            type="button"
                            onClick={() => giderKalemiSil(kalem.id)}
                            title="Sil"
                            className="touch-manipulation p-1.5 text-stone-400 hover:text-red-600 rounded-lg transition shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {!sablonKilitli && (
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Yeni gider kalemi (Örn: Rehber, Özel İkram...)"
                  value={yeniGiderAd}
                  onChange={(e) => setYeniGiderAd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      ozelGiderEkle();
                    }
                  }}
                  className="w-full md:flex-1 h-9 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                />
                <div className="flex flex-nowrap items-center gap-1.5 w-full md:w-auto">
                  <input
                    type="number"
                    min={0}
                    placeholder="Tutar"
                    value={yeniGiderTutar === "0" ? "" : yeniGiderTutar}
                    onChange={(e) => {
                      const val = e.target.value;
                      setYeniGiderTutar(val === "0" ? "" : val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        ozelGiderEkle();
                      }
                    }}
                    className="w-[70px] sm:w-24 shrink-0 h-9 px-2 rounded-xl border border-stone-200 bg-white text-xs font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                  />
                  <div className="w-[82px] sm:w-24 shrink-0">
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "USD", label: "USD" },
                        { value: "SAR", label: "SAR" },
                        { value: "TL", label: "TL" },
                      ]}
                      seciliDeger={yeniGiderDoviz}
                      onDegistir={(val) => setYeniGiderDoviz(val as "USD" | "SAR" | "TL")}
                    />
                  </div>
                  <div className="flex-1 min-w-[92px] md:flex-none md:w-28">
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "kisi-basi", label: "Kişi Başı" },
                        { value: "kafile-toplam", label: "Toplam" },
                      ]}
                      seciliDeger={yeniGiderTip}
                      onDegistir={(val) => setYeniGiderTip(val as "kisi-basi" | "kafile-toplam")}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={ozelGiderEkle}
                    className="touch-manipulation h-9 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] rounded-xl px-3 sm:px-4 text-xs font-bold transition shrink-0"
                  >
                    + Ekle
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                4. Gerçek Maliyetler &amp; Satış Fiyatları ($)
              </h4>
              <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-stone-200">
                <span className="text-[11px] font-semibold text-stone-600">
                  Referans Hoca Payı Simülasyonu ($):
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={ornekHocaPrimi || ""}
                  onChange={(e) =>
                    setOrnekHocaPrimi(e.target.value === "" ? 0 : Number(e.target.value))
                  }
                  className="w-20 h-7 border border-stone-200 rounded-lg px-2 bg-white text-xs font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  {
                    baslik: "2 Kişilik Oda",
                    maliyet: maliyet2Li,
                    fiyat: fiyat2Li,
                    setFiyat: setFiyat2Li,
                  },
                  {
                    baslik: "3 Kişilik Oda",
                    maliyet: maliyet3Lu,
                    fiyat: fiyat3Lu,
                    setFiyat: setFiyat3Lu,
                  },
                  {
                    baslik: "4 Kişilik Oda",
                    maliyet: maliyet4Lu,
                    fiyat: fiyat4Lu,
                    setFiyat: setFiyat4Lu,
                  },
                ] as const
              ).map((oda) => {
                const normalKar = oda.fiyat - oda.maliyet;
                const referansliMaliyet = oda.maliyet + (Number(ornekHocaPrimi) || 0);
                const referansliKar = oda.fiyat - referansliMaliyet;

                return (
                  <div
                    key={oda.baslik}
                    className="p-4 rounded-2xl bg-white border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] transition-colors space-y-2.5"
                  >
                    <div className="flex justify-between items-center text-xs font-bold text-stone-800">
                      <span>{oda.baslik}</span>
                      <span className="text-stone-500">Baz Maliyet: {oda.maliyet}$</span>
                    </div>

                    <input
                      type="number"
                      placeholder="0"
                      value={oda.fiyat || ""}
                      onChange={(e) =>
                        oda.setFiyat(e.target.value === "" ? 0 : Number(e.target.value))
                      }
                      className="w-full h-11 border border-stone-300 rounded-xl px-3 bg-white text-base font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition"
                    />

                    <div className="space-y-1 pt-0.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-stone-500 font-medium">Bireysel Net Kâr:</span>
                        <span
                          className={`font-bold ${
                            normalKar >= 0 ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {normalKar >= 0 ? "+" : ""}
                          {normalKar}$
                        </span>
                      </div>

                      {Number(ornekHocaPrimi) > 0 && (
                        <div className="flex items-center justify-between pt-1 border-t border-stone-200/80">
                          <span className="text-stone-600 font-medium">
                            Referanslı ({referansliMaliyet}$):
                          </span>
                          <span
                            className={`font-bold ${
                              referansliKar >= 0
                                ? "text-[var(--ns-accent-text,#9E7538)]"
                                : "text-red-600"
                            }`}
                          >
                            {referansliKar >= 0 ? "+" : ""}
                            {referansliKar}$
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setEkFiyatlarAcik((p) => !p)}
                className="touch-manipulation inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline bg-white px-3 py-1.5 rounded-lg border border-stone-200"
              >
                <Baby className="w-4 h-4" />
                Çocuk / Bebek Fiyatları (İsteğe Bağlı)
                {ekFiyatlarAcik ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {ekFiyatlarAcik && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white border border-stone-200">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Çocuk Fiyatı (2-11 Yaş) ($)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={fiyatCocuk || ""}
                      onChange={(e) => setFiyatCocuk(e.target.value === "" ? 0 : Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Bebek Fiyatı (0-2 Yaş) ($)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={fiyatBebek || ""}
                      onChange={(e) => setFiyatBebek(e.target.value === "" ? 0 : Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/25 transition"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => { formuSifirla(); setAltSekme("aktif"); }}
              className="touch-manipulation px-5 py-3 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold hover:bg-stone-100 text-sm transition shadow-sm"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="touch-manipulation flex-1 sm:flex-none justify-center bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold py-3 px-6 rounded-xl text-sm transition shadow-md flex items-center gap-2 hover:opacity-90"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>
                {duzenlenenId
                  ? "Değişiklikleri Kaydet"
                  : bekleyenExcelYolculari.length > 0
                  ? `Turu Yayınla ve ${bekleyenExcelYolculari.length} Yolcuyu Ekle`
                  : "Turu Yayınla ve Kaydet"}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* SEKME 4: SİLİNEN TURLAR */}
      {altSekme === "arsiv" && (
        <div
          key="turlar-arsiv"
          className="animate-ns-enter bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4"
        >
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-bold text-stone-800 text-base">
              Silinen Turlar (Geri Yükleme Arşivi)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Yanlışlıkla sildiğiniz turları geri yükleyebilir veya kalıcı olarak kaldırabilirsiniz.
            </p>
          </div>

          <div className="space-y-2.5">
            {silinenTurlar.map((tur) => (
              <div
                key={tur.id}
                className="flex flex-wrap items-center justify-between gap-2 bg-stone-50 p-4 rounded-xl border border-stone-200"
              >
                <div>
                  <span className="text-sm font-bold text-stone-800">{tur.ad}</span>
                  <span className="text-xs text-stone-500 block mt-0.5">
                    Gidiş: {tur.baslangicTarihi.split("-").reverse().join("/")} • {tur.kontenjan} Kontenjan
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTurGeriYukle(tur.id);
                      if (silinenTurlar.length <= 1) setAltSekme("aktif");
                    }}
                    className="touch-manipulation inline-flex items-center gap-1 bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 px-3.5 py-2 rounded-xl text-xs font-bold transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Geri Yükle
                  </button>
                  <button
                    type="button"
                    onClick={() => onTurKaliciSil(tur.id)}
                    className="touch-manipulation inline-flex items-center gap-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 px-3.5 py-2 rounded-xl text-xs font-bold transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Kalıcı Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}