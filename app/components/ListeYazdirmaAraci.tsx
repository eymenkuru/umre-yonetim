"use client";

import React, { useState, useRef } from "react";
import ExcelJS from "exceljs";
import {
  Printer,
  FileText,
  CheckSquare,
  Square,
  Users,
  FileSpreadsheet,
  BedDouble,
  IdCard,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Settings2,
  Download,
} from "lucide-react";
import { TurPaketi, Umreci, turGecmisMi } from "./TurHesaplayici";
import TurSecici from "./TurSecici";
import OzelSecici from "./OzelSecici";
import Logo from "./Logo";
import ExcelSablonAraci, { ExcelSablonu } from "./ExcelSablonAraci";
import type { OdaKarti } from "./TurDetay";
import { dosyaIndir } from "../lib/dosyaIndir";
import { hataKaydet } from "../lib/hataKaydi";
import YakaKartiAraci from "./YakaKartiAraci";
import { BuyutulebilirAlan, HtmlBelgeOnizleme, OnizlemeModali } from "./BelgeOnizleme";
import { jpegSayfalarindanPdf, type JpegSayfa } from "../lib/pdfOlustur";

import BildirimKutusu from "./BildirimKutusu";
import { buyukYaz } from "../lib/buyukHarf";
interface OdaGrubu {
  id: string;
  turId: number;
  odaAdi: string;
  kapasite: 2 | 3 | 4;
  uyelerIds: number[];
  kilitli: boolean;
}

export type CiktiModu = "yolcu-listesi" | "oda-dagilimi" | "yaka-karti";

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  odalamaHaritasi?: Record<string, OdaKarti[]>;
  disCiktiModu?: CiktiModu;
  onCiktiModuDegistir?: (mod: CiktiModu) => void;
  onSablonGuncelle?: (sablonlar: ExcelSablonu[]) => void;
}

const isoToDdMmYyyy = (iso?: string): string => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const ingilizceKaraktereCevir = (metin: string): string =>
  (metin || "")
    .replace(/Ç/g, "C")
    .replace(/ç/g, "c")
    .replace(/Ğ/g, "G")
    .replace(/ğ/g, "g")
    .replace(/İ/g, "I")
    .replace(/ı/g, "i")
    .replace(/Ö/g, "O")
    .replace(/ö/g, "o")
    .replace(/Ş/g, "S")
    .replace(/ş/g, "s")
    .replace(/Ü/g, "U")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const excelSutunHarfi = (indeks: number): string => {
  let harf = "";
  let n = indeks + 1;
  while (n > 0) {
    const mod = (n - 1) % 26;
    harf = String.fromCharCode(65 + mod) + harf;
    n = Math.floor((n - 1) / 26);
  }
  return harf;
};

const cinsiyetEtiketi = (cinsiyet?: string): string => {
  if (cinsiyet === "Erkek" || cinsiyet === "Bay") return "Bay";
  if (cinsiyet === "Kadın" || cinsiyet === "Bayan") return "Bayan";
  return "-";
};

const turkceBaslikDuzeni = (metin: string): string => {
  if (!metin) return "";
  return metin
    .trim()
    .split(/\s+/)
    .map((kelime) => {
      if (!kelime) return "";
      const ilkHarf = kelime.charAt(0).toLocaleUpperCase("tr-TR");
      const kalan = kelime.slice(1).toLocaleLowerCase("tr-TR");
      return ilkHarf + kalan;
    })
    .join(" ");
};

/** Yazdırırken PDF'in önerilen dosya adı için sekme başlığını değiştirir (bileşen dışında: React kuralı) */
const sekmeBasligiYaz = (baslik: string) => {
  document.title = baslik;
};

export default function ListeYazdirmaAraci({
  turlar,
  umreciler,
  odalamaHaritasi,
  disCiktiModu,
  onCiktiModuDegistir,
  onSablonGuncelle,
}: Props) {
  const [anaSekme, setAnaSekme] = useState<"pdf" | "excel">("pdf");
  const [yerelCiktiModu, setYerelCiktiModu] =
    useState<CiktiModu>("yolcu-listesi");
  const [odaSehirPdf, setOdaSehirPdf] = useState<"mekke" | "medine">("mekke");
  // Oda listesi tek şehir içindir; başlıkta yalnızca o şehrin oteli yazar (başlık liste kadar ince kalır)
  const odaOtelEtiketi = odaSehirPdf === "medine" ? "Medine Otel" : "Mekke Otel";
  const ciktiModu = disCiktiModu ?? yerelCiktiModu;
  const yakaKartiModu = anaSekme === "pdf" && ciktiModu === "yaka-karti";

  const setCiktiModu = (yeni: CiktiModu) => {
    setYerelCiktiModu(yeni);
    if (onCiktiModuDegistir) onCiktiModuDegistir(yeni);
  };

  const enYakinAktifTurId = (() => {
    const aktifler = [...turlar]
      .filter((t) => !turGecmisMi(t))
      .sort(
        (a, b) =>
          new Date(a.baslangicTarihi || "2099-01-01").getTime() -
          new Date(b.baslangicTarihi || "2099-01-01").getTime()
      );
    const hedef = aktifler[0] || turlar[0];
    return hedef ? String(hedef.id) : "tumu";
  })();

  const [seciliTurId, setSeciliTurId] = useState<string>(enYakinAktifTurId);

  React.useEffect(() => {
    if (seciliTurId === "tumu") return;
    const mevcutMu = turlar.some((t) => String(t.id) === seciliTurId);
    if (!mevcutMu && enYakinAktifTurId !== "tumu") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Seçili tur silinmişse en yakın aktif tura geçmek için bilerek efekt içinde yapılıyor.
      setSeciliTurId(enYakinAktifTurId);
    }
  }, [turlar, seciliTurId, enYakinAktifTurId]);
  const [belgeBasligi, setBelgeBasligi] = useState("KAFİLE YOLCU İSİM LİSTESİ");
  // Elle değiştirilen dosya adları; her çıktı türü (liste, oda, yaka kartı, Excel şablonu) ve tur için ayrı tutulur
  const [ozelDosyaAdlari, setOzelDosyaAdlari] = useState<Record<string, string>>({});
  const [yazdirmaOnizlemeAcik, setYazdirmaOnizlemeAcik] = useState(false);
  const [altNot, setAltNot] = useState("");
  const [bildirim, setBildirim] = useState("");
  const logoSvgRef = useRef<HTMLDivElement>(null);
  const [logoHtml, setLogoHtml] = useState("");
  React.useEffect(() => {
    // Gizli <Logo> ancak ekrana çizildikten sonra okunabilir; önizleme bu SVG'yi kullanır.
    setLogoHtml(logoSvgRef.current?.innerHTML || "");
  }, []);
  const sablonTetikRef = useRef<((ozelAd?: string) => void) | null>(null);
  const excelSurukleRef = useRef<{
    aktif: boolean;
    el: HTMLDivElement | null;
    baslangicX: number;
    baslangicY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({
    aktif: false,
    el: null,
    baslangicX: 0,
    baslangicY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  const excelMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    excelSurukleRef.current = {
      aktif: true,
      el: e.currentTarget,
      baslangicX: e.pageX,
      baslangicY: e.pageY,
      scrollLeft: e.currentTarget.scrollLeft,
      scrollTop: e.currentTarget.scrollTop,
    };
  };

  const excelMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const d = excelSurukleRef.current;
    if (!d.aktif || !d.el) return;
    e.preventDefault();
    d.el.scrollLeft = d.scrollLeft - (e.pageX - d.baslangicX);
    d.el.scrollTop = d.scrollTop - (e.pageY - d.baslangicY);
  };

  const excelMouseUp = () => {
    excelSurukleRef.current.aktif = false;
  };
  const [ayarlarAcik, setAyarlarAcik] = useState<boolean>(false);
  const [kayitliSablonlar, setKayitliSablonlar] = useState<ExcelSablonu[]>([]);
  const [seciliSablon, setSeciliSablon] = useState<ExcelSablonu | null>(null);
  const [sablonYonetimAcik, setSablonYonetimAcik] = useState<boolean>(false);
  const ilkSablonYuklendiRef = useRef<boolean>(false);
  const sonSablonJsonRef = useRef<string>("");

  const sablonlarDegisti = (liste: ExcelSablonu[]) => {
    setKayitliSablonlar(liste);
    const yeniJson = JSON.stringify(liste);
    if (!ilkSablonYuklendiRef.current) {
      ilkSablonYuklendiRef.current = true;
      sonSablonJsonRef.current = yeniJson;
      return;
    }
    if (yeniJson !== sonSablonJsonRef.current) {
      sonSablonJsonRef.current = yeniJson;
      onSablonGuncelle?.(liste);
    }
  };

  React.useEffect(() => {
    if (!ayarlarAcik) return;
    const dinle = (e: Event) => {
      e.preventDefault();
      setAyarlarAcik(false);
    };
    window.addEventListener("ns:geri-kapat-liste", dinle);
    return () => window.removeEventListener("ns:geri-kapat-liste", dinle);
  }, [ayarlarAcik]);

  const [sutunlar, setSutunlar] = useState({
    siraNo: true,
    adSoyad: true,
    tcNo: true,
    pasaportNo: true,
    dogumTarihi: false,
    cinsiyet: false,
    pasaportVerilisTarihi: false,
    pasaportGecerlilikTarihi: false,
    telefon: false,
    odaTipi: false,
    pnrKodu: false,
    imzaKutusu: false,
  });

  const tumTurlarMi =
    !(anaSekme === "pdf" && ciktiModu === "oda-dagilimi") &&
    seciliTurId === "tumu";
  const seciliTur = tumTurlarMi
    ? null
    : turlar.find((t) => t.id === Number(seciliTurId)) || turlar[0];
  const odaOtelAdi =
    (odaSehirPdf === "medine" ? seciliTur?.medineOtel : seciliTur?.mekkeOtel) || "";

  // Belgenin sağ üst bilgisi: her satırda en fazla iki "Etiket: değer" çifti.
  // Etiketler sütun sütun alt alta hizalanır (HTML ve tuval çıktısında aynı düzen).
  const belgeBilgisi = (): [string, string][][] =>
    ciktiModu === "oda-dagilimi"
      ? [
          [["Tur", aktifTurBasligi], ...(odaOtelAdi ? [[odaOtelEtiketi, odaOtelAdi] as [string, string]] : [])],
          [
            ["Gidiş", aktifTurTarihi],
            ["Toplam Oda", `${seciliTurOdalari.length} Oda (${kafileYolculari.length} Kişi)`],
          ],
        ]
      : [
          [["Tur", aktifTurBasligi]],
          [
            ["Tarih", aktifTurTarihi],
            ["Toplam Yolcu", `${kafileYolculari.length} Kişi`],
          ],
        ];
  const belgeBilgisiHtml = () => {
    const kac = Math.max(...belgeBilgisi().map((s) => s.length));
    const hucreler = belgeBilgisi()
      .map((satir) =>
        Array.from({ length: kac }, (_, j) => {
          const cift = satir[j];
          const ara = j > 0 ? '<div class="bi-ara"></div>' : "";
          return cift
            ? `${ara}<div class="bi-e">${cift[0]}:</div><div>${cift[1]}</div>`
            : `${ara}<div></div><div></div>`;
        }).join("")
      )
      .join("");
    const sutunlar = Array.from({ length: kac }, (_, j) => (j > 0 ? "14px auto auto" : "auto auto")).join(" ");
    return `<div class="bi-izgara" style="grid-template-columns:${sutunlar}">${hucreler}</div>`;
  };

  const [siralama, setSiralama] = useState<{
    alan:
      | "adSoyad"
      | "soyad"
      | "tur"
      | "tcNo"
      | "pasaportNo"
      | "telefon"
      | "odaTipi"
      | "pnrKodu"
      | null;
    yon: "asc" | "desc";
  }>({ alan: null, yon: "asc" });

  const soyadGetir = (ad: string) => {
    const p = (ad || "").trim().split(/\s+/);
    return p.length > 1 ? p[p.length - 1] : p[0] || "";
  };

  const mevcutTurIdSet = new Set(turlar.map((t) => t.id));
  const mevcutUmreciler = umreciler.filter((u) => mevcutTurIdSet.has(u.turId));

  // "Tüm Turlar" biten turları kapsamaz
  const gecmisTurIdSet = new Set(turlar.filter((t) => turGecmisMi(t)).map((t) => t.id));
  const aktifUmreciler = mevcutUmreciler.filter((u) => !gecmisTurIdSet.has(u.turId));

  const hamYolcular = tumTurlarMi
    ? aktifUmreciler
    : mevcutUmreciler.filter(
        (u) => u.turId === (seciliTur?.id ?? Number(seciliTurId))
      );

  const kafileYolculari = (() => {
    if (!siralama.alan) return hamYolcular;
    const carpan = siralama.yon === "asc" ? 1 : -1;
    const odaSirasi: Record<string, number> = {
      "2 Kişilik": 2,
      "3 Kişilik": 3,
      "4 Kişilik": 4,
    };

    return [...hamYolcular].sort((a, b) => {
      if (siralama.alan === "adSoyad") {
        return a.adSoyad.localeCompare(b.adSoyad, "tr-TR") * carpan;
      }
      if (siralama.alan === "soyad") {
        const fark =
          soyadGetir(a.adSoyad).localeCompare(soyadGetir(b.adSoyad), "tr-TR") *
          carpan;
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "tur") {
        const turA = turlar.find((t) => t.id === a.turId)?.ad || "";
        const turB = turlar.find((t) => t.id === b.turId)?.ad || "";
        return turA.localeCompare(turB, "tr-TR") * carpan;
      }
      if (siralama.alan === "tcNo") {
        return (a.tcNo || "").localeCompare(b.tcNo || "", "tr-TR") * carpan;
      }
      if (siralama.alan === "pasaportNo") {
        return (
          (a.pasaportNo || "").localeCompare(b.pasaportNo || "", "tr-TR") *
          carpan
        );
      }
      if (siralama.alan === "telefon") {
        return (
          (a.telefon || "").localeCompare(b.telefon || "", "tr-TR") * carpan
        );
      }
      if (siralama.alan === "odaTipi") {
        return (
          ((odaSirasi[a.odaTipi] || 0) - (odaSirasi[b.odaTipi] || 0)) * carpan
        );
      }
      if (siralama.alan === "pnrKodu") {
        return (
          (a.pnrKodu || "").localeCompare(b.pnrKodu || "", "tr-TR") * carpan
        );
      }
      return 0;
    });
  })();

  const aktifTurBasligi = tumTurlarMi
    ? "TÜM AKTİF KAFİLELER (GENEL LİSTE)"
    : seciliTur?.ad || "Umre Kafilesi";

  const aktifTurTarihi = tumTurlarMi
    ? new Date().toLocaleDateString("tr-TR")
    : seciliTur?.baslangicTarihi || "-";

  const turTarihOnEki = (() => {
    if (tumTurlarMi) return "TÜM TURLAR";
    const iso = seciliTur?.baslangicTarihi || "";
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "";
    const aylar = [
      "OCAK",
      "ŞUBAT",
      "MART",
      "NİSAN",
      "MAYIS",
      "HAZİRAN",
      "TEMMUZ",
      "AĞUSTOS",
      "EYLÜL",
      "EKİM",
      "KASIM",
      "ARALIK",
    ];
    const gun = Number(m[3]);
    const ayAdi = aylar[Number(m[2]) - 1] || "";
    return gun && ayAdi ? `${gun} ${ayAdi}` : "";
  })();

  const dosyaGovdeAdi = (() => {
    if (anaSekme === "excel" && seciliSablon) {
      const temizAd = seciliSablon.ad
        .replace(
          /(?:^|[\s_-])(?:şablon|sablon|template)[a-zğüşıöçĞÜŞİÖÇ_-]*(?=$|[\s_-])/gi,
          " "
        )
        .replace(/\s+/g, " ")
        .trim();
      return /uçak\s*listesi/i.test(temizAd)
        ? temizAd
        : `${temizAd} UÇAK LİSTESİ`.trim();
    }
    if (anaSekme === "pdf" && ciktiModu === "yaka-karti") {
      return "YAKA KARTLARI";
    }
    if (anaSekme === "pdf" && ciktiModu === "oda-dagilimi") {
      return (belgeBasligi.trim() || "OTEL ODA YERLEŞİM LİSTESİ").replace(
        /^KAFİLE\s+/i,
        ""
      );
    }
    return (belgeBasligi.trim() || "YOLCU İSİM LİSTESİ").replace(
      /^KAFİLE\s+/i,
      ""
    );
  })();

  const varsayilanDosyaAdi = [turTarihOnEki, dosyaGovdeAdi]
    .filter(Boolean)
    .join(" ")
    .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleUpperCase("tr-TR");
  const dosyaAdiAnahtari = `${anaSekme}|${
    anaSekme === "pdf" ? ciktiModu : seciliSablon?.id ?? "standart"
  }|${seciliTurId}`;
  const ozelDosyaAdi = ozelDosyaAdlari[dosyaAdiAnahtari] ?? null;
  const setOzelDosyaAdi = (ad: string | null) =>
    setOzelDosyaAdlari((onceki) => {
      const yeni = { ...onceki };
      if (ad === null) delete yeni[dosyaAdiAnahtari];
      else yeni[dosyaAdiAnahtari] = ad;
      return yeni;
    });
  const aktifDosyaAdi = (ozelDosyaAdi ?? varsayilanDosyaAdi).replace(
    /\.(xlsx|pdf)$/i,
    ""
  );

  const standartExcelVerisi = (() => {
    const basliklar: string[] = [];
    let siraSutunIndeksi = -1;

    if (sutunlar.siraNo) {
      siraSutunIndeksi = basliklar.length;
      basliklar.push("Sıra No");
    }
    if (sutunlar.adSoyad) basliklar.push("Ad Soyad");
    if (tumTurlarMi) basliklar.push("Kafile / Tur");
    if (sutunlar.tcNo) basliklar.push("T.C. Kimlik No");
    if (sutunlar.pasaportNo) basliklar.push("Pasaport No");
    if (sutunlar.dogumTarihi) basliklar.push("Doğum Tarihi");
    if (sutunlar.cinsiyet) basliklar.push("Cinsiyet");
    if (sutunlar.pasaportVerilisTarihi) basliklar.push("Pas. Veriliş");
    if (sutunlar.pasaportGecerlilikTarihi) basliklar.push("Pas. Bitiş");
    if (sutunlar.telefon) basliklar.push("Telefon Numarası");
    if (sutunlar.odaTipi) basliklar.push("Oda Tipi");
    if (sutunlar.pnrKodu) basliklar.push("PNR Kodu");
    if (sutunlar.imzaKutusu) basliklar.push("İmza / Onay");

    const satirlar: (string | number)[][] = kafileYolculari.map((u, idx) => {
      const hucreler: (string | number)[] = [];
      const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";

      if (sutunlar.siraNo) hucreler.push(idx + 1);
      if (sutunlar.adSoyad) hucreler.push(turkceBaslikDuzeni(u.adSoyad));
      if (tumTurlarMi) hucreler.push(turkceBaslikDuzeni(turAdi));
      if (sutunlar.tcNo) hucreler.push(u.tcNo ? u.tcNo.trim() : "-");
      if (sutunlar.pasaportNo)
        hucreler.push(
          u.pasaportNo ? u.pasaportNo.trim().toLocaleUpperCase("tr-TR") : "-"
        );
      if (sutunlar.dogumTarihi)
        hucreler.push(isoToDdMmYyyy(u.dogumTarihi) || "-");
      if (sutunlar.cinsiyet) hucreler.push(cinsiyetEtiketi(u.cinsiyet));
      if (sutunlar.pasaportVerilisTarihi)
        hucreler.push(isoToDdMmYyyy(u.pasaportVerilisTarihi) || "-");
      if (sutunlar.pasaportGecerlilikTarihi)
        hucreler.push(isoToDdMmYyyy(u.pasaportGecerlilikTarihi) || "-");
      if (sutunlar.telefon) hucreler.push(u.telefon ? u.telefon.trim() : "-");
      if (sutunlar.odaTipi) hucreler.push(turkceBaslikDuzeni(u.odaTipi));
      if (sutunlar.pnrKodu)
        hucreler.push(
          u.pnrKodu ? u.pnrKodu.trim().toLocaleUpperCase("tr-TR") : "-"
        );
      if (sutunlar.imzaKutusu) hucreler.push("");

      return hucreler;
    });

    const tabloVerisi: (string | number)[][] = [basliklar, ...satirlar];
    if (altNot.trim()) {
      tabloVerisi.push([`Not: ${altNot.trim()}`]);
    }

    return { basliklar, satirlar, tabloVerisi, siraSutunIndeksi };
  })();

  const seciliTurOdalari = ((): OdaGrubu[] => {
    if (!seciliTur) return [];
    const bulutOdalar =
      odaSehirPdf === "medine"
        ? odalamaHaritasi?.[`${seciliTur.id}_medine`] ??
          odalamaHaritasi?.[String(seciliTur.id)]
        : odalamaHaritasi?.[String(seciliTur.id)];

    if (Array.isArray(bulutOdalar)) {
      return bulutOdalar
        .filter((o) => Array.isArray(o.uyeler) && o.uyeler.length > 0)
        .map((o) => ({
          id: `oda-${seciliTur.id}-${odaSehirPdf}-${o.odaNo}`,
          turId: seciliTur.id,
          odaAdi: `Oda #${o.odaNo}`,
          kapasite: o.tip === "2 Kişilik" ? 2 : o.tip === "3 Kişilik" ? 3 : 4,
          uyelerIds: (o.uyeler || []).map((u) => Number(u.id)),
          kilitli: false,
        }));
    }

    if (typeof window === "undefined") return [];
    try {
      const yeniKayit =
        odaSehirPdf === "medine"
          ? localStorage.getItem(`nurusiyah_odalar_v2_${seciliTur.id}_medine`) ||
            localStorage.getItem(`nurusiyah_odalar_v2_${seciliTur.id}`)
          : localStorage.getItem(`nurusiyah_odalar_v2_${seciliTur.id}`);

      if (yeniKayit) {
        const parsed: OdaKarti[] = JSON.parse(yeniKayit);
        return parsed
          .filter((o) => Array.isArray(o.uyeler) && o.uyeler.length > 0)
          .map((o) => ({
            id: `oda-${seciliTur.id}-${odaSehirPdf}-${o.odaNo}`,
            turId: seciliTur.id,
            odaAdi: `Oda #${o.odaNo}`,
            kapasite: o.tip === "2 Kişilik" ? 2 : o.tip === "3 Kişilik" ? 3 : 4,
            uyelerIds: (o.uyeler || []).map((u) => Number(u.id)),
            kilitli: false,
          }));
      }

      const eskiKayit = localStorage.getItem("nurusiyah_odalar_dnd_v2");
      if (!eskiKayit) return [];
      const tumOdalar: OdaGrubu[] = JSON.parse(eskiKayit);
      return tumOdalar.filter((o) => o.turId === seciliTur.id);
    } catch {
      return [];
    }
  })();

  const sutunDegistir = (anahtar: keyof typeof sutunlar) => {
    setSutunlar((prev) => ({ ...prev, [anahtar]: !prev[anahtar] }));
  };

  const seciliSablonIngilizceDegistir = () => {
    if (!seciliSablon) return;
    const yeniDeger = seciliSablon.ingilizceKarakter === false;
    const guncelSablon: ExcelSablonu = {
      ...seciliSablon,
      ingilizceKarakter: yeniDeger,
    };
    const guncelListe = kayitliSablonlar.map((s) =>
      s.id === guncelSablon.id ? guncelSablon : s
    );
    setSeciliSablon(guncelSablon);
    try {
      localStorage.setItem(
        "nurusiyah_excel_sablonlar_v1",
        JSON.stringify(guncelListe)
      );
    } catch (hata) {
      hataKaydet("Excel şablonları kaydedilemedi", hata);
    }
    sablonlarDegisti(guncelListe);
  };

  const hazirSablonUygula = (tip: "otobus" | "hoca") => {
    setCiktiModu("yolcu-listesi");
    if (tip === "otobus") {
      setBelgeBasligi("OTOBÜS ÖN CAM & KAFİLE İSİM LİSTESİ");
      setSutunlar({
        siraNo: true,
        adSoyad: true,
        tcNo: false,
        pasaportNo: false,
        dogumTarihi: false,
        cinsiyet: false,
        pasaportVerilisTarihi: false,
        pasaportGecerlilikTarihi: false,
        telefon: true,
        odaTipi: true,
        pnrKodu: false,
        imzaKutusu: false,
      });
    } else if (tip === "hoca") {
      setBelgeBasligi("KAFİLE GÖREVLİ HOCASI YOKLAMA & KAYIT LİSTESİ");
      setSutunlar({
        siraNo: true,
        adSoyad: true,
        tcNo: false,
        pasaportNo: true,
        dogumTarihi: false,
        cinsiyet: false,
        pasaportVerilisTarihi: false,
        pasaportGecerlilikTarihi: false,
        telefon: true,
        odaTipi: true,
        pnrKodu: false,
        imzaKutusu: true,
      });
    }
  };

  const odaDagilimiHtmlOlustur = (logoSrc: string) => {
    const atanmisIds = new Set(seciliTurOdalari.flatMap((o) => o.uyelerIds));
    const odasizlar = kafileYolculari.filter((u) => !atanmisIds.has(u.id));

    const grupBloklari = ([2, 3, 4] as const)
      .map((kapasite) => {
        const grupOdalari = seciliTurOdalari.filter(
          (o) => o.kapasite === kapasite
        );
        if (grupOdalari.length === 0) return "";

        const odaKartlari = grupOdalari
          .map((oda, idx) => {
            const uyeler = oda.uyelerIds
              .map((id) => kafileYolculari.find((u) => u.id === id))
              .filter(Boolean) as Umreci[];

            const satirlar = Array.from({ length: kapasite })
              .map((_, bIdx) => {
                const uye = uyeler[bIdx];
                if (!uye) {
                  return `<div class="guest-row"><span class="guest-num">${bIdx + 1}</span><span class="empty-row">&nbsp;</span></div>`;
                }
                return `<div class="guest-row"><span class="guest-num">${bIdx + 1}</span><span class="guest-name">${uye.adSoyad}</span>${
                  uye.pasaportNo
                    ? `<span class="guest-pass">${uye.pasaportNo}</span>`
                    : ""
                }</div>`;
              })
              .join("");

            return `
              <div class="room-wrap">
                <div class="room-top-no">Oda No:</div>
                <div class="room-card">
                  <div class="room-head">
                    <span class="room-badge">ODA #${idx + 1}</span>
                  </div>
                  <div class="room-body">${satirlar}</div>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="section-group">
            <div class="section-title">${kapasite} KİŞİLİK ODALAR (${grupOdalari.length} Oda)</div>
            <div class="room-grid">${odaKartlari}</div>
          </div>
        `;
      })
      .join("");

    const odasizBlok =
      odasizlar.length > 0
        ? `
        <div class="section-group">
          <div class="section-title">ODASI BELİRLENMEMİŞ YOLCULAR (${odasizlar.length} Kişi)</div>
          <div class="wait-grid">
            ${odasizlar
              .map(
                (u, i) =>
                  `<div class="guest-row"><span class="guest-num">${i + 1}</span><span class="guest-name">${u.adSoyad}</span><span class="wait-room">${u.odaTipi || ""}</span></div>`
              )
              .join("")}
          </div>
        </div>
      `
        : "";

    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>OTEL ODA YERLEŞİM LİSTESİ - ${aktifTurBasligi}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0 2px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 14px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; color: #DFB468; }
          .brand-wrap svg { height: 44px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 11px; color: #444; line-height: 1.5; }
          .bi-izgara { display: inline-grid; text-align: left; white-space: nowrap; }
          .bi-e { font-weight: 700; padding-right: 4px; }
          .doc-title {
            font-size: 15.5px; font-weight: 800; text-align: center;
            background: transparent; color: #141416; border: none;
            letter-spacing: 2px; padding: 0; margin: 2px 0 6px 0;
          }
          .section-group { margin-top: 14px; }
          .section-group:first-of-type { margin-top: 4px; }
          .section-title {
            font-size: 12.5px; font-weight: 800; background: transparent; color: #141416;
            padding: 0 0 5px 0; margin: 0 0 10px 0; letter-spacing: 0.8px;
            border-bottom: 2px solid #DFB468; break-after: avoid; page-break-after: avoid;
          }
          .room-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 11px; }
          .room-wrap {
            break-inside: avoid; page-break-inside: avoid;
          }
          .room-top-no {
            font-size: 9.5px; font-weight: 700; color: #57534E;
            padding: 0 2px 3px 2px; letter-spacing: 0.3px;
          }
          .room-card {
            border: 1px solid #9E9891; border-radius: 10px; overflow: hidden;
            background: #FFFFFF;
          }
          .room-head {
            background: #141416; color: #DFB468; padding: 7px 11px; font-size: 11px;
            display: flex; align-items: center; justify-content: space-between;
          }
          .room-badge {
            font-weight: 800; letter-spacing: 0.5px; color: #DFB468;
          }
          .room-body { padding: 7px 11px 8px; font-size: 11px; }
          .guest-row {
            display: flex; align-items: baseline; gap: 7px;
            padding: 4px 0; border-bottom: 1px solid #C8C3BC;
          }
          .guest-row:last-child { border-bottom: none; }
          .guest-num {
            font-size: 10px; font-weight: 700; color: #A67C37; min-width: 12px;
          }
          .guest-name { font-weight: 600; color: #1C1917; flex: 1; }
          .guest-pass { font-family: monospace; font-size: 10px; color: #78716C; }
          .empty-row { color: #A8A29E; font-style: italic; flex: 1; }
          .wait-grid { display: grid; grid-template-columns: repeat(2, 1fr); column-gap: 26px; font-size: 11px; }
          .wait-grid .guest-row { padding: 5px 2px; border-bottom: 1px solid #E7E5E4; break-inside: avoid; }
          .wait-grid .guest-num { min-width: 16px; }
          .wait-room { font-size: 10px; color: #78716C; white-space: nowrap; }
          .footer { margin-top: 14px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            ${logoSrc}
          </div>
          <div class="doc-info">
            ${belgeBilgisiHtml()}
          </div>
        </div>
        <div class="doc-title">${(belgeBasligi || "OTEL ODA YERLEŞİM VE RESEPSİYON LİSTESİ").toUpperCase()}</div>
        ${
          grupBloklari || odasizBlok
            ? grupBloklari
            : `<div style="text-align:center; padding:30px; color:#666; border:1px dashed #ccc; border-radius:8px;">Bu tur için henüz oda yerleşimi oluşturulmamış.</div>`
        }
        ${odasizBlok}
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
      </body>
      </html>
    `;
  };

  const pdfHtmlOlustur = (logoSrc: string) => {
    if (ciktiModu === "oda-dagilimi") {
      return odaDagilimiHtmlOlustur(logoSrc);
    }

    const baslikSatirlari: string[] = [];
    if (sutunlar.siraNo)
      baslikSatirlari.push(`<th style="width:36px; text-align:center;">#</th>`);
    if (sutunlar.adSoyad) baslikSatirlari.push(`<th>AD SOYAD</th>`);
    if (tumTurlarMi) baslikSatirlari.push(`<th>KAFİLE / TUR</th>`);
    if (sutunlar.tcNo) baslikSatirlari.push(`<th>T.C. KİMLİK NO</th>`);
    if (sutunlar.pasaportNo) baslikSatirlari.push(`<th>PASAPORT NO</th>`);
    if (sutunlar.dogumTarihi) baslikSatirlari.push(`<th>DOĞUM TARİHİ</th>`);
    if (sutunlar.cinsiyet) baslikSatirlari.push(`<th>CİNSİYET</th>`);
    if (sutunlar.pasaportVerilisTarihi)
      baslikSatirlari.push(`<th>PAS. VERİLİŞ</th>`);
    if (sutunlar.pasaportGecerlilikTarihi)
      baslikSatirlari.push(`<th>PAS. BİTİŞ</th>`);
    if (sutunlar.telefon) baslikSatirlari.push(`<th>TELEFON</th>`);
    if (sutunlar.odaTipi) baslikSatirlari.push(`<th>ODA TİPİ</th>`);
    if (sutunlar.pnrKodu) baslikSatirlari.push(`<th>PNR / BİLET</th>`);
    if (sutunlar.imzaKutusu)
      baslikSatirlari.push(
        `<th style="width:90px; text-align:center;">İMZA / ONAY</th>`
      );

    const govdeSatirlari = kafileYolculari
      .map((u, idx) => {
        const hucreler: string[] = [];
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";
        if (sutunlar.siraNo)
          hucreler.push(
            `<td style="text-align:center; font-weight:bold;">${idx + 1}</td>`
          );
        if (sutunlar.adSoyad)
          hucreler.push(`<td style="font-weight:bold;">${u.adSoyad}</td>`);
        if (tumTurlarMi) hucreler.push(`<td>${turAdi}</td>`);
        if (sutunlar.tcNo)
          hucreler.push(`<td style="font-family:monospace;">${u.tcNo || "-"}</td>`);
        if (sutunlar.pasaportNo)
          hucreler.push(
            `<td style="font-family:monospace;">${u.pasaportNo || "-"}</td>`
          );
        if (sutunlar.dogumTarihi)
          hucreler.push(
            `<td style="font-family:monospace;">${isoToDdMmYyyy(u.dogumTarihi) || "-"}</td>`
          );
        if (sutunlar.cinsiyet)
          hucreler.push(`<td>${cinsiyetEtiketi(u.cinsiyet)}</td>`);
        if (sutunlar.pasaportVerilisTarihi)
          hucreler.push(
            `<td style="font-family:monospace;">${isoToDdMmYyyy(u.pasaportVerilisTarihi) || "-"}</td>`
          );
        if (sutunlar.pasaportGecerlilikTarihi)
          hucreler.push(
            `<td style="font-family:monospace;">${isoToDdMmYyyy(u.pasaportGecerlilikTarihi) || "-"}</td>`
          );
        if (sutunlar.telefon) hucreler.push(`<td>${u.telefon || "-"}</td>`);
        if (sutunlar.odaTipi) hucreler.push(`<td>${u.odaTipi}</td>`);
        if (sutunlar.pnrKodu)
          hucreler.push(
            `<td style="font-family:monospace;">${u.pnrKodu || "-"}</td>`
          );
        if (sutunlar.imzaKutusu) hucreler.push(`<td></td>`);
        return `<tr>${hucreler.join("")}</tr>`;
      })
      .join("");

    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>${belgeBasligi} - ${aktifTurBasligi}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0 2px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 12px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; color: #DFB468; }
          .brand-wrap svg { height: 44px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 11px; color: #444; line-height: 1.5; }
          .bi-izgara { display: inline-grid; text-align: left; white-space: nowrap; }
          .bi-e { font-weight: 700; padding-right: 4px; }
          .doc-title {
            font-size: 15.5px; font-weight: 800; text-align: center;
            background: transparent; color: #141416; border: none;
            letter-spacing: 2px; padding: 0; margin: 2px 0 10px 0;
          }
          .table-wrap {
            width: 100%; border: none; border-radius: 0; overflow: visible;
          }
          table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11.5px; }
          thead { display: table-header-group; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          th {
            background-color: #141416; color: #DFB468; text-align: left;
            padding: 8px 10px; font-size: 11px; font-weight: 800;
            letter-spacing: 0.4px; border-right: 1px solid #3A3A40;
            border-top: 1px solid #141416;
          }
          th:first-child { border-left: 1px solid #141416; border-top-left-radius: 10px; }
          th:last-child { border-right: 1px solid #141416; border-top-right-radius: 10px; }
          td {
            padding: 7px 10px; border-bottom: 1px solid #BDB7B0; border-right: 1px solid #BDB7B0;
          }
          td:first-child { border-left: 1px solid #9E9891; }
          td:last-child { border-right: 1px solid #9E9891; }
          tbody tr:last-child td:first-child {
            border-bottom-left-radius: 10px;
          }
          tbody tr:last-child td:last-child {
            border-bottom-right-radius: 10px;
          }
          tbody tr:nth-child(even) td { background-color: #FAFAF9; }
          .footer { margin-top: 14px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            ${logoSrc}
          </div>
          <div class="doc-info">
            <strong>Tur:</strong> ${aktifTurBasligi}<br/>
            <strong>Tarih:</strong> ${aktifTurTarihi} • <strong>Toplam Yolcu:</strong> ${
              kafileYolculari.length
            } Kişi
          </div>
        </div>
        <div class="doc-title">${belgeBasligi.toUpperCase()}</div>
        <div class="table-wrap">
          <table>
            <thead><tr>${baslikSatirlari.join("")}</tr></thead>
            <tbody>
              ${
                govdeSatirlari ||
                `<tr><td colspan="${baslikSatirlari.length}" style="text-align:center; padding:20px;">Bu seçimde kayıtlı yolcu bulunmuyor.</td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
      </body>
      </html>
    `;
  };

  const canvaslardanPdfBlobOlustur = (sayfalar: HTMLCanvasElement[]): Blob => {
    const imgVerileri: JpegSayfa[] = sayfalar.map((c) => {
      const b64 = c.toDataURL("image/jpeg", 0.92).split(",")[1];
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      return { w: c.width, h: c.height, bytes };
    });
    return jpegSayfalarindanPdf(imgVerileri);
  };

  const mobilPdfOlusturVeIndir = async () => {
    const W = 1240;
    const H = 1754;
    const M = 70;
    const icerikW = W - M * 2;
    const FONT = '"Segoe UI", Arial, sans-serif';
    const sayfalar: HTMLCanvasElement[] = [];

    const yuvarlakKutuYolu = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    };

    const metinSigdir = (
      ctx: CanvasRenderingContext2D,
      metin: string,
      maxW: number
    ) => {
      const str = String(metin || "");
      if (maxW <= 8) return "";
      if (ctx.measureText(str).width <= maxW) return str;
      let s = str;
      while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) {
        s = s.slice(0, -1);
      }
      return `${s}…`;
    };

    const svgLogoYukle = async (): Promise<HTMLImageElement | null> => {
      try {
        const svgEl = logoSvgRef.current?.querySelector("svg");
        if (!svgEl) return null;
        const klon = svgEl.cloneNode(true) as SVGSVGElement;
        klon.setAttribute("xmlns", "http://www.w3.org/2000/svg");

        const vb = (klon.getAttribute("viewBox") || "")
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        const oran =
          vb.length === 4 && vb[2] > 0 && vb[3] > 0 ? vb[2] / vb[3] : 3.2;
        const hedefH = 140;
        const hedefW = Math.round(hedefH * oran);

        klon.setAttribute("width", String(hedefW));
        klon.setAttribute("height", String(hedefH));
        klon.removeAttribute("class");
        klon.setAttribute("style", "color: #DFB468;");

        const ser = new XMLSerializer()
          .serializeToString(klon)
          .replace(/currentColor/gi, "#DFB468");

        const img = new Image();
        const yuklendi = await new Promise<boolean>((resolve) => {
          const zaman = setTimeout(() => resolve(false), 2000);
          img.onload = () => {
            clearTimeout(zaman);
            resolve(true);
          };
          img.onerror = () => {
            clearTimeout(zaman);
            resolve(false);
          };
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ser)}`;
        });

        return yuklendi && img.naturalWidth > 0 ? img : null;
      } catch {
        return null;
      }
    };

    const logoImg = await svgLogoYukle();

    const docBilgiSatirlari = belgeBilgisi();

    const yeniSayfaAc = (ilkSayfaMi: boolean) => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, W, H);
      sayfalar.push(c);

      if (!ilkSayfaMi) {
        return { c, ctx, y: M };
      }

      const satirAralik = 26;
      const bilgiBlokH = docBilgiSatirlari.length * satirAralik;
      const ustYukseklik = Math.max(72, bilgiBlokH + 6);

      // Sol üst: Altın SVG Logo (masaüstüyle aynı)
      if (logoImg) {
        const logoH = 68;
        const logoW = Math.min(
          420,
          Math.round(
            (logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight)) * logoH
          )
        );
        const logoY = Math.round(M + (ustYukseklik - logoH) / 2);
        ctx.drawImage(logoImg, M, logoY, logoW, logoH);
      } else {
        ctx.fillStyle = "#DFB468";
        ctx.font = `800 28px ${FONT}`;
        ctx.textAlign = "left";
        ctx.fillText("NURUSİYAH TURİZM", M, M + 46);
      }

      // Sağ üst: Belge bilgi satırları
      const bilgiBaslangicY =
        M + Math.round((ustYukseklik - bilgiBlokH) / 2) + 19;
      if (ciktiModu !== "oda-dagilimi") {
        // Yolcu listesi: sade, sağa yaslı satırlar ("Etiket: değer • Etiket: değer")
        const boyut = 17;
        ctx.fillStyle = "#444444";
        ctx.textAlign = "right";
        docBilgiSatirlari.forEach((satir, idx) => {
          const parcalar = satir.flatMap(([e, d], j) => [
            ...(j > 0 ? [{ metin: " • ", kalin: false }] : []),
            { metin: `${e}: `, kalin: true },
            { metin: d, kalin: false },
          ]);
          let x = W - M;
          for (let i = parcalar.length - 1; i >= 0; i--) {
            ctx.font = `${parcalar[i].kalin ? "700" : "400"} ${boyut}px ${FONT}`;
            ctx.fillText(parcalar[i].metin, x, bilgiBaslangicY + idx * satirAralik);
            x -= ctx.measureText(parcalar[i].metin).width;
          }
        });
        ctx.textAlign = "left";
      } else {
      // Oda listesi: etiketler sütun sütun alt alta; önce her sütunun genişliği ölçülür, blok sağa yaslanır
        const boyut = 17;
        const kac = Math.max(...docBilgiSatirlari.map((s) => s.length));
        const etiketW: number[] = [];
        const degerW: number[] = [];
        for (let j = 0; j < kac; j++) {
          ctx.font = `700 ${boyut}px ${FONT}`;
          etiketW[j] = Math.max(0, ...docBilgiSatirlari.map((s) => (s[j] ? ctx.measureText(`${s[j][0]}:`).width : 0)));
          ctx.font = `400 ${boyut}px ${FONT}`;
          degerW[j] = Math.max(0, ...docBilgiSatirlari.map((s) => (s[j] ? ctx.measureText(s[j][1]).width : 0)));
        }
        const ETIKET_ARA = 6;
        const SUTUN_ARA = 21;
        const toplamW =
          etiketW.reduce((a, b) => a + b + ETIKET_ARA, 0) + degerW.reduce((a, b) => a + b, 0) + SUTUN_ARA * (kac - 1);
        ctx.fillStyle = "#444444";
        ctx.textAlign = "left";
        docBilgiSatirlari.forEach((satir, idx) => {
          const y = bilgiBaslangicY + idx * satirAralik;
          let x = W - M - toplamW;
          for (let j = 0; j < kac; j++) {
            if (satir[j]) {
              ctx.font = `700 ${boyut}px ${FONT}`;
              ctx.fillText(`${satir[j][0]}:`, x, y);
              ctx.font = `400 ${boyut}px ${FONT}`;
              ctx.fillText(satir[j][1], x + etiketW[j] + ETIKET_ARA, y);
            }
            x += etiketW[j] + ETIKET_ARA + degerW[j] + SUTUN_ARA;
          }
        });
      }

      // Alt siyah kalın çizgi (3px solid #141416)
      const cizgiY = M + ustYukseklik + 12;
      ctx.fillStyle = "#141416";
      ctx.fillRect(M, cizgiY, icerikW, 4.5);

      // Belge ana başlığı
      const baslikMetni = (
        ciktiModu === "oda-dagilimi"
          ? belgeBasligi || "OTEL ODA YERLEŞİM VE RESEPSİYON LİSTESİ"
          : belgeBasligi || "KAFİLE YOLCU İSİM LİSTESİ"
      ).toLocaleUpperCase("tr-TR");
      ctx.fillStyle = "#141416";
      ctx.font = `800 24px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(baslikMetni, W / 2, cizgiY + 40);
      ctx.textAlign = "left";

      return { c, ctx, y: cizgiY + 64 };
    };

    const altBilgiCiz = (
      ctx: CanvasRenderingContext2D,
      sayfaNo: number,
      toplam: number
    ) => {
      const altY = H - 48;
      ctx.fillStyle = "#555555";
      if (altNot.trim()) {
        ctx.textAlign = "left";
        ctx.font = `700 17px ${FONT}`;
        const etiket = "Not: ";
        ctx.fillText(etiket, M, altY);
        const etiketW = ctx.measureText(etiket).width;
        ctx.font = `400 17px ${FONT}`;
        ctx.fillText(
          metinSigdir(ctx, altNot.trim(), icerikW - etiketW - 340),
          M + etiketW,
          altY
        );
      }

      ctx.textAlign = "right";
      ctx.font = `400 17px ${FONT}`;
      const tarihMetni = `Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}${
        toplam > 1 ? ` • Sayfa ${sayfaNo}/${toplam}` : ""
      }`;
      ctx.fillText(tarihMetni, W - M, altY);
      ctx.textAlign = "left";
    };

    if (ciktiModu === "oda-dagilimi") {
      let { ctx, y } = yeniSayfaAc(true);
      const kartGap = 18;
      const kartW = (icerikW - kartGap) / 2;
      const headH = 42;
      const rowH = 34;

      if (seciliTurOdalari.length === 0 && kafileYolculari.length === 0) {
        ctx.save();
        yuvarlakKutuYolu(ctx, M, y + 10, icerikW, 110, 12);
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = "#CCCCCC";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#666666";
        ctx.font = `400 18px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(
          "Bu tur için henüz oda yerleşimi oluşturulmamış.",
          W / 2,
          y + 72
        );
        ctx.textAlign = "left";
      } else {
        for (const kapasite of [2, 3, 4] as const) {
          const grup = seciliTurOdalari.filter((o) => o.kapasite === kapasite);
          if (grup.length === 0) continue;

          const tekKartToplamH = 22 + headH + kapasite * rowH + 14;
          if (y + 52 + tekKartToplamH > H - 90) {
            ({ ctx, y } = yeniSayfaAc(false));
          }

          // Bölüm başlığı (altın 2px çizgili)
          ctx.fillStyle = "#141416";
          ctx.font = `800 20px ${FONT}`;
          ctx.fillText(
            `${kapasite} KİŞİLİK ODALAR (${grup.length} Oda)`,
            M,
            y + 22
          );
          ctx.fillStyle = "#DFB468";
          ctx.fillRect(M, y + 32, icerikW, 3);
          y += 50;

          for (let i = 0; i < grup.length; i += 2) {
            const cardH = headH + kapasite * rowH + 14;
            const blokH = 22 + cardH;

            if (y + blokH > H - 90) {
              ({ ctx, y } = yeniSayfaAc(false));
            }

            for (let col = 0; col < 2; col++) {
              const oda = grup[i + col];
              if (!oda) continue;
              const x = M + col * (kartW + kartGap);
              const uyeler = oda.uyelerIds
                .map((id) => kafileYolculari.find((u) => u.id === id))
                .filter(Boolean) as Umreci[];

              // Kart üstü "Oda No:" etiketi (masaüstüyle aynı)
              ctx.fillStyle = "#57534E";
              ctx.font = `700 15px ${FONT}`;
              ctx.fillText("Oda No:", x + 3, y + 15);

              const cardY = y + 22;
              ctx.save();
              yuvarlakKutuYolu(ctx, x, cardY, kartW, cardH, 15);
              ctx.clip();

              ctx.fillStyle = "#FFFFFF";
              ctx.fillRect(x, cardY, kartW, cardH);

              // Siyah başlık + altın "ODA #X"
              ctx.fillStyle = "#141416";
              ctx.fillRect(x, cardY, kartW, headH);
              ctx.fillStyle = "#DFB468";
              ctx.font = `800 17px ${FONT}`;
              ctx.fillText(`ODA #${i + col + 1}`, x + 17, cardY + 27);

              // Yolcu satırları
              for (let bIdx = 0; bIdx < kapasite; bIdx++) {
                const rowY = cardY + headH + 7 + bIdx * rowH;
                if (bIdx > 0) {
                  ctx.strokeStyle = "#C8C3BC";
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.moveTo(x + 17, rowY);
                  ctx.lineTo(x + kartW - 17, rowY);
                  ctx.stroke();
                }

                const uye = uyeler[bIdx];
                ctx.fillStyle = "#A67C37";
                ctx.font = `700 16px ${FONT}`;
                ctx.fillText(String(bIdx + 1), x + 17, rowY + 23);

                if (uye) {
                  let pasW = 0;
                  if (uye.pasaportNo) {
                    ctx.fillStyle = "#78716C";
                    ctx.font = `400 15px monospace`;
                    ctx.textAlign = "right";
                    ctx.fillText(uye.pasaportNo, x + kartW - 17, rowY + 23);
                    pasW = ctx.measureText(uye.pasaportNo).width + 14;
                    ctx.textAlign = "left";
                  }

                  ctx.fillStyle = "#1C1917";
                  ctx.font = `600 17px ${FONT}`;
                  ctx.fillText(
                    metinSigdir(ctx, uye.adSoyad, kartW - 58 - pasW),
                    x + 42,
                    rowY + 23
                  );
                }
              }

              ctx.restore();

              // Yuvarlatılmış dış kenarlık
              yuvarlakKutuYolu(ctx, x, cardY, kartW, cardH, 15);
              ctx.strokeStyle = "#9E9891";
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }

            y += blokH + 18;
          }

          y += 10;
        }
      }

      // Yerleştirilmemiş yolcular kutusu (masaüstüyle aynı)
      const atanmisIds = new Set(seciliTurOdalari.flatMap((o) => o.uyelerIds));
      const odasizlar = kafileYolculari.filter((u) => !atanmisIds.has(u.id));
      if (odasizlar.length > 0) {
        const satirH = 33;
        const sutunAra = 40;
        const sutunW = (icerikW - sutunAra) / 2;

        if (y + 52 + satirH * 2 > H - 90) {
          ({ ctx, y } = yeniSayfaAc(false));
        }
        ctx.fillStyle = "#141416";
        ctx.font = `800 20px ${FONT}`;
        ctx.fillText(`ODASI BELİRLENMEMİŞ YOLCULAR (${odasizlar.length} Kişi)`, M, y + 22);
        ctx.fillStyle = "#DFB468";
        ctx.fillRect(M, y + 32, icerikW, 3);
        y += 42;

        for (let i = 0; i < odasizlar.length; i += 2) {
          if (y + satirH > H - 90) {
            ({ ctx, y } = yeniSayfaAc(false));
          }
          for (let col = 0; col < 2; col++) {
            const u = odasizlar[i + col];
            if (!u) continue;
            const x = M + col * (sutunW + sutunAra);
            ctx.fillStyle = "#A67C37";
            ctx.font = `700 16px ${FONT}`;
            ctx.fillText(String(i + col + 1), x + 3, y + 22);

            let odaW = 0;
            if (u.odaTipi) {
              ctx.fillStyle = "#78716C";
              ctx.font = `400 15px ${FONT}`;
              ctx.textAlign = "right";
              ctx.fillText(u.odaTipi, x + sutunW - 3, y + 22);
              odaW = ctx.measureText(u.odaTipi).width + 14;
              ctx.textAlign = "left";
            }
            ctx.fillStyle = "#1C1917";
            ctx.font = `600 17px ${FONT}`;
            ctx.fillText(metinSigdir(ctx, u.adSoyad, sutunW - 40 - odaW), x + 36, y + 22);
            ctx.fillStyle = "#E7E5E4";
            ctx.fillRect(x, y + satirH - 1, sutunW, 1);
          }
          y += satirH;
        }
      }
    } else {
      const aktifSutunlar: {
        baslik: string;
        agirlik: number;
        deger: (u: Umreci, i: number) => string;
        ortala?: boolean;
        kalin?: boolean;
        mono?: boolean;
      }[] = [];

      if (sutunlar.siraNo)
        aktifSutunlar.push({
          baslik: "#",
          agirlik: 0.65,
          ortala: true,
          kalin: true,
          deger: (_, i) => String(i + 1),
        });
      if (sutunlar.adSoyad)
        aktifSutunlar.push({
          baslik: "AD SOYAD",
          agirlik: 2.7,
          kalin: true,
          deger: (u) => u.adSoyad,
        });
      if (tumTurlarMi)
        aktifSutunlar.push({
          baslik: "KAFİLE / TUR",
          agirlik: 2.1,
          deger: (u) => turlar.find((t) => t.id === u.turId)?.ad || "-",
        });
      if (sutunlar.tcNo)
        aktifSutunlar.push({
          baslik: "T.C. KİMLİK NO",
          agirlik: 1.8,
          mono: true,
          deger: (u) => u.tcNo || "-",
        });
      if (sutunlar.pasaportNo)
        aktifSutunlar.push({
          baslik: "PASAPORT NO",
          agirlik: 1.6,
          mono: true,
          deger: (u) => u.pasaportNo || "-",
        });
      if (sutunlar.dogumTarihi)
        aktifSutunlar.push({
          baslik: "DOĞUM TARİHİ",
          agirlik: 1.5,
          mono: true,
          deger: (u) => isoToDdMmYyyy(u.dogumTarihi) || "-",
        });
      if (sutunlar.cinsiyet)
        aktifSutunlar.push({
          baslik: "CİNSİYET",
          agirlik: 1.2,
          deger: (u) => cinsiyetEtiketi(u.cinsiyet),
        });
      if (sutunlar.pasaportVerilisTarihi)
        aktifSutunlar.push({
          baslik: "PAS. VERİLİŞ",
          agirlik: 1.5,
          mono: true,
          deger: (u) => isoToDdMmYyyy(u.pasaportVerilisTarihi) || "-",
        });
      if (sutunlar.pasaportGecerlilikTarihi)
        aktifSutunlar.push({
          baslik: "PAS. BİTİŞ",
          agirlik: 1.5,
          mono: true,
          deger: (u) => isoToDdMmYyyy(u.pasaportGecerlilikTarihi) || "-",
        });
      if (sutunlar.telefon)
        aktifSutunlar.push({
          baslik: "TELEFON",
          agirlik: 1.8,
          deger: (u) => u.telefon || "-",
        });
      if (sutunlar.odaTipi)
        aktifSutunlar.push({
          baslik: "ODA TİPİ",
          agirlik: 1.3,
          deger: (u) => u.odaTipi || "-",
        });
      if (sutunlar.pnrKodu)
        aktifSutunlar.push({
          baslik: "PNR / BİLET",
          agirlik: 1.4,
          mono: true,
          deger: (u) => u.pnrKodu || "-",
        });
      if (sutunlar.imzaKutusu)
        aktifSutunlar.push({
          baslik: "İMZA / ONAY",
          agirlik: 1.6,
          ortala: true,
          deger: () => "",
        });

      const toplamAgirlik =
        aktifSutunlar.reduce((a, b) => a + b.agirlik, 0) || 1;
      const genislikler = aktifSutunlar.map(
        (s) => (s.agirlik / toplamAgirlik) * icerikW
      );
      const fontBoyut = aktifSutunlar.length >= 8 ? 15 : 18;
      const headerH = 50;
      const satirH = 49;

      const tabloBlokuCiz = (
        ctx: CanvasRenderingContext2D,
        tabloY: number,
        satirDilimi: { yolcu: Umreci; globalIdx: number }[]
      ) => {
        const bosMu = satirDilimi.length === 0;
        const tabloH = headerH + (bosMu ? 68 : satirDilimi.length * satirH);

        ctx.save();
        yuvarlakKutuYolu(ctx, M, tabloY, icerikW, tabloH, 15);
        ctx.clip();

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(M, tabloY, icerikW, tabloH);

        // Siyah başlık + altın yazılar + koyu dikey çizgiler
        ctx.fillStyle = "#141416";
        ctx.fillRect(M, tabloY, icerikW, headerH);
        let hx = M;
        aktifSutunlar.forEach((s, idx) => {
          const w = genislikler[idx];
          if (idx > 0) {
            ctx.strokeStyle = "#3A3A40";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(hx, tabloY);
            ctx.lineTo(hx, tabloY + headerH);
            ctx.stroke();
          }
          ctx.fillStyle = "#DFB468";
          ctx.font = `800 ${Math.max(13, fontBoyut - 1)}px ${FONT}`;
          if (s.ortala) {
            ctx.textAlign = "center";
            ctx.fillText(s.baslik, hx + w / 2, tabloY + 31);
            ctx.textAlign = "left";
          } else {
            ctx.fillText(
              metinSigdir(ctx, s.baslik, w - 20),
              hx + 12,
              tabloY + 31
            );
          }
          hx += w;
        });

        if (bosMu) {
          ctx.fillStyle = "#555555";
          ctx.font = `400 17px ${FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(
            "Bu seçimde kayıtlı yolcu bulunmuyor.",
            M + icerikW / 2,
            tabloY + headerH + 40
          );
          ctx.textAlign = "left";
        } else {
          satirDilimi.forEach(({ yolcu, globalIdx }, localIdx) => {
            const ry = tabloY + headerH + localIdx * satirH;
            if (globalIdx % 2 === 1) {
              ctx.fillStyle = "#FAFAF9";
              ctx.fillRect(M, ry, icerikW, satirH);
            }

            if (localIdx > 0) {
              ctx.strokeStyle = "#BDB7B0";
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(M, ry);
              ctx.lineTo(M + icerikW, ry);
              ctx.stroke();
            }

            let rx = M;
            aktifSutunlar.forEach((s, cIdx) => {
              const w = genislikler[cIdx];
              if (cIdx > 0) {
                ctx.strokeStyle = "#BDB7B0";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                ctx.lineTo(rx, ry + satirH);
                ctx.stroke();
              }

              const metin = s.deger(yolcu, globalIdx);
              ctx.fillStyle = "#141416";
              ctx.font = `${s.kalin ? "700" : "400"} ${fontBoyut}px ${
                s.mono ? "monospace" : FONT
              }`;
              if (s.ortala) {
                ctx.textAlign = "center";
                ctx.fillText(metin, rx + w / 2, ry + 31);
                ctx.textAlign = "left";
              } else {
                ctx.fillText(
                  metinSigdir(ctx, metin, w - 20),
                  rx + 12,
                  ry + 31
                );
              }
              rx += w;
            });
          });
        }

        ctx.restore();

        // Yuvarlatılmış dış çerçeve
        yuvarlakKutuYolu(ctx, M, tabloY, icerikW, tabloH, 15);
        ctx.strokeStyle = "#9E9891";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };

      if (kafileYolculari.length === 0) {
        const { ctx, y } = yeniSayfaAc(true);
        tabloBlokuCiz(ctx, y, []);
      } else {
        let indeks = 0;
        let ilkSayfa = true;
        while (indeks < kafileYolculari.length) {
          const { ctx, y } = yeniSayfaAc(ilkSayfa);
          const uygunYukseklik = H - 105 - y - headerH;
          const sigacakAdet = Math.max(1, Math.floor(uygunYukseklik / satirH));
          const dilim = kafileYolculari
            .slice(indeks, indeks + sigacakAdet)
            .map((yolcu, i) => ({ yolcu, globalIdx: indeks + i }));
          tabloBlokuCiz(ctx, y, dilim);
          indeks += dilim.length;
          ilkSayfa = false;
        }
      }
    }

    sayfalar.forEach((c, idx) => {
      altBilgiCiz(c.getContext("2d")!, idx + 1, sayfalar.length);
    });

    const pdfBlob = canvaslardanPdfBlobOlustur(sayfalar);
    const temizDosyaAdi = aktifDosyaAdi
      .trim()
      .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s-]/g, "")
      .replace(/\s+/g, " ");
    const dosyaAdi = `${temizDosyaAdi || "NS PANEL LİSTE"}.pdf`;
    await dosyaIndir(pdfBlob, dosyaAdi);
    setBildirim(`"${dosyaAdi}" PDF dosyası olarak kaydedildi.`);
    setTimeout(() => setBildirim(""), 4000);
  };

  // Masaüstü, tarayıcı ve mobil: PDF düğmesine basınca önce büyük önizleme (Yazdır / PDF Olarak Kaydet) açılır.
  const pdfYazdir = () => {
    setYazdirmaOnizlemeAcik(true);
  };

  const pdfCiktisiniGonder = async (yontem: "kaydet" | "yazdir") => {
    try {
      const ua =
        typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
      const electronOrtam = ua.includes("electron");
      const capacitorNative = Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
          ?.Capacitor?.isNativePlatform?.()
      );
      // Electron dışında "PDF Olarak Kaydet" doğrudan PDF dosyası indirir (ikinci yazdırma ekranı açılmaz).
      // Capacitor (APK) WebView window.print() desteklemediği için Yazdır da PDF üretip paylaşım menüsünü açar.
      if ((!electronOrtam && yontem === "kaydet") || capacitorNative) {
        await mobilPdfOlusturVeIndir();
        return;
      }

      const logoHtml =
        logoSvgRef.current?.innerHTML ||
        `<strong style="font-size:18px;letter-spacing:1px;">NURUSİYAH TURİZM</strong>`;
      const htmlIcerik = pdfHtmlOlustur(logoHtml);

      const styleMatch = htmlIcerik.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
      const bodyMatch = htmlIcerik.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const icerikStyle = styleMatch ? styleMatch[1] : "";
      const icerikBody = bodyMatch ? bodyMatch[1] : htmlIcerik;

      document.getElementById("ns-print-root")?.remove();
      document.getElementById("ns-print-style")?.remove();

      const printStyle = document.createElement("style");
      printStyle.id = "ns-print-style";
      printStyle.textContent = `
        #ns-print-root { display: none; }
        @media print {
          html, body {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #141416 !important;
            color-scheme: light !important;
          }
          body > *:not(#ns-print-root) { display: none !important; }
          #ns-print-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 0 3px !important;
            background: #ffffff !important;
            color: #141416 !important;
          }
          ${icerikStyle}
          #ns-print-root .brand-wrap,
          #ns-print-root .brand-wrap svg {
            color: #DFB468 !important;
          }
          #ns-print-root .doc-title {
            background: transparent !important;
            color: #141416 !important;
            border: none !important;
          }
          #ns-print-root .section-title {
            background: transparent !important;
            color: #141416 !important;
            border-bottom-color: #DFB468 !important;
          }
          #ns-print-root .room-top-no {
            color: #57534E !important;
          }
          #ns-print-root .room-card {
            background: #ffffff !important;
            border-color: #9E9891 !important;
          }
          #ns-print-root .guest-row {
            border-bottom-color: #C8C3BC !important;
          }
          #ns-print-root .room-head {
            background: #141416 !important;
            color: #DFB468 !important;
          }
          #ns-print-root .room-badge {
            background: transparent !important;
            color: #DFB468 !important;
          }
          #ns-print-root .guest-num {
            color: #A67C37 !important;
          }
          #ns-print-root .guest-name {
            color: #1C1917 !important;
          }
          #ns-print-root .guest-pass {
            color: #78716C !important;
          }
          #ns-print-root .table-wrap {
            border: none !important;
          }
          #ns-print-root table {
            background: #ffffff !important;
            color:  #141416 !important;
          }
          #ns-print-root thead,
          #ns-print-root thead th {
            background-color: #141416 !important;
            color: #DFB468 !important;
            border-right-color: #3A3A40 !important;
          }
          #ns-print-root tbody tr:nth-child(odd) td {
            background-color: #ffffff !important;
            color: #141416 !important;
          }
          #ns-print-root tbody tr:nth-child(even) td {
            background-color: #FAFAF9 !important;
            color: #141416 !important;
          }
          #ns-print-root td {
            border-color: #BDB7B0 !important;
          }
          #ns-print-root tbody tr:last-child td:first-child {
            border-bottom-left-radius: 10px !important;
          }
          #ns-print-root tbody tr:last-child td:last-child {
            border-bottom-right-radius: 10px !important;
          }
        }
      `;

      const printRoot = document.createElement("div");
      printRoot.id = "ns-print-root";
      // Masaüstü uygulaması PDF dosya adını ilk ".doc-title" yazısından alır: görünmez bir başlıkla
      // kullanıcının yazdığı dosya adını ona veriyoruz (sayfada/çıktıda görünmez)
      const gizliAd = (aktifDosyaAdi.trim() || "NS PANEL LİSTE")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      printRoot.innerHTML = `<div class="doc-title" style="display:none !important">${gizliAd}</div>${icerikBody}`;

      const oncekiTitle = document.title;
      sekmeBasligiYaz(aktifDosyaAdi.trim() || "NS_Panel_Liste");

      document.head.appendChild(printStyle);
      document.body.appendChild(printRoot);

      const temizle = () => {
        document.title = oncekiTitle;
        document.getElementById("ns-print-root")?.remove();
        document.getElementById("ns-print-style")?.remove();
        window.removeEventListener("afterprint", temizle);
      };

      if (electronOrtam && yontem === "kaydet") {
        setTimeout(() => {
          console.log("__NS_PRINT_PDF__");
          setTimeout(temizle, 4000);
        }, 150);
      } else {
        window.addEventListener("afterprint", temizle);
        setTimeout(() => {
          window.print();
          setTimeout(temizle, 2000);
        }, 250);
      }
    } catch {
      setBildirim("PDF oluşturulamadı.");
      setTimeout(() => setBildirim(""), 3000);
    }
  };

  const excelIndir = async () => {
    const { basliklar, satirlar, tabloVerisi, siraSutunIndeksi } =
      standartExcelVerisi;

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Yolcu Listesi");

    tabloVerisi.forEach((satir) => {
      const row = ws.addRow(satir);
      const tekHucreli = satir.length === 1 && basliklar.length > 1;
      if (!tekHucreli && siraSutunIndeksi !== -1) {
        const siraHucre = row.getCell(siraSutunIndeksi + 1);
        siraHucre.alignment = { horizontal: "center", vertical: "middle" };
      }
    });

    basliklar.forEach((baslik, colIdx) => {
      let maxUzunluk = baslik.length;
      for (const satir of satirlar) {
        const hucreDegeri = String(satir[colIdx] ?? "");
        if (hucreDegeri.length > maxUzunluk) {
          maxUzunluk = hucreDegeri.length;
        }
      }
      ws.getColumn(colIdx + 1).width = Math.max(
        colIdx === siraSutunIndeksi ? 9 : 12,
        maxUzunluk + 4
      );
    });

    const temizDosyaAdi = aktifDosyaAdi
      .trim()
      .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s-]/g, "")
      .replace(/\s+/g, " ");

    const dosyaAdi = `${temizDosyaAdi || "NS PANEL LİSTE"}.xlsx`;
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    await dosyaIndir(blob, dosyaAdi);

    setBildirim(`"${dosyaAdi}" Excel dosyası olarak indirildi.`);
    setTimeout(() => setBildirim(""), 4000);
  };

  const sutunSecenekleri: { key: keyof typeof sutunlar; label: string }[] = [
    { key: "siraNo", label: "Sıra (#)" },
    { key: "adSoyad", label: "Ad Soyad" },
    { key: "tcNo", label: "T.C. No" },
    { key: "pasaportNo", label: "Pasaport No" },
    { key: "dogumTarihi", label: "Doğum Tarihi" },
    { key: "cinsiyet", label: "Cinsiyet" },
    { key: "pasaportVerilisTarihi", label: "Pas. Veriliş" },
    { key: "pasaportGecerlilikTarihi", label: "Pas. Bitiş" },
    { key: "telefon", label: "Telefon" },
    { key: "odaTipi", label: "Oda Tipi" },
    { key: "pnrKodu", label: "PNR Kodu" },
    { key: "imzaKutusu", label: "İmza Kutusu" },
  ];

  // Önizleme, PDF'e basılan HTML'in kendisidir (aynı tasarım, aynı sütunlar, aynı sıralama)
  const onizlemeHtml =
    anaSekme === "pdf" && !yakaKartiModu
      ? pdfHtmlOlustur(
          logoHtml ||
            `<strong style="font-size:18px;letter-spacing:1px;">NURUSİYAH TURİZM</strong>`
        )
      : "";
  const belgeOnizlemesi = (
    <BuyutulebilirAlan buyuk={<HtmlBelgeOnizleme html={onizlemeHtml} />}>
      <HtmlBelgeOnizleme html={onizlemeHtml} />
    </BuyutulebilirAlan>
  );

  const siralamaSecenekleri = [
    { value: "", label: "Sıralama: Kayıt sırası" },
    { value: "adSoyad-asc", label: "Ad (A → Z)" },
    { value: "adSoyad-desc", label: "Ad (Z → A)" },
    { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
    { value: "soyad-desc", label: "Soyad / Aile (Z → A)" },
    ...(
      [
        { goster: tumTurlarMi, id: "tur", etiket: "Kafile / Tur" },
        { goster: sutunlar.tcNo, id: "tcNo", etiket: "T.C. No" },
        { goster: sutunlar.pasaportNo, id: "pasaportNo", etiket: "Pasaport No" },
        { goster: sutunlar.telefon, id: "telefon", etiket: "Telefon" },
        { goster: sutunlar.odaTipi, id: "odaTipi", etiket: "Oda Tipi" },
        { goster: sutunlar.pnrKodu, id: "pnrKodu", etiket: "PNR / Bilet" },
      ] as const
    )
      .filter((s) => s.goster)
      .flatMap((s) => [
        { value: `${s.id}-asc`, label: `${s.etiket} (artan)` },
        { value: `${s.id}-desc`, label: `${s.etiket} (azalan)` },
      ]),
  ];

  return (
    <div className="space-y-4">
      <div ref={logoSvgRef} className="hidden" aria-hidden="true">
        <Logo className="h-11 w-auto" />
      </div>

      <BildirimKutusu mesaj={bildirim} onKapat={() => setBildirim("")} />

      {/* 1. SEVİYE: ANA BÖLÜMLER (1. SEÇENEK SİYAH, 2. SEÇENEK TEMA GRADYANI) */}
      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            setAnaSekme("pdf");
            setSeciliSablon(null);
            setBelgeBasligi(
              ciktiModu === "oda-dagilimi"
                ? "OTEL ODA YERLEŞİM LİSTESİ"
                : "KAFİLE YOLCU İSİM LİSTESİ"
            );
          }}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            anaSekme === "pdf"
              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>PDF</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAnaSekme("excel");
            if (belgeBasligi === "OTEL ODA YERLEŞİM LİSTESİ") {
              setBelgeBasligi("KAFİLE YOLCU İSİM LİSTESİ");
            }
          }}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            anaSekme === "excel"
              ? "ns-grad-btn shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 shrink-0" />
          <span>Excel</span>
        </button>
      </div>

      {/* 2. SEVİYE: PDF ALT SEKMELERİ VEYA EXCEL LİSTE & ŞABLON SEÇİM ŞERİDİ */}
      {anaSekme === "pdf" ? (
        <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCiktiModu("yolcu-listesi");
              setBelgeBasligi("KAFİLE YOLCU İSİM LİSTESİ");
            }}
            className={`touch-manipulation flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11.5px] sm:text-xs md:text-sm font-bold whitespace-nowrap transition ${
              ciktiModu === "yolcu-listesi"
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Yolcu Listesi</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCiktiModu("oda-dagilimi");
              if (seciliTurId === "tumu") {
                setSeciliTurId(enYakinAktifTurId);
              }
              setBelgeBasligi("OTEL ODA YERLEŞİM LİSTESİ");
            }}
            className={`touch-manipulation flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11.5px] sm:text-xs md:text-sm font-bold whitespace-nowrap transition ${
              ciktiModu === "oda-dagilimi"
                ? "ns-grad-btn shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <BedDouble className="w-4 h-4 shrink-0" />
            <span>Oda Dağılımı</span>
          </button>

          <button
            type="button"
            onClick={() => setCiktiModu("yaka-karti")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-1.5 sm:px-4 rounded-xl text-[11.5px] sm:text-xs md:text-sm font-bold whitespace-nowrap transition ${
              ciktiModu === "yaka-karti"
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <IdCard className="w-4 h-4 shrink-0" />
            <span>Yaka Kartı</span>
          </button>
        </div>
      ) : (
        <>
          {/* Excel seçenekleri: PDF şeridiyle aynı düzen; her yeni şablon yanına eşit sütun olarak eklenir.
              Seçili renk sırayla siyah / tema rengi / siyah ... (PDF'teki Yolcu Listesi / Oda Dağılımı / Yaka Kartı gibi) */}
          <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs flex items-stretch gap-1.5">
          <div
            className="flex-1 min-w-0 grid grid-cols-2 sm:[grid-template-columns:repeat(var(--excel-sutun),minmax(0,1fr))] gap-1.5"
            style={{ "--excel-sutun": kayitliSablonlar.length + 1 } as React.CSSProperties}
          >
            {[null, ...kayitliSablonlar].map((tpl, idx) => {
              const aktif = tpl ? seciliSablon?.id === tpl.id : !seciliSablon;
              const aktifRenk =
                idx % 2 === 0
                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                  : "ns-grad-btn shadow-xs";
              return (
                <button
                  key={tpl ? tpl.id : "umreci-listesi"}
                  type="button"
                  onClick={() => {
                    setSeciliSablon(tpl);
                    if (tpl) setBelgeBasligi(tpl.ad);
                  }}
                  title={tpl ? tpl.ad : "Umreci Listesi"}
                  className={`touch-manipulation min-w-0 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs md:text-sm font-bold transition ${
                    idx === kayitliSablonlar.length && idx % 2 === 0 ? "col-span-2 sm:col-span-1" : ""
                  } ${aktif ? aktifRenk : "text-stone-600 hover:bg-stone-100"}`}
                >
                  {tpl ? (
                    <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  ) : (
                    <Users className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{tpl ? tpl.ad : "Umreci Listesi"}</span>
                </button>
              );
            })}
          </div>
          {/* Şablon yönetimi bir seçenek değil: ayraçla ayrılmış, şeridin sağında ayrı bir düğme */}
          <span className="w-px bg-stone-200 my-1.5 shrink-0" aria-hidden />
          <button
            type="button"
            onClick={() => setSablonYonetimAcik(true)}
            title="Excel şablonlarını ekle, düzenle veya sil"
            className="touch-manipulation shrink-0 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition"
          >
            <Settings2 className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
            <span className="hidden sm:inline">Şablonları Yönet</span>
          </button>
          </div>

        <ExcelSablonAraci
          yolcular={kafileYolculari}
          turlar={turlar}
          aktifTurAdi={aktifTurBasligi}
          seciliSablon={seciliSablon}
          onSablonSec={(tpl) => {
            setSeciliSablon(tpl);
            if (tpl) setBelgeBasligi(tpl.ad);
          }}
          onTetikHazir={(fn) => {
            sablonTetikRef.current = fn;
          }}
          onSablonlarYuklendi={sablonlarDegisti}
          acikDisaridan={sablonYonetimAcik}
          onKapat={() => setSablonYonetimAcik(false)}
          butonGizle={true}
        />
        </>
      )}

      {yakaKartiModu && (
        <YakaKartiAraci
          yolcular={kafileYolculari}
          turSecici={
            <TurSecici
              turlar={turlar}
              umreciler={umreciler}
              seciliDeger={seciliTurId}
              onDegistir={(val) => setSeciliTurId(val)}
              tumunuGoster={true}
              tumuEtiketi={`Tüm Turlar (${aktifUmreciler.length} Kişi)`}
              compact={true}
            />
          }
          turBasligi={aktifTurBasligi}
          dosyaAdi={aktifDosyaAdi}
          onDosyaAdiDegistir={setOzelDosyaAdi}
          onBildirim={(mesaj) => {
            setBildirim(mesaj);
            setTimeout(() => setBildirim(""), 4000);
          }}
        />
      )}

      {/* KONTROL KUTUSU */}
      {!yakaKartiModu && (
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="w-full sm:w-80 min-w-0">
            <TurSecici
              turlar={turlar}
              umreciler={umreciler}
              seciliDeger={seciliTurId}
              onDegistir={(val) => setSeciliTurId(val)}
              tumunuGoster={!(anaSekme === "pdf" && ciktiModu === "oda-dagilimi")}
              tumuEtiketi={`Tüm Turlar (${aktifUmreciler.length} Kişi)`}
              compact={true}
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="ns-kutu col-span-2 sm:order-2 flex items-center border rounded-xl px-2.5 h-9 min-w-0 sm:w-56 transition">
              <input
                type="text"
                value={aktifDosyaAdi}
                onChange={(e) => setOzelDosyaAdi(e.target.value)}
                title="Çıktı dosya adını düzenleyin"
                placeholder="Dosya adı..."
                className="w-full min-w-0 bg-transparent text-xs font-semibold text-stone-800 focus:outline-none"
              />
              <span className="text-[11px] font-mono text-stone-400 shrink-0 ml-1">
                {anaSekme === "excel" ? ".xlsx" : ".pdf"}
              </span>
            </div>

            {!(anaSekme === "excel" && seciliSablon) ? (
              <button
                type="button"
                onClick={() => setAyarlarAcik((p) => !p)}
                className="sm:order-1 h-9 w-full sm:w-28 touch-manipulation inline-flex items-center justify-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 rounded-xl text-xs font-semibold border border-transparent transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                <span className="truncate">Sütunlar</span>
                {ayarlarAcik ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={seciliSablonIngilizceDegistir}
                title="Türkçe harfleri İngilizceye çevir (Ş→S, İ→I)"
                className={`sm:order-1 h-9 w-full sm:w-28 touch-manipulation inline-flex items-center justify-center gap-1 px-3 rounded-xl text-xs font-bold border transition ${
                  seciliSablon.ingilizceKarakter !== false
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                    : "bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200"
                }`}
              >
                <span className="truncate">
                  {seciliSablon.ingilizceKarakter !== false
                    ? "EN Karakter"
                    : "TR Karakter"}
                </span>
              </button>
            )}

            {anaSekme === "excel" ? (
              seciliSablon ? (
                <button
                  type="button"
                  onClick={() => sablonTetikRef.current?.(aktifDosyaAdi)}
                  className="col-span-2 sm:col-span-1 sm:order-3 h-9 w-full sm:w-36 touch-manipulation inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 rounded-xl text-xs shadow-xs transition"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Excel Al ({kafileYolculari.length})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={excelIndir}
                  className="col-span-2 sm:col-span-1 sm:order-3 h-9 w-full sm:w-36 touch-manipulation inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 rounded-xl text-xs shadow-xs transition"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Excel Al ({kafileYolculari.length})
                  </span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={pdfYazdir}
                className="sm:order-3 h-9 w-full sm:w-36 ns-grad-btn touch-manipulation inline-flex items-center justify-center gap-1.5 font-bold px-3.5 rounded-xl text-xs shadow-xs transition hover:opacity-90"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {ciktiModu === "oda-dagilimi"
                    ? `Oda PDF (${seciliTurOdalari.length})`
                    : `Liste PDF (${kafileYolculari.length})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {ayarlarAcik && !(anaSekme === "excel" && seciliSablon) && (
          <div className="pt-3.5 border-t border-stone-100 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Belge Başlığı
                </label>
                <input
                  type="text"
                  autoCapitalize="characters"
                  value={belgeBasligi}
                  onChange={(e) => setBelgeBasligi(buyukYaz(e))}
                  className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Alt Bilgi Notu (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Kafile Görevlisi: Ahmet Hoca - 0532..."
                  value={altNot}
                  onChange={(e) => setAltNot(e.target.value)}
                  className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>
            </div>

            {!(anaSekme === "pdf" && ciktiModu === "oda-dagilimi") && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-stone-500">
                    Görünecek Sütunlar:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-stone-400">
                      Hazır Düzen:
                    </span>
                    <button
                      type="button"
                      onClick={() => hazirSablonUygula("hoca")}
                      className="touch-manipulation inline-flex items-center gap-1.5 text-[11px] bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 hover:border-[#141416] px-3 py-1.5 rounded-xl font-bold shadow-2xs transition"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                      <span>Hoca Yoklama</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => hazirSablonUygula("otobus")}
                      className="touch-manipulation inline-flex items-center gap-1.5 text-[11px] bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 hover:border-[#141416] px-3 py-1.5 rounded-xl font-bold shadow-2xs transition"
                    >
                      <Users className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                      <span>Otobüs Listesi</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {sutunSecenekleri.map((item) => {
                    const aktif = sutunlar[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => sutunDegistir(item.key)}
                        className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold text-left transition ${
                          aktif
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                            : "bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        {aktif ? (
                          <CheckSquare className="w-3.5 h-3.5 shrink-0 text-[var(--ns-accent,#DFB468)]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* CANLI BELGE ÖNİZLEMESİ */}
      {yakaKartiModu ? null : anaSekme === "excel" && seciliSablon ? (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Excel Çalışma Sayfası Önizlemesi — {seciliSablon.ad}
            </span>
            <span className="text-xs text-stone-400">
              {kafileYolculari.length} Yolcu • Tutup Sağa/Sola Sürükleyebilirsiniz
            </span>
          </div>

          <div
            onMouseDown={excelMouseDown}
            onMouseMove={excelMouseMove}
            onMouseUp={excelMouseUp}
            onMouseLeave={excelMouseUp}
            style={{ touchAction: "pan-x pan-y" }}
            className="overflow-x-auto overflow-y-auto max-h-[440px] border border-[#BFBFBF] rounded-lg bg-[#E6E6E6] active:cursor-grabbing select-none"
          >
            <table
              style={{ fontFamily: '"Times New Roman", Times, serif' }}
              className="w-max min-w-full border-collapse bg-white text-[13px] text-black"
            >
              <thead>
                <tr className="bg-[#F3F3F3] text-[#595959] font-sans text-[11px]">
                  <th className="border border-[#D4D4D4] w-9 min-w-[36px] py-1 text-center font-normal" />
                  {seciliSablon.sutunlar.map((s) => (
                    <th
                      key={s.harf}
                      className="border border-[#D4D4D4] px-3 py-1 text-center font-normal whitespace-nowrap"
                    >
                      {s.harf}
                    </th>
                  ))}
                  <th aria-hidden="true" className="w-full border border-[#D4D4D4] py-1" />
                </tr>
              </thead>
              <tbody>
                <tr style={{ height: "29px" }}>
                  <td className="border border-[#D4D4D4] bg-[#F3F3F3] text-[#595959] font-sans text-[11px] text-center">
                    {Math.max(1, seciliSablon.baslangicSatiri - 1)}
                  </td>
                  {seciliSablon.sutunlar.map((s) => (
                    <td
                      key={s.harf}
                      style={{ minWidth: "110px", backgroundColor: "#CCFFFF" }}
                      className="border border-black px-3 py-1 text-center font-bold text-black whitespace-nowrap"
                    >
                      {s.baslik}
                    </td>
                  ))}
                  <td aria-hidden="true" className="w-full border border-[#E3E3E3] bg-white" />
                </tr>

                {kafileYolculari.length === 0 ? (
                  <tr>
                    <td className="border border-[#D4D4D4] bg-[#F3F3F3] text-[#595959] font-sans text-[11px] text-center">
                      {seciliSablon.baslangicSatiri}
                    </td>
                    <td
                      colSpan={seciliSablon.sutunlar.length + 1}
                      className="border border-[#D4D4D4] p-6 text-center text-stone-500 font-sans text-xs"
                    >
                      Seçili turda kayıtlı yolcu bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  kafileYolculari.map((u, idx) => {
                    const parcalar = u.adSoyad.trim().split(/\s+/);
                    const soyad =
                      parcalar.length > 1 ? parcalar[parcalar.length - 1] : "";
                    const ad =
                      parcalar.length > 1
                        ? parcalar.slice(0, -1).join(" ")
                        : u.adSoyad;
                    const turObj = turlar.find((t) => t.id === u.turId);
                    const turAdi = turObj?.ad || aktifTurBasligi;
                    let donusStr = "";
                    if (turObj?.baslangicTarihi) {
                      const d = new Date(turObj.baslangicTarihi);
                      if (!isNaN(d.getTime())) {
                        d.setDate(
                          d.getDate() +
                            (turObj.mekkeGece || 0) +
                            (turObj.medineGece || 0)
                        );
                        donusStr = isoToDdMmYyyy(d.toISOString().slice(0, 10));
                      }
                    }

                    const satirBg =
                      u.yolcuTipi === "Bebek"
                        ? seciliSablon.bebekRenk || "#339966"
                        : u.yolcuTipi === "Çocuk"
                        ? seciliSablon.cocukRenk || "#FFFF00"
                        : "#99CCFF";

                    const metinFormatla = (v: string) =>
                      seciliSablon.ingilizceKarakter !== false
                        ? ingilizceKaraktereCevir(v)
                        : v;

                    const degerGetir = (
                      alan: ExcelSablonu["sutunlar"][number]["alan"]
                    ) => {
                      if (alan === "siraNo") return String(idx + 1);
                      if (alan === "adSoyad") return metinFormatla(u.adSoyad);
                      if (alan === "ad") return metinFormatla(ad);
                      if (alan === "soyad") return metinFormatla(soyad);
                      if (alan === "pasaportNo")
                        return metinFormatla(u.pasaportNo || "");
                      if (alan === "tcNo") return metinFormatla(u.tcNo || "");
                      if (alan === "telefon")
                        return metinFormatla(u.telefon || "");
                      if (alan === "odaTipi") return metinFormatla(u.odaTipi);
                      if (alan === "pnrKodu")
                        return metinFormatla(u.pnrKodu || "");
                      if (alan === "turAdi") return metinFormatla(turAdi);
                      if (alan === "yolcuTipi") {
                        return u.yolcuTipi === "Bebek"
                          ? "Infant"
                          : u.yolcuTipi === "Çocuk"
                          ? "Child"
                          : "Adult";
                      }
                      if (alan === "title")
                        return u.cinsiyet === "Kadın" ? "Mrs" : "Mr";
                      if (alan === "cinsiyet") {
                        return u.cinsiyet === "Kadın"
                          ? "Female"
                          : u.cinsiyet === "Erkek"
                          ? "Male"
                          : "";
                      }
                      if (alan === "dogumTarihi")
                        return isoToDdMmYyyy(u.dogumTarihi);
                      if (alan === "uyruk")
                        return metinFormatla(u.uyruk || "TR");
                      if (alan === "belgeTipi") return "Passport no";
                      if (alan === "pasaportVerilisTarihi")
                        return isoToDdMmYyyy(u.pasaportVerilisTarihi);
                      if (alan === "pasaportGecerlilikTarihi")
                        return isoToDdMmYyyy(u.pasaportGecerlilikTarihi);
                      if (alan === "donusTarihi") return donusStr;
                      if (alan === "firmaAdi")
                        return metinFormatla("NURUSİYAH TURİZM");
                      return "";
                    };

                    return (
                      <tr key={u.id} style={{ height: "25px" }}>
                        <td className="border border-[#D4D4D4] bg-[#F3F3F3] text-[#595959] font-sans text-[11px] text-center">
                          {seciliSablon.baslangicSatiri + idx}
                        </td>
                        {seciliSablon.sutunlar.map((s) => (
                          <td
                            key={s.harf}
                            style={{
                              minWidth: "110px",
                              backgroundColor: satirBg,
                            }}
                            className="border border-black px-3 py-0.5 text-center text-black whitespace-nowrap"
                          >
                            {s.alan ? degerGetir(s.alan) : ""}
                          </td>
                        ))}
                        <td aria-hidden="true" className="w-full border border-[#E3E3E3] bg-white" />
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : anaSekme === "excel" ? (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Excel Çalışma Sayfası Önizlemesi ({aktifTurBasligi})
            </span>
            <span className="text-xs text-stone-400">
              {kafileYolculari.length} Yolcu • Tutup Sağa/Sola Sürükleyebilirsiniz
            </span>
          </div>

          <div
            onMouseDown={excelMouseDown}
            onMouseMove={excelMouseMove}
            onMouseUp={excelMouseUp}
            onMouseLeave={excelMouseUp}
            style={{ touchAction: "pan-x pan-y" }}
            className="overflow-x-auto overflow-y-auto max-h-[440px] border border-[#BFBFBF] rounded-lg bg-[#E6E6E6] active:cursor-grabbing select-none"
          >
            <table
              style={{ fontFamily: 'Calibri, "Segoe UI", Arial, sans-serif' }}
              className="w-max min-w-full border-collapse bg-white text-[13px] text-black"
            >
              <thead>
                <tr className="bg-[#F3F3F3] text-[#595959] text-[11px]">
                  <th className="border border-[#D4D4D4] w-9 min-w-[36px] py-1 text-center font-normal" />
                  {standartExcelVerisi.basliklar.map((_, colIdx) => (
                    <th
                      key={colIdx}
                      className="border border-[#D4D4D4] px-3 py-1 text-center font-normal whitespace-nowrap"
                    >
                      {excelSutunHarfi(colIdx)}
                    </th>
                  ))}
                  {/* Sağdaki boş alanı Excel'deki gibi boş sütun doldursun */}
                  <th className="w-full border border-[#D4D4D4] px-3 py-1 text-left font-normal whitespace-nowrap">
                    {excelSutunHarfi(standartExcelVerisi.basliklar.length)}
                  </th>
                </tr>
              </thead>
              <tbody>
                {standartExcelVerisi.tabloVerisi.map((satir, rowIdx) => {
                  const tekHucreliSatir =
                    satir.length === 1 &&
                    standartExcelVerisi.basliklar.length > 1;
                  return (
                    <tr key={rowIdx} style={{ height: "22px" }} className="bg-white">
                      <td className="border border-[#D4D4D4] bg-[#F3F3F3] text-[#595959] text-[11px] text-center">
                        {rowIdx + 1}
                      </td>
                      {tekHucreliSatir ? (
                        <td
                          colSpan={standartExcelVerisi.basliklar.length}
                          className="border border-[#D9D9D9] px-2 py-0.5 text-left font-normal text-black whitespace-nowrap"
                        >
                          {String(satir[0] ?? "")}
                        </td>
                      ) : (
                        standartExcelVerisi.basliklar.map((_, colIdx) => {
                          const hucre = satir[colIdx];
                          const siraSutunuMu =
                            colIdx === standartExcelVerisi.siraSutunIndeksi;
                          const sayiMi = typeof hucre === "number";
                          return (
                            <td
                              key={colIdx}
                              style={{ minWidth: siraSutunuMu ? "72px" : "120px" }}
                              className={`border border-[#D9D9D9] px-2 py-0.5 font-normal text-black whitespace-nowrap ${
                                siraSutunuMu
                                  ? "text-center"
                                  : sayiMi
                                  ? "text-right"
                                  : "text-left"
                              }`}
                            >
                              {hucre !== undefined && hucre !== null
                                ? String(hucre)
                                : ""}
                            </td>
                          );
                        })
                      )}
                      <td aria-hidden="true" className="w-full border border-[#E3E3E3] bg-white" />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : anaSekme === "pdf" && ciktiModu === "oda-dagilimi" ? (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div className="space-y-0.5 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <BedDouble className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                <span className="truncate">
                  {belgeBasligi || "Oda Dağılımı"} ({aktifTurBasligi})
                </span>
              </span>
              {altNot && <p className="text-xs text-stone-500">Not: {altNot}</p>}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 sm:h-4">
              <span className="text-xs text-stone-400 whitespace-nowrap">
                {seciliTurOdalari.length} Oda • {kafileYolculari.length} Yolcu
              </span>

              <div className="inline-flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200/80 h-8">
                <button
                  type="button"
                  onClick={() => {
                    setOdaSehirPdf("mekke");
                    setBelgeBasligi("MEKKE OTEL ODA YERLEŞİM LİSTESİ");
                  }}
                  className={`touch-manipulation h-full px-3 rounded-lg text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                    odaSehirPdf === "mekke"
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Mekke
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOdaSehirPdf("medine");
                    setBelgeBasligi("MEDİNE OTEL ODA YERLEŞİM LİSTESİ");
                  }}
                  className={`touch-manipulation h-full px-3 rounded-lg text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                    odaSehirPdf === "medine"
                      ? "ns-grad-btn shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Medine
                </button>
              </div>
            </div>
          </div>

          {belgeOnizlemesi}
        </div>
      ) : (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div className="space-y-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />{" "}
                {belgeBasligi || "Belge Önizlemesi"} ({aktifTurBasligi})
              </span>
              {altNot && <p className="text-xs text-stone-500">Not: {altNot}</p>}
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 sm:h-4">
              <span className="text-xs text-stone-400 whitespace-nowrap">
                {kafileYolculari.length} Yolcu
              </span>
              <div className="w-48 sm:w-52 min-w-0">
                <OzelSecici
                  secenekler={siralamaSecenekleri}
                  seciliDeger={siralama.alan ? `${siralama.alan}-${siralama.yon}` : ""}
                  onDegistir={(v) => {
                    if (!v) return setSiralama({ alan: null, yon: "asc" });
                    const [alan, yon] = v.split("-") as [NonNullable<typeof siralama.alan>, "asc" | "desc"];
                    setSiralama({ alan, yon });
                  }}
                  compact={true}
                />
              </div>
            </div>
          </div>

          {belgeOnizlemesi}
        </div>
      )}

      {/* Masaüstü: PDF düğmesine basınca açılan yazdırma önizlemesi */}
      <OnizlemeModali
        acik={yazdirmaOnizlemeAcik}
        onKapat={() => setYazdirmaOnizlemeAcik(false)}
        eylemler={
          <>
            <button
              type="button"
              onClick={() => {
                setYazdirmaOnizlemeAcik(false);
                pdfCiktisiniGonder("yazdir");
              }}
              className="touch-manipulation h-9 sm:h-10 px-2.5 sm:px-4 shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-white text-stone-800 text-[11px] sm:text-xs font-bold shadow-lg hover:bg-stone-100"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Yazdır
            </button>
            <button
              type="button"
              onClick={() => {
                setYazdirmaOnizlemeAcik(false);
                pdfCiktisiniGonder("kaydet");
              }}
              title={`${aktifDosyaAdi || "NS PANEL LİSTE"}.pdf`}
              className="touch-manipulation h-9 sm:h-10 px-3 sm:px-4 shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-full ns-grad-btn text-[11px] sm:text-xs font-bold shadow-lg"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">PDF Kaydet</span>
              <span className="hidden sm:inline">PDF Olarak Kaydet</span>
            </button>
          </>
        }
      >
        <HtmlBelgeOnizleme html={onizlemeHtml} />
      </OnizlemeModali>
    </div>
  );
}