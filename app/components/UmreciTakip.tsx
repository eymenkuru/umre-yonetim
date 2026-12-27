"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  UserPlus,
  Search,
  CheckCircle2,
  Clock,
  FileWarning,
  Phone,
  Edit3,
  Check,
  X,
  DollarSign,
  Users,
  ScanLine,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Plane,
  FileSpreadsheet,
  Upload,
  Briefcase,
} from "lucide-react";
import * as XLSX from "xlsx";
import { TurPaketi, Umreci, TaksitKalemi, turGecmisMi } from "./TurHesaplayici";
import { AktarilanOnKayit } from "../lib/onKayit";
import { isimNotunuAyikla } from "../lib/isimNotu";
import PasaportTarayici, { TopluIslemModu } from "./PasaportTarayici";
import TurSecici from "./TurSecici";
import OzelSecici from "./OzelSecici";
import SilDugmesi from "./SilDugmesi";
import OzelTarihSecici from "./OzelTarihSecici";
import HizliOdaSecici from "./HizliOdaSecici";
import { paraBicimle, kisaCinsiyet, trSayi } from "../lib/bicim";
import { yeniId } from "../lib/kimlik";
import { hataKaydet } from "../lib/hataKaydi";
import { pasaportSureUyarisi } from "../lib/pasaportSuresi";
import PasaportBitisEtiketi from "./PasaportBitisEtiketi";

import BildirimKutusu from "./BildirimKutusu";
import { bildir } from "./BildirimKutusu";
import { buyukYaz } from "../lib/buyukHarf";

// Manuel kayıt formu: "Yolcu Düzenle" ile aynı düzen, daha rahat (h-10) kutular
const MK_ETIKET =
  "h-4 flex items-center text-[10.5px] sm:text-[11px] font-semibold text-stone-500 mb-1 leading-none truncate";
const MK_KUTU =
  "w-full h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-[13px] bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition";
const MK_SEGMENT =
  "ns-kutu grid grid-cols-3 gap-1 p-1 rounded-xl border h-10 items-center";
const MK_SEGMENT_BUTON =
  "touch-manipulation h-full px-1 rounded-lg text-[10.5px] sm:text-xs font-bold transition cursor-pointer truncate";
const MK_SECILI = "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs";
const MK_SECILI_DEGIL = "text-stone-600 hover:bg-stone-100";
// Telefonda 6'lık ızgara: tam / yarım / üçte bir; masaüstünde her alan 1 sütun (3'lü)
const MK_TAM = "col-span-6 sm:col-span-3";
const MK_TAM_MOBIL = "col-span-6 sm:col-span-1";
const MK_YARIM_MOBIL = "col-span-3 sm:col-span-1";
const MK_UCTE_MOBIL = "col-span-2 sm:col-span-1";

interface Props {
  aktifSekme?: string;
  gorunumModu?: "tam" | "sadece-liste" | "sadece-kayit";
  onListeyeGit?: () => void;
  disAnaMod?: "liste" | "kayit-al";
  onAnaModDegistir?: (mod: "liste" | "kayit-al") => void;
  turlar: TurPaketi[];
  umreciler: Umreci[];
  varsayilanDoviz?: "USD" | "SAR" | "TL";
  usdKur?: number;
  sarKur?: number;
  varsayilanSadeceEksikler?: boolean;
  /** Ön kayıttan gelen bilgiler: manuel kayıt formunu doldurur */
  hazirForm?: AktarilanOnKayit | null;
  /** Ön kayıttan aktarma yarıda bırakıldı; kalan kişiler ön kayıtta bekler */
  onHazirFormBirak?: () => void;
  /** `onKayitId`: yolcu, ön kayıttan aktarma sırasında kaydedildiyse o ön kaydın kimliği */
  onUmreciEkle: (yeni: Umreci, onKayitId?: number) => void;
  onTopluUmreciEkle: (
    yeniler: Umreci[],
    guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[]
  ) => void;
  onUmreciGuncelle: (guncel: Umreci) => void;
  onOdemeEkle: (umreciId: number, tutarUsd: number) => void;
  onUmreciSil: (id: number) => void;
  onPasaportToggle: (id: number) => void;
  onVizeDegistir: (id: number) => void;
  onCantaToggle?: (id: number) => void;
}

type DurumFiltresi =
  | "tumu"
  | "eksik"
  | "pasaport-eksik"
  | "vize-eksik"
  | "canta-eksik"
  | "sure-yetmiyor"
  | "borclu"
  | "tamam";

const MUAFIYET_SECENEKLERI = [
  { id: "ucak", etiket: "Uçak" },
  { id: "otel", etiket: "Otel" },
  { id: "vize", etiket: "Vize" },
  { id: "canta", etiket: "Çanta" },
  { id: "yemek", etiket: "Yemek" },
] as const;

const yasTipiVarsayilanMuafiyet = (
  tip?: "Yetişkin" | "Çocuk" | "Bebek" | ""
): string[] => {
  if (tip === "Bebek") return ["otel", "canta", "yemek"];
  if (tip === "Çocuk") return ["otel", "canta"];
  return [];
};

export default function UmreciTakip({
  gorunumModu = "tam",
  onListeyeGit,
  disAnaMod,
  onAnaModDegistir,
  turlar,
  umreciler,
  varsayilanDoviz = "USD",
  usdKur = 34.5,
  sarKur = 9.2,
  varsayilanSadeceEksikler = false,
  hazirForm = null,
  onHazirFormBirak,
  onUmreciEkle,
  onTopluUmreciEkle,
  onUmreciGuncelle,
  onOdemeEkle,
  onUmreciSil,
  onPasaportToggle,
  onVizeDegistir,
  onCantaToggle,
}: Props) {
  const [yerelAnaMod, setYerelAnaMod] = useState<"liste" | "kayit-al">("liste");
  const [topluGuncelleAcik, setTopluGuncelleAcik] = useState<boolean>(false);
  const [excelIslemModu, setExcelIslemModu] = useState<TopluIslemModu>("hepsi");
  const anaMod: "liste" | "kayit-al" =
    gorunumModu === "sadece-kayit"
      ? "kayit-al"
      : gorunumModu === "sadece-liste"
      ? topluGuncelleAcik
        ? "kayit-al"
        : "liste"
      : disAnaMod ?? yerelAnaMod;
  const [simdi] = useState(() => Date.now());

  const setAnaMod = (yeni: "liste" | "kayit-al") => {
    if (gorunumModu === "sadece-liste") {
      setTopluGuncelleAcik(yeni === "kayit-al");
      return;
    }
    if (gorunumModu === "sadece-kayit" && yeni === "liste") {
      if (onListeyeGit) onListeyeGit();
      return;
    }
    setYerelAnaMod(yeni);
    if (onAnaModDegistir) onAnaModDegistir(yeni);
  };

  const topluGuncelleModunuAc = () => {
    setTopluGuncelleAcik(true);
    setExcelIslemModu("sadece-guncelle");
    if (kayitYontemi === "manuel-ekle") {
      setKayitYontemi("pasaport-tara");
    }
  };

  const [kayitYontemi, setKayitYontemi] = useState<
    "manuel-ekle" | "pasaport-tara" | "excel-aktar"
  >(() => {
    if (typeof window === "undefined") return "manuel-ekle";
    const kayitli = sessionStorage.getItem("ns_umreci_kayit_yontemi");
    if (
      kayitli === "manuel-ekle" ||
      kayitli === "pasaport-tara" ||
      kayitli === "excel-aktar"
    ) {
      return kayitli;
    }
    return "manuel-ekle";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem("ns_umreci_kayit_yontemi", kayitYontemi);
    } catch (hata) {
      hataKaydet("Kayıt yöntemi tercihi kaydedilemedi", hata);
    }
  }, [kayitYontemi]);

  useEffect(() => {
    const uygula = (hedef?: string) => {
      if (
        hedef === "manuel-ekle" ||
        hedef === "pasaport-tara" ||
        hedef === "excel-aktar"
      ) {
        setKayitYontemi(hedef);
        (window as unknown as { __nsBekleyenAltSekme?: string }).__nsBekleyenAltSekme = undefined;
      }
    };
    uygula((window as unknown as { __nsBekleyenAltSekme?: string }).__nsBekleyenAltSekme);
    const dinle = (e: Event) => uygula((e as CustomEvent<string>).detail);
    window.addEventListener("ns:alt-sekme-git", dinle);
    return () => window.removeEventListener("ns:alt-sekme-git", dinle);
  }, []);

  // Excel'den Toplu Aktarım State'leri
  const [excelDosyaAdi, setExcelDosyaAdi] = useState<string>("");
  const [excelHedefTurId, setExcelHedefTurId] = useState<number | "">("");
  const [excelTurUyarisi, setExcelTurUyarisi] = useState<boolean>(false);

  const excelHedefTurObj =
    excelHedefTurId !== ""
      ? turlar.find((t) => t.id === Number(excelHedefTurId))
      : undefined;
  const gecerliExcelHedefTurId = excelHedefTurObj ? excelHedefTurObj.id : "";
  const [excelSutunlar, setExcelSutunlar] = useState<string[]>([]);
  const [excelSatirlar, setExcelSatirlar] = useState<Record<string, string>[]>([]);
  const [excelEsleme, setExcelEsleme] = useState({
    adSoyad: "",
    ad: "",
    soyad: "",
    tcNo: "",
    pasaportNo: "",
    dogumTarihi: "",
    yas: "",
    cinsiyet: "",
    uyruk: "",
    pasaportVerilisTarihi: "",
    pasaportGecerlilikTarihi: "",
    yolcuTipi: "",
    telefon: "",
    odaTipi: "",
    cantaTeslim: "",
    pnrKodu: "",
    referansHoca: "",
    fiyat: "",
    toplamTutar: "",
    odenenTutar: "",
  });
  const [haricTutulanExcelSatirlar, setHaricTutulanExcelSatirlar] = useState<number[]>([]);
  const [excelEslemeAcik, setExcelEslemeAcik] = useState<boolean>(false);

  const excelTarihIsoCevir = (deger: string): string => {
    const s = (deger || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const dmy = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dmy) {
      return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    }
    const seri = Number(s);
    if (!isNaN(seri) && seri > 10000 && seri < 80000) {
      const tarih = new Date(Math.round((seri - 25569) * 86400 * 1000));
      if (!isNaN(tarih.getTime())) return tarih.toISOString().slice(0, 10);
    }
    return "";
  };
  const [excelMesaj, setExcelMesaj] = useState<string>("");
  const [excelBasariBalonu, setExcelBasariBalonu] = useState<string>("");
  const excelUyariTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const excelTurUyarisiTetikle = (
    mesaj = "Excel yüklemeden önce hedef turu seçmelisiniz."
  ) => {
    setExcelTurUyarisi(true);
    setExcelMesaj(mesaj);
    if (excelUyariTimerRef.current) clearTimeout(excelUyariTimerRef.current);
    excelUyariTimerRef.current = setTimeout(() => {
      setExcelTurUyarisi(false);
    }, 3000);
  };

  const excelNorm = (metin: string) =>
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
      .replace(/[^a-z0-9]/g, "");

  const isimEslesmeAnahtari = (adSoyad: string) =>
    (adSoyad || "")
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
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .sort()
      .join("");

  const excelSutunBul = (basliklar: string[], anahtarlar: string[]) => {
    for (const a of anahtarlar) {
      const tam = basliklar.find((b) => excelNorm(b) === a);
      if (tam) return tam;
    }
    for (const a of anahtarlar) {
      const iceren = basliklar.find((b) => excelNorm(b).includes(a));
      if (iceren) return iceren;
    }
    return "";
  };

  const handleExcelSec = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    if (!excelHedefTurObj) {
      excelTurUyarisiTetikle();
      e.target.value = "";
      return;
    }
    try {
      const buffer = await dosya.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array", raw: true });
      const sayfa = wb.Sheets[wb.SheetNames[0]];
      const matris = XLSX.utils.sheet_to_json<unknown[]>(sayfa, {
        header: 1,
        defval: "",
      });

      let baslikIdx = 0;
      for (let i = 0; i < Math.min(10, matris.length); i++) {
        const dolu = (matris[i] || []).filter((h) => String(h ?? "").trim() !== "").length;
        if (dolu >= 2) {
          baslikIdx = i;
          break;
        }
      }

      const basliklar = (matris[baslikIdx] || []).map(
        (h, idx) => String(h ?? "").trim() || `Sütun ${idx + 1}`
      );
      const satirlar: Record<string, string>[] = [];
      for (let r = baslikIdx + 1; r < matris.length; r++) {
        const row = matris[r] || [];
        const obj: Record<string, string> = {};
        let bos = true;
        basliklar.forEach((b, c) => {
          const hucre = row[c];
          // Sayısal hücreler 2 ondalığa yuvarlanır: 1033,333 binlik ayraçlı sanılmasın
          const val = String(
            typeof hucre === "number" ? Math.round(hucre * 100) / 100 : hucre ?? ""
          ).trim();
          if (val) bos = false;
          obj[b] = val;
        });
        if (!bos) satirlar.push(obj);
      }

      if (satirlar.length === 0) {
        setExcelMesaj("Excel dosyasında okunabilir veri satırı bulunamadı.");
        return;
      }

      const adSoyadSutun = excelSutunBul(basliklar, [
        "adsoyad",
        "adisoyadi",
        "yolcu",
        "umreci",
        "passenger",
        "fullname",
      ]);

      // "Ödenen Tutar", "Alınan Ödeme", "Kalan Borç" gibi sütunlar fiyat/toplam sanılmasın
      const odenenSutunuMu = (b: string) =>
        /odenen|alinan|tahsil|kapora|pesinat|paid/.test(excelNorm(b));
      const kalanSutunuMu = (b: string) => /kalan|bakiye/.test(excelNorm(b));
      const fiyatAdaylari = basliklar.filter(
        (b) => !odenenSutunuMu(b) && !kalanSutunuMu(b)
      );
      const toplamSutun = excelSutunBul(fiyatAdaylari, [
        "odenecek", "odenecektutar", "odemesigereken", "odemegereken",
        "toplamtutar", "toplam", "tutar", "borc", "sozlesme", "anlasma",
        "odeme", "odemesi", "odem", "total", "amount",
      ]);

      setExcelDosyaAdi(dosya.name);
      setExcelSutunlar(basliklar);
      setExcelSatirlar(satirlar);
      setExcelEsleme({
        adSoyad: adSoyadSutun,
        ad: adSoyadSutun ? "" : excelSutunBul(basliklar, ["firstname", "ad", "adi", "isim", "name"]),
        soyad: adSoyadSutun ? "" : excelSutunBul(basliklar, ["lastname", "soyad", "soyadi", "surname"]),
        tcNo: excelSutunBul(basliklar, ["tc", "tckimlik", "tckn", "kimlik"]),
        pasaportNo: excelSutunBul(basliklar, ["documenttypenumber", "pasaport", "passport", "passno"]),
        dogumTarihi: excelSutunBul(basliklar, ["dob", "dogum", "dogumtarihi", "birth"]),
        yas: excelSutunBul(basliklar, ["yas", "age", "yasi"]),
        cinsiyet: excelSutunBul(basliklar, ["gender", "cinsiyet", "sex"]),
        uyruk: excelSutunBul(basliklar, ["citizenship", "nationality", "uyruk", "country"]),
        pasaportVerilisTarihi: excelSutunBul(basliklar, ["issuedate", "verilis"]),
        pasaportGecerlilikTarihi: excelSutunBul(basliklar, ["expirydate", "expiry", "gecerlilik", "bitis"]),
        yolcuTipi: excelSutunBul(basliklar, [
          "yolcutipi", "yastipi", "kisitipi", "yetiskin", "cocuk", "bebek", "type", "pax", "kategori",
        ]),
        telefon: excelSutunBul(basliklar, ["telefon", "tel", "gsm", "cep", "iletisim", "phone", "mobile"]),
        odaTipi: excelSutunBul(basliklar, ["odatipi", "odakisi", "oda", "room", "konaklama", "yatak"]),
        cantaTeslim: excelSutunBul(basliklar, ["cantadurumu", "cantateslim", "canta", "bagaj", "valiz"]),
        pnrKodu: excelSutunBul(basliklar, ["pnr", "pnrkodu", "rezervasyon", "bilet"]),
        referansHoca: excelSutunBul(basliklar, ["referans", "hoca", "grup", "kafilehocasi", "araci"]),
        fiyat: excelSutunBul(fiyatAdaylari, ["paketfiyati", "odafiyati", "fiyat", "ucret", "tarife", "price"]),
        toplamTutar: toplamSutun,
        odenenTutar: excelSutunBul(
          basliklar.filter((b) => b !== toplamSutun && !kalanSutunuMu(b)),
          [
            "odenen", "odenentutar", "alinanodeme", "alinan", "tahsilat",
            "tahsil", "kapora", "pesinat", "odeme", "odem", "paid", "payment",
          ]
        ),
      });
      setHaricTutulanExcelSatirlar([]);
      setExcelEslemeAcik(!adSoyadSutun);
      setExcelMesaj(`"${dosya.name}" okundu (${satirlar.length} satır).`);
    } catch {
      setExcelMesaj("Excel dosyası okunamadı. Geçerli bir .xlsx / .xls / .csv seçin.");
    } finally {
      e.target.value = "";
    }
  };

  const sayiParse = (ham: string): number | null => {
    let temiz = String(ham ?? "").replace(/[^\d.,-]/g, "");
    // "1.450,00" ve "1,450.00": en sondaki işaret ondalık, diğeri binlik ayracıdır
    const sonNokta = temiz.lastIndexOf(".");
    const sonVirgul = temiz.lastIndexOf(",");
    if (sonNokta >= 0 && sonVirgul >= 0) {
      temiz =
        sonVirgul > sonNokta
          ? temiz.replace(/\./g, "").replace(",", ".")
          : temiz.replace(/,/g, "");
    } else if (/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(temiz)) {
      // "1.450" / "1,450": tek tür işaret ve üçerli gruplar → binlik ayracı
      temiz = temiz.replace(/[.,]/g, "");
    } else {
      temiz = temiz.replace(",", ".").replace(/\.$/, "");
    }
    if (!temiz) return null;
    const n = Number(temiz);
    return isNaN(n) ? null : n;
  };

  const cantaParse = (ham: string, mevcut?: boolean): boolean => {
    const n = excelNorm(ham);
    if (!n) return Boolean(mevcut);
    if (
      n.includes("almadi") ||
      n.includes("almedi") ||
      n.includes("yok") ||
      n.includes("hayir") ||
      n === "0" ||
      n === "false"
    ) {
      return false;
    }
    if (
      n.includes("aldi") ||
      n.includes("teslim") ||
      n.includes("var") ||
      n.includes("evet") ||
      n === "1" ||
      n === "true"
    ) {
      return true;
    }
    return Boolean(mevcut);
  };

  const yasGrubuTespitEt = (
    tipHamStr: string,
    yasStr: string,
    dogumIso: string | undefined,
    mevcut?: Umreci["yolcuTipi"]
  ): "Yetişkin" | "Çocuk" | "Bebek" | undefined => {
    const n = excelNorm(tipHamStr);
    if (n) {
      if (n.includes("inf") || n.includes("bebek") || n.includes("02") || n.includes("0-2")) {
        return "Bebek";
      }
      if (
        n.includes("ch") ||
        n.includes("cocuk") ||
        n.includes("211") ||
        n.includes("2-11") ||
        n.includes("212") ||
        n.includes("2-12")
      ) {
        return "Çocuk";
      }
      if (n.includes("adt") || n.includes("yetiskin") || n.includes("buyuk")) {
        return "Yetişkin";
      }
    }

    const yasSayi = sayiParse(yasStr);
    if (yasSayi !== null && yasSayi >= 0 && yasSayi < 120) {
      if (yasSayi < 2) return "Bebek";
      if (yasSayi < 12) return "Çocuk";
      return "Yetişkin";
    }

    if (dogumIso) {
      const dogumTarih = new Date(dogumIso);
      if (!isNaN(dogumTarih.getTime())) {
        const farkYil = (simdi - dogumTarih.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
        if (farkYil < 2) return "Bebek";
        if (farkYil < 12) return "Çocuk";
        return "Yetişkin";
      }
    }

    return mevcut;
  };

  const odaTipiMetindenBul = (
    odaHamStr: string,
    mevcutOda?: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | ""
  ): "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "" => {
    const n = excelNorm(odaHamStr);
    if (n.includes("3") || n.includes("uc") || n.includes("trp")) return "3 Kişilik";
    if (n.includes("4") || n.includes("dort") || n.includes("quad")) return "4 Kişilik";
    if (n.includes("2") || n.includes("iki") || n.includes("dbl")) return "2 Kişilik";
    return mevcutOda || "";
  };

  const excelOnizlemeListesi = (() => {
    const hedefTur = excelHedefTurObj;
    if (!hedefTur || excelSatirlar.length === 0) {
      return [] as {
        satirNo: number;
        eslesenId?: number;
        durum: "yeni" | "guncelle";
        yolcu: Umreci;
      }[];
    }

    const cikti: {
      satirNo: number;
      eslesenId?: number;
      durum: "yeni" | "guncelle";
      yolcu: Umreci;
    }[] = [];

    const satirAdi = (satir: (typeof excelSatirlar)[number]) =>
      excelEsleme.adSoyad
        ? (satir[excelEsleme.adSoyad] || "").trim()
        : `${excelEsleme.ad ? satir[excelEsleme.ad] || "" : ""} ${
            excelEsleme.soyad ? satir[excelEsleme.soyad] || "" : ""
          }`.trim();

    // Pasaportla adı düzelen kişi ("AYBÜKE (7 YAŞ) YAZICI" → "AYBÜKE YAZICI") Excel tekrar
    // yüklenince ikinci kez eklenmesin. Aynı sade ada iki satır düşüyorsa eşleştirilmez.
    const sadeAnahtar = (ad: string) => isimEslesmeAnahtari(isimNotunuAyikla(ad));
    const sadeSayac = new Map<string, number>();
    excelSatirlar.forEach((satir) => {
      const k = sadeAnahtar(satirAdi(satir));
      if (k) sadeSayac.set(k, (sadeSayac.get(k) || 0) + 1);
    });

    excelSatirlar.forEach((satir, idx) => {
      if (haricTutulanExcelSatirlar.includes(idx)) return;

      const tamAd = satirAdi(satir);
      if (!tamAd) return;

      const pasaport = (excelEsleme.pasaportNo ? satir[excelEsleme.pasaportNo] || "" : "")
        .trim()
        .toUpperCase();
      const tc = (excelEsleme.tcNo ? satir[excelEsleme.tcNo] || "" : "")
        .replace(/\D/g, "")
        .slice(0, 11);
      const tel = (excelEsleme.telefon ? satir[excelEsleme.telefon] || "" : "").trim();
      const odaHam = excelEsleme.odaTipi ? satir[excelEsleme.odaTipi] || "" : "";
      const pnr = (excelEsleme.pnrKodu ? satir[excelEsleme.pnrKodu] || "" : "")
        .trim()
        .toUpperCase();
      const ref = (excelEsleme.referansHoca ? satir[excelEsleme.referansHoca] || "" : "").trim();

      const girilenFiyat = excelEsleme.fiyat ? sayiParse(satir[excelEsleme.fiyat] || "") : null;
      const girilenToplam = excelEsleme.toplamTutar
        ? sayiParse(satir[excelEsleme.toplamTutar] || "")
        : null;
      const girilenOdenen = excelEsleme.odenenTutar
        ? sayiParse(satir[excelEsleme.odenenTutar] || "")
        : null;

      const birebir = umreciler.find(
        (u) =>
          u.turId === hedefTur.id &&
          ((tc && u.tcNo === tc) ||
            (pasaport && excelNorm(u.pasaportNo) === excelNorm(pasaport)) ||
            isimEslesmeAnahtari(u.adSoyad) === isimEslesmeAnahtari(tamAd))
      );
      const sadeAd = sadeAnahtar(tamAd);
      const sadeAdaylar =
        !birebir && sadeSayac.get(sadeAd) === 1
          ? umreciler.filter(
              (u) => u.turId === hedefTur.id && sadeAnahtar(u.adSoyad) === sadeAd
            )
          : [];
      const mevcut = birebir ?? (sadeAdaylar.length === 1 ? sadeAdaylar[0] : undefined);
      // Kayıttaki ad zaten notsuzsa Excel'deki not geri gelmesin
      const kayitAdiKalsin =
        mevcut !== undefined &&
        sadeAnahtar(mevcut.adSoyad) === sadeAd &&
        isimEslesmeAnahtari(mevcut.adSoyad) === sadeAd;

      const odaTipiSec = odaTipiMetindenBul(odaHam, mevcut?.odaTipi);

      const cinsHam = excelNorm(excelEsleme.cinsiyet ? satir[excelEsleme.cinsiyet] || "" : "");
      const cinsSec: "Erkek" | "Kadın" | undefined =
        cinsHam.startsWith("f") || cinsHam.startsWith("k") || cinsHam.includes("bayan")
          ? "Kadın"
          : cinsHam.startsWith("m") || cinsHam.startsWith("e") || cinsHam === "bay"
          ? "Erkek"
          : undefined;

      const dogumIso =
        excelTarihIsoCevir(
          excelEsleme.dogumTarihi ? satir[excelEsleme.dogumTarihi] || "" : ""
        ) || undefined;
      const yasStr = excelEsleme.yas ? satir[excelEsleme.yas] || "" : "";
      const tipHam = excelEsleme.yolcuTipi ? satir[excelEsleme.yolcuTipi] || "" : "";
      const tipSec = yasGrubuTespitEt(
        tipHam,
        yasStr,
        dogumIso,
        mevcut?.yolcuTipi
      );

      // Excel'de fiyat sütunu/değeri yoksa varsayılan fiyat atama; 0 (boş) bırak
      const paketVarsayilan = 0;

      const verilisIso =
        excelTarihIsoCevir(
          excelEsleme.pasaportVerilisTarihi ? satir[excelEsleme.pasaportVerilisTarihi] || "" : ""
        ) || undefined;
      const bitisIso =
        excelTarihIsoCevir(
          excelEsleme.pasaportGecerlilikTarihi
            ? satir[excelEsleme.pasaportGecerlilikTarihi] || ""
            : ""
        ) || undefined;
      const uyrukStr =
        (excelEsleme.uyruk ? satir[excelEsleme.uyruk] || "" : "").trim().toUpperCase() || undefined;
      const cantaDurum = cantaParse(
        excelEsleme.cantaTeslim ? satir[excelEsleme.cantaTeslim] || "" : "",
        mevcut?.cantaTeslim
      );

      const secilenFiyat = girilenToplam ?? girilenFiyat;

      if (mevcut) {
        const yeniToplam =
          secilenFiyat !== null ? Math.max(0, secilenFiyat) : mevcut.toplamTutar;
        const yeniOdenen =
          girilenOdenen !== null
            ? yeniToplam > 0
              ? Math.min(yeniToplam, Math.max(0, girilenOdenen))
              : Math.max(0, girilenOdenen)
            : yeniToplam > 0
            ? Math.min(yeniToplam, mevcut.odenenTutar)
            : mevcut.odenenTutar;

        cikti.push({
          satirNo: idx,
          eslesenId: mevcut.id,
          durum: "guncelle",
          yolcu: {
            ...mevcut,
            adSoyad:
              kayitAdiKalsin && isimEslesmeAnahtari(tamAd) !== sadeAd
                ? mevcut.adSoyad
                : tamAd.toLocaleUpperCase("tr-TR"),
            pasaportNo: pasaport || mevcut.pasaportNo,
            tcNo: tc || mevcut.tcNo,
            telefon: tel || mevcut.telefon,
            odaTipi: odaTipiSec,
            cantaTeslim: cantaDurum,
            dogumTarihi: dogumIso || mevcut.dogumTarihi,
            cinsiyet: cinsSec || mevcut.cinsiyet,
            uyruk: uyrukStr || mevcut.uyruk || "TR",
            pasaportVerilisTarihi: verilisIso || mevcut.pasaportVerilisTarihi,
            pasaportGecerlilikTarihi: bitisIso || mevcut.pasaportGecerlilikTarihi,
            yolcuTipi: tipSec,
            pnrKodu: pnr || mevcut.pnrKodu,
            referansHoca: ref || mevcut.referansHoca,
            toplamTutar: yeniToplam,
            odenenTutar: yeniOdenen,
          },
        });
      } else {
        const fiyat = secilenFiyat !== null ? Math.max(0, secilenFiyat) : paketVarsayilan;
        const odenen =
          girilenOdenen !== null
            ? fiyat > 0
              ? Math.min(fiyat, Math.max(0, girilenOdenen))
              : Math.max(0, girilenOdenen)
            : 0;

        cikti.push({
          satirNo: idx,
          durum: "yeni",
          yolcu: {
            id: simdi + idx,
            adSoyad: tamAd.toLocaleUpperCase("tr-TR"),
            tcNo: tc,
            telefon: tel,
            turId: hedefTur.id,
            odaTipi: odaTipiSec,
            yolcuTipi: tipSec,
            pasaportNo: pasaport,
            dogumTarihi: dogumIso,
            cinsiyet: cinsSec,
            uyruk: uyrukStr || "TR",
            pasaportVerilisTarihi: verilisIso,
            pasaportGecerlilikTarihi: bitisIso,
            pasaportTeslim: pasaport.length > 0,
            vizeDurumu: "Başvurulmadı",
            cantaTeslim: cantaDurum,
            pnrKodu: pnr,
            referansHoca: ref,
            toplamTutar: fiyat,
            odenenTutar: odenen,
          },
        });
      }
    });

    return cikti;
  })();

  const handleExcelAktar = () => {
    const hedefTur = excelHedefTurObj;
    if (!hedefTur || excelOnizlemeListesi.length === 0) {
      if (!hedefTur) excelTurUyarisiTetikle();
      return;
    }

    // eslint-disable-next-line react-hooks/purity -- IDs are created only after the user confirms import.
    const aktarimZamani = Date.now();
    const yeniler =
      excelIslemModu === "sadece-guncelle"
        ? []
        : excelOnizlemeListesi
            .filter((k) => k.durum === "yeni")
            .map((k, idx) => ({ ...k.yolcu, id: aktarimZamani + idx }));

    const guncellenecekler =
      excelIslemModu === "sadece-yeni"
        ? []
        : excelOnizlemeListesi
            .filter((k) => k.durum === "guncelle" && k.eslesenId)
            .map((k) => ({
              ...k.yolcu,
              id: k.eslesenId!,
            }));

    if (yeniler.length === 0 && guncellenecekler.length === 0) return;

    const parcalar: string[] = [];
    if (yeniler.length > 0) parcalar.push(`${yeniler.length} yeni yolcu eklendi`);
    if (guncellenecekler.length > 0) parcalar.push(`${guncellenecekler.length} kayıt güncellendi`);
    const ozetMesaj = `"${hedefTur.ad}" turunda ${parcalar.join(", ")}`;
    onTopluUmreciEkle(yeniler, guncellenecekler);
    setKayitBasariliMesaj(`${ozetMesaj} ✓`);
    setExcelBasariBalonu(ozetMesaj);
    setTimeout(() => setKayitBasariliMesaj(""), 4500);
    setTimeout(() => {
      setExcelBasariBalonu((mevcut) => (mevcut === ozetMesaj ? "" : mevcut));
    }, 6000);
    setExcelSatirlar([]);
    setExcelSutunlar([]);
    setExcelDosyaAdi("");
    setExcelMesaj("");
    setHaricTutulanExcelSatirlar([]);
  };

  const [arama, setArama] = useState("");
  const [turFiltreId, setTurFiltreId] = useState<string>("tumu");
  const [filtrePaneliAcik, setFiltrePaneliAcik] = useState<boolean>(
    Boolean(varsayilanSadeceEksikler)
  );
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Umreci | null>(null);
  const [editDisReferansModu, setEditDisReferansModu] = useState<boolean>(false);

  useEffect(() => {
    if (duzenlenenId === null) return;
    const geriDinle = (e: Event) => {
      e.preventDefault();
      setEditDisReferansModu(false);
      setDuzenlenenId(null);
      setEditForm(null);
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditDisReferansModu(false);
        setDuzenlenenId(null);
        setEditForm(null);
      }
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [duzenlenenId]);

  useEffect(() => {
    if (!filtrePaneliAcik || duzenlenenId !== null) return;
    const dinle = (e: Event) => {
      e.preventDefault();
      setFiltrePaneliAcik(false);
    };
    window.addEventListener("ns:geri-kapat-liste", dinle);
    return () => window.removeEventListener("ns:geri-kapat-liste", dinle);
  }, [filtrePaneliAcik, duzenlenenId]);

  const [durumFiltresi, setDurumFiltresi] = useState<DurumFiltresi>(
    varsayilanSadeceEksikler ? "eksik" : "tumu"
  );

  useEffect(() => {
    if (varsayilanSadeceEksikler) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDurumFiltresi("eksik");
      setFiltrePaneliAcik(true);
    } else {
      setDurumFiltresi("tumu");
    }
  }, [varsayilanSadeceEksikler]);
  const [siralama, setSiralama] = useState<{
    alan:
      | "adSoyad"
      | "soyad"
      | "cinsiyet"
      | "yolcuTipi"
      | "rol"
      | "referans"
      | "odaTipi"
      | "pasaport"
      | "vize"
      | "canta"
      | "odeme"
      | null;
    yon: "asc" | "desc";
  }>({ alan: null, yon: "asc" });

  const siralamaDegistir = (
    alan: "odaTipi" | "pasaport" | "vize" | "canta" | "odeme"
  ) => {
    setSiralama((prev) => {
      if (prev.alan !== alan) return { alan, yon: "asc" };
      if (prev.yon === "asc") return { alan, yon: "desc" };
      return { alan: null, yon: "asc" };
    });
  };

  const adSiralamaSecildi = (deger: string) => {
    if (deger === "ad-asc") setSiralama({ alan: "adSoyad", yon: "asc" });
    else if (deger === "ad-desc") setSiralama({ alan: "adSoyad", yon: "desc" });
    else if (deger === "soyad-asc") setSiralama({ alan: "soyad", yon: "asc" });
    else if (deger === "soyad-desc") setSiralama({ alan: "soyad", yon: "desc" });
    else if (deger === "cinsiyet-asc") setSiralama({ alan: "cinsiyet", yon: "asc" });
    else if (deger === "cinsiyet-desc") setSiralama({ alan: "cinsiyet", yon: "desc" });
    else if (deger === "yas-asc") setSiralama({ alan: "yolcuTipi", yon: "asc" });
    else if (deger === "rol-asc") setSiralama({ alan: "rol", yon: "asc" });
    else if (deger === "referans-asc") setSiralama({ alan: "referans", yon: "asc" });
    else setSiralama({ alan: null, yon: "asc" });
  };

  const adSiralamaDegeri =
    siralama.alan === "adSoyad"
      ? `ad-${siralama.yon}`
      : siralama.alan === "soyad"
      ? `soyad-${siralama.yon}`
      : siralama.alan === "cinsiyet"
      ? `cinsiyet-${siralama.yon}`
      : siralama.alan === "yolcuTipi"
      ? "yas-asc"
      : siralama.alan === "rol"
      ? "rol-asc"
      : siralama.alan === "referans"
      ? "referans-asc"
      : "";

  const soyadGetir = (ad: string) => {
    const p = (ad || "").trim().split(/\s+/);
    return p.length > 1 ? p[p.length - 1] : p[0] || "";
  };

  const yolculariSirala = (liste: Umreci[]): Umreci[] => {
    if (!siralama.alan) return liste;
    const carpan = siralama.yon === "asc" ? 1 : -1;
    const odaSirasi: Record<string, number> = {
      "2 Kişilik": 2,
      "3 Kişilik": 3,
      "4 Kişilik": 4,
    };
    const vizeSirasi: Record<string, number> = {
      Başvurulmadı: 0,
      Bekliyor: 1,
      Onaylandı: 2,
    };

    return [...liste].sort((a, b) => {
      if (siralama.alan === "adSoyad") {
        return a.adSoyad.localeCompare(b.adSoyad, "tr-TR") * carpan;
      }
      if (siralama.alan === "soyad") {
        const fark = soyadGetir(a.adSoyad).localeCompare(soyadGetir(b.adSoyad), "tr-TR") * carpan;
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "cinsiyet") {
        const cSira = (c?: string) => (c === "Kadın" ? 0 : c === "Erkek" ? 1 : 2);
        const fark = (cSira(a.cinsiyet) - cSira(b.cinsiyet)) * carpan;
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "yolcuTipi") {
        const ySira = (t?: string) => (t === "Bebek" ? 0 : t === "Çocuk" ? 1 : 2);
        const fark = ySira(a.yolcuTipi) - ySira(b.yolcuTipi);
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "rol") {
        const rSira = (u: Umreci) => (u.hocaMi ? 0 : u.referansKisiMi ? 1 : 2);
        const fark = rSira(a) - rSira(b);
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "referans") {
        const refA = a.referansHoca || "zzz";
        const refB = b.referansHoca || "zzz";
        const fark = refA.localeCompare(refB, "tr-TR");
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "odaTipi") {
        return ((odaSirasi[a.odaTipi] || 0) - (odaSirasi[b.odaTipi] || 0)) * carpan;
      }
      if (siralama.alan === "pasaport") {
        return (Number(a.pasaportTeslim) - Number(b.pasaportTeslim)) * carpan;
      }
      if (siralama.alan === "vize") {
        return ((vizeSirasi[a.vizeDurumu] ?? 0) - (vizeSirasi[b.vizeDurumu] ?? 0)) * carpan;
      }
      if (siralama.alan === "canta") {
        return (Number(Boolean(a.cantaTeslim)) - Number(Boolean(b.cantaTeslim))) * carpan;
      }
      if (siralama.alan === "odeme") {
        const kalanA = a.ucretsizMi ? -1 : Math.max(0, a.toplamTutar - a.odenenTutar);
        const kalanB = b.ucretsizMi ? -1 : Math.max(0, b.toplamTutar - b.odenenTutar);
        return (kalanA - kalanB) * carpan;
      }
      return 0;
    });
  };
  const [gecmisTurlariGoster, setGecmisTurlariGoster] = useState<boolean>(false);
  const [kapaliTurlar, setKapaliTurlar] = useState<Record<number, boolean>>({});
  const [kayitBasariliMesaj, setKayitBasariliMesaj] = useState<string>("");
  const [manuelKayitBalonu, setManuelKayitBalonu] = useState<{
    isim: string;
    turAdi: string;
  } | null>(null);
  const [silinenSonUmreci, setSilinenSonUmreci] = useState<Umreci | null>(null);

  const aktifTurIdSet = new Set(
    turlar.filter((t) => !turGecmisMi(t)).map((t) => t.id)
  );
  const gecmisTurSayisi = turlar.filter((t) => turGecmisMi(t)).length;
  const gosterilenTurlar = gecmisTurlariGoster
    ? turlar
    : turlar.filter((t) => !turGecmisMi(t));
  const aktifTabanUmreciler = gecmisTurlariGoster
    ? umreciler
    : umreciler.filter((u) => aktifTurIdSet.has(u.turId));

  // Manuel Kayıt Form State'leri
  const [adSoyad, setAdSoyad] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [telefon, setTelefon] = useState("");
  const [seciliTurId, setSeciliTurId] = useState<number | "">("");
  const [manuelTurUyarisi, setManuelTurUyarisi] = useState<boolean>(false);
  const [odaTipi, setOdaTipi] = useState<"2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "">(
    ""
  );
  const [pasaportNo, setPasaportNo] = useState("");
  const [dogumTarihi, setDogumTarihi] = useState("");
  const [cinsiyet, setCinsiyet] = useState<"Erkek" | "Kadın" | "">("");
  const [uyruk, setUyruk] = useState("TR");
  const [pasaportVerilisTarihi, setPasaportVerilisTarihi] = useState("");
  const [pasaportGecerlilikTarihi, setPasaportGecerlilikTarihi] = useState("");

  // İsteğe Bağlı Özel Seçenekler
  const [yolcuTipi, setYolcuTipi] = useState<"Yetişkin" | "Çocuk" | "Bebek" | "">(
    ""
  );
  const [hocaMi, setHocaMi] = useState<boolean>(false);
  const [referansKisiMi, setReferansKisiMi] = useState<boolean>(false);
  const [hocaOzelPrimUsd, setHocaOzelPrimUsd] = useState<string>("");
  const [ucretsizMi, setUcretsizMi] = useState<boolean>(false);
  const [muafGiderler, setMuafGiderler] = useState<string[]>([]);
  const [ozelTutarUsd, setOzelTutarUsd] = useState<string>("");
  const [referansHoca, setReferansHoca] = useState<string>("");
  const [disReferansModu, setDisReferansModu] = useState<boolean>(false);
  const [referansOzelPrimUsd, setReferansOzelPrimUsd] = useState<string>("");

  const [islenenHazirForm, setIslenenHazirForm] = useState<typeof hazirForm>(null);
  if (hazirForm !== islenenHazirForm) {
    setIslenenHazirForm(hazirForm);
    if (hazirForm) {
      setAdSoyad(hazirForm.adSoyad);
      setTelefon(hazirForm.telefon);
      setSeciliTurId(hazirForm.turId ?? "");
      setKayitYontemi("manuel-ekle");
    }
  }

  const adRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const tcRef = useRef<HTMLInputElement>(null);
  const pasaportRef = useRef<HTMLInputElement>(null);

  // Ödeme & Taksit Sekmesi State'leri
  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [odemeModu, setOdemeModu] = useState<"tek-odeme" | "taksit">("tek-odeme");
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");
  const [yeniTaksitSayisi, setYeniTaksitSayisi] = useState<number>(3);

  const aktifTur =
    seciliTurId !== ""
      ? turlar.find((t) => t.id === Number(seciliTurId))
      : undefined;

  const paketFiyatiHesapla = (
    turObj: TurPaketi | undefined,
    secilenOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "",
    tip: "Yetişkin" | "Çocuk" | "Bebek" | "" | undefined,
    ucretsiz: boolean
  ) => {
    if (ucretsiz) return 0;
    if (!turObj) return 0;
    let taban =
      secilenOda === "2 Kişilik"
        ? turObj.fiyat2Li
        : secilenOda === "3 Kişilik"
        ? turObj.fiyat3Lu
        : secilenOda === "4 Kişilik"
        ? turObj.fiyat4Lu
        : 0;
    if (tip === "Bebek") {
      taban = turObj.fiyatBebek ?? Math.round(turObj.fiyat4Lu * 0.45);
    } else if (tip === "Çocuk") {
      taban = turObj.fiyatCocuk ?? Math.round(turObj.fiyat4Lu * 0.75);
    }
    if (taban <= 0) return 0;
    return Math.max(0, taban);
  };

  const otomatikFiyat = paketFiyatiHesapla(
    aktifTur,
    odaTipi,
    yolcuTipi,
    ucretsizMi
  );

  const kaydedilecekFiyat = ucretsizMi
    ? 0
    : ozelTutarUsd.trim() !== "" && !isNaN(Number(ozelTutarUsd))
    ? Math.max(0, Number(ozelTutarUsd))
    : otomatikFiyat;

  const [sabitTemsilciler, setSabitTemsilciler] = useState<string[]>(() => {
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
  });

  const referansAdaylari = Array.from(
    new Set([
      ...sabitTemsilciler,
      ...umreciler
        .filter((u) => u.hocaMi || u.referansKisiMi)
        .map((u) => u.adSoyad.trim())
        .filter(Boolean),
    ])
  );

  // Ön kayıttaki kalan kişiler seçili tura sığmıyorsa haber ver (kaydı engellemez)
  const onKayitYerUyarisi = (() => {
    if (!hazirForm || !aktifTur) return "";
    const bos = Math.max(
      0,
      aktifTur.kontenjan - umreciler.filter((u) => u.turId === aktifTur.id).length
    );
    const kalan = hazirForm.kisi - hazirForm.kaydedilen;
    return kalan > bos ? `Turda ${bos} boş yer var, ${kalan} kişi kaydedilecek.` : "";
  })();

  const kayitEkle = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aktifTur) {
      setManuelTurUyarisi(true);
      setKayitBasariliMesaj("Lütfen yolcunun kaydedileceği hedef turu seçin.");
      setTimeout(() => setKayitBasariliMesaj(""), 3000);
      return;
    }
    const hedefTur = aktifTur;
    if (!adSoyad.trim()) return;

    const yeniIsim = adSoyad.toLocaleUpperCase("tr-TR");
    const rolSahibiMi = hocaMi || referansKisiMi;
    const ozelPrimDegeri =
      rolSahibiMi && hocaOzelPrimUsd.trim() !== "" && !isNaN(Number(hocaOzelPrimUsd))
        ? Math.max(0, Number(hocaOzelPrimUsd))
        : undefined;

    const disRefPrimDegeri =
      !rolSahibiMi &&
      referansHoca.trim() !== "" &&
      referansOzelPrimUsd.trim() !== "" &&
      !isNaN(Number(referansOzelPrimUsd))
        ? Math.max(0, Number(referansOzelPrimUsd))
        : undefined;

    if (disReferansModu && referansHoca.trim()) {
      const yeniTemsilci = referansHoca.trim().toLocaleUpperCase("tr-TR");
      const guncelTemsilciler = Array.from(new Set([...sabitTemsilciler, yeniTemsilci]));
      setSabitTemsilciler(guncelTemsilciler);
      if (typeof window !== "undefined") {
        localStorage.setItem(
          "nurusiyah_sabit_temsilciler_v1",
          JSON.stringify(guncelTemsilciler)
        );
      }
    }

    onUmreciEkle({
      id: yeniId(),
      adSoyad: yeniIsim,
      tcNo,
      telefon,
      turId: hedefTur.id,
      odaTipi,
      yolcuTipi: yolcuTipi || undefined,
      hocaMi,
      referansKisiMi,
      hocaOzelPrimUsd: ozelPrimDegeri,
      ucretsizMi,
      indirimUsd: 0,
      referansHoca: hocaMi ? "" : referansHoca.trim().toLocaleUpperCase("tr-TR"),
      referansOzelPrimUsd: disRefPrimDegeri,
      pasaportNo: pasaportNo.toUpperCase(),
      dogumTarihi: dogumTarihi || undefined,
      cinsiyet: cinsiyet || undefined,
      uyruk: uyruk.trim().toUpperCase() || "TR",
      pasaportVerilisTarihi: pasaportVerilisTarihi || undefined,
      pasaportGecerlilikTarihi: pasaportGecerlilikTarihi || undefined,
      pasaportTeslim: pasaportNo.trim().length > 0,
      vizeDurumu: "Başvurulmadı",
      muafGiderler: muafGiderler.length > 0 ? muafGiderler : undefined,
      pnrKodu: "",
      toplamTutar: kaydedilecekFiyat,
      odenenTutar: 0,
    }, hazirForm?.id);

    // Aile kaydında sıradaki kişi hemen yazılabilsin
    if (hazirForm && hazirForm.kaydedilen + 1 < hazirForm.kisi) adRef.current?.focus();

    setAdSoyad("");
    setTcNo("");
    setTelefon("");
    setPasaportNo("");
    setDogumTarihi("");
    setCinsiyet("");
    setUyruk("TR");
    setPasaportVerilisTarihi("");
    setPasaportGecerlilikTarihi("");
    setYolcuTipi("");
    setHocaMi(false);
    setReferansKisiMi(false);
    setHocaOzelPrimUsd("");
    setDisReferansModu(false);
    setReferansOzelPrimUsd("");
    setUcretsizMi(false);
    setMuafGiderler([]);
    setOzelTutarUsd("");

    setManuelKayitBalonu({
      isim: yeniIsim,
      turAdi: hedefTur.ad,
    });
    setTimeout(() => {
      setManuelKayitBalonu((mevcut) => (mevcut?.isim === yeniIsim ? null : mevcut));
    }, 4500);
  };

  const handleEnterGecis = (
    e: React.KeyboardEvent<HTMLInputElement>,
    sonrakiRef?: React.RefObject<HTMLInputElement | null>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (sonrakiRef?.current) {
        sonrakiRef.current.focus();
      } else {
        kayitEkle();
      }
    }
  };

  const umreciSilVeGeriAlHazirla = (yolcu: Umreci) => {
    setSilinenSonUmreci(yolcu);
    onUmreciSil(yolcu.id);
    setTimeout(() => {
      setSilinenSonUmreci((mevcut) => (mevcut?.id === yolcu.id ? null : mevcut));
    }, 6000);
  };

  const silineniGeriAl = () => {
    if (!silinenSonUmreci) return;
    onUmreciEkle(silinenSonUmreci);
    setSilinenSonUmreci(null);
    setKayitBasariliMesaj(`${silinenSonUmreci.adSoyad} geri yüklendi.`);
    setTimeout(() => setKayitBasariliMesaj(""), 3000);
  };

  const editFormTarifeDegistir = (
    yeniTurId: number,
    yeniOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "",
    yeniTip: "Yetişkin" | "Çocuk" | "Bebek" | undefined
  ) => {
    if (!editForm) return;
    const eskiTur = turlar.find((t) => t.id === Number(editForm.turId));
    const yeniTur = turlar.find((t) => t.id === Number(yeniTurId));
    const eskiStandart = paketFiyatiHesapla(
      eskiTur,
      editForm.odaTipi,
      editForm.yolcuTipi,
      Boolean(editForm.ucretsizMi)
    );
    const yeniStandart = paketFiyatiHesapla(
      yeniTur,
      yeniOda,
      yeniTip,
      Boolean(editForm.ucretsizMi)
    );
    const mevcutTutar = Number(editForm.toplamTutar || 0);
    const yeniToplam = editForm.ucretsizMi
      ? 0
      : mevcutTutar === 0 || (eskiStandart > 0 && mevcutTutar === eskiStandart)
      ? yeniStandart
      : mevcutTutar;

    const tipDegisti = yeniTip !== editForm.yolcuTipi;
    const yeniMuaf = tipDegisti
      ? yasTipiVarsayilanMuafiyet(yeniTip)
      : editForm.muafGiderler || [];

    setEditForm({
      ...editForm,
      turId: yeniTurId,
      odaTipi: yeniOda,
      yolcuTipi: yeniTip,
      muafGiderler: yeniMuaf.length > 0 ? yeniMuaf : undefined,
      toplamTutar: yeniToplam,
    });
  };

  const hizliOdaDegistir = (
    u: Umreci,
    yeniOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | ""
  ) => {
    const ilgiliTur = turlar.find((t) => t.id === u.turId);
    const eskiStandart = paketFiyatiHesapla(
      ilgiliTur,
      u.odaTipi,
      u.yolcuTipi,
      Boolean(u.ucretsizMi)
    );
    const yeniStandart = paketFiyatiHesapla(
      ilgiliTur,
      yeniOda,
      u.yolcuTipi,
      Boolean(u.ucretsizMi)
    );
    const yeniToplam = u.ucretsizMi
      ? 0
      : u.toplamTutar === 0 || (eskiStandart > 0 && u.toplamTutar === eskiStandart)
      ? yeniStandart
      : u.toplamTutar;

    onUmreciGuncelle({
      ...u,
      odaTipi: yeniOda,
      toplamTutar: yeniToplam,
      odenenTutar:
        yeniToplam > 0 ? Math.min(yeniToplam, u.odenenTutar) : u.odenenTutar,
    });
  };

  const duzenlemeKaydet = () => {
    if (!editForm || !editForm.adSoyad.trim()) return;
    const guncelFiyat = editForm.ucretsizMi
      ? 0
      : Math.max(0, Number(editForm.toplamTutar || 0));

    const editRolSahibi = Boolean(editForm.hocaMi || editForm.referansKisiMi);
    const temizRef = editForm.hocaMi
      ? ""
      : (editForm.referansHoca || "").trim().toLocaleUpperCase("tr-TR");

    if (temizRef && editDisReferansModu) {
      const guncelTemsilciler = Array.from(new Set([...sabitTemsilciler, temizRef]));
      setSabitTemsilciler(guncelTemsilciler);
      if (typeof window !== "undefined") {
        localStorage.setItem(
          "nurusiyah_sabit_temsilciler_v1",
          JSON.stringify(guncelTemsilciler)
        );
      }
    }

    onUmreciGuncelle({
      ...editForm,
      adSoyad: editForm.adSoyad.toLocaleUpperCase("tr-TR"),
      hocaOzelPrimUsd: editRolSahibi ? editForm.hocaOzelPrimUsd : undefined,
      referansHoca: temizRef,
      referansOzelPrimUsd:
        editForm.hocaMi || !temizRef ? undefined : editForm.referansOzelPrimUsd,
      pasaportNo: editForm.pasaportNo.toUpperCase(),
      pasaportTeslim: editForm.pasaportNo.trim().length > 0 || editForm.pasaportTeslim,
      indirimUsd: 0,
      toplamTutar: guncelFiyat,
      odenenTutar:
        guncelFiyat > 0
          ? Math.min(guncelFiyat, Math.max(0, Number(editForm.odenenTutar)))
          : editForm.ucretsizMi
          ? 0
          : Math.max(0, Number(editForm.odenenTutar)),
    });
    bildir(`${editForm.adSoyad.trim()} bilgileri kaydedildi.`);
    setEditDisReferansModu(false);
    setDuzenlenenId(null);
    setEditForm(null);
  };

  const odemeOnayla = (id: number) => {
    const miktar = Number(girilenOdemeTutari);
    if (!isNaN(miktar) && miktar !== 0) {
      onOdemeEkle(id, miktar);
    }
    setOdemeGirilenId(null);
    setGirilenOdemeTutari("");
  };

  const taksitPlaniOlustur = (yolcu: Umreci) => {
    const kalan = Math.max(0, yolcu.toplamTutar - yolcu.odenenTutar);
    if (kalan <= 0 || yeniTaksitSayisi < 2) return;

    const taksitBasi = Math.floor(kalan / yeniTaksitSayisi);
    const kusurat = kalan - taksitBasi * yeniTaksitSayisi;
    const bugun = new Date();

    const plan: TaksitKalemi[] = Array.from({ length: yeniTaksitSayisi }).map(
      (_, idx) => {
        const vade = new Date(bugun);
        vade.setMonth(bugun.getMonth() + idx + 1);
        return {
          id: yeniId(),
          vadeTarihi: vade.toLocaleDateString("tr-TR"),
          tutar: idx === 0 ? taksitBasi + kusurat : taksitBasi,
          odendi: false,
        };
      }
    );

    onUmreciGuncelle({
      ...yolcu,
      taksitPlani: plan,
    });
    bildir(`${yolcu.adSoyad}: ${yeniTaksitSayisi} taksitlik ödeme planı oluşturuldu.`);
  };

  const taksitOde = (yolcu: Umreci, taksitId: number) => {
    const plan = yolcu.taksitPlani || [];
    const hedefTaksit = plan.find((t) => t.id === taksitId);
    if (!hedefTaksit || hedefTaksit.odendi) return;

    const guncelPlan = plan.map((t) =>
      t.id === taksitId ? { ...t, odendi: true } : t
    );

    onUmreciGuncelle({
      ...yolcu,
      odenenTutar: Math.min(yolcu.toplamTutar, yolcu.odenenTutar + hedefTaksit.tutar),
      taksitPlani: guncelPlan,
    });
    bildir(`${yolcu.adSoyad}: ${trSayi(hedefTaksit.tutar)} USD taksit ödemesi alındı.`);
  };

  const taksitPlaniniKaldir = (yolcu: Umreci) => {
    onUmreciGuncelle({
      ...yolcu,
      taksitPlani: [],
    });
  };

  const sayacTabanUmreciler =
    turFiltreId === "tumu"
      ? aktifTabanUmreciler
      : aktifTabanUmreciler.filter((u) => u.turId === Number(turFiltreId));

  const pasaportEksikSayisi = sayacTabanUmreciler.filter(
    (u) => !u.pasaportTeslim
  ).length;
  const sureYetmiyorMu = (u: Umreci) =>
    pasaportSureUyarisi(
      u.pasaportGecerlilikTarihi,
      turlar.find((t) => t.id === u.turId)
    ) !== "";
  const sureYetmeyenSayisi = sayacTabanUmreciler.filter(sureYetmiyorMu).length;
  const vizeEksikSayisi = sayacTabanUmreciler.filter(
    (u) =>
      !(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı"
  ).length;
  const cantaEksikSayisi = sayacTabanUmreciler.filter(
    (u) => !(u.muafGiderler || []).includes("canta") && !u.cantaTeslim
  ).length;
  const borcluSayisi = sayacTabanUmreciler.filter(
    (u) => !u.ucretsizMi && u.toplamTutar - u.odenenTutar > 0
  ).length;
  const tamamlananSayisi = sayacTabanUmreciler.filter(
    (u) =>
      u.pasaportTeslim &&
      ((u.muafGiderler || []).includes("vize") || u.vizeDurumu === "Onaylandı") &&
      (u.ucretsizMi || u.toplamTutar - u.odenenTutar <= 0)
  ).length;

  const filtrelenmisListe = umreciler.filter((u) => {
    const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
    const q = arama.trim().toLowerCase();
    const aramaUyumu =
      !q ||
      u.adSoyad.toLowerCase().includes(q) ||
      turAdi.toLowerCase().includes(q) ||
      u.pasaportNo.toLowerCase().includes(q) ||
      u.tcNo.toLowerCase().includes(q) ||
      (u.telefon || "").includes(q) ||
      (u.referansHoca || "").toLowerCase().includes(q);

    const turUyumu = turFiltreId === "tumu" ? true : u.turId === Number(turFiltreId);
    const aktiflikUyumu =
      turFiltreId !== "tumu" ||
      gecmisTurlariGoster ||
      aktifTurIdSet.has(u.turId);

    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
    const vizeMuaf = (u.muafGiderler || []).includes("vize");
    const cantaMuaf = (u.muafGiderler || []).includes("canta");
    const evrakTamam = u.pasaportTeslim && (vizeMuaf || u.vizeDurumu === "Onaylandı");

    const durumUyumu =
      durumFiltresi === "tumu"
        ? true
        : durumFiltresi === "eksik"
        ? !evrakTamam
        : durumFiltresi === "pasaport-eksik"
        ? !u.pasaportTeslim
        : durumFiltresi === "vize-eksik"
        ? !vizeMuaf && u.vizeDurumu !== "Onaylandı"
        : durumFiltresi === "canta-eksik"
        ? !cantaMuaf && !u.cantaTeslim
        : durumFiltresi === "sure-yetmiyor"
        ? sureYetmiyorMu(u)
        : durumFiltresi === "borclu"
        ? !u.ucretsizMi && kalan > 0
        : evrakTamam && (u.ucretsizMi || kalan <= 0);

    return aramaUyumu && turUyumu && aktiflikUyumu && durumUyumu;
  });

  const gruplanmisKafileler = (() => {
    const gruplar: { turId: number; turAdi: string; tarih: string; yolcular: Umreci[] }[] = [];

    gosterilenTurlar.forEach((tur) => {
      const kisiler = yolculariSirala(
        filtrelenmisListe.filter((u) => u.turId === tur.id)
      );
      if (kisiler.length > 0 || Number(turFiltreId) === tur.id) {
        gruplar.push({
          turId: tur.id,
          turAdi: tur.ad,
          tarih: tur.baslangicTarihi,
          yolcular: kisiler,
        });
      }
    });

    if (gecmisTurlariGoster) {
      const bilinenTurIds = new Set(turlar.map((t) => t.id));
      const digerleri = filtrelenmisListe.filter((u) => !bilinenTurIds.has(u.turId));
      if (digerleri.length > 0) {
        gruplar.push({
          turId: -1,
          turAdi: "Diğer / Arşiv Kafile Kayıtları",
          tarih: "-",
          yolcular: digerleri,
        });
      }
    }

    return gruplar;
  })();

  const kisaTarihGoster = (iso?: string) => {
    if (!iso) return "";
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
  };

  // Ortak fonksiyon: app/lib/bicim.ts → paraBicimle (kisaCinsiyet de oradan geliyor)
  const paraGoster = (usdTutar: number): string =>
    paraBicimle(usdTutar, varsayilanDoviz, usdKur, sarKur);

  const renderYolcuKarti = (u: Umreci, siraNo: number) => {
    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
    const odemeYuzdesi =
      u.toplamTutar > 0
        ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
        : 0;
    const aktifTaksitSayisi = (u.taksitPlani || []).filter((t) => !t.odendi).length;

    return (
      <tr key={u.id} data-ns-umreci={u.id} className="hover:bg-stone-50/80">
        <td className="p-3.5">
          <div className="font-bold text-stone-800 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-stone-400 mr-0.5">
              {siraNo}.
            </span>
            <span>{u.adSoyad}</span>
            {u.hocaMi && (
              <span className="px-1.5 py-0.5 rounded bg-[#141416] text-[var(--ns-accent,#DFB468)] text-[10px]">
                Hoca
              </span>
            )}
            {!u.hocaMi && u.referansKisiMi && (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                Referans
              </span>
            )}
            {u.yolcuTipi === "Bebek" && (
              <span className="px-1.5 py-0.5 rounded bg-pink-50 text-pink-700 border border-pink-200 text-[10px]">
                Bebek
              </span>
            )}
            {u.yolcuTipi === "Çocuk" && (
              <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px]">
                Çocuk
              </span>
            )}
            {kisaCinsiyet(u.cinsiyet) && (
              <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-semibold">
                {kisaCinsiyet(u.cinsiyet)}
              </span>
            )}
            {(u.indirimUsd || 0) > 0 && !u.ucretsizMi && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px]">
                -{u.indirimUsd}$
              </span>
            )}
            {(u.muafGiderler || [])
              .filter((m) => m !== "vize" && m !== "canta")
              .map((m) => {
                const etiket =
                  MUAFIYET_SECENEKLERI.find((s) => s.id === m)?.etiket || m;
                return (
                  <span
                    key={m}
                    className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/80 text-[10px] font-semibold"
                  >
                    {etiket} Muaf
                  </span>
                );
              })}
          </div>
          <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
            {u.telefon && (
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3 text-stone-400" />{" "}
                <span className="ns-kopyalanir">{u.telefon}</span>
              </span>
            )}
            {u.tcNo && <span className="font-mono">T.C.: <span className="ns-kopyalanir">{u.tcNo}</span></span>}
            {u.referansHoca && (
              <span className="text-[var(--ns-accent-text,#9E7538)] font-semibold">
                Ref: {u.referansHoca}
              </span>
            )}
          </div>
          {(u.dogumTarihi || u.pasaportVerilisTarihi || u.pasaportGecerlilikTarihi) && (
            <div className="text-[10.5px] text-stone-500 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
              {u.dogumTarihi && (
                <span>
                  Doğum: <strong className="font-mono font-semibold text-stone-700">{kisaTarihGoster(u.dogumTarihi)}</strong>
                </span>
              )}
              {u.pasaportVerilisTarihi && (
                <span>
                  Veriliş: <strong className="font-mono font-semibold text-stone-700">{kisaTarihGoster(u.pasaportVerilisTarihi)}</strong>
                </span>
              )}
              {u.pasaportGecerlilikTarihi &&
                (() => {
                  const uyari = pasaportSureUyarisi(u.pasaportGecerlilikTarihi, turlar.find((t) => t.id === u.turId));
                  return (
                    <span className={uyari ? "font-semibold text-red-600" : undefined}>
                      Bitiş:{" "}
                      <strong
                        className={`font-mono font-semibold ${uyari ? "text-red-600" : "text-stone-700"}`}
                      >
                        {kisaTarihGoster(u.pasaportGecerlilikTarihi)}
                      </strong>
                      {uyari && ` ${uyari}`}
                    </span>
                  );
                })()}
            </div>
          )}
        </td>

        <td className="px-2.5 py-3.5 whitespace-nowrap">
          {(() => {
            const turObj = turlar.find((t) => t.id === u.turId);
            return (
              <HizliOdaSecici
                deger={u.odaTipi}
                fiyatlar={
                  turObj
                    ? {
                        fiyat2Li: turObj.fiyat2Li,
                        fiyat3Lu: turObj.fiyat3Lu,
                        fiyat4Lu: turObj.fiyat4Lu,
                      }
                    : undefined
                }
                onDegistir={(yeniOda) => hizliOdaDegistir(u, yeniOda)}
              />
            );
          })()}
        </td>

        <td className="px-2.5 py-3.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => onPasaportToggle(u.id)}
            className={`touch-manipulation w-[112px] inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border ${
              u.pasaportTeslim
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-stone-100 text-stone-600 border-stone-200"
            }`}
          >
            {u.pasaportTeslim ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{u.pasaportNo || "Teslim"}</span>
              </>
            ) : (
              <>
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                <span>Eksik</span>
              </>
            )}
          </button>
        </td>

        <td className="px-2.5 py-3.5 whitespace-nowrap">
          {(u.muafGiderler || []).includes("vize") ? (
            <span
              title="Vizeden muaf"
              className="w-[118px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-200"
            >
              Muaf
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onVizeDegistir(u.id)}
              className={
                "touch-manipulation w-[118px] inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border " +
                (u.vizeDurumu === "Onaylandı"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : u.vizeDurumu === "Bekliyor"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-stone-100 text-stone-600 border-stone-200")
              }
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{u.vizeDurumu}</span>
            </button>
          )}
        </td>

        <td className="px-2.5 py-3.5 whitespace-nowrap">
          {(u.muafGiderler || []).includes("canta") ? (
            <span
              title="Çantadan muaf"
              className="w-[84px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-200"
            >
              Muaf
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onCantaToggle?.(u.id)}
              className={
                "touch-manipulation w-[84px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border transition " +
                (u.cantaTeslim
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200/70")
              }
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>{u.cantaTeslim ? "Aldı" : "Almadı"}</span>
            </button>
          )}
        </td>

        <td className="px-2.5 py-3.5">
          {u.ucretsizMi ? (
            <div className="w-full text-center text-[11px] font-bold text-stone-700 px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-200 whitespace-nowrap">
              0 $ (Ücretsiz)
            </div>
          ) : odemeGirilenId === u.id ? (
            <div className="w-full bg-stone-50 p-2 rounded-xl border border-[var(--ns-accent,#DFB468)] space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <div className="inline-flex bg-stone-200/80 p-0.5 rounded-lg text-[10px]">
                  <button
                    type="button"
                    onClick={() => setOdemeModu("tek-odeme")}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      odemeModu === "tek-odeme"
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                        : "text-stone-600"
                    }`}
                  >
                    Ödeme Gir
                  </button>
                  <button
                    type="button"
                    onClick={() => setOdemeModu("taksit")}
                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                      odemeModu === "taksit"
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                        : "text-stone-600"
                    }`}
                  >
                    Taksit
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOdemeGirilenId(null)}
                  className="text-stone-400 hover:text-stone-700 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {odemeModu === "tek-odeme" ? (
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <span className="absolute left-2.5 top-1.5 text-xs font-bold text-[var(--ns-accent-text,#9E7538)]">
                      $
                    </span>
                    <input
                      type="number"
                      placeholder="+/- Tutar"
                      max={kalan}
                      min={-u.odenenTutar}
                      value={girilenOdemeTutari}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "" || raw === "-") {
                          setGirilenOdemeTutari(raw);
                          return;
                        }
                        const val = Number(raw);
                        if (val > kalan) {
                          setGirilenOdemeTutari(String(kalan));
                        } else if (val < -u.odenenTutar) {
                          setGirilenOdemeTutari(String(-u.odenenTutar));
                        } else {
                          setGirilenOdemeTutari(raw);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") odemeOnayla(u.id);
                        if (e.key === "Escape") setOdemeGirilenId(null);
                      }}
                      className="w-full h-8 pl-6 pr-2 border border-stone-300 focus:border-[var(--ns-accent,#DFB468)] bg-white rounded-lg text-xs font-bold focus:outline-none"
                      autoFocus
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => odemeOnayla(u.id)}
                    className="h-8 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 rounded-lg text-xs font-bold"
                  >
                    Onayla
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 text-[11px]">
                  {(u.taksitPlani || []).length > 0 ? (
                    <>
                      {(u.taksitPlani || []).map((tk, tIdx) => (
                        <div
                          key={tk.id}
                          className="flex items-center justify-between gap-2 bg-white px-2 py-1 rounded-lg border border-stone-200"
                        >
                          <span>
                            {tIdx + 1}. ({tk.vadeTarihi}): <strong>{tk.tutar}$</strong>
                          </span>
                          {tk.odendi ? (
                            <span className="text-emerald-600 font-bold">Ödendi ✓</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => taksitOde(u, tk.id)}
                              className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2 py-0.5 rounded font-bold"
                            >
                              Öde
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => taksitPlaniniKaldir(u)}
                        className="text-[10px] text-red-500 hover:underline"
                      >
                        Taksit Planını Sil
                      </button>
                    </>
                  ) : kalan > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <div className="w-28">
                        <OzelSecici
                          compact={true}
                          secenekler={[2, 3, 4, 5, 6].map((n) => ({
                            value: String(n),
                            label: `${n} Taksit`,
                          }))}
                          seciliDeger={String(yeniTaksitSayisi)}
                          onDegistir={(val) => setYeniTaksitSayisi(Number(val))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => taksitPlaniOlustur(u)}
                        className="flex-1 h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2.5 rounded-xl font-bold"
                      >
                        Böl ({kalan}$)
                      </button>
                    </div>
                  ) : (
                    <span className="text-emerald-600 font-semibold block text-center py-1">
                      ✓ Borç tamamlandı
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="ns-odeme-kutu w-full flex items-center justify-between gap-2.5 bg-stone-50/90 px-2.5 py-1.5 rounded-xl border border-stone-200/80">
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-[11px] font-bold text-stone-800 whitespace-nowrap leading-none">
                  {u.toplamTutar > 0 || u.odenenTutar > 0 ? (
                    <>
                      {paraGoster(u.odenenTutar)}
                      {u.toplamTutar > 0 && (
                        <span className="text-stone-400 font-normal">
                          {" / "}{paraGoster(u.toplamTutar)}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-stone-300 font-normal">—</span>
                  )}
                </div>
                <div className="w-full h-1 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      u.toplamTutar > 0 && kalan === 0
                        ? "bg-emerald-500"
                        : "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)]"
                    }`}
                    style={{ width: `${odemeYuzdesi}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOdemeGirilenId(u.id);
                  setOdemeModu("tek-odeme");
                  setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                }}
                className="touch-manipulation inline-flex items-center justify-center gap-1 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-2 py-1.5 rounded-lg text-[10px] font-bold transition shrink-0"
              >
                <DollarSign className="w-3 h-3" />
                <span>Ödeme</span>
                {aktifTaksitSayisi > 0 && (
                  <span className="px-1 rounded bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[9px]">
                    {aktifTaksitSayisi}T
                  </span>
                )}
              </button>
            </div>
          )}
        </td>

        <td className="p-3.5 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setEditDisReferansModu(false);
                setDuzenlenenId(u.id);
                setEditForm({ ...u });
              }}
              title="Düzenle"
              className="touch-manipulation p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 transition"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <SilDugmesi ad={u.adSoyad} onOnayla={() => umreciSilVeGeriAlHazirla(u)} />
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4">
      {/* KOMPAKT YOLCU DÜZENLEME MODALI (3×3 HİZALI) */}
      {duzenlenenId !== null &&
        editForm &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onPointerDown={(e) => {
              e.currentTarget.dataset.backdropDown =
                e.target === e.currentTarget ? "1" : "0";
            }}
            onClick={(e) => {
              const disardanBasildi = e.currentTarget.dataset.backdropDown === "1";
              e.currentTarget.dataset.backdropDown = "0";
              if (e.target === e.currentTarget && (disardanBasildi || e.detail === 0)) {
                setEditDisReferansModu(false);
                setDuzenlenenId(null);
                setEditForm(null);
              }
            }}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ns-duzenle-modal w-full max-w-[720px] bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[96vh] sm:max-h-[94vh] animate-ns-pop"
            >
              {/* Başlık */}
              <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                  Yolcu Düzenle — {editForm.adSoyad}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditDisReferansModu(false);
                    setDuzenlenenId(null);
                    setEditForm(null);
                  }}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* İçerik */}
              <div className="px-3 sm:px-4 py-2 sm:py-3 overflow-y-auto space-y-2 sm:space-y-2.5 text-xs">
                {/* 1. KİMLİK & PASAPORT (3×3 HİZALI) */}
                <div className="space-y-1.5 sm:space-y-2">
                  {/* SATIR 1: AD SOYAD | PASAPORT NO | T.C. KİMLİK NO */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Ad Soyad *
                      </label>
                      <input
                        type="text"
                        placeholder="AHMET YILMAZ"
                        autoCapitalize="characters"
                        value={editForm.adSoyad}
                        onChange={(e) =>
                          setEditForm({ ...editForm, adSoyad: buyukYaz(e) })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Pasaport No
                      </label>
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="U12345678"
                        autoCapitalize="characters"
                        value={editForm.pasaportNo}
                        onChange={(e) =>
                          setEditForm({ ...editForm, pasaportNo: buyukYaz(e, "en") })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        T.C. Kimlik No
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        placeholder="11 Haneli TC"
                        value={editForm.tcNo}
                        onChange={(e) =>
                          setEditForm({ ...editForm, tcNo: e.target.value })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>

                  {/* SATIR 2: DOĞUM TARİHİ | PAS. VERİLİŞ | PAS. BİTİŞ */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Doğum Tarihi
                      </label>
                      <OzelTarihSecici
                        value={editForm.dogumTarihi || ""}
                        onChange={(val) =>
                          setEditForm({ ...editForm, dogumTarihi: val })
                        }
                        className="h-8"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Pas. Veriliş
                      </label>
                      <OzelTarihSecici
                        value={editForm.pasaportVerilisTarihi || ""}
                        onChange={(val) =>
                          setEditForm({ ...editForm, pasaportVerilisTarihi: val })
                        }
                        className="h-8"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        <PasaportBitisEtiketi bitis={editForm.pasaportGecerlilikTarihi} tur={turlar.find((t) => t.id === Number(editForm.turId))} />
                      </label>
                      <OzelTarihSecici
                        value={editForm.pasaportGecerlilikTarihi || ""}
                        onChange={(val) =>
                          setEditForm({
                            ...editForm,
                            pasaportGecerlilikTarihi: val,
                          })
                        }
                        className="h-8"
                      />
                    </div>
                  </div>

                  {/* SATIR 3: YAŞ KATEGORİSİ | CİNSİYET + UYRUK | ODA TİPİ */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Yaş Kategorisi
                      </label>
                      <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                        {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => (
                          <button
                            key={tip}
                            type="button"
                            onClick={() =>
                              editFormTarifeDegistir(
                                editForm.turId,
                                editForm.odaTipi,
                                editForm.yolcuTipi === tip ? undefined : tip
                              )
                            }
                            className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                              editForm.yolcuTipi === tip
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {tip}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1 sm:gap-1.5 items-end min-w-0">
                      <div className="col-span-2 min-w-0">
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Cinsiyet
                        </label>
                        <div className="ns-kutu grid grid-cols-2 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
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
                                setEditForm({
                                  ...editForm,
                                  cinsiyet:
                                    editForm.cinsiyet === c.val ? undefined : c.val,
                                })
                              }
                              className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                                editForm.cinsiyet === c.val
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
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Uyruk
                        </label>
                        <input
                          type="text"
                          maxLength={3}
                          value={editForm.uyruk || "TR"}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              uyruk: e.target.value.toUpperCase(),
                            })
                          }
                          className="w-full h-8 border border-stone-300 bg-white rounded-xl px-1 text-[10.5px] sm:text-[11px] font-mono uppercase text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Oda Tipi
                      </label>
                      <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                        {(
                          [
                            { val: "2 Kişilik", etiket: "2'li" },
                            { val: "3 Kişilik", etiket: "3'lü" },
                            { val: "4 Kişilik", etiket: "4'lü" },
                          ] as const
                        ).map((oda) => (
                          <button
                            key={oda.val}
                            type="button"
                            onClick={() =>
                              editFormTarifeDegistir(
                                editForm.turId,
                                editForm.odaTipi === oda.val ? "" : oda.val,
                                editForm.yolcuTipi
                              )
                            }
                            className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                              editForm.odaTipi === oda.val
                                ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-2xs"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {oda.etiket}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ALT BÖLÜM: 1-1 KAFİLE | 1-2 REFERANS | 1-3 TELEFON + 2'Lİ ROL/TUTAR + MUAFİYETLER */}
                {(() => {
                  const mevcutAdaylar = Array.from(
                    new Set([
                      ...referansAdaylari,
                      ...(!editDisReferansModu && (editForm.referansHoca || "").trim()
                        ? [(editForm.referansHoca || "").trim()]
                        : []),
                    ])
                  ).filter(
                    (h) =>
                      h.toLocaleLowerCase("tr-TR") !==
                      editForm.adSoyad.trim().toLocaleLowerCase("tr-TR")
                  );

                  const editTur = turlar.find((t) => t.id === Number(editForm.turId));
                  const listeFiyati = paketFiyatiHesapla(
                    editTur,
                    editForm.odaTipi,
                    editForm.yolcuTipi,
                    false
                  );

                  return (
                    <div className="space-y-2 pt-2 border-t border-stone-100">
                      {/* 1-1: KAFİLE / TUR | 1-2: REFERANS / TEMSİLCİ | 1-3: TELEFON */}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Kafile / Tur
                          </label>
                          <TurSecici
                            turlar={turlar}
                            seciliDeger={editForm.turId}
                            onDegistir={(val) =>
                              editFormTarifeDegistir(
                                Number(val),
                                editForm.odaTipi,
                                editForm.yolcuTipi
                              )
                            }
                            compact={true}
                          />
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            {editForm.referansKisiMi
                              ? "Prim Alıcısı / Temsilci"
                              : "Referans / Temsilci"}
                          </label>
                          <OzelSecici
                            compact={true}
                            disabled={Boolean(editForm.hocaMi)}
                            secenekler={[
                              {
                                value: "",
                                label: editForm.hocaMi
                                  ? "Kafile Hocası"
                                  : editForm.referansKisiMi
                                  ? "Primi Kendisi Alır"
                                  : "Referans Yok",
                              },
                              ...mevcutAdaylar.map((h) => ({ value: h, label: h })),
                              {
                                value: "__DIS_REFERANS__",
                                label: "+ Yeni Temsilci Ekle",
                              },
                            ]}
                            seciliDeger={
                              editForm.hocaMi
                                ? ""
                                : editDisReferansModu
                                ? "__DIS_REFERANS__"
                                : editForm.referansHoca || ""
                            }
                            onDegistir={(val) => {
                              if (val === "__DIS_REFERANS__") {
                                setEditDisReferansModu(true);
                                setEditForm({ ...editForm, referansHoca: "" });
                              } else {
                                setEditDisReferansModu(false);
                                setEditForm({ ...editForm, referansHoca: val });
                              }
                            }}
                          />
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Telefon
                          </label>
                          <input
                            type="text"
                            placeholder="05XX XXX XX XX"
                            value={editForm.telefon}
                            onChange={(e) =>
                              setEditForm({ ...editForm, telefon: e.target.value })
                            }
                            className="w-full h-9 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                        </div>
                      </div>

                      {!editForm.hocaMi && editDisReferansModu && (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                          <input
                            type="text"
                            autoFocus
                            placeholder="YENİ TEMSİLCİ ADI SOYADI..."
                            autoCapitalize="characters"
                            value={editForm.referansHoca || ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                referansHoca: buyukYaz(e),
                              })
                            }
                            className="col-span-2 h-8 border border-stone-300 rounded-xl px-2.5 bg-white text-[11px] sm:text-xs font-semibold uppercase focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Özel Prim ($)"
                            title="Bu yolcu için referans kişiye verilecek prim ($)"
                            value={editForm.referansOzelPrimUsd ?? ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                referansOzelPrimUsd:
                                  e.target.value === ""
                                    ? undefined
                                    : Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="h-8 border border-stone-300 rounded-xl px-2 bg-white text-[11px] sm:text-xs font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                        </div>
                      )}

                      {/* 2. SATIR (3 EŞİT SÜTUN): GÖREV / ROL | ÜCRETSİZ | ANLAŞILAN TUTAR */}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Görev / Rol
                          </label>
                          <div className="ns-kutu grid grid-cols-2 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-9 items-center">
                            <button
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  hocaMi: !editForm.hocaMi,
                                  referansKisiMi: !editForm.hocaMi
                                    ? false
                                    : editForm.referansKisiMi,
                                })
                              }
                              className={`touch-manipulation h-full px-1 sm:px-1.5 rounded-lg text-[9.5px] sm:text-[10.5px] font-bold transition cursor-pointer truncate ${
                                editForm.hocaMi
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              Kafile Hocası
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  referansKisiMi: !editForm.referansKisiMi,
                                  hocaMi: !editForm.referansKisiMi
                                    ? false
                                    : editForm.hocaMi,
                                })
                              }
                              className={`touch-manipulation h-full px-1 sm:px-1.5 rounded-lg text-[9.5px] sm:text-[10.5px] font-bold transition cursor-pointer truncate ${
                                editForm.referansKisiMi
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              Referans
                            </button>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Ücret Durumu
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm({
                                ...editForm,
                                ucretsizMi: !editForm.ucretsizMi,
                              })
                            }
                            className={`touch-manipulation w-full h-9 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-[11px] font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer truncate ${
                              editForm.ucretsizMi
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                                : "ns-kutu text-stone-600"
                            }`}
                          >
                            {editForm.ucretsizMi && (
                              <Check className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">Ücretsiz (0 $)</span>
                          </button>
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            <span className="truncate">Anlaşılan Fiyat</span>
                            {!editForm.ucretsizMi &&
                              listeFiyati > 0 &&
                              editForm.toplamTutar !== listeFiyati && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditForm({
                                      ...editForm,
                                      toplamTutar: listeFiyati,
                                    })
                                  }
                                  title="Standart liste fiyatını uygula"
                                  className="px-1 py-[1px] rounded bg-[var(--ns-accent-soft,rgba(223,180,104,0.18))] text-[8.5px] sm:text-[9.5px] font-bold text-[var(--ns-accent-text,#9E7538)] hover:opacity-80 transition cursor-pointer shrink-0"
                                >
                                  {listeFiyati}$
                                </button>
                              )}
                          </label>
                          {editForm.ucretsizMi ? (
                            <div className="w-full h-9 px-2 rounded-xl border border-stone-300 bg-stone-50 flex items-center justify-center text-[11px] sm:text-xs font-bold text-stone-400 tabular-nums select-none truncate">
                              0 $ (Ücretsiz)
                            </div>
                          ) : (
                            <div className="ns-kutu w-full h-9 px-2 sm:px-2.5 rounded-xl border flex items-center transition-colors">
                              <input
                                type="number"
                                min={0}
                                placeholder={
                                  listeFiyati > 0 ? String(listeFiyati) : "0"
                                }
                                value={editForm.toplamTutar || ""}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    toplamTutar:
                                      e.target.value === ""
                                        ? 0
                                        : Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className="flex-1 min-w-0 h-full text-center font-bold text-[11px] sm:text-xs text-stone-900 bg-transparent focus:outline-none tabular-nums"
                              />
                              <span className="text-[10.5px] sm:text-[11px] font-bold text-stone-400 select-none shrink-0">
                                $
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 3. SATIR: MALİYET MUAFİYETLERİ */}
                      <div>
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Maliyet Muafiyetleri (Ödenmeyecek Giderler)
                        </label>
                        <div className="ns-kutu grid grid-cols-5 gap-1 p-0.5 rounded-xl border h-9 items-center">
                          {MUAFIYET_SECENEKLERI.map((m) => {
                            const secili = (editForm.muafGiderler || []).includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  const mevcut = editForm.muafGiderler || [];
                                  const guncel = secili
                                    ? mevcut.filter((x) => x !== m.id)
                                    : [...mevcut, m.id];
                                  setEditForm({
                                    ...editForm,
                                    muafGiderler: guncel.length > 0 ? guncel : undefined,
                                  });
                                }}
                                className={`touch-manipulation h-full px-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition cursor-pointer ${
                                  secili
                                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                    : "text-stone-600 hover:bg-stone-100"
                                }`}
                              >
                                {m.etiket}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Alt Butonlar */}
              <div className="px-4 py-2.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditDisReferansModu(false);
                    setDuzenlenenId(null);
                    setEditForm(null);
                  }}
                  className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={duzenlemeKaydet}
                  className="h-9 px-5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-zinc-800 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Değişiklikleri Kaydet
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <BildirimKutusu
          mesaj={kayitBasariliMesaj}
          eylem={{
            etiket: "Listeye Git →",
            onClick: () => {
              setKayitBasariliMesaj("");
              setAnaMod("liste");
            },
          }}
          onKapat={() => setKayitBasariliMesaj("")}
        />

      <BildirimKutusu
          tur="silme"
          mesaj={
            silinenSonUmreci ? (
              <>
                <strong>{silinenSonUmreci.adSoyad}</strong> silindi.
              </>
            ) : (
              ""
            )
          }
          eylem={{
            etiket: (
              <>
                <RotateCcw className="w-3.5 h-3.5" /> Geri Al
              </>
            ),
            onClick: silineniGeriAl,
          }}
        />

      {/* 1. SEVİYE: 2 ANA SAYFA SEÇİCİ */}
      {gorunumModu !== "sadece-kayit" && (
        <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setAnaMod("liste")}
            className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
              anaMod === "liste"
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Kayıtlı Umreciler ({aktifTabanUmreciler.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              gorunumModu === "sadece-liste"
                ? topluGuncelleModunuAc()
                : setAnaMod("kayit-al")
            }
            className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
              anaMod === "kayit-al"
                ? "ns-grad-btn shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            {gorunumModu === "sadece-liste" ? (
              <ScanLine className="w-4 h-4 shrink-0" />
            ) : (
              <UserPlus className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {gorunumModu === "sadece-liste"
                ? "Toplu Bilgi Güncelleme"
                : "Kayıt & Güncelleme"}
            </span>
          </button>
        </div>
      )}

      {anaMod === "liste" && (
        <div className="space-y-4">
          <div
            className={`relative bg-white rounded-2xl border border-stone-200 shadow-xs ${
              filtrePaneliAcik ? "z-30 overflow-visible" : "z-10 overflow-hidden"
            }`}
          >
            <div className="p-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltrePaneliAcik((p) => !p)}
                className={`touch-manipulation flex-1 h-10 px-3.5 rounded-xl text-xs md:text-sm font-bold flex items-center justify-between transition ${
                  filtrePaneliAcik ||
                  arama.trim() !== "" ||
                  turFiltreId !== "tumu" ||
                  durumFiltresi !== "tumu" ||
                  gecmisTurlariGoster
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                    : "bg-stone-50 text-stone-700 hover:bg-stone-100"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4 shrink-0" />
                  <span>Ara &amp; Filtrele</span>
                  {(arama.trim() !== "" ||
                    turFiltreId !== "tumu" ||
                    durumFiltresi !== "tumu" ||
                    gecmisTurlariGoster) && (
                    <span className="px-2 py-0.5 rounded-md bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[10px] font-extrabold">
                      Aktif
                    </span>
                  )}
                </span>
                {filtrePaneliAcik ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>

              {(arama.trim() !== "" ||
                turFiltreId !== "tumu" ||
                durumFiltresi !== "tumu" ||
                gecmisTurlariGoster) && (
                <button
                  type="button"
                  onClick={() => {
                    setArama("");
                    setTurFiltreId("tumu");
                    setDurumFiltresi("tumu");
                    setGecmisTurlariGoster(false);
                  }}
                  className="touch-manipulation h-10 px-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold shrink-0"
                >
                  Temizle
                </button>
              )}
            </div>

            {filtrePaneliAcik && (
              <div className="p-3.5 pt-2.5 border-t border-stone-100 space-y-3 animate-ns-pop">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="İsim, TC, pasaport, telefon veya hoca ara..."
                      value={arama}
                      onChange={(e) => setArama(e.target.value)}
                      className="w-full h-10 pl-9 pr-3 bg-white border border-stone-300 rounded-xl text-xs md:text-sm focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                    />
                  </div>

                  <div>
                    <TurSecici
                      turlar={gosterilenTurlar}
                      umreciler={aktifTabanUmreciler}
                      seciliDeger={turFiltreId}
                      onDegistir={(val) => setTurFiltreId(val)}
                      tumunuGoster={true}
                      tumuEtiketi={`Tüm Kafileler (${aktifTabanUmreciler.length} Yolcu)`}
                      compact={true}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                  {(
                    [
                      { id: "tumu", ad: "Tümü", sayi: sayacTabanUmreciler.length },
                      { id: "pasaport-eksik", ad: "Pasaport Eksik", sayi: pasaportEksikSayisi },
                      ...(sureYetmeyenSayisi > 0 || durumFiltresi === "sure-yetmiyor"
                        ? ([
                            { id: "sure-yetmiyor", ad: "Pasaport Süresi", sayi: sureYetmeyenSayisi },
                          ] as const)
                        : []),
                      { id: "vize-eksik", ad: "Vize Eksik", sayi: vizeEksikSayisi },
                      { id: "canta-eksik", ad: "Çanta Eksik", sayi: cantaEksikSayisi },
                      { id: "borclu", ad: "Borçlu", sayi: borcluSayisi },
                      { id: "tamam", ad: "Tamam", sayi: tamamlananSayisi },
                    ] as const
                  ).map((tab) => {
                    const aktif = durumFiltresi === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDurumFiltresi(tab.id)}
                        className={`touch-manipulation flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition min-w-0 ${
                          aktif
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                            : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        <span className="truncate">{tab.ad}</span>
                        <span
                          className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] shrink-0 ${
                            aktif
                              ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent,#DFB468)]"
                              : "bg-white text-stone-500 border border-stone-200"
                          }`}
                        >
                          {tab.sayi}
                        </span>
                      </button>
                    );
                  })}

                  {gecmisTurSayisi > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setGecmisTurlariGoster((p) => !p);
                        setTurFiltreId("tumu");
                      }}
                      className={`touch-manipulation flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold border transition min-w-0 ${
                        gecmisTurlariGoster
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                      }`}
                    >
                      <span className="truncate">Geçmiş Turlar</span>
                      <span
                        className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] shrink-0 ${
                          gecmisTurlariGoster
                            ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent,#DFB468)]"
                            : "bg-white text-stone-500 border border-stone-200"
                        }`}
                      >
                        {gecmisTurSayisi}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {gruplanmisKafileler.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center text-stone-400 text-sm">
              Seçili kriterlere uygun kayıtlı yolcu bulunamadı.
            </div>
          ) : (
            <div className="space-y-4">
              {gruplanmisKafileler.map((grup) => {
                const kapali = Boolean(kapaliTurlar[grup.turId]);
                const grupEksikSayisi = grup.yolcular.filter(
                  (u) =>
                    !u.pasaportTeslim ||
                    (!(u.muafGiderler || []).includes("vize") &&
                      u.vizeDurumu !== "Onaylandı")
                ).length;
                const grupKalanAlacak = grup.yolcular.reduce(
                  (acc, u) =>
                    acc + (u.ucretsizMi ? 0 : Math.max(0, u.toplamTutar - u.odenenTutar)),
                  0
                );
                const grupFiyatsizVar = grup.yolcular.some(
                  (u) => !u.ucretsizMi && !(u.toplamTutar > 0)
                );

return (
                  <div
                    key={grup.turId}
                    className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setKapaliTurlar((prev) => ({
                          ...prev,
                          [grup.turId]: !prev[grup.turId],
                        }))
                      }
                      className={`touch-manipulation group w-full px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                        kapali
                          ? "bg-white hover:bg-stone-50/90"
                          : "bg-stone-50/70 hover:bg-stone-100/70 border-b border-stone-200/80"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`w-1 h-8 rounded-full shrink-0 transition-colors ${
                            kapali
                              ? "bg-stone-300 group-hover:bg-[var(--ns-accent,#DFB468)]"
                              : "bg-[var(--ns-accent,#DFB468)]"
                          }`}
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-stone-900 text-xs sm:text-sm truncate uppercase tracking-tight">
                            {grup.turAdi.toLocaleUpperCase("tr-TR")}
                          </h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-0.5">
                            <Plane className="w-3 h-3 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                            <span className="font-mono font-medium">
                              {kisaTarihGoster(grup.tarih) || grup.tarih}
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="font-semibold text-stone-600">
                              {grup.yolcular.length} Yolcu
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                        {grupEksikSayisi > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200/80 text-[10.5px] sm:text-[11px] font-bold">
                            {grupEksikSayisi} Eksik
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-1 rounded-lg border text-[10.5px] sm:text-[11px] font-bold tabular-nums ${
                            grupKalanAlacak > 0
                              ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.14))] text-[var(--ns-accent-text,#9E7538)] border-[var(--ns-accent,#DFB468)]/35"
                              : grupFiyatsizVar
                              ? "bg-stone-50 text-stone-500 border-stone-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                          }`}
                        >
                          {grupKalanAlacak > 0
                            ? `Alacak: ${paraGoster(grupKalanAlacak)}`
                            : grupFiyatsizVar
                            ? "Fiyat eksik"
                            : "Tahsil Tamam ✓"}
                        </span>
                        <span className="w-7 h-7 rounded-lg bg-white border border-stone-200/90 text-stone-500 group-hover:border-[var(--ns-accent,#DFB468)] group-hover:text-stone-800 flex items-center justify-center transition-colors shrink-0">
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              kapali ? "" : "rotate-180"
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {!kapali && (
                      <div className="bg-white">
                        {grup.yolcular.length === 0 ? (
                          <p className="text-center text-xs text-stone-400 py-6">
                            Bu kafilede henüz yolcu kaydı yok.
                          </p>
                        ) : (
                          <>
                            {/* MASAÜSTÜ: DÜZENLİ TABLO */}
                            <div className="hidden lg:block overflow-x-auto">
                              <table className="w-full table-fixed min-w-[980px] text-left text-xs md:text-sm">
                                <colgroup>
                                  <col />
                                  <col className="w-[112px]" />
                                  <col className="w-[132px]" />
                                  <col className="w-[138px]" />
                                  <col className="w-[104px]" />
                                  <col className="w-[256px]" />
                                  <col className="w-[84px]" />
                                </colgroup>
                                <thead className="bg-stone-50/60 border-b border-stone-200 text-stone-500 text-xs">
                                  <tr>
                                    <th className="p-3.5">
                                      <OzelSecici
                                        sadeceYazi={true}
                                        secenekler={[
                                          { value: "", label: "Ad Soyad" },
                                          { value: "ad-asc", label: "Ad (A → Z)" },
                                          { value: "ad-desc", label: "Ad (Z → A)" },
                                          { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
                                          { value: "soyad-desc", label: "Soyad / Aile (Z → A)" },
                                          { value: "cinsiyet-asc", label: "Cinsiyet (Bayan → Bay)" },
                                          { value: "cinsiyet-desc", label: "Cinsiyet (Bay → Bayan)" },
                                          { value: "yas-asc", label: "Yaş Grubu (Bebek/Çocuk Üstte)" },
                                          { value: "rol-asc", label: "Rol (Hoca / Referans Üstte)" },
                                          { value: "referans-asc", label: "Referansa Göre (A → Z)" },
                                        ]}
                                        seciliDeger={adSiralamaDegeri}
                                        onDegistir={(val) => adSiralamaSecildi(val)}
                                      />
                                    </th>
                                    {(
                                      [
                                        { id: "odaTipi", etiket: "Oda" },
                                        { id: "pasaport", etiket: "Pasaport" },
                                        { id: "vize", etiket: "Vize" },
                                        { id: "canta", etiket: "Çanta" },
                                        { id: "odeme", etiket: "Ödeme" },
                                      ] as const
                                    ).map((sutun) => {
                                      const aktif = siralama.alan === sutun.id;
                                      return (
                                        <th key={sutun.id} className="px-2.5 py-3.5">
                                          <button
                                            type="button"
                                            onClick={() => siralamaDegistir(sutun.id)}
                                            className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-lg font-semibold transition select-none cursor-pointer ${
                                              aktif
                                                ? "bg-stone-200/80 text-[var(--ns-accent-text,#9E7538)] font-bold"
                                                : "hover:bg-stone-200/60 hover:text-stone-800"
                                            }`}
                                          >
                                            <span>{sutun.etiket}</span>
                                            {aktif &&
                                              (siralama.yon === "asc" ? (
                                                <ChevronUp className="w-3.5 h-3.5" />
                                              ) : (
                                                <ChevronDown className="w-3.5 h-3.5" />
                                              ))}
                                          </button>
                                        </th>
                                      );
                                    })}
                                    <th className="p-3.5 text-right">İşlem</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100">
                                  {grup.yolcular.map((u, idx) => renderYolcuKarti(u, idx + 1))}
                                </tbody>
                              </table>
                            </div>

                            {/* MOBİL: KAYDIRMASIZ ŞIK KART GÖRÜNÜMÜ */}
                            <div className="lg:hidden p-2.5 space-y-2.5 bg-stone-50/40">
                              <div className="-mx-2.5 -mt-2.5 mb-2 px-3 py-2 bg-stone-50/60 border-b border-stone-200 text-stone-500 text-xs flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                <OzelSecici
                                  sadeceYazi={true}
                                  secenekler={[
                                    { value: "", label: "Ad Soyad" },
                                    { value: "ad-asc", label: "Ad (A → Z)" },
                                    { value: "ad-desc", label: "Ad (Z → A)" },
                                    { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
                                    { value: "soyad-desc", label: "Soyad / Aile (Z → A)" },
                                    { value: "cinsiyet-asc", label: "Cinsiyet (Bayan → Bay)" },
                                    { value: "cinsiyet-desc", label: "Cinsiyet (Bay → Bayan)" },
                                    { value: "yas-asc", label: "Yaş Grubu (Bebek/Çocuk)" },
                                    { value: "rol-asc", label: "Rol (Hoca / Referans)" },
                                    { value: "referans-asc", label: "Referansa Göre (A → Z)" },
                                  ]}
                                  seciliDeger={adSiralamaDegeri}
                                  onDegistir={(val) => adSiralamaSecildi(val)}
                                />

                                <div className="flex flex-wrap items-center gap-1">
                                  {(
                                    [
                                      { id: "odaTipi", etiket: "Oda" },
                                      { id: "pasaport", etiket: "Pasaport" },
                                      { id: "vize", etiket: "Vize" },
                                      { id: "canta", etiket: "Çanta" },
                                      { id: "odeme", etiket: "Ödeme" },
                                    ] as const
                                  ).map((sutun) => {
                                    const aktif = siralama.alan === sutun.id;
                                    return (
                                      <button
                                        key={sutun.id}
                                        type="button"
                                        onClick={() => siralamaDegistir(sutun.id)}
                                        className={`touch-manipulation inline-flex items-center gap-1 px-1.5 py-1 rounded-lg font-semibold transition select-none cursor-pointer ${
                                          aktif
                                            ? "bg-stone-200/80 text-[var(--ns-accent-text,#9E7538)] font-bold"
                                            : "hover:bg-stone-200/60 hover:text-stone-800"
                                        }`}
                                      >
                                        <span>{sutun.etiket}</span>
                                        {aktif &&
                                          (siralama.yon === "asc" ? (
                                            <ChevronUp className="w-3.5 h-3.5" />
                                          ) : (
                                            <ChevronDown className="w-3.5 h-3.5" />
                                          ))}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {grup.yolcular.map((u, idx) => {
                                const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                                const odemeYuzdesi =
                                  u.toplamTutar > 0
                                    ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
                                    : 0;
                                const aktifTaksitSayisi = (u.taksitPlani || []).filter(
                                  (t) => !t.odendi
                                ).length;

                                return (
                                  <div
                                    key={u.id}
                                    data-ns-umreci={u.id}
                                    className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs space-y-3"
                                  >
                                    {/* ÜST SATIR: İSİM, ODA & İŞLEMLER */}
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="text-[11px] font-bold text-stone-400">
                                            {idx + 1}.
                                          </span>
                                          <span className="font-bold text-stone-900 text-sm leading-snug">
                                            {u.adSoyad}
                                          </span>
                                          {(() => {
                                            const turObj = turlar.find((t) => t.id === u.turId);
                                            return (
                                              <HizliOdaSecici
                                                deger={u.odaTipi}
                                                compact={true}
                                                fiyatlar={
                                                  turObj
                                                    ? {
                                                        fiyat2Li: turObj.fiyat2Li,
                                                        fiyat3Lu: turObj.fiyat3Lu,
                                                        fiyat4Lu: turObj.fiyat4Lu,
                                                      }
                                                    : undefined
                                                }
                                                onDegistir={(yeniOda) =>
                                                  hizliOdaDegistir(u, yeniOda)
                                                }
                                              />
                                            );
                                          })()}
                                          {u.hocaMi && (
                                            <span className="px-1.5 py-0.5 rounded bg-[#141416] text-[var(--ns-accent,#DFB468)] text-[10px] font-bold">
                                              Hoca
                                            </span>
                                          )}
                                          {!u.hocaMi && u.referansKisiMi && (
                                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                              Referans
                                            </span>
                                          )}
                                          {kisaCinsiyet(u.cinsiyet) && (
                                            <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-semibold">
                                              {kisaCinsiyet(u.cinsiyet)}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500">
                                          {u.telefon && (
                                            <span className="inline-flex items-center gap-1">
                                              <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                                              <span className="ns-kopyalanir">{u.telefon}</span>
                                            </span>
                                          )}
                                          {u.tcNo && (
                                            <span className="font-mono">T.C.: <span className="ns-kopyalanir">{u.tcNo}</span></span>
                                          )}
                                          {u.referansHoca && (
                                            <span className="text-[var(--ns-accent-text,#9E7538)] font-semibold">
                                              Ref: {u.referansHoca}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditDisReferansModu(false);
                                            setDuzenlenenId(u.id);
                                            setEditForm({ ...u });
                                          }}
                                          className="touch-manipulation p-1.5 rounded-lg border border-stone-200 text-stone-600"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <SilDugmesi
                                          ad={u.adSoyad}
                                          kenarlikli={true}
                                          ikonBoyut="sm"
                                          onOnayla={() => umreciSilVeGeriAlHazirla(u)}
                                        />
                                      </div>
                                    </div>

                                    {/* ORTA SATIR: PASAPORT, VİZE & ÇANTA */}
                                    <div className="grid grid-cols-3 gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => onPasaportToggle(u.id)}
                                        className={`touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate ${
                                          u.pasaportTeslim
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-stone-100 text-stone-600 border-stone-200"
                                        }`}
                                      >
                                        {u.pasaportTeslim ? (
                                          <>
                                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                                            <span className="truncate">{u.pasaportNo || "Teslim"}</span>
                                          </>
                                        ) : (
                                          <>
                                            <FileWarning className="w-3 h-3 shrink-0" />
                                            <span className="truncate">Pas. Eksik</span>
                                          </>
                                        )}
                                      </button>

                                      {(u.muafGiderler || []).includes("vize") ? (
                                        <span className="flex items-center justify-center py-2 px-1.5 rounded-xl text-[10px] font-bold border bg-slate-100 text-slate-600 border-slate-200 truncate">
                                          Vize Muaf
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => onVizeDegistir(u.id)}
                                          className={
                                            "touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate " +
                                            (u.vizeDurumu === "Onaylandı"
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              : u.vizeDurumu === "Bekliyor"
                                              ? "bg-amber-50 text-amber-800 border-amber-200"
                                              : "bg-stone-100 text-stone-600 border-stone-200")
                                          }
                                        >
                                          <Clock className="w-3 h-3 shrink-0" />
                                          <span className="truncate">{u.vizeDurumu}</span>
                                        </button>
                                      )}

                                      {(u.muafGiderler || []).includes("canta") ? (
                                        <span className="flex items-center justify-center py-2 px-1.5 rounded-xl text-[10px] font-bold border bg-slate-100 text-slate-600 border-slate-200 truncate">
                                          Çanta Muaf
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => onCantaToggle?.(u.id)}
                                          className={
                                            "touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate " +
                                            (u.cantaTeslim
                                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                              : "bg-stone-50 text-stone-500 border-stone-200")
                                          }
                                        >
                                          <Briefcase className="w-3 h-3 shrink-0" />
                                          <span className="truncate">
                                            {u.cantaTeslim ? "Çanta ✓" : "Çanta Yok"}
                                          </span>
                                        </button>
                                      )}
                                    </div>

                                    {/* KİMLİK & PASAPORT TARİH ŞERİDİ (TAM GENİŞLİK) */}
                                    {(u.dogumTarihi ||
                                      u.pasaportVerilisTarihi ||
                                      u.pasaportGecerlilikTarihi) && (
                                      <div className="grid grid-cols-3 gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200/70 text-[10px] text-stone-500">
                                        <div className="truncate">
                                          <span className="block text-[9px] text-stone-400">
                                            Doğum
                                          </span>
                                          <strong className="font-mono font-semibold text-stone-700">
                                            {kisaTarihGoster(u.dogumTarihi) || "—"}
                                          </strong>
                                        </div>
                                        <div className="truncate">
                                          <span className="block text-[9px] text-stone-400">
                                            Pas. Veriliş
                                          </span>
                                          <strong className="font-mono font-semibold text-stone-700">
                                            {kisaTarihGoster(u.pasaportVerilisTarihi) || "—"}
                                          </strong>
                                        </div>
                                        <div className="truncate">
                                          <span className="block text-[9px] text-stone-400 truncate">
<PasaportBitisEtiketi bitis={u.pasaportGecerlilikTarihi} tur={turlar.find((t) => t.id === u.turId)} />
</span>
                                          <strong className="font-mono font-semibold text-stone-700">
                                            {kisaTarihGoster(u.pasaportGecerlilikTarihi) || "—"}
                                          </strong>
                                        </div>
                                      </div>
                                    )}

                                    {/* ALT SATIR: ÖDEME BARI & TAKSİT */}
                                    {u.ucretsizMi ? (
                                      <div className="w-full text-center text-xs font-bold text-stone-700 py-2 rounded-xl bg-stone-50 border border-stone-200">
                                        0 $ (Ücretsiz / Görevli)
                                      </div>
                                    ) : odemeGirilenId === u.id ? (
                                      <div className="bg-stone-50 p-2.5 rounded-xl border border-[var(--ns-accent,#DFB468)] space-y-2">
                                        <div className="flex items-center justify-between gap-1">
                                          <div className="inline-flex bg-stone-200/80 p-0.5 rounded-lg text-[10px]">
                                            <button
                                              type="button"
                                              onClick={() => setOdemeModu("tek-odeme")}
                                              className={`px-2.5 py-1 rounded-md font-bold transition ${
                                                odemeModu === "tek-odeme"
                                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                                  : "text-stone-600"
                                              }`}
                                            >
                                              Ödeme Gir
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setOdemeModu("taksit")}
                                              className={`px-2.5 py-1 rounded-md font-bold transition ${
                                                odemeModu === "taksit"
                                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                                  : "text-stone-600"
                                              }`}
                                            >
                                              Taksit
                                            </button>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => setOdemeGirilenId(null)}
                                            className="text-stone-400 hover:text-stone-700 p-1"
                                          >
                                            <X className="w-4 h-4" />
                                          </button>
                                        </div>

                                        {odemeModu === "tek-odeme" ? (
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="number"
                                              placeholder="+/- Tutar ($)"
                                              max={kalan}
                                              min={-u.odenenTutar}
                                              value={girilenOdemeTutari}
                                              onChange={(e) => setGirilenOdemeTutari(e.target.value)}
                                              className="flex-1 h-9 px-3 border border-stone-300 bg-white rounded-lg text-xs font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => odemeOnayla(u.id)}
                                              className="h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-4 rounded-lg text-xs font-bold"
                                            >
                                              Onayla
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="space-y-1.5 text-xs">
                                            {(u.taksitPlani || []).length > 0 ? (
                                              <>
                                                {(u.taksitPlani || []).map((tk, tIdx) => (
                                                  <div
                                                    key={tk.id}
                                                    className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-stone-200"
                                                  >
                                                    <span>
                                                      {tIdx + 1}. ({tk.vadeTarihi}): <strong>{tk.tutar}$</strong>
                                                    </span>
                                                    {tk.odendi ? (
                                                      <span className="text-emerald-600 font-bold">Ödendi ✓</span>
                                                    ) : (
                                                      <button
                                                        type="button"
                                                        onClick={() => taksitOde(u, tk.id)}
                                                        className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2.5 py-1 rounded font-bold text-[11px]"
                                                      >
                                                        Öde
                                                      </button>
                                                    )}
                                                  </div>
                                                ))}
                                                <button
                                                  type="button"
                                                  onClick={() => taksitPlaniniKaldir(u)}
                                                  className="text-[11px] text-red-500 hover:underline"
                                                >
                                                  Taksit Planını Sil
                                                </button>
                                              </>
                                            ) : kalan > 0 ? (
                                              <div className="flex items-center gap-2">
                                                <div className="w-28">
                                                  <OzelSecici
                                                    compact={true}
                                                    secenekler={[2, 3, 4, 5, 6].map((n) => ({
                                                      value: String(n),
                                                      label: `${n} Taksit`,
                                                    }))}
                                                    seciliDeger={String(yeniTaksitSayisi)}
                                                    onDegistir={(val) => setYeniTaksitSayisi(Number(val))}
                                                  />
                                                </div>
                                                <button
                                                  type="button"
                                                  onClick={() => taksitPlaniOlustur(u)}
                                                  className="flex-1 h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 rounded-xl font-bold text-xs"
                                                >
                                                  Böl ({kalan}$)
                                                </button>
                                              </div>
                                            ) : (
                                              <span className="text-emerald-600 font-semibold block text-center py-1">
                                                ✓ Borç tamamlandı
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-between gap-3 bg-stone-50/80 px-3 py-2 rounded-xl border border-stone-200/80">
                                        <div className="flex-1 min-w-0 space-y-1">
                                          <div className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] font-bold">
                                            <span className="text-stone-800">
                                              {u.toplamTutar > 0 ? (
                                <>
                                  {paraGoster(u.odenenTutar)} / {paraGoster(u.toplamTutar)}
                                </>
                              ) : u.odenenTutar > 0 ? (
                                paraGoster(u.odenenTutar)
                              ) : (
                                <span className="text-stone-300 font-normal">—</span>
                              )}
                                            </span>
                                            <span
                                              className={
                                                u.toplamTutar > 0 && kalan === 0
                                                  ? "text-emerald-600"
                                                  : "text-stone-500"
                                              }
                                            >
                                              {!(u.toplamTutar > 0)
                                                ? u.odenenTutar > 0 ? "Fiyat yok" : ""
                                                : kalan === 0
                                                ? "Ödendi ✓"
                                                : `Kalan: ${paraGoster(kalan)}`}
                                            </span>
                                          </div>
                                          <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                                            <div
                                              className={`h-full rounded-full transition-all ${
                                                u.toplamTutar > 0 && kalan === 0
                                                  ? "bg-emerald-500"
                                                  : "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)]"
                                              }`}
                                              style={{ width: `${odemeYuzdesi}%` }}
                                            />
                                          </div>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOdemeGirilenId(u.id);
                                            setOdemeModu("tek-odeme");
                                            setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                                          }}
                                          className="touch-manipulation inline-flex items-center justify-center gap-1 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 py-2 rounded-xl text-[11px] font-bold shrink-0"
                                        >
                                          <DollarSign className="w-3.5 h-3.5" />
                                          <span>Ödeme</span>
                                          {aktifTaksitSayisi > 0 && (
                                            <span className="px-1 rounded bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[9px]">
                                              {aktifTaksitSayisi}T
                                            </span>
                                          )}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {anaMod === "kayit-al" && (() => {
        const guncellemeModuMu = gorunumModu === "sadece-liste" && topluGuncelleAcik;
        const aktifYontem =
          guncellemeModuMu && kayitYontemi === "manuel-ekle"
            ? "pasaport-tara"
            : kayitYontemi;

        return (
        <div className="space-y-4">
          <div
            className={`bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid gap-1.5 ${
              guncellemeModuMu ? "grid-cols-2" : "grid-cols-3"
            }`}
          >
            {!guncellemeModuMu && (
              <button
                type="button"
                onClick={() => setKayitYontemi("manuel-ekle")}
                className={`touch-manipulation h-11 sm:h-12 px-2 sm:px-3.5 rounded-xl flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 text-left transition ${
                  aktifYontem === "manuel-ekle"
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate leading-tight">
                    <span className="sm:hidden">Manuel</span>
                    <span className="hidden sm:inline">Manuel Kayıt</span>
                  </p>
                  <p
                    className={`text-[10px] truncate hidden md:block ${
                      aktifYontem === "manuel-ekle" ? "text-stone-300" : "text-stone-400"
                    }`}
                  >
                    Tekli yolcu formu
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => setKayitYontemi("pasaport-tara")}
              className={`touch-manipulation h-11 sm:h-12 px-2 sm:px-3.5 rounded-xl flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 text-left transition ${
                aktifYontem === "pasaport-tara"
                  ? "ns-grad-btn shadow-xs"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <ScanLine className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate leading-tight">
                  <span className="sm:hidden">Pasaport</span>
                  <span className="hidden sm:inline">
                    {guncellemeModuMu ? "Pasaportla Güncelle" : "Pasaport Tara"}
                  </span>
                </p>
                <p
                  className={`text-[10px] truncate hidden md:block ${
                    aktifYontem === "pasaport-tara" ? "opacity-80" : "text-stone-400"
                  }`}
                >
                  {guncellemeModuMu ? "Mevcut kayıtları tamamla" : "Görselden hızlı kayıt"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKayitYontemi("excel-aktar")}
              className={`touch-manipulation h-11 sm:h-12 px-2 sm:px-3.5 rounded-xl flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 text-left transition ${
                aktifYontem === "excel-aktar"
                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate leading-tight">
                  <span className="sm:hidden">Excel</span>
                  <span className="hidden sm:inline">
                    {guncellemeModuMu ? "Excel ile Güncelle" : "Excel Aktar"}
                  </span>
                </p>
                <p
                  className={`text-[10px] truncate hidden md:block ${
                    aktifYontem === "excel-aktar" ? "text-stone-300" : "text-stone-400"
                  }`}
                >
                  {guncellemeModuMu ? "Eksikleri listeden işle" : "Toplu liste yükle"}
                </p>
              </div>
            </button>
          </div>

          {aktifYontem === "excel-aktar" ? (
            <div className="w-full bg-white p-4 sm:px-5 sm:py-4 min-h-[124px] sm:min-h-[84px] rounded-2xl border border-stone-200/90 shadow-xs flex flex-col justify-center space-y-3 transition-opacity duration-200">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <FileSpreadsheet className="w-7 h-7 text-[var(--ns-accent-text,#9E7538)] shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-bold text-stone-800 leading-snug">
                      Excel&apos;den Toplu Yolcu Aktarımı
                    </h4>
                    <p className="text-[11px] text-stone-500 leading-snug line-clamp-2 min-h-[28px] mt-0.5">
                      Hedef kafileyi seçin, Excel dosyanızı yükleyin ve eşleşen sütunları onaylayın.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <div
                    onMouseDown={() => setExcelTurUyarisi(false)}
                    className={`w-full sm:w-64 rounded-xl transition ${
                      excelTurUyarisi && !excelHedefTurObj
                        ? "ring-2 ring-red-400"
                        : ""
                    }`}
                  >
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "", label: "Hedef Turu Seçin" },
                        ...turlar.filter((t) => !turGecmisMi(t) || t.id === gecerliExcelHedefTurId).map((t) => ({
                          value: String(t.id),
                          label: `${t.ad} (${
                            umreciler.filter((u) => u.turId === t.id).length
                          }/${t.kontenjan})`,
                        })),
                      ]}
                      seciliDeger={
                        gecerliExcelHedefTurId === ""
                          ? ""
                          : String(gecerliExcelHedefTurId)
                      }
                      onDegistir={(val) => {
                        setExcelHedefTurId(val === "" ? "" : Number(val));
                        if (val) {
                          setExcelTurUyarisi(false);
                          if (excelMesaj.includes("hedef turu")) {
                            setExcelMesaj("");
                          }
                        }
                      }}
                    />
                  </div>
                  {excelHedefTurObj ? (
                    <label className="touch-manipulation cursor-pointer w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 shadow-xs">
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>Excel Dosyası Seç</span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleExcelSec}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={() => excelTurUyarisiTetikle()}
                      className="touch-manipulation w-full sm:w-44 h-9 inline-flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-500 border border-stone-200 font-bold px-3 rounded-xl text-xs whitespace-nowrap transition shrink-0 cursor-not-allowed"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>Excel Dosyası Seç</span>
                    </button>
                  )}
                </div>
              </div>

              {excelMesaj && (() => {
                const uyariMi =
                  excelMesaj.includes("hedef turu") ||
                  excelMesaj.includes("okunamadı") ||
                  excelMesaj.includes("bulunamadı");
                return (
                  <div
                    className={`flex items-center justify-between gap-2 text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
                      uyariMi
                        ? "text-red-700 bg-red-50 border-red-200"
                        : "text-emerald-800 bg-emerald-50 border-emerald-200"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {!uyariMi && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span>{excelMesaj}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setExcelMesaj("");
                        setExcelTurUyarisi(false);
                      }}
                      className={`cursor-pointer transition ${
                        uyariMi
                          ? "text-red-600 hover:text-red-900"
                          : "text-emerald-700 hover:text-emerald-950"
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}

              <BildirimKutusu
                  satirIci
                  mesaj={excelBasariBalonu ? `${excelBasariBalonu} ✓` : ""}
                  eylem={{
                    etiket: "Listeye Git →",
                    onClick: () => {
                      setExcelBasariBalonu("");
                      setAnaMod("liste");
                    },
                  }}
                  onKapat={() => setExcelBasariBalonu("")}
                />

              {excelSatirlar.length > 0 && (
                <div className="space-y-4">
                  {(() => {
                    const tumAlanlar = [
                      { key: "adSoyad", etiket: "Ad Soyad" },
                      { key: "ad", etiket: "Ad (Ayrıysa)" },
                      { key: "soyad", etiket: "Soyad (Ayrıysa)" },
                      { key: "odaTipi", etiket: "Oda Tipi" },
                      { key: "fiyat", etiket: "Fiyat (Oda)" },
                      { key: "toplamTutar", etiket: "Ödenecek ($)" },
                      { key: "odenenTutar", etiket: "Ödenen ($)" },
                      { key: "cantaTeslim", etiket: "Çanta" },
                      { key: "pasaportNo", etiket: "Pasaport No" },
                      { key: "tcNo", etiket: "T.C. Kimlik" },
                      { key: "telefon", etiket: "Telefon" },
                      { key: "referansHoca", etiket: "Referans / Hoca" },
                      { key: "pnrKodu", etiket: "Uçuş PNR" },
                      { key: "dogumTarihi", etiket: "Doğum Tarihi" },
                      { key: "yas", etiket: "Yaş" },
                      { key: "yolcuTipi", etiket: "Yaş Grubu" },
                      { key: "cinsiyet", etiket: "Cinsiyet" },
                      { key: "uyruk", etiket: "Uyruk" },
                      { key: "pasaportVerilisTarihi", etiket: "Pas. Veriliş" },
                      { key: "pasaportGecerlilikTarihi", etiket: "Pas. Bitiş" },
                    ] as const;

                    const eslesenAlanlar = tumAlanlar.filter((a) => Boolean(excelEsleme[a.key]));

                    return (
                      <div className="rounded-2xl border border-stone-200 bg-stone-50/70">
                        {/* ÜST ÖZET ŞERİDİ */}
                        <div className="p-3 bg-white rounded-2xl flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-stone-800 truncate">
                                {excelDosyaAdi}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                {eslesenAlanlar.length} Sütun Eşleşti
                              </span>
                            </div>
                            {eslesenAlanlar.length > 0 && !excelEslemeAcik && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {eslesenAlanlar.map((a) => (
                                  <span
                                    key={a.key}
                                    className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[10px] font-medium"
                                  >
                                    {a.etiket}: <strong className="text-stone-800">{excelEsleme[a.key]}</strong>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExcelEslemeAcik((p) => !p)}
                              className={`touch-manipulation inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                                excelEslemeAcik
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                                  : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                              }`}
                            >
                              <span>Sütunları Düzenle</span>
                              {excelEslemeAcik ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setExcelSatirlar([]);
                                setExcelSutunlar([]);
                                setExcelDosyaAdi("");
                                setExcelMesaj("");
                                setExcelEslemeAcik(false);
                              }}
                              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                            >
                              Temizle
                            </button>
                          </div>
                        </div>

                        {/* KOMPAKT, SEKMESİZ EŞLEŞTİRME IZGARASI */}
                        {excelEslemeAcik && (
                          <div className="p-3 border-t border-stone-200/80 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 text-xs">
                            {tumAlanlar.map((alan) => (
                              <div key={alan.key}>
                                <label className="block text-[10px] font-bold text-stone-500 mb-0.5 truncate">
                                  {alan.etiket}
                                </label>
                                <OzelSecici
                                  compact={true}
                                  secenekler={[
                                    { value: "", label: "Yok" },
                                    ...excelSutunlar.map((s) => ({ value: s, label: s })),
                                  ]}
                                  seciliDeger={excelEsleme[alan.key]}
                                  onDegistir={(val) =>
                                    setExcelEsleme((prev) => ({ ...prev, [alan.key]: val }))
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* PASAPORT TARAYICI BENZERİ CANLI YOLCU ÖNİZLEMESİ */}
                  <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-800">
                        Aktarılacak Yolcu Önizlemesi ({excelOnizlemeListesi.length} Kişi)
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {excelOnizlemeListesi.filter((k) => k.durum === "yeni").length} Yeni •{" "}
                        {excelOnizlemeListesi.filter((k) => k.durum === "guncelle").length} Güncellenecek
                      </span>
                    </div>

                    {excelOnizlemeListesi.length === 0 ? (
                      <p className="text-xs text-stone-400 text-center py-4">
                        Önizleme için Ad Soyad (veya Ad + Soyad) sütununu seçin.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                        {excelOnizlemeListesi.map((item, idx) => {
                          const y = item.yolcu;
                          const satirAtlanacak =
                            (excelIslemModu === "sadece-yeni" && item.durum === "guncelle") ||
                            (excelIslemModu === "sadece-guncelle" && item.durum === "yeni");
                          return (
                            <div
                              key={`${item.satirNo}-${idx}`}
                              className={`p-3 rounded-xl bg-white border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs transition-opacity ${
                                satirAtlanacak ? "opacity-50" : ""
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[11px] font-bold text-stone-400">
                                    {idx + 1}.
                                  </span>
                                  <span className="font-bold text-stone-900">{y.adSoyad}</span>
                                  {y.yolcuTipi && y.yolcuTipi !== "Yetişkin" && (
                                    <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                                      {y.yolcuTipi}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      satirAtlanacak
                                        ? "bg-stone-100 text-stone-500 border border-stone-200"
                                        : item.durum === "yeni"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-amber-50 text-amber-800 border border-amber-200"
                                    }`}
                                  >
                                    {satirAtlanacak
                                      ? "Atlanacak"
                                      : item.durum === "yeni"
                                      ? "Yeni Kayıt"
                                      : "Mevcut Güncelle"}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                                  {y.odaTipi && (
                                    <>
                                      <span>Oda: <strong>{y.odaTipi}</strong></span>
                                      <span>•</span>
                                    </>
                                  )}
                                  <span>
                                    Çanta:{" "}
                                    <strong className={y.cantaTeslim ? "text-emerald-700" : "text-stone-600"}>
                                      {y.cantaTeslim ? "Aldı" : "Almadı"}
                                    </strong>
                                  </span>
                                  {(y.toplamTutar > 0 || y.odenenTutar > 0) && (
                                    <>
                                      <span>•</span>
                                      <span>
                                        Ödeme: <strong>{y.odenenTutar}$</strong>
                                        {y.toplamTutar > 0 && <> / <strong>{y.toplamTutar}$</strong></>}
                                      </span>
                                    </>
                                  )}
                                  {y.pasaportNo && <span>• Pas: <span className="font-mono">{y.pasaportNo}</span></span>}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setHaricTutulanExcelSatirlar((prev) => [...prev, item.satirNo])
                                }
                                title="Bu satırı listeden çıkar"
                                className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const excelYeniSay = excelOnizlemeListesi.filter((k) => k.durum === "yeni").length;
                    const excelGuncelleSay = excelOnizlemeListesi.filter((k) => k.durum === "guncelle").length;
                    const islenecekYeni = excelIslemModu === "sadece-guncelle" ? 0 : excelYeniSay;
                    const islenecekGuncelle = excelIslemModu === "sadece-yeni" ? 0 : excelGuncelleSay;
                    const toplamExcel = islenecekYeni + islenecekGuncelle;
                    const atlananExcel =
                      excelIslemModu === "sadece-guncelle"
                        ? excelYeniSay
                        : excelIslemModu === "sadece-yeni"
                        ? excelGuncelleSay
                        : 0;
                    const excelButonMetin =
                      toplamExcel === 0
                        ? "Bu modda aktarılacak satır yok"
                        : islenecekYeni > 0 && islenecekGuncelle > 0
                        ? `✓ ${islenecekYeni} Yeni Ekle • ${islenecekGuncelle} Kayıt Güncelle`
                        : islenecekYeni > 0
                        ? `✓ ${islenecekYeni} Yeni Yolcu Ekle${
                            atlananExcel > 0 ? ` (${atlananExcel} Mevcut Atlanacak)` : ""
                          }`
                        : `✓ ${islenecekGuncelle} Kaydı Güncelle${
                            atlananExcel > 0 ? ` (${atlananExcel} Yeni Atlanacak)` : ""
                          }`;

                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-stone-100">
                        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200/80">
                          {(
                            [
                              { id: "hepsi", etiket: `Hepsi (${excelOnizlemeListesi.length})` },
                              { id: "sadece-yeni", etiket: `Yeniler (${excelYeniSay})` },
                              { id: "sadece-guncelle", etiket: `Güncelle (${excelGuncelleSay})` },
                            ] as const
                          ).map((mod) => (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => setExcelIslemModu(mod.id)}
                              className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                                excelIslemModu === mod.id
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
                          disabled={toplamExcel === 0}
                          onClick={handleExcelAktar}
                          className="touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm shadow-xs transition hover:opacity-90"
                        >
                          {excelButonMetin}
                        </button>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          ) : aktifYontem === "pasaport-tara" ? (
            <PasaportTarayici
              turlar={turlar}
              umreciler={umreciler}
              varsayilanIslemModu={guncellemeModuMu ? "sadece-guncelle" : "hepsi"}
              onTopluKaydet={(yeniler, guncellenecekler, secenekler) => {
                onTopluUmreciEkle(yeniler, guncellenecekler);
                if (secenekler?.sayfadaKal) return;
                const toplam = yeniler.length + guncellenecekler.length;
                if (toplam > 0) {
                  setKayitBasariliMesaj(
                    `${toplam} pasaport kaydı listeye işlendi ✓`
                  );
                  setTimeout(() => setKayitBasariliMesaj(""), 4000);
                }
              }}
            />
          ) : (
            <form
              onSubmit={kayitEkle}
              className="w-full bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden animate-ns-enter"
            >
              {/* MANUEL KAYIT: Yolcu Düzenle penceresiyle aynı düzen, daha rahat kutu boyları.
                  Masaüstü 3 sütun; telefonda 6'lık ızgara (Ad Soyad tam, diğerleri yarım / üçte bir). */}
              <div className="px-4 sm:px-5 py-2.5 sm:py-3 border-b border-stone-100 flex items-center gap-2.5">
                <UserPlus className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stone-900 truncate">
                    {hazirForm ? hazirForm.sahip : "Yeni Yolcu Kaydı"}
                  </p>
                  {hazirForm && (
                    <p className="text-[11px] font-semibold text-stone-500 truncate mt-0.5">
                      Ön kayıttan
                      {hazirForm.kisi > 1 &&
                        ` • ${hazirForm.kisi} kişiden ${Math.min(hazirForm.kaydedilen + 1, hazirForm.kisi)}.`}
                    </p>
                  )}
                  {onKayitYerUyarisi && (
                    <p className="text-[11px] font-semibold text-red-600 mt-0.5">
                      {onKayitYerUyarisi}
                    </p>
                  )}
                </div>
                {hazirForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdSoyad("");
                      setTelefon("");
                      onHazirFormBirak?.();
                    }}
                    className="touch-manipulation h-8 px-3 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 text-[11px] font-bold shrink-0 transition"
                  >
                    Sonra devam et
                  </button>
                )}
              </div>

              <div className="px-3.5 sm:px-5 py-3 sm:py-4">
                <div className="grid grid-cols-6 sm:grid-cols-3 gap-x-2 sm:gap-x-3 gap-y-3 sm:gap-y-3.5">
                  {/* Ad Soyad */}
                  <div className={`${MK_TAM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Ad Soyad *</label>
                    <input
                      ref={adRef}
                      type="text"
                      placeholder="AHMET YILMAZ"
                      autoCapitalize="characters"
                      value={adSoyad}
                      onChange={(e) => setAdSoyad(buyukYaz(e))}
                      // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tuşa basıldığında okunur, ekran çizilirken değil (yanlış alarm).
                      onKeyDown={(e) => handleEnterGecis(e, pasaportRef)}
                      className={`${MK_KUTU} font-bold uppercase`}
                      required
                    />
                  </div>
                  {/* Pasaport No */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Pasaport No</label>
                    <input
                      ref={pasaportRef}
                      type="text"
                      placeholder="U12345678"
                      autoCapitalize="characters"
                      value={pasaportNo}
                      onChange={(e) => setPasaportNo(buyukYaz(e, "en"))}
                      onKeyDown={(e) => handleEnterGecis(e, tcRef)}
                      className={`${MK_KUTU} font-mono font-bold uppercase`}
                    />
                  </div>
                  {/* T.C. Kimlik No */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>T.C. Kimlik No</label>
                    <input
                      ref={tcRef}
                      type="text"
                      placeholder="11 Haneli TC"
                      maxLength={11}
                      value={tcNo}
                      onChange={(e) => setTcNo(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e, telRef)}
                      className={`${MK_KUTU} font-mono font-bold`}
                    />
                  </div>

                  {/* Tarihler */}
                  <div className={`${MK_UCTE_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Doğum Tarihi</label>
                    <OzelTarihSecici
                      value={dogumTarihi}
                      onChange={(val) => setDogumTarihi(val)}
                      placeholder="gg.aa.yyyy"
                      className="h-10"
                    />
                  </div>
                  <div className={`${MK_UCTE_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Pas. Veriliş</label>
                    <OzelTarihSecici
                      value={pasaportVerilisTarihi}
                      onChange={(val) => setPasaportVerilisTarihi(val)}
                      placeholder="gg.aa.yyyy"
                      className="h-10"
                    />
                  </div>
                  <div className={`${MK_UCTE_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>
                      <PasaportBitisEtiketi bitis={pasaportGecerlilikTarihi} tur={aktifTur} />
                    </label>
                    <OzelTarihSecici
                      value={pasaportGecerlilikTarihi}
                      onChange={(val) => setPasaportGecerlilikTarihi(val)}
                      placeholder="gg.aa.yyyy"
                      className="h-10"
                    />
                  </div>

                  {/* Yaş Kategorisi */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Yaş Kategorisi</label>
                    <div className={MK_SEGMENT}>
                      {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => (
                        <button
                          key={tip}
                          type="button"
                          onClick={() => {
                            const yeniTip = yolcuTipi === tip ? "" : tip;
                            setYolcuTipi(yeniTip);
                            setMuafGiderler(yasTipiVarsayilanMuafiyet(yeniTip));
                          }}
                          className={`${MK_SEGMENT_BUTON} ${yolcuTipi === tip ? MK_SECILI : MK_SECILI_DEGIL}`}
                        >
                          {tip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cinsiyet + Uyruk */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0 grid grid-cols-3 gap-1.5 items-end`}>
                    <div className="col-span-2 min-w-0">
                      <label className={MK_ETIKET}>Cinsiyet</label>
                      <div className={`${MK_SEGMENT} !grid-cols-2`}>
                        {(
                          [
                            { val: "Erkek", etiket: "Bay" },
                            { val: "Kadın", etiket: "Bayan" },
                          ] as const
                        ).map((c) => (
                          <button
                            key={c.val}
                            type="button"
                            onClick={() => setCinsiyet(cinsiyet === c.val ? "" : c.val)}
                            className={`${MK_SEGMENT_BUTON} ${cinsiyet === c.val ? MK_SECILI : MK_SECILI_DEGIL}`}
                          >
                            {c.etiket}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <label className={MK_ETIKET}>Uyruk</label>
                      <input
                        type="text"
                        maxLength={3}
                        placeholder="TR"
                        value={uyruk}
                        onChange={(e) => setUyruk(e.target.value.toUpperCase())}
                        className="w-full h-10 border border-stone-300 bg-white rounded-xl px-1 text-xs font-mono font-bold uppercase text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>

                  {/* Oda Tipi (fiyatlarıyla) */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Oda Tipi</label>
                    <div className={MK_SEGMENT}>
                      {(
                        [
                          { tip: "2 Kişilik", etiket: "2'li", fiyat: aktifTur?.fiyat2Li },
                          { tip: "3 Kişilik", etiket: "3'lü", fiyat: aktifTur?.fiyat3Lu },
                          { tip: "4 Kişilik", etiket: "4'lü", fiyat: aktifTur?.fiyat4Lu },
                        ] as const
                      ).map((oda) => {
                        const secili = odaTipi === oda.tip;
                        return (
                          <button
                            key={oda.tip}
                            type="button"
                            title={
                              oda.fiyat !== undefined
                                ? `${oda.tip}: ${paraGoster(oda.fiyat)}`
                                : oda.tip
                            }
                            onClick={() => setOdaTipi(secili ? "" : oda.tip)}
                            className={`${MK_SEGMENT_BUTON} inline-flex items-center justify-center gap-1 ${
                              secili
                                ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-2xs"
                                : MK_SECILI_DEGIL
                            }`}
                          >
                            <span>{oda.etiket}</span>
                            {oda.fiyat !== undefined && oda.fiyat > 0 && (
                              <span
                                className={`hidden lg:inline tabular-nums font-semibold ${
                                  secili ? "opacity-75" : "text-stone-400"
                                }`}
                              >
                                {oda.fiyat}$
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Kafile / Tur */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label
                      className={`${MK_ETIKET} ${manuelTurUyarisi && !aktifTur ? "!text-red-600" : ""}`}
                    >
                      Kafile / Tur *
                    </label>
                    <div className={manuelTurUyarisi && !aktifTur ? "rounded-xl ring-2 ring-red-400" : ""}>
                      <OzelSecici
                        placeholder="Tur Seçin"
                        secenekler={[
                          { value: "", label: "Tur Seçin" },
                          ...turlar.filter((t) => !turGecmisMi(t) || t.id === seciliTurId).map((t) => ({
                            value: String(t.id),
                            label: `${t.ad} (${
                              umreciler.filter((u) => u.turId === t.id).length
                            }/${t.kontenjan})`,
                          })),
                        ]}
                        seciliDeger={seciliTurId === "" ? "" : String(seciliTurId)}
                        onDegistir={(val) => {
                          setSeciliTurId(val === "" ? "" : Number(val));
                          if (val) setManuelTurUyarisi(false);
                        }}
                      />
                    </div>
                  </div>

                  {/* Referans / Temsilci */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>
                      {referansKisiMi ? "Prim Alıcısı / Temsilci" : "Referans / Temsilci"}
                    </label>
                    <OzelSecici
                      disabled={hocaMi}
                      secenekler={[
                        {
                          value: "",
                          label: hocaMi
                            ? "Kafile Hocası"
                            : referansKisiMi
                            ? "Primi Kendisi Alır"
                            : "Referans Yok",
                        },
                        ...referansAdaylari.map((h) => ({ value: h, label: h })),
                        { value: "__DIS_REFERANS__", label: "+ Yeni Temsilci Ekle" },
                      ]}
                      seciliDeger={hocaMi ? "" : disReferansModu ? "__DIS_REFERANS__" : referansHoca}
                      onDegistir={(val) => {
                        if (val === "__DIS_REFERANS__") {
                          setDisReferansModu(true);
                          setReferansHoca("");
                        } else {
                          setDisReferansModu(false);
                          setReferansHoca(val);
                          setReferansOzelPrimUsd("");
                        }
                      }}
                    />
                  </div>

                  {/* Telefon */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Telefon</label>
                    <input
                      ref={telRef}
                      type="text"
                      placeholder="05XX XXX XX XX"
                      value={telefon}
                      onChange={(e) => setTelefon(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e)}
                      className={MK_KUTU}
                    />
                  </div>

                  {/* Yeni dış temsilci (adı + özel prim) */}
                  {!hocaMi && disReferansModu && (
                    <div className={`${MK_TAM} grid grid-cols-3 gap-2 sm:gap-3`}>
                      <input
                        type="text"
                        autoFocus
                        placeholder="YENİ TEMSİLCİ ADI SOYADI..."
                        autoCapitalize="characters"
                        value={referansHoca}
                        onChange={(e) => setReferansHoca(buyukYaz(e))}
                        className={`${MK_KUTU} col-span-2 font-semibold uppercase`}
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Özel Prim ($)"
                        title="Bu yolcu için referans kişiye verilecek prim ($)"
                        value={referansOzelPrimUsd}
                        onChange={(e) => setReferansOzelPrimUsd(e.target.value)}
                        className={`${MK_KUTU} font-bold text-center`}
                      />
                    </div>
                  )}

                  {/* Görev / Rol (+ prim) */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className={MK_ETIKET}>Görev / Rol</label>
                    <div className="flex gap-1.5 h-10 min-w-0">
                      <div className="ns-kutu flex-1 min-w-0 grid grid-cols-2 gap-1 p-1 rounded-xl border items-center h-full">
                        <button
                          type="button"
                          onClick={() => {
                            setHocaMi(!hocaMi);
                            if (!hocaMi) setReferansKisiMi(false);
                          }}
                          className={`${MK_SEGMENT_BUTON} ${hocaMi ? MK_SECILI : MK_SECILI_DEGIL}`}
                        >
                          <span className="sm:hidden">Hoca</span>
                          <span className="hidden sm:inline">Kafile Hocası</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReferansKisiMi(!referansKisiMi);
                            if (!referansKisiMi) setHocaMi(false);
                          }}
                          className={`${MK_SEGMENT_BUTON} ${referansKisiMi ? MK_SECILI : MK_SECILI_DEGIL}`}
                        >
                          {/* Telefonda prim kutusu açıkken sığması için kısaltılır */}
                          {hocaMi || referansKisiMi ? (
                            <>
                              <span className="sm:hidden">Ref.</span>
                              <span className="hidden sm:inline">Referans</span>
                            </>
                          ) : (
                            "Referans"
                          )}
                        </button>
                      </div>
                      {(hocaMi || referansKisiMi) && (
                        <input
                          type="number"
                          min={0}
                          placeholder="Prim $"
                          title="Kişi Başı Prim ($)"
                          value={hocaOzelPrimUsd}
                          onChange={(e) => setHocaOzelPrimUsd(e.target.value)}
                          className="w-14 sm:w-20 shrink-0 h-10 border border-stone-300 rounded-xl px-1 text-[11px] sm:text-xs font-bold text-center bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] animate-ns-pop"
                        />
                      )}
                    </div>
                  </div>

                  {/* Ücret Durumu (masaüstü; telefonda "Anlaşılan" başlığındaki düğmeye taşınır) */}
                  <div className="hidden sm:block min-w-0">
                    <label className={MK_ETIKET}>Ücret Durumu</label>
                    <button
                      type="button"
                      onClick={() => setUcretsizMi(!ucretsizMi)}
                      className={`touch-manipulation w-full h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer truncate ${
                        ucretsizMi
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                          : "ns-kutu text-stone-600"
                      }`}
                    >
                      {ucretsizMi && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">Ücretsiz (0 $)</span>
                    </button>
                  </div>

                  {/* Anlaşılan Tutar */}
                  <div className={`${MK_YARIM_MOBIL} min-w-0`}>
                    <label className="h-4 flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] font-semibold text-stone-500 mb-1 leading-none">
                      <span className="truncate">Anlaşılan Fiyat</span>
                      {!ucretsizMi && otomatikFiyat > 0 && (
                        <span className="hidden sm:inline text-[10px] font-semibold text-stone-400 truncate">
                          Liste: {otomatikFiyat}$
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setUcretsizMi(!ucretsizMi)}
                        className={`sm:hidden touch-manipulation shrink-0 inline-flex items-center gap-0.5 px-1.5 h-4 rounded-md text-[9.5px] font-bold transition ${
                          ucretsizMi
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                            : "bg-stone-100 text-stone-500"
                        }`}
                      >
                        {ucretsizMi && <Check className="w-2.5 h-2.5" />}
                        Ücretsiz
                      </button>
                    </label>
                    {ucretsizMi ? (
                      <div className="w-full h-10 px-2 rounded-xl border border-stone-300 bg-stone-50 flex items-center justify-center text-xs font-bold text-stone-400 tabular-nums select-none truncate">
                        0 $ (Ücretsiz)
                      </div>
                    ) : (
                      <div className="ns-kutu w-full h-10 px-3 rounded-xl border flex items-center transition-colors">
                        <input
                          type="number"
                          min={0}
                          placeholder={otomatikFiyat > 0 ? String(otomatikFiyat) : "0"}
                          title="Anlaşılan Toplam Tutar ($) — Boş bırakırsanız liste fiyatı uygulanır"
                          value={ozelTutarUsd}
                          onChange={(e) => setOzelTutarUsd(e.target.value)}
                          className="flex-1 min-w-0 h-full text-center font-bold text-xs sm:text-[13px] text-stone-900 bg-transparent focus:outline-none tabular-nums"
                        />
                        <span className="text-xs font-bold text-stone-400 select-none shrink-0">$</span>
                      </div>
                    )}
                  </div>

                  {/* Maliyet Muafiyetleri */}
                  <div className={`${MK_TAM} min-w-0`}>
                    <label className={MK_ETIKET}>
                      Maliyet Muafiyetleri
                      <span className="hidden sm:inline">
                        &nbsp;(Ödenmeyecek Giderler — örn. vizesi var, otel/çanta muaf)
                      </span>
                    </label>
                    <div className={`${MK_SEGMENT} !grid-cols-5`}>
                      {MUAFIYET_SECENEKLERI.map((m) => {
                        const secili = muafGiderler.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              setMuafGiderler((prev) =>
                                prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                              )
                            }
                            className={`${MK_SEGMENT_BUTON} ${secili ? MK_SECILI : MK_SECILI_DEGIL}`}
                          >
                            {m.etiket}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Alt Butonlar */}
              <div className="px-3.5 sm:px-5 py-3 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
                <div className="flex-1 min-w-0">
                  <BildirimKutusu
                    satirIci
                    mesaj={manuelKayitBalonu ? `${manuelKayitBalonu.isim} kafileye kaydedildi ✓` : ""}
                    onKapat={() => setManuelKayitBalonu(null)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAnaMod("liste")}
                  className="touch-manipulation h-10 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition cursor-pointer shrink-0"
                >
                  Listeye Dön
                </button>
                <button
                  type="submit"
                  className="touch-manipulation h-10 px-5 rounded-xl bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] hover:opacity-95 text-[var(--ns-accent-fg,#111113)] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  Umreciyi Kaydet
                </button>
              </div>
            </form>
          )}
        </div>
        );
      })()}
    </div>
  );
}

