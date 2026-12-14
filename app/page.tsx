"use client";


import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  Plane,
  Users,
  Wallet,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  Printer,
  Download,
  Settings,
  BookOpen,
  Database,
  CheckCircle2,
  Upload,
  ShieldCheck,
  Smartphone,
  Monitor,
  Type,
  Moon,
  Sun,
  MessageCircle,
  Sparkles,
  FileWarning,
  Navigation,
  Maximize2,
  Search,
  Lock,
  Palette,
  X,
  Zap,
  ScanLine,
  UserPlus,
  Plus,
  PlusCircle,
  ChevronLeft,
  ChevronRight,
  StickyNote,
  ArrowLeftRight,
  Building2,
  PanelLeft,
  Check,
  Trash2,
  History,
  Calculator,
  FlaskConical,
} from "lucide-react";
import TurHesaplayici, {
  TurPaketi,
  Umreci,
  turGecmisMi,
} from "./components/TurHesaplayici";
import TurDetay, { OdaKarti } from "./components/TurDetay";
import UmreciTakip from "./components/UmreciTakip";
import { pasaportTaramaAktifVeyaTaslakVarMi } from "./components/PasaportTarayici";
import KasaYonetimi, { Islem } from "./components/KasaYonetimi";
import ListeYazdirmaAraci from "./components/ListeYazdirmaAraci";
import OzelSecici from "./components/OzelSecici";
import Logo from "./components/Logo";
import GuncellemeModali, { GuncellemeBilgisi } from "./components/GuncellemeModali";
import { dosyaIndir } from "./lib/dosyaIndir";

const yerelOdalariOku = () => {
  const odalama: Record<string, OdaKarti[]> = {};
  const kilitler: Record<string, Record<number, boolean>> = {};
  if (typeof window === "undefined") return { odalama, kilitler };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith("nurusiyah_odalar_v2_")) {
        const turIdKey = key.replace("nurusiyah_odalar_v2_", "");
        const parsed = JSON.parse(localStorage.getItem(key) || "[]");
        if (Array.isArray(parsed)) odalama[turIdKey] = parsed;
      } else if (key.startsWith("nurusiyah_kilitli_odalar_v2_")) {
        const turIdKey = key.replace("nurusiyah_kilitli_odalar_v2_", "");
        const parsed = JSON.parse(localStorage.getItem(key) || "{}");
        if (parsed && typeof parsed === "object") kilitler[turIdKey] = parsed;
      }
    }
  } catch {}
  return { odalama, kilitler };
};

const yerelOdalariYaz = (
  odalama: Record<string, OdaKarti[]>,
  kilitler: Record<string, Record<number, boolean>>
) => {
  if (typeof window === "undefined") return;
  try {
    const mevcutAnahtarlar: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith("nurusiyah_odalar_v2_") ||
          key.startsWith("nurusiyah_kilitli_odalar_v2_"))
      ) {
        mevcutAnahtarlar.push(key);
      }
    }
    mevcutAnahtarlar.forEach((k) => localStorage.removeItem(k));

    Object.entries(odalama).forEach(([turIdKey, liste]) => {
      localStorage.setItem(
        `nurusiyah_odalar_v2_${turIdKey}`,
        JSON.stringify(Array.isArray(liste) ? liste : [])
      );
    });
    Object.entries(kilitler).forEach(([turIdKey, kObj]) => {
      localStorage.setItem(
        `nurusiyah_kilitli_odalar_v2_${turIdKey}`,
        JSON.stringify(kObj && typeof kObj === "object" ? kObj : {})
      );
    });
  } catch {}
};

const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

const MEVCUT_SURUM = "1.5.9";
const SURUM_KONTROL_URL =
  "https://raw.githubusercontent.com/eymenkuru/umre-yonetim/main/public/version.json";

const yeniSurumVarMi = (mevcut: string, gelen: string): boolean => {
  const a = String(mevcut || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const b = String(gelen || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (vb > va) return true;
    if (vb < va) return false;
  }
  return false;
};

const VARSAYILAN_TURLAR: TurPaketi[] = [
  {
    id: 1,
    ad: "KASIM 14 GÜNLÜK EKONOMİK TUR",
    baslangicTarihi: "2026-11-20",
    mekkeOtel: "",
    medineOtel: "",
    mekkeGece: 12,
    medineGece: 2,
    kontenjan: 45,
    ucakBiletiUsd: 600,
    mekkeOdaGecelikSar: 100,
    medineOdaGecelikSar: 400,
    fiyat2Li: 1450,
    fiyat3Lu: 1350,
    fiyat4Lu: 1300,
  },
  {
    id: 2,
    ad: "ARALIK 14 GÜNLÜK ÖZEL KAFİLE",
    baslangicTarihi: "2026-12-12",
    mekkeOtel: "",
    medineOtel: "",
    mekkeGece: 12,
    medineGece: 2,
    kontenjan: 45,
    ucakBiletiUsd: 600,
    mekkeOdaGecelikSar: 100,
    medineOdaGecelikSar: 400,
    fiyat2Li: 1450,
    fiyat3Lu: 1350,
    fiyat4Lu: 1300,
  },
];

const KLASIK_SEKME_SIRASI = [
  "genel-bakis",
  "turlar",
  "umreciler",
  "yazdir",
  "kasa",
  "ayarlar",
] as const;

const YENI_SEKME_SIRASI = [
  "genel-bakis",
  "turlar",
  "umreciler",
  "yeni",
  "yazdir",
  "kasa",
  "ayarlar",
] as const;

type AltBarStili =
  | "yuzen-kapsul"
  | "minimal-ada"
  | "klasik-serit"
  | "cam-kapsul"
  | "altin-serit";
type VurguRengi =
  | "gold"
  | "emerald"
  | "sapphire"
  | "crimson"
  | "monochrome"
  | "amethyst"
  | "turquoise";
type YaziBoyutuSecenegi = "kucuk" | "orta" | "buyuk" | "rahat";
type GenelBakisStili =
  | "vitrin"
  | "minimal"
  | "aksiyon"
  | "finans"
  | "kompakt-kart"
  | "takvim-odakli";
type YanPanelModu = "kapali" | "menu" | "notlar" | "doviz" | "rehber" | "hesap";

interface OperasyonNotu {
  id: number;
  metin: string;
  tamamlandi: boolean;
}

interface OtomatikYedekNoktasi {
  id: string;
  tarihEtiketi: string;
  zamanDamgasi: number;
  turSayisi: number;
  umreciSayisi: number;
  veri: {
    turlar: TurPaketi[];
    silinenTurlar: TurPaketi[];
    umreciler: Umreci[];
    kasa: unknown[];
  };
}

interface NavigasyonDurumu {
  sekme: string;
  turDetayId: number | null;
  turAlt: "aktif" | "gecmis" | "yeni" | "arsiv";
  kasaAlt: "rapor" | "hareketler" | "islem-ekle";
  umreciMod: "liste" | "kayit-al";
  yeniAlt: "tur" | "yolcu";
  ayarlarAlt: "menu" | "gorunum" | "operasyon" | "veri-bulut" | "kilavuz";
  eksikFiltre: boolean;
}

const PANEL_GENISLIK = 272;

const trNormal = (metin: string): string =>
  (metin || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim();

interface EvrenselAramaOgesi {
  id: string;
  grup: "Özellikler & Sayfalar" | "Turlar & Kafileler" | "Umreciler" | "Kasa Hareketleri";
  baslik: string;
  altBilgi: string;
  etiket?: string;
  anahtarKelimeler: string;
  aksiyon: () => void;
}

function SayfaKapsayiciIcerik({
  children,
}: {
  aktif: boolean;
  deps: unknown[];
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

const SayfaKapsayici = React.memo(SayfaKapsayiciIcerik, (prev, next) => {
  if (!prev.aktif && !next.aktif) return true;
  if (prev.aktif !== next.aktif) return false;
  if (prev.deps.length !== next.deps.length) return false;
  for (let i = 0; i < prev.deps.length; i++) {
    if (!Object.is(prev.deps[i], next.deps[i])) return false;
  }
  return true;
});

export default function UmreYonetimApp() {
  const [acilisGoster, setAcilisGoster] = useState<boolean>(true);

  const [aktifSekme, setAktifSekme] = useState("genel-bakis");
  const [ayarlarAltSekme, setAyarlarAltSekme] = useState<
    "menu" | "gorunum" | "operasyon" | "veri-bulut" | "kilavuz"
  >("menu");

  const [seciliTurDetayId, setSeciliTurDetayId] = useState<number | null>(null);
  const [turAltSekme, setTurAltSekme] = useState<
    "aktif" | "gecmis" | "yeni" | "arsiv"
  >("aktif");
  const [kasaAltSekme, setKasaAltSekme] = useState<"rapor" | "hareketler" | "islem-ekle">(
    "rapor"
  );
  const [umreciAnaMod, setUmreciAnaMod] = useState<"liste" | "kayit-al">("liste");
  const [yeniAltSekme, setYeniAltSekme] = useState<"tur" | "yolcu">("tur");
  const [merkezEkleModu, setMerkezEkleModu] = useState<boolean>(true);
  const [yeniDuzenPopupAcik, setYeniDuzenPopupAcik] = useState<boolean>(false);
  const [yazdirCiktiModu, setYazdirCiktiModu] = useState<"yolcu-listesi" | "oda-dagilimi">(
    "yolcu-listesi"
  );
  const [umreciEksikFiltresi, setUmreciEksikFiltresi] = useState<boolean>(false);
  const [menuAcik, setMenuAcik] = useState<boolean>(false);
  const [yuklendi, setYuklendi] = useState<boolean>(false);
  const [ziyaretEdilenSekmeler, setZiyaretEdilenSekmeler] = useState<string[]>([
    "genel-bakis",
  ]);
  const bulutGecikmeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [navGecmis, setNavGecmis] = useState<{
    yigin: NavigasyonDurumu[];
    indeks: number;
  }>({
    yigin: [
      {
        sekme: "genel-bakis",
        turDetayId: null,
        turAlt: "aktif",
        kasaAlt: "rapor",
        umreciMod: "liste",
        yeniAlt: "tur",
        ayarlarAlt: "menu",
        eksikFiltre: false,
      },
    ],
    indeks: 0,
  });

  const sekmeSirasi = merkezEkleModu ? YENI_SEKME_SIRASI : KLASIK_SEKME_SIRASI;
  const sekmeIdx = (id: string) =>
    (sekmeSirasi as readonly string[]).indexOf(id);

  const gecmisIndeks = navGecmis.indeks;

  const [sekmeHafizasi, setSekmeHafizasi] = useState<{
    turlar: boolean;
    umreciler: boolean;
    yazdir: boolean;
    kasa: boolean;
    ayarlar: boolean;
  }>({
    turlar: false,
    umreciler: false,
    yazdir: false,
    kasa: false,
    ayarlar: true,
  });

  const sekmeHafizasiDegistir = (
    anahtar: "turlar" | "umreciler" | "yazdir" | "kasa" | "ayarlar"
  ) => {
    titresimVer(10);
    setSekmeHafizasi((prev) => {
      const guncel = { ...prev, [anahtar]: !prev[anahtar] };
      localStorage.setItem("nurusiyah_sekme_hafizasi_v1", JSON.stringify(guncel));
      return guncel;
    });
  };

  const pagerTrackRef = useRef<HTMLDivElement>(null);
  const kulpRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  const kulpBaslangicXRef = useRef<number | null>(null);
  const kulpHareketEttiRef = useRef<boolean>(false);
  const kulpGuncelXRef = useRef<number>(0);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const yatayKaydirmaKilitRef = useRef<boolean | null>(null);
  const pagerDeltaXRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  const [, setTemaHazir] = useState<boolean>(false);
  const [altBarStili, setAltBarStili] = useState<AltBarStili>("cam-kapsul");
  const [yanPanelModu, setYanPanelModu] = useState<YanPanelModu>("doviz");
  const [koyuTema, setKoyuTema] = useState<boolean>(false);
  const [vurguRengi, setVurguRengi] = useState<VurguRengi>("gold");
  const [animasyonAktif, setAnimasyonAktif] = useState<boolean>(true);
  const [titresimAktif, setTitresimAktif] = useState<boolean>(true);
  const [yaziBoyutu, setYaziBoyutu] = useState<YaziBoyutuSecenegi>("orta");
  const [genelBakisStili, setGenelBakisStili] = useState<GenelBakisStili>("kompakt-kart");
  const [kurModlari, setKurModlari] = useState<{
    usdTrySabit: boolean;
    sarTrySabit: boolean;
    usdSarSabit: boolean;
  }>(() => {
    if (typeof window === "undefined") {
      return { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    }
    try {
      const kayitli = localStorage.getItem("nurusiyah_kur_modlari_v2");
      return kayitli
        ? {
            usdTrySabit: false,
            sarTrySabit: false,
            usdSarSabit: false,
            ...JSON.parse(kayitli),
          }
        : { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    } catch {
      return { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    }
  });
  const [usdSarKur, setUsdSarKur] = useState<number>(() => {
    if (typeof window === "undefined") return 3.75;
    try {
      const sk = JSON.parse(localStorage.getItem("nurusiyah_sabit_kurlar_v2") || "{}");
      return sk.usdSarKur ? Number(sk.usdSarKur) : 3.75;
    } catch {
      return 3.75;
    }
  });
  const [acilisSekmesi, setAcilisSekmesi] = useState<string>("genel-bakis");
  const [varsayilanDoviz, setVarsayilanDoviz] = useState<"USD" | "SAR" | "TL">("USD");
  const [tlKarsiligiGoster, setTlKarsiligiGoster] = useState<boolean>(true);

  const [otomatikYedekler, setOtomatikYedekler] = useState<OtomatikYedekNoktasi[]>([]);
  const [devirSihirbaziAcik, setDevirSihirbaziAcik] = useState<boolean>(false);
  const [devirTamamlandi, setDevirTamamlandi] = useState<boolean>(false);
  const [devirKasaTutari, setDevirKasaTutari] = useState<string>("");
  const [devirYolcuOdemeleri, setDevirYolcuOdemeleri] = useState<Record<number, string>>({});

  const [operasyonNotlari, setOperasyonNotlari] = useState<OperasyonNotu[]>([]);
  const [yeniNotMetni, setYeniNotMetni] = useState<string>("");
  const [ceviriTutar, setCeviriTutar] = useState<string>("100");
  const [ceviriBirim, setCeviriBirim] = useState<"USD" | "SAR" | "TRY">("USD");
  const [hesapEkran, setHesapEkran] = useState<string>("0");
  const [hesapOnceki, setHesapOnceki] = useState<number | null>(null);
  const [hesapIslem, setHesapIslem] = useState<string | null>(null);
  const [hesapYeniGiris, setHesapYeniGiris] = useState<boolean>(false);

  const hesapTusBas = (tus: string) => {
    titresimVer(8);
    if (tus === "C") {
      setHesapEkran("0");
      setHesapOnceki(null);
      setHesapIslem(null);
      setHesapYeniGiris(false);
      return;
    }
    if (tus === "⌫") {
      if (hesapYeniGiris) return;
      setHesapEkran((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
      return;
    }
    if (["+", "-", "×", "÷"].includes(tus)) {
      const mevcut = Number(hesapEkran);
      if (hesapOnceki !== null && hesapIslem && !hesapYeniGiris) {
        const sonuc =
          hesapIslem === "+"
            ? hesapOnceki + mevcut
            : hesapIslem === "-"
            ? hesapOnceki - mevcut
            : hesapIslem === "×"
            ? hesapOnceki * mevcut
            : mevcut !== 0
            ? hesapOnceki / mevcut
            : 0;
        const formatli = String(Number(sonuc.toFixed(6)));
        setHesapEkran(formatli);
        setHesapOnceki(Number(formatli));
      } else {
        setHesapOnceki(mevcut);
      }
      setHesapIslem(tus);
      setHesapYeniGiris(true);
      return;
    }
    if (tus === "=") {
      if (hesapOnceki === null || !hesapIslem) return;
      const mevcut = Number(hesapEkran);
      const sonuc =
        hesapIslem === "+"
          ? hesapOnceki + mevcut
          : hesapIslem === "-"
          ? hesapOnceki - mevcut
          : hesapIslem === "×"
          ? hesapOnceki * mevcut
          : mevcut !== 0
          ? hesapOnceki / mevcut
          : 0;
      setHesapEkran(String(Number(sonuc.toFixed(6))));
      setHesapOnceki(null);
      setHesapIslem(null);
      setHesapYeniGiris(true);
      return;
    }
    if (tus === ".") {
      if (hesapYeniGiris) {
        setHesapEkran("0.");
        setHesapYeniGiris(false);
        return;
      }
      if (!hesapEkran.includes(".")) setHesapEkran(hesapEkran + ".");
      return;
    }
    if (hesapYeniGiris || hesapEkran === "0") {
      setHesapEkran(tus);
      setHesapYeniGiris(false);
    } else if (hesapEkran.length < 14) {
      setHesapEkran(hesapEkran + tus);
    }
  };

  const [testOzellikleri, setTestOzellikleri] = useState<boolean>(false);

  const testOzellikleriDegistir = () => {
    titresimVer(12);
    const yeni = !testOzellikleri;
    setTestOzellikleri(yeni);
    localStorage.setItem("nurusiyah_test_ozellikleri_v1", yeni ? "1" : "0");
    window.dispatchEvent(new Event("ns:test-modu-degisti"));
    setYedekMesaji(
      yeni
        ? "Test & geliştirici özellikleri açıldı."
        : "Test & geliştirici özellikleri kapatıldı."
    );
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const ornekDenemeYolculariEkle = (adet: number) => {
    const hedefTur = turlar[0];
    if (!hedefTur) return;
    const adHavuzu = [
      "AHMET",
      "MEHMET",
      "FATMA",
      "AYŞE",
      "MUSTAFA",
      "ZEYNEP",
      "HASAN",
      "HATİCE",
      "İBRAHİM",
      "EMİNE",
    ];
    const soyadHavuzu = ["YILMAZ", "KAYA", "DEMİR", "ŞAHİN", "ÇELİK"];
    const uretilenler: Umreci[] = Array.from({ length: adet }).map((_, i) => {
      const ad = adHavuzu[i % adHavuzu.length];
      const soyad = soyadHavuzu[Math.floor(i / 2) % soyadHavuzu.length];
      const kadinMi = ["FATMA", "AYŞE", "ZEYNEP", "HATİCE", "EMİNE"].includes(ad);
      const odaTipi: Umreci["odaTipi"] =
        i % 3 === 0 ? "2 Kişilik" : i % 3 === 1 ? "3 Kişilik" : "4 Kişilik";
      const tutar =
        odaTipi === "2 Kişilik"
          ? hedefTur.fiyat2Li
          : odaTipi === "3 Kişilik"
          ? hedefTur.fiyat3Lu
          : hedefTur.fiyat4Lu;

      return {
        id: Date.now() + i + 5000,
        adSoyad: `${ad} ${soyad} (TEST)`,
        tcNo: `10000000${String(100 + i).slice(-3)}`,
        telefon: `0532 000 ${String(1000 + i).slice(-4)}`,
        turId: hedefTur.id,
        odaTipi,
        yolcuTipi: "Yetişkin",
        hocaMi: false,
        referansKisiMi: false,
        ucretsizMi: false,
        indirimUsd: 0,
        referansHoca: "",
        pasaportNo: `U99${String(100000 + i).slice(-6)}`,
        dogumTarihi: "1985-05-15",
        cinsiyet: kadinMi ? "Kadın" : "Erkek",
        uyruk: "TR",
        pasaportVerilisTarihi: "2023-03-10",
        pasaportGecerlilikTarihi: "2033-03-10",
        pasaportTeslim: true,
        vizeDurumu: i % 2 === 0 ? "Onaylandı" : "Bekliyor",
        pnrKodu: "TESTPNR",
        toplamTutar: tutar,
        odenenTutar: i % 2 === 0 ? tutar : 0,
      };
    });

    setUmreciler((prev) => [...uretilenler, ...prev]);
    setYedekMesaji(`"${hedefTur.ad}" turuna ${adet} deneme yolcusu eklendi.`);
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const ornekDenemeYolculariniSil = () => {
    const kalanlar = umreciler.filter((u) => !u.adSoyad.endsWith("(TEST)"));
    const silinenSayi = umreciler.length - kalanlar.length;
    setUmreciler(kalanlar);
    setYedekMesaji(`${silinenSayi} test yolcusu temizlendi.`);
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const [kayitliPin, setKayitliPin] = useState<string>("");
  const [ekranKilitli, setEkranKilitli] = useState<boolean>(false);
  const [cikisUyarisiGoster, setCikisUyarisiGoster] = useState<boolean>(false);
  const sonGeriBasmaZamaniRef = useRef<number>(0);
  const cikisUyariZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geriIsleyiciRef = useRef<() => void>(() => {});
  const [pinGiris, setPinGiris] = useState<string>("");
  const [yeniPinInput, setYeniPinInput] = useState<string>("");

  const [hizliAramaAcik, setHizliAramaAcik] = useState<boolean>(false);
  const [hizliAramaSorgu, setHizliAramaSorgu] = useState<string>("");
  const [seciliAramaIndeks, setSeciliAramaIndeks] = useState<number>(-1);
  const [kasaAramaListesi, setKasaAramaListesi] = useState<Islem[]>([]);

  const [yedekMesaji, setYedekMesaji] = useState<string>("");
  const [electronMu, setElectronMu] = useState<boolean>(false);

  const [usdKur, setUsdKur] = useState<number>(34.5);
  const [sarKur, setSarKur] = useState<number>(9.2);
  const [kurGuncelleniyor, setKurGuncelleniyor] = useState<boolean>(false);
  const [sonKurSaati, setSonKurSaati] = useState<string>("Bekleniyor...");

  const [turlar, setTurlar] = useState<TurPaketi[]>(VARSAYILAN_TURLAR);
  const [silinenTurlar, setSilinenTurlar] = useState<TurPaketi[]>([]);
  const [umreciler, setUmreciler] = useState<Umreci[]>([]);

  const [bulutDurumu, setBulutDurumu] = useState<string>("Bağlanıyor...");
  const [sablonYenileKey, setSablonYenileKey] = useState<number>(0);
  const [odalamaHaritasi, setOdalamaHaritasi] = useState<
    Record<string, OdaKarti[]>
  >({});
  const [kilitliOdalarHaritasi, setKilitliOdalarHaritasi] = useState<
    Record<string, Record<number, boolean>>
  >({});
  const odalamaHaritasiRef = useRef<Record<string, OdaKarti[]>>({});
  const kilitliOdalarHaritasiRef = useRef<
    Record<string, Record<number, boolean>>
  >({});
  const [guncellemeBilgisi, setGuncellemeBilgisi] =
    useState<GuncellemeBilgisi | null>(null);
  const [guncellemeModaliAcik, setGuncellemeModaliAcik] = useState<boolean>(false);
  const [surumKontrolEdiliyor, setSurumKontrolEdiliyor] = useState<boolean>(false);
  const [ekranGenisligi, setEkranGenisligi] = useState<number>(1024);

  const bulutIlkOkumaTamamRef = useRef<boolean>(false);
  const uzaktanGuncelleniyorRef = useRef<boolean>(false);
  const sonKayitZamaniRef = useRef<number>(0);
  const kayitBekleyenOdalamaRef = useRef<boolean>(false);
  const kurKayitZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aktifHexRenk =
    vurguRengi === "emerald"
      ? "#2A9D7C"
      : vurguRengi === "sapphire"
      ? "#4B7EA8"
      : vurguRengi === "crimson"
      ? "#B85C5C"
      : vurguRengi === "monochrome"
      ? koyuTema
        ? "#E4E4E7"
        : "#3F3F46"
      : vurguRengi === "amethyst"
      ? "#8F79B8"
      : vurguRengi === "turquoise"
      ? "#2E9AA6"
      : "#DFB468";

  const koyuArkaPlanLogoRengi = aktifHexRenk;

  const uyumluLogoRengi =
    vurguRengi === "emerald"
      ? koyuTema
        ? "#34D399"
        : "#1F7A60"
      : vurguRengi === "sapphire"
      ? koyuTema
        ? "#60A5FA"
        : "#365E80"
      : vurguRengi === "crimson"
      ? koyuTema
        ? "#E08A8A"
        : "#964646"
      : vurguRengi === "monochrome"
      ? koyuTema
        ? "#E4E4E7"
        : "#27272A"
      : vurguRengi === "amethyst"
      ? koyuTema
        ? "#B4A2D6"
        : "#6F589C"
      : vurguRengi === "turquoise"
      ? koyuTema
        ? "#5EEAD4"
        : "#1E7882"
      : koyuTema
      ? "#DFB468"
      : "#C59B52";

  const suAnkiSekmeIndex = Math.max(
    0,
    (sekmeSirasi as readonly string[]).indexOf(aktifSekme)
  );

  const pagerPozisyonuUygula = useCallback(
    (deltaX: number, animasyonlu: boolean) => {
      const el = pagerTrackRef.current;
      if (!el) return;
      const efektKullan = animasyonlu && animasyonAktif;
      el.style.transition = efektKullan
        ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      const hedefX = -suAnkiSekmeIndex * ekranGenisligi + deltaX;
      el.style.transform = `translate3d(${hedefX}px, 0, 0)`;
    },
    [suAnkiSekmeIndex, ekranGenisligi, animasyonAktif]
  );

  const panelPozisyonuUygula = useCallback(
    (x: number, animasyonlu: boolean) => {
      const efektKullan = animasyonlu && animasyonAktif;
      const gecis = efektKullan
        ? "transform 320ms cubic-bezier(0.18, 0.89, 0.32, 1.08)"
        : "none";
      if (kulpRef.current) {
        kulpRef.current.style.transition = gecis;
        kulpRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      if (asideRef.current) {
        asideRef.current.style.transition = gecis;
        asideRef.current.style.transform = `translate3d(${x - PANEL_GENISLIK}px, 0, 0)`;
      }
    },
    [animasyonAktif]
  );

  const acilisGosterRef = useRef<boolean>(true);
  useEffect(() => {
    acilisGosterRef.current = acilisGoster;
  }, [acilisGoster]);

  useEffect(() => {
    pagerPozisyonuUygula(0, !acilisGosterRef.current);
  }, [pagerPozisyonuUygula]);

  useEffect(() => {
    panelPozisyonuUygula(
      menuAcik ? PANEL_GENISLIK : 0,
      !acilisGosterRef.current
    );
  }, [menuAcik, panelPozisyonuUygula]);

  useEffect(() => {
    const genislikGuncelle = () => {
      if (typeof window !== "undefined") {
        setEkranGenisligi(window.innerWidth);
      }
    };
    genislikGuncelle();
    window.addEventListener("resize", genislikGuncelle);
    return () => window.removeEventListener("resize", genislikGuncelle);
  }, []);

  useEffect(() => {
    if (!yuklendi || !acilisGoster) return;
    const yedekKapat = setTimeout(
      () => setAcilisGoster(false),
      animasyonAktif ? 1050 : 180
    );
    return () => clearTimeout(yedekKapat);
  }, [yuklendi, acilisGoster, animasyonAktif]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.style.fontSize =
        yaziBoyutu === "kucuk"
          ? "14.5px"
          : yaziBoyutu === "buyuk"
          ? "17.5px"
          : yaziBoyutu === "rahat"
          ? "18.5px"
          : "16px";
      root.classList.remove("ns-font-buyuk", "ns-font-rahat");
      if (yaziBoyutu === "buyuk") root.classList.add("ns-font-buyuk");
      if (yaziBoyutu === "rahat") root.classList.add("ns-font-rahat");
    }
  }, [yaziBoyutu]);

  const titresimVer = useCallback(
    (kalip: number | number[] = 18) => {
      if (!titresimAktif) return;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(kalip);
        } catch {
          // Sessiz gec
        }
      }
    },
    [titresimAktif]
  );

  const durumuUygula = (hedef: NavigasyonDurumu) => {
    setAktifSekme(hedef.sekme);
    setSeciliTurDetayId(hedef.turDetayId);
    setTurAltSekme(hedef.turAlt);
    setKasaAltSekme(hedef.kasaAlt);
    setUmreciAnaMod(hedef.umreciMod);
    setYeniAltSekme(hedef.yeniAlt || "tur");
    setAyarlarAltSekme(hedef.ayarlarAlt);
    setUmreciEksikFiltresi(hedef.eksikFiltre);
    setZiyaretEdilenSekmeler((prev) =>
      prev.includes(hedef.sekme) ? prev : [...prev, hedef.sekme]
    );
  };

  const navigasyonKaydet = useCallback((kismi: Partial<NavigasyonDurumu>) => {
    setNavGecmis((prev) => {
      const mevcut = prev.yigin[prev.indeks] || {
        sekme: "genel-bakis",
        turDetayId: null,
        turAlt: "aktif" as const,
        kasaAlt: "rapor" as const,
        umreciMod: "liste" as const,
        yeniAlt: "tur" as const,
        ayarlarAlt: "menu" as const,
        eksikFiltre: false,
      };
      const yeniDurum: NavigasyonDurumu = { ...mevcut, ...kismi };

      if (
        mevcut.sekme === yeniDurum.sekme &&
        mevcut.turDetayId === yeniDurum.turDetayId &&
        mevcut.turAlt === yeniDurum.turAlt &&
        mevcut.kasaAlt === yeniDurum.kasaAlt &&
        mevcut.umreciMod === yeniDurum.umreciMod &&
        mevcut.yeniAlt === yeniDurum.yeniAlt &&
        mevcut.ayarlarAlt === yeniDurum.ayarlarAlt &&
        mevcut.eksikFiltre === yeniDurum.eksikFiltre
      ) {
        return prev;
      }

      durumuUygula(yeniDurum);
      const kesilmis = prev.yigin.slice(0, prev.indeks + 1);
      const yeniYigin = [...kesilmis, yeniDurum].slice(-40);
      return {
        yigin: yeniYigin,
        indeks: yeniYigin.length - 1,
      };
    });
  }, []);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- This callback intentionally closes overlays as an event handler.
  const acikArayuzKapatildiMi = useCallback((): boolean => {
    if (hizliAramaAcik) {
      setHizliAramaAcik(false);
      titresimVer(10);
      return true;
    }
    if (menuAcik) {
      setMenuAcik(false);
      titresimVer(10);
      return true;
    }
    if (devirSihirbaziAcik) {
      setDevirSihirbaziAcik(false);
      titresimVer(10);
      return true;
    }
    if (typeof window !== "undefined") {
      const kapatmaOlayi = new CustomEvent("ns:geri-kapat-liste", {
        cancelable: true,
      });
      const listeKapandi = !window.dispatchEvent(kapatmaOlayi);
      if (listeKapandi) {
        titresimVer(10);
        return true;
      }
      const acikOverlay = document.querySelector<HTMLElement>(
        "[data-ns-modal-backdrop='true'], .fixed.inset-0.z-50, .fixed.inset-0.z-\\[999\\], .fixed.inset-0.z-\\[9999\\]"
      );
      if (acikOverlay) {
        acikOverlay.click();
        titresimVer(10);
        return true;
      }
    }
    return false;
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- The haptic callback is a stable dependency for navigation handlers.
  }, [hizliAramaAcik, menuAcik, devirSihirbaziAcik, titresimVer]);

  const geriGit = useCallback(() => {
    if (acikArayuzKapatildiMi()) return;

    setNavGecmis((prev) => {
      if (prev.indeks <= 0) return prev;
      titresimVer(12);

      const mevcut = prev.yigin[prev.indeks];
      const onceki = prev.yigin[prev.indeks - 1];

      if (
        mevcut &&
        mevcut.sekme === "ayarlar" &&
        mevcut.ayarlarAlt !== "menu" &&
        onceki &&
        onceki.sekme !== "ayarlar"
      ) {
        const menuDurumu: NavigasyonDurumu = { ...mevcut, ayarlarAlt: "menu" };
        durumuUygula(menuDurumu);
        const yeniYigin = [...prev.yigin.slice(0, prev.indeks), menuDurumu];
        return {
          yigin: yeniYigin,
          indeks: prev.indeks,
        };
      }

      const yeniIndeks = prev.indeks - 1;
      const hedef = prev.yigin[yeniIndeks];
      if (hedef) {
        durumuUygula(hedef);
      }
      return {
        yigin: prev.yigin,
        indeks: yeniIndeks,
      };
    });
  }, [acikArayuzKapatildiMi, titresimVer]);

  // Her render'da en güncel ekran durumunu ref içine yazar (Stale Closure imkansız hale gelir)
  // eslint-disable-next-line react-hooks/refs -- Native back listeners need the latest render's handler.
  geriIsleyiciRef.current = () => {
    if (!ekranKilitli) {
      if (acikArayuzKapatildiMi()) {
        setCikisUyarisiGoster(false);
        return;
      }

      if (gecmisIndeks > 0) {
        setCikisUyarisiGoster(false);
        geriGit();
        return;
      }

      if (aktifSekme === "turlar" && seciliTurDetayId !== null) {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ turDetayId: null });
        titresimVer(10);
        return;
      }

      if (aktifSekme === "ayarlar" && ayarlarAltSekme !== "menu") {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ ayarlarAlt: "menu" });
        titresimVer(10);
        return;
      }

      if (aktifSekme === "umreciler" && (umreciEksikFiltresi || umreciAnaMod !== "liste")) {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ umreciMod: "liste", eksikFiltre: false });
        titresimVer(10);
        return;
      }

      if (aktifSekme !== acilisSekmesi && aktifSekme !== "genel-bakis") {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({
          sekme: acilisSekmesi || "genel-bakis",
          turDetayId: null,
          ayarlarAlt: "menu",
          umreciMod: "liste",
          eksikFiltre: false,
        });
        titresimVer(10);
        return;
      }
    }

    const simdi = Date.now();
    if (simdi - sonGeriBasmaZamaniRef.current < 2000) {
      if (cikisUyariZamanlayiciRef.current) {
        clearTimeout(cikisUyariZamanlayiciRef.current);
      }
      setCikisUyarisiGoster(false);

      import("@capacitor/app")
        .then(({ App }) => {
          App.exitApp();
        })
        .catch(() => {
          if (typeof window !== "undefined") window.close();
        });
      return;
    }

    sonGeriBasmaZamaniRef.current = simdi;
    setCikisUyarisiGoster(true);
    titresimVer(15);

    if (cikisUyariZamanlayiciRef.current) {
      clearTimeout(cikisUyariZamanlayiciRef.current);
    }
    cikisUyariZamanlayiciRef.current = setTimeout(() => {
      setCikisUyarisiGoster(false);
    }, 2000);
  };

  useEffect(() => {
    let iptalEdildi = false;
    let capacitorListenerTemizle: (() => Promise<void>) | null = null;
    let webPopstateTemizle: (() => void) | null = null;

    const geriDinleyiciKur = async () => {
      try {
        const [{ Capacitor }, { App }] = await Promise.all([
          import("@capacitor/core"),
          import("@capacitor/app"),
        ]);

        if (iptalEdildi) return;

        if (Capacitor.isNativePlatform()) {
          const handle = await App.addListener("backButton", () => {
            geriIsleyiciRef.current();
          });

          if (iptalEdildi) {
            await handle.remove();
          } else {
            capacitorListenerTemizle = () => handle.remove();
          }
          return;
        }
      } catch {
        // Web tarayıcı ortamına düşer
      }

      if (!iptalEdildi && typeof window !== "undefined") {
        window.history.pushState({ nsRoot: true }, "", window.location.href);
        const onPopState = () => {
          window.history.pushState({ nsRoot: true }, "", window.location.href);
          geriIsleyiciRef.current();
        };
        window.addEventListener("popstate", onPopState);
        webPopstateTemizle = () => window.removeEventListener("popstate", onPopState);
      }
    };

    geriDinleyiciKur();

    return () => {
      iptalEdildi = true;
      if (capacitorListenerTemizle) {
        capacitorListenerTemizle().catch(() => {});
      }
      if (webPopstateTemizle) {
        webPopstateTemizle();
      }
      if (cikisUyariZamanlayiciRef.current) {
        clearTimeout(cikisUyariZamanlayiciRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Browser-only hydration state.
      setElectronMu(ua.includes("electron"));

      const kayitliBoyut = localStorage.getItem("nurusiyah_yazi_boyutu") as YaziBoyutuSecenegi;
      if (
        kayitliBoyut === "kucuk" ||
        kayitliBoyut === "orta" ||
        kayitliBoyut === "buyuk" ||
        kayitliBoyut === "rahat"
      ) {
        setYaziBoyutu(kayitliBoyut);
      }

      const kayitliTema = localStorage.getItem("nurusiyah_koyu_tema");
      if (kayitliTema === "true") setKoyuTema(true);

      const kayitliVurgu = localStorage.getItem("nurusiyah_vurgu_rengi") as VurguRengi;
      if (
        kayitliVurgu === "gold" ||
        kayitliVurgu === "emerald" ||
        kayitliVurgu === "sapphire" ||
        kayitliVurgu === "crimson" ||
        kayitliVurgu === "monochrome" ||
        kayitliVurgu === "amethyst" ||
        kayitliVurgu === "turquoise"
      ) {
        setVurguRengi(kayitliVurgu);
      }

      const kayitliGbStil = localStorage.getItem("nurusiyah_gb_stili") as GenelBakisStili;
      if (
        kayitliGbStil === "vitrin" ||
        kayitliGbStil === "minimal" ||
        kayitliGbStil === "aksiyon" ||
        kayitliGbStil === "finans" ||
        kayitliGbStil === "kompakt-kart" ||
        kayitliGbStil === "takvim-odakli"
      ) {
        setGenelBakisStili(kayitliGbStil);
      }

      const kayitliYanPanel = localStorage.getItem("nurusiyah_yan_panel") as YanPanelModu;
      if (
        kayitliYanPanel === "kapali" ||
        kayitliYanPanel === "menu" ||
        kayitliYanPanel === "notlar" ||
        kayitliYanPanel === "doviz" ||
        kayitliYanPanel === "rehber" ||
        kayitliYanPanel === "hesap"
      ) {
        setYanPanelModu(kayitliYanPanel);
      }

      const kayitliNotlar = localStorage.getItem("nurusiyah_op_notlar");
      if (kayitliNotlar) {
        try {
          setOperasyonNotlari(JSON.parse(kayitliNotlar));
        } catch {
          // Sessiz gec
        }
      }

      const kayitliOtoYedekler = localStorage.getItem("nurusiyah_oto_yedekler_v1");
      if (kayitliOtoYedekler) {
        try {
          setOtomatikYedekler(JSON.parse(kayitliOtoYedekler));
        } catch {
          // Sessiz gec
        }
      }
      if (localStorage.getItem("nurusiyah_devir_tamamlandi_v1") === "true") {
        setDevirTamamlandi(true);
      }

      const kayitliAnim = localStorage.getItem("nurusiyah_animasyon");
      if (kayitliAnim === "false") setAnimasyonAktif(false);

      const kayitliTitresim = localStorage.getItem("nurusiyah_titresim");
      if (kayitliTitresim === "false") setTitresimAktif(false);

      const kayitliHafiza = localStorage.getItem("nurusiyah_sekme_hafizasi_v1");
      if (kayitliHafiza) {
        try {
          setSekmeHafizasi((prev) => ({ ...prev, ...JSON.parse(kayitliHafiza) }));
        } catch {}
      }

      const kayitliMerkezMod = localStorage.getItem("nurusiyah_merkez_ekle_modu_v1");
      const baslangicMerkezMod = kayitliMerkezMod !== "klasik";
      setMerkezEkleModu(baslangicMerkezMod);
      if (localStorage.getItem("nurusiyah_yeni_duzen_popup_v1") !== "1") {
        setYeniDuzenPopupAcik(true);
      }

      const kayitliAcilis = localStorage.getItem("nurusiyah_acilis_sekme");
      const gecerliAcilis =
        kayitliAcilis && (baslangicMerkezMod || kayitliAcilis !== "yeni")
          ? kayitliAcilis
          : null;
      if (gecerliAcilis) {
        setAcilisSekmesi(gecerliAcilis);
        setAktifSekme(gecerliAcilis);
        setZiyaretEdilenSekmeler((prev) =>
          prev.includes(gecerliAcilis) ? prev : [...prev, gecerliAcilis]
        );
        setNavGecmis({
          yigin: [
            {
              sekme: gecerliAcilis,
              turDetayId: null,
              turAlt: "aktif",
              kasaAlt: "rapor",
              umreciMod: "liste",
              yeniAlt: "tur",
              ayarlarAlt: "menu",
              eksikFiltre: false,
            },
          ],
          indeks: 0,
        });
      }

      const kayitliDoviz = localStorage.getItem("nurusiyah_varsayilan_doviz") as
        | "USD"
        | "SAR"
        | "TL";
      if (kayitliDoviz === "USD" || kayitliDoviz === "SAR" || kayitliDoviz === "TL") {
        setVarsayilanDoviz(kayitliDoviz);
      }

      const kayitliTlGoster = localStorage.getItem("nurusiyah_tl_goster");
      if (kayitliTlGoster === "false") setTlKarsiligiGoster(false);

      const kayitliStil = localStorage.getItem("nurusiyah_alt_bar_stili") as AltBarStili;
      if (
        kayitliStil === "yuzen-kapsul" ||
        kayitliStil === "minimal-ada" ||
        kayitliStil === "klasik-serit" ||
        kayitliStil === "cam-kapsul" ||
        kayitliStil === "altin-serit"
      ) {
        setAltBarStili(kayitliStil);
      }

      const kayitliKurModlari = localStorage.getItem("nurusiyah_kur_modlari_v2");
      if (kayitliKurModlari) {
        try {
          setKurModlari((prev) => ({ ...prev, ...JSON.parse(kayitliKurModlari) }));
        } catch {}
      }
      const kayitliSabitKurlar = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
      if (kayitliSabitKurlar) {
        try {
          const sk = JSON.parse(kayitliSabitKurlar);
          if (sk.usdKur) setUsdKur(Number(sk.usdKur));
          if (sk.sarKur) setSarKur(Number(sk.sarKur));
          if (sk.usdSarKur) setUsdSarKur(Number(sk.usdSarKur));
        } catch {}
      }

      if (localStorage.getItem("nurusiyah_test_ozellikleri_v1") === "1") {
        setTestOzellikleri(true);
      }

      const pin = localStorage.getItem("nurusiyah_pin_kodu") || "";
      if (pin.length === 4) {
        setKayitliPin(pin);
        setEkranKilitli(true);
      }

      setTemaHazir(true);
    }
  }, []);

  const otomatikYedekOlustur = useCallback(
    (manuelTetik = false) => {
      if (typeof window === "undefined") return;
      try {
        const bugunAnahtar = new Date().toISOString().slice(0, 10);
        const mevcutListe: OtomatikYedekNoktasi[] = JSON.parse(
          localStorage.getItem("nurusiyah_oto_yedekler_v1") || "[]"
        );

        if (!manuelTetik && mevcutListe.some((y) => y.id === bugunAnahtar)) {
          return;
        }

        const kasaVerisi = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
        const yeniNokta: OtomatikYedekNoktasi = {
          id: manuelTetik ? `${bugunAnahtar}-${Date.now()}` : bugunAnahtar,
          tarihEtiketi: new Date().toLocaleString("tr-TR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          zamanDamgasi: Date.now(),
          turSayisi: turlar.length,
          umreciSayisi: umreciler.length,
          veri: {
            turlar,
            silinenTurlar,
            umreciler,
            kasa: kasaVerisi,
          },
        };

        const filtrelenmis = mevcutListe.filter((y) => y.id !== yeniNokta.id);
        const guncelListe = [yeniNokta, ...filtrelenmis].slice(0, 7);
        localStorage.setItem("nurusiyah_oto_yedekler_v1", JSON.stringify(guncelListe));
        setOtomatikYedekler(guncelListe);

        if (manuelTetik) {
          setYedekMesaji("Anlık yedek noktası oluşturuldu.");
          setTimeout(() => setYedekMesaji(""), 3000);
        }
      } catch {
        // Sessiz gec
      }
    },
    [turlar, silinenTurlar, umreciler]
  );

  const otomatikYedekSil = (id: string) => {
    const guncel = otomatikYedekler.filter((y) => y.id !== id);
    setOtomatikYedekler(guncel);
    localStorage.setItem("nurusiyah_oto_yedekler_v1", JSON.stringify(guncel));
    setYedekMesaji("Yedek noktası silindi.");
    setTimeout(() => setYedekMesaji(""), 2500);
  };

  useEffect(() => {
    if (!acilisGoster && yuklendi && umreciler.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the backup after splash completes.
      otomatikYedekOlustur(false);
    }
  }, [acilisGoster, yuklendi, umreciler.length, otomatikYedekOlustur]);

  const hedefeOdakla = useCallback((secici: string) => {
    if (typeof document === "undefined") return;
    let deneme = 0;
    const bulVeVurgula = () => {
      const elemanlar = Array.from(document.querySelectorAll<HTMLElement>(secici));
      const gorunur = elemanlar.find((el) => el.offsetParent !== null) || elemanlar[0];
      if (gorunur) {
        gorunur.scrollIntoView({ behavior: "smooth", block: "center" });
        gorunur.classList.remove("ns-search-highlight");
        void gorunur.offsetWidth;
        gorunur.classList.add("ns-search-highlight");
        setTimeout(() => gorunur.classList.remove("ns-search-highlight"), 2300);
        return;
      }
      if (deneme < 8) {
        deneme++;
        setTimeout(bulVeVurgula, 120);
      }
    };
    setTimeout(bulVeVurgula, 180);
  }, []);

  const metinIleHedefeOdakla = useCallback(
    (arananMetin: string, hedefSekme?: string) => {
      if (typeof document === "undefined" || !arananMetin) return;
      const hedefNorm = trNormal(arananMetin);
      const hedefIdx = hedefSekme
        ? (sekmeSirasi as readonly string[]).indexOf(hedefSekme)
        : -1;
      let deneme = 0;

      const bulVeVurgula = () => {
        const aktifSayfa =
          hedefIdx >= 0 && pagerTrackRef.current?.children[hedefIdx]
            ? pagerTrackRef.current.children[hedefIdx]
            : document.body;

        const adaylar = Array.from(
          aktifSayfa.querySelectorAll<HTMLElement>(
            "button, h1, h2, h3, h4, p, span, label, th, td"
          )
        ).filter((el) => {
          if (el.offsetParent === null) return false;
          const metin = trNormal(el.textContent || "");
          return metin.includes(hedefNorm) && metin.length < 160;
        });

        adaylar.sort(
          (a, b) => (a.textContent?.length || 999) - (b.textContent?.length || 999)
        );
        const bulunan = adaylar[0];

        if (bulunan) {
          const hedefEl =
            bulunan.closest("tr") ||
            bulunan.closest("button") ||
            bulunan;
          const tabloSatiriMi = hedefEl.tagName === "TR";
          const animSinifi = tabloSatiriMi
            ? "ns-search-highlight"
            : "ns-text-pop-highlight";

          if (!tabloSatiriMi && getComputedStyle(hedefEl).display === "inline") {
            hedefEl.style.display = "inline-block";
          }

          hedefEl.scrollIntoView({ behavior: "smooth", block: "center" });
          hedefEl.classList.remove("ns-search-highlight", "ns-text-pop-highlight");
          void hedefEl.offsetWidth;
          hedefEl.classList.add(animSinifi);
          setTimeout(() => hedefEl.classList.remove(animSinifi), 1800);
          return;
        }

        if (deneme < 12) {
          deneme++;
          setTimeout(bulVeVurgula, 120);
        }
      };

      setTimeout(bulVeVurgula, 240);
    },
    [sekmeSirasi]
  );

  const altSekmeyeGit = useCallback((hedef: string) => {
    if (typeof window === "undefined") return;
    (window as unknown as { __nsBekleyenAltSekme?: string }).__nsBekleyenAltSekme = hedef;
    window.dispatchEvent(new CustomEvent("ns:alt-sekme-git", { detail: hedef }));
  }, []);

  const aramaPenceresiniAc = useCallback(() => {
    setHizliAramaSorgu("");
    setSeciliAramaIndeks(-1);
    setHizliAramaAcik(true);
  }, []);

  useEffect(() => {
    const tusDinle = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (hizliAramaAcik) {
          setHizliAramaAcik(false);
        } else {
          aramaPenceresiniAc();
        }
        return;
      }

      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        geriGit();
        return;
      }

      if (e.key === "Escape") {
        setHizliAramaAcik(false);
        if (menuAcik) setMenuAcik(false);
        return;
      }

      // Masaüstünde Yön Tuşlarıyla Sekme Geçişi (Sağ/Sol) ve Sayfa Kaydırma (Yukarı/Aşağı)
      if (
        (e.key === "ArrowRight" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowUp") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey
      ) {
        if (
          hizliAramaAcik ||
          menuAcik ||
          devirSihirbaziAcik ||
          ekranKilitli ||
          (aktifSekme === "turlar" && seciliTurDetayId !== null)
        ) {
          return;
        }

        const aktifEl = document.activeElement as HTMLElement | null;
        if (
          aktifEl &&
          (aktifEl.tagName === "INPUT" ||
            aktifEl.tagName === "TEXTAREA" ||
            aktifEl.tagName === "SELECT" ||
            aktifEl.isContentEditable)
        ) {
          return;
        }

        const acikModal = document.querySelector(
          "[data-ns-modal-backdrop='true'], .fixed.inset-0.z-50, .fixed.inset-0.z-\\[999\\], .fixed.inset-0.z-\\[9999\\]"
        );
        if (acikModal) return;

        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          const aktifSayfa = pagerTrackRef.current?.children[suAnkiSekmeIndex] as
            | HTMLElement
            | undefined;
          if (aktifSayfa) {
            e.preventDefault();
            aktifSayfa.scrollBy({
              top: e.key === "ArrowDown" ? 140 : -140,
              behavior: "smooth",
            });
          }
          return;
        }

        if (e.key === "ArrowRight" && suAnkiSekmeIndex < sekmeSirasi.length - 1) {
          e.preventDefault();
          sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex + 1]);
        } else if (e.key === "ArrowLeft" && suAnkiSekmeIndex > 0) {
          e.preventDefault();
          sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex - 1]);
        }
      }
    };

    window.addEventListener("keydown", tusDinle);
    return () => window.removeEventListener("keydown", tusDinle);
  }, [
    menuAcik,
    hizliAramaAcik,
    devirSihirbaziAcik,
    ekranKilitli,
    seciliTurDetayId,
    suAnkiSekmeIndex,
    aramaPenceresiniAc,
    geriGit,
  ]);

  useEffect(() => {
    if (!yuklendi) return;
    const ua =
      typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
    if (ua.includes("electron")) {
      console.log("__NS_APP_READY__");
      return;
    }
    (async () => {
      try {
        const { Capacitor, registerPlugin } = await import("@capacitor/core");
        if (
          Capacitor.isNativePlatform() &&
          Capacitor.getPlatform() === "android"
        ) {
          const updater = registerPlugin<{
            confirmBundleReady(): Promise<void>;
          }>("AppUpdater");
          await updater.confirmBundleReady();
        }
      } catch {
        // Web ortamı
      }
    })();
  }, [yuklendi]);

  const surumKontrolEt = useCallback(async (manuelMi = false) => {
    if (manuelMi) setSurumKontrolEdiliyor(true);
    try {
      // 1. Önbelleksiz anlık GitHub Contents API (0 saniye gecikme), sorun olursa raw yedek
      let veri: GuncellemeBilgisi | null = null;
      try {
        const apiRes = await fetch(
          "https://api.github.com/repos/eymenkuru/umre-yonetim/contents/public/version.json?ref=main",
          { cache: "no-store" }
        );
        if (apiRes.ok) {
          const apiData: { content?: string } = await apiRes.json();
          if (apiData?.content) {
            const b64 = apiData.content.replace(/\s/g, "");
            const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            const jsonText = new TextDecoder("utf-8").decode(bytes);
            veri = JSON.parse(jsonText) as GuncellemeBilgisi;
          }
        }
      } catch {}

      if (!veri) {
        const rawRes = await fetch(`${SURUM_KONTROL_URL}?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!rawRes.ok) return;
        veri = (await rawRes.json()) as GuncellemeBilgisi;
      }

      const ua =
        typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
      const isElectron = ua.includes("electron");

      if (!veri?.version || !yeniSurumVarMi(MEVCUT_SURUM, veri.version)) {
        if (manuelMi) {
          setYedekMesaji(`Uygulamanız güncel (v${MEVCUT_SURUM}).`);
          setTimeout(() => setYedekMesaji(""), 3500);
        }
        return;
      }

      // 2. Cihazın mevcut kabuk (native) sürümünü ve OTA desteğini oku
      let nativeVersion = MEVCUT_SURUM;
      let otaDestekli = false;

      if (isElectron) {
        try {
          const rtRes = await fetch("/__ns_runtime.json", { cache: "no-store" });
          if (rtRes.ok) {
            const rt = await rtRes.json();
            if (rt?.nativeVersion) nativeVersion = String(rt.nativeVersion);
            otaDestekli = Boolean(rt?.otaSupported);
          }
        } catch {}
      } else {
        try {
          const { Capacitor, registerPlugin } = await import("@capacitor/core");
          if (
            Capacitor.isNativePlatform() &&
            Capacitor.getPlatform() === "android"
          ) {
            const updater = registerPlugin<{
              getRuntimeInfo(): Promise<{
                nativeVersion?: string;
                otaSupported?: boolean;
              }>;
            }>("AppUpdater");
            const rt = await updater.getRuntimeInfo();
            if (rt?.nativeVersion) nativeVersion = String(rt.nativeVersion);
            otaDestekli = Boolean(rt?.otaSupported);
          }
        } catch {}
      }

      const minNative = veri.minNativeVersion || "0.0.0";
      const kabukYeterli = !yeniSurumVarMi(nativeVersion, minNative);

      // 3. GitHub Releases altındaki dosyaları doğrudan kontrol et
      const relRes = await fetch(
        "https://api.github.com/repos/eymenkuru/umre-yonetim/releases/tags/latest-apk",
        { cache: "no-store" }
      );
      if (!relRes.ok) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} güncelleme paketi henüz yayınlanmadı, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      const relData: {
        assets?: {
          name?: string;
          size?: number;
          browser_download_url?: string;
          digest?: string;
        }[];
      } = await relRes.json();
      const assets = Array.isArray(relData?.assets) ? relData.assets : [];

      const bundleAdi = `web-bundle-${veri.version}.zip`;
      const bundleAsset = assets.find((a) => a.name === bundleAdi);

      // Hızlı güncelleme paketi hazırsa beklemeden hemen aç
      if (otaDestekli && kabukYeterli && bundleAsset) {
        const apiSha =
          typeof bundleAsset.digest === "string" &&
          bundleAsset.digest.startsWith("sha256:")
            ? bundleAsset.digest.slice(7)
            : "";

        setGuncellemeBilgisi({
          ...veri,
          updateType: "bundle",
          bundleUrl:
            bundleAsset.browser_download_url ||
            veri.bundleUrl ||
            `https://github.com/eymenkuru/umre-yonetim/releases/download/latest-apk/${bundleAdi}`,
          bundleSize: bundleAsset.size || veri.bundleSize || 0,
          bundleSha256: veri.bundleSha256 || apiSha || "",
        });
        setGuncellemeModaliAcik(true);
        return;
      }

      // Paket henüz Release'e düşmediyse veya tam paket gerekiyorsa Actions durumunu kontrol et
      const runRes = await fetch(
        "https://api.github.com/repos/eymenkuru/umre-yonetim/actions/runs?branch=main&per_page=5",
        { cache: "no-store" }
      );
      if (runRes.ok) {
        const runData: {
          workflow_runs?: { status?: string; conclusion?: string | null }[];
        } = await runRes.json();
        const runs = Array.isArray(runData?.workflow_runs)
          ? runData.workflow_runs
          : [];
        const derlemeDevamEdiyor = runs.some(
          (r) => r.status === "queued" || r.status === "in_progress"
        );
        if (derlemeDevamEdiyor) {
          if (manuelMi) {
            setYedekMesaji(
              `Yeni sürüm (v${veri.version}) şu an hazırlanıyor, biraz sonra tekrar deneyin.`
            );
            setTimeout(() => setYedekMesaji(""), 4000);
          }
          return;
        }
      }

      // Hızlı paket bekleniyordu ama henüz oluşmamışsa
      if (otaDestekli && kabukYeterli && !bundleAsset) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} hızlı güncelleme paketi henüz hazır değil, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      // Tam paket (Native .exe / .apk) kontrolü
      const hedefUrl = isElectron ? veri.exeUrl : veri.apkUrl;
      if (!hedefUrl) {
        if (manuelMi) {
          setYedekMesaji(`Uygulamanız güncel (v${MEVCUT_SURUM}).`);
          setTimeout(() => setYedekMesaji(""), 3500);
        }
        return;
      }

      const dosyaAdiBul = (u?: string) => {
        if (!u) return "";
        try {
          return decodeURIComponent(
            new URL(u).pathname.split("/").pop() || ""
          );
        } catch {
          return "";
        }
      };

      const assetAdlari = new Set(assets.map((a) => String(a.name || "")));
      const hedefDosyaAdi = dosyaAdiBul(hedefUrl);
      const exeDosyaAdi = dosyaAdiBul(veri.exeUrl);
      const hedefVarMi = Boolean(
        hedefDosyaAdi && assetAdlari.has(hedefDosyaAdi)
      );
      const surumDogrulamaGerekli =
        !hedefDosyaAdi.includes(veri.version) &&
        Boolean(exeDosyaAdi && exeDosyaAdi.includes(veri.version));
      const surumDosyasiVarMi =
        !surumDogrulamaGerekli || assetAdlari.has(exeDosyaAdi);

      if (!hedefVarMi || !surumDosyasiVarMi) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} kurulum paketi henüz hazır değil, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      setGuncellemeBilgisi({ ...veri, updateType: "native" });
      setGuncellemeModaliAcik(true);
    } catch {
      if (manuelMi) {
        setYedekMesaji("Güncelleme sunucusuna ulaşılamadı.");
        setTimeout(() => setYedekMesaji(""), 3500);
      }
    } finally {
      if (manuelMi) setSurumKontrolEdiliyor(false);
    }
  }, []);

  useEffect(() => {
    if (acilisGoster) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Check the app version after splash completes.
    surumKontrolEt(false);
  }, [acilisGoster, surumKontrolEt]);

  const bulutaYaz = async (
    gTurlar: TurPaketi[],
    gSilinen: TurPaketi[],
    gUmreciler: Umreci[],
    gKasa?: unknown[],
    gSablonlar?: unknown[],
    gOdalama?: Record<string, OdaKarti[]>,
    gKilitler?: Record<string, Record<number, boolean>>
  ) => {
    sonKayitZamaniRef.current = Date.now();
    if (!bulutIlkOkumaTamamRef.current) return;

    setBulutDurumu("Kaydediliyor...");
    const kasaVerisi =
      gKasa || JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const sablonVerisi =
      gSablonlar ??
      JSON.parse(localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]");

    let kurModlariVerisi = {
      usdTrySabit: false,
      sarTrySabit: false,
      usdSarSabit: false,
    };
    let sabitKurlarVerisi: {
      usdKur?: number;
      sarKur?: number;
      usdSarKur?: number;
    } = {};
    let kalemAdetVerisi: Record<string, number> = {};
    try {
      const hamMod = localStorage.getItem("nurusiyah_kur_modlari_v2");
      if (hamMod) {
        kurModlariVerisi = { ...kurModlariVerisi, ...JSON.parse(hamMod) };
      }
      const hamSabit = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
      if (hamSabit) sabitKurlarVerisi = JSON.parse(hamSabit);
      const hamAdet = localStorage.getItem("nurusiyah_kalem_adet_v1");
      if (hamAdet) {
        const parsedAdet = JSON.parse(hamAdet);
        if (parsedAdet && typeof parsedAdet === "object") {
          kalemAdetVerisi = parsedAdet;
        }
      }
    } catch {}

    const hamOdalama = gOdalama ?? odalamaHaritasiRef.current;
    const odalamaVerisi: Record<string, OdaKarti[]> = {};
    Object.entries(hamOdalama || {}).forEach(([turIdKey, liste]) => {
      if (!Array.isArray(liste)) return;
      odalamaVerisi[turIdKey] = liste
        .filter((o) => o && Array.isArray(o.uyeler) && o.uyeler.length > 0)
        .map((o) => ({
          odaNo: Number(o.odaNo),
          tip: o.tip,
          uyeler: o.uyeler.map(
            (u) =>
              ({
                id: u.id,
                adSoyad: u.adSoyad,
                odaTipi: u.odaTipi,
                pasaportNo: u.pasaportNo || "",
              }) as Umreci
          ),
        }));
    });
    const kilitVerisi = gKilitler ?? kilitliOdalarHaritasiRef.current;

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          id: "ortak_veri",
          data: {
            turlar: gTurlar,
            silinenTurlar: gSilinen,
            umreciler: gUmreciler,
            kasa: kasaVerisi,
            excelSablonlar: sablonVerisi,
            odalamaV2: odalamaVerisi,
            kilitliOdalarV2: kilitVerisi,
            odalamaSenkronV3: true,
            kurAyarlari: {
              modlar: kurModlariVerisi,
              sabit: sabitKurlarVerisi,
            },
            kalemAdetV1: kalemAdetVerisi,
          },
          updated_at: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        kayitBekleyenOdalamaRef.current = false;
        setBulutDurumu("Senkron (Canlı)");
      } else {
        setBulutDurumu("Tablo Hatası!");
      }
    } catch {
      setBulutDurumu("Çevrimdışı (Yerel)");
    }
  };

  const buluttanCek = useCallback(async (ilkAcilis = false) => {
    if (!ilkAcilis && Date.now() - sonKayitZamaniRef.current < 5000) return;

    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/app_state?id=eq.ortak_veri&select=data,updated_at`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          cache: "no-store",
        }
      );

      if (!res.ok) {
        setBulutDurumu("Tablo Yok (SQL Çalıştır)");
        return;
      }

      const rows = await res.json();

      if (rows && rows.length > 0 && rows[0].data) {
        const d = rows[0].data;
        uzaktanGuncelleniyorRef.current = true;

        if (Array.isArray(d.turlar)) {
          const yeniTurlarStr = JSON.stringify(d.turlar);
          if (localStorage.getItem("nurusiyah_turlar_v3") !== yeniTurlarStr) {
            setTurlar(d.turlar);
            localStorage.setItem("nurusiyah_turlar_v3", yeniTurlarStr);
          }
        }
        if (Array.isArray(d.silinenTurlar)) {
          const yeniSilinenStr = JSON.stringify(d.silinenTurlar);
          if (localStorage.getItem("nurusiyah_silinen_turlar_v3") !== yeniSilinenStr) {
            setSilinenTurlar(d.silinenTurlar);
            localStorage.setItem("nurusiyah_silinen_turlar_v3", yeniSilinenStr);
          }
        }
        if (Array.isArray(d.umreciler)) {
          const yeniUmrecilerStr = JSON.stringify(d.umreciler);
          if (localStorage.getItem("nurusiyah_umreciler_v3") !== yeniUmrecilerStr) {
            setUmreciler(d.umreciler);
            localStorage.setItem("nurusiyah_umreciler_v3", yeniUmrecilerStr);
          }
        }
        if (Array.isArray(d.kasa)) {
          const mevcutKasaStr = localStorage.getItem("nurusiyah_kasa_v2") || "[]";
          const yeniKasaStr = JSON.stringify(d.kasa);
          if (mevcutKasaStr !== yeniKasaStr) {
            localStorage.setItem("nurusiyah_kasa_v2", yeniKasaStr);
            window.dispatchEvent(
              new CustomEvent("nurusiyah:kasa-senkron", { detail: d.kasa })
            );
          }
          setKasaAramaListesi(d.kasa);
        }

        let yerelVeriyiBulutaIt = false;
        let itilecekSablonlar: unknown[] | undefined = undefined;
        let itilecekOdalama: Record<string, OdaKarti[]> | undefined = undefined;
        let itilecekKilitler: Record<string, Record<number, boolean>> | undefined =
          undefined;

        const bulutOdalama: Record<string, OdaKarti[]> =
          d.odalamaV2 && typeof d.odalamaV2 === "object" ? d.odalamaV2 : {};
        const bulutKilitler: Record<string, Record<number, boolean>> =
          d.kilitliOdalarV2 && typeof d.kilitliOdalarV2 === "object"
            ? d.kilitliOdalarV2
            : {};

        const buluttaOdaVar = Object.values(bulutOdalama).some(
          (liste) => Array.isArray(liste) && liste.length > 0
        );
        const yereldeOdaVar = Object.values(odalamaHaritasiRef.current).some(
          (liste) => Array.isArray(liste) && liste.length > 0
        );

        if (kayitBekleyenOdalamaRef.current) {
          yerelVeriyiBulutaIt = true;
          itilecekOdalama = odalamaHaritasiRef.current;
          itilecekKilitler = kilitliOdalarHaritasiRef.current;
        } else if (d.odalamaSenkronV3 === true || buluttaOdaVar) {
          const yeniOdaStr = JSON.stringify(bulutOdalama);
          const eskiOdaStr = JSON.stringify(odalamaHaritasiRef.current);
          const yeniKilitStr = JSON.stringify(bulutKilitler);
          const eskiKilitStr = JSON.stringify(kilitliOdalarHaritasiRef.current);
          if (yeniOdaStr !== eskiOdaStr || yeniKilitStr !== eskiKilitStr) {
            odalamaHaritasiRef.current = bulutOdalama;
            kilitliOdalarHaritasiRef.current = bulutKilitler;
            setOdalamaHaritasi(bulutOdalama);
            setKilitliOdalarHaritasi(bulutKilitler);
            yerelOdalariYaz(bulutOdalama, bulutKilitler);
          }
        } else if (ilkAcilis && yereldeOdaVar) {
          yerelVeriyiBulutaIt = true;
          itilecekOdalama = odalamaHaritasiRef.current;
          itilecekKilitler = kilitliOdalarHaritasiRef.current;
        }

        if (Array.isArray(d.excelSablonlar)) {
          const mevcutSablonStr =
            localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]";
          const yeniSablonStr = JSON.stringify(d.excelSablonlar);
          if (mevcutSablonStr !== yeniSablonStr) {
            localStorage.setItem("nurusiyah_excel_sablonlar_v1", yeniSablonStr);
            setSablonYenileKey((prev) => prev + 1);
          }
        } else if (ilkAcilis) {
          try {
            const yerelSablonlar = JSON.parse(
              localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]"
            );
            if (Array.isArray(yerelSablonlar) && yerelSablonlar.length > 0) {
              yerelVeriyiBulutaIt = true;
              itilecekSablonlar = yerelSablonlar;
            }
          } catch {}
        }

        if (d.kurAyarlari && typeof d.kurAyarlari === "object") {
          const bm = d.kurAyarlari.modlar || {};
          const bs = d.kurAyarlari.sabit || {};
          const yeniMod = {
            usdTrySabit: Boolean(bm.usdTrySabit),
            sarTrySabit: Boolean(bm.sarTrySabit),
            usdSarSabit: Boolean(bm.usdSarSabit),
          };
          let mevcutMod = {
            usdTrySabit: false,
            sarTrySabit: false,
            usdSarSabit: false,
          };
          let mevcutSabit: {
            usdKur?: number;
            sarKur?: number;
            usdSarKur?: number;
          } = {};
          try {
            const hm = localStorage.getItem("nurusiyah_kur_modlari_v2");
            if (hm) mevcutMod = { ...mevcutMod, ...JSON.parse(hm) };
            const hs = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
            if (hs) mevcutSabit = JSON.parse(hs);
          } catch {}

          const modDegisti =
            mevcutMod.usdTrySabit !== yeniMod.usdTrySabit ||
            mevcutMod.sarTrySabit !== yeniMod.sarTrySabit ||
            mevcutMod.usdSarSabit !== yeniMod.usdSarSabit;
          const sabitDegisti =
            (bs.usdKur !== undefined &&
              Number(mevcutSabit.usdKur) !== Number(bs.usdKur)) ||
            (bs.sarKur !== undefined &&
              Number(mevcutSabit.sarKur) !== Number(bs.sarKur)) ||
            (bs.usdSarKur !== undefined &&
              Number(mevcutSabit.usdSarKur) !== Number(bs.usdSarKur));

          if (modDegisti || sabitDegisti) {
            const guncelSabit = {
              usdKur:
                bs.usdKur !== undefined
                  ? Number(bs.usdKur)
                  : mevcutSabit.usdKur,
              sarKur:
                bs.sarKur !== undefined
                  ? Number(bs.sarKur)
                  : mevcutSabit.sarKur,
              usdSarKur:
                bs.usdSarKur !== undefined
                  ? Number(bs.usdSarKur)
                  : mevcutSabit.usdSarKur,
            };
            localStorage.setItem(
              "nurusiyah_kur_modlari_v2",
              JSON.stringify(yeniMod)
            );
            localStorage.setItem(
              "nurusiyah_sabit_kurlar_v2",
              JSON.stringify(guncelSabit)
            );
            setKurModlari(yeniMod);
            if (yeniMod.usdTrySabit && guncelSabit.usdKur) {
              setUsdKur(guncelSabit.usdKur);
            }
            if (yeniMod.usdSarSabit && guncelSabit.usdSarKur) {
              setUsdSarKur(guncelSabit.usdSarKur);
            }
            if (yeniMod.sarTrySabit && guncelSabit.sarKur) {
              setSarKur(guncelSabit.sarKur);
            }
          }
        } else if (
          ilkAcilis &&
          (localStorage.getItem("nurusiyah_kur_modlari_v2") ||
            localStorage.getItem("nurusiyah_sabit_kurlar_v2"))
        ) {
          yerelVeriyiBulutaIt = true;
        }

        if (d.kalemAdetV1 && typeof d.kalemAdetV1 === "object") {
          const bulutAdet = d.kalemAdetV1 as Record<string, number>;
          let mevcutAdet: Record<string, number> = {};
          try {
            const ha = localStorage.getItem("nurusiyah_kalem_adet_v1");
            if (ha) mevcutAdet = JSON.parse(ha) || {};
          } catch {}
          const anahtarlar = new Set([
            ...Object.keys(bulutAdet),
            ...Object.keys(mevcutAdet),
          ]);
          let adetDegisti = false;
          anahtarlar.forEach((k) => {
            if (bulutAdet[k] !== mevcutAdet[k]) adetDegisti = true;
          });
          if (adetDegisti) {
            localStorage.setItem(
              "nurusiyah_kalem_adet_v1",
              JSON.stringify(bulutAdet)
            );
            window.dispatchEvent(
              new CustomEvent("nurusiyah:kalem-adet-senkron", {
                detail: bulutAdet,
              })
            );
          }
        } else if (ilkAcilis) {
          try {
            const yerelAdet = JSON.parse(
              localStorage.getItem("nurusiyah_kalem_adet_v1") || "{}"
            );
            if (yerelAdet && Object.keys(yerelAdet).length > 0) {
              yerelVeriyiBulutaIt = true;
            }
          } catch {}
        }

        bulutIlkOkumaTamamRef.current = true;

        if (yerelVeriyiBulutaIt) {
          const kTurlar = Array.isArray(d.turlar)
            ? d.turlar
            : JSON.parse(localStorage.getItem("nurusiyah_turlar_v3") || "[]");
          const kSilinen = Array.isArray(d.silinenTurlar)
            ? d.silinenTurlar
            : JSON.parse(localStorage.getItem("nurusiyah_silinen_turlar_v3") || "[]");
          const kUmreciler = Array.isArray(d.umreciler)
            ? d.umreciler
            : JSON.parse(localStorage.getItem("nurusiyah_umreciler_v3") || "[]");
          const kKasa = Array.isArray(d.kasa)
            ? d.kasa
            : JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
          await bulutaYaz(
            kTurlar,
            kSilinen,
            kUmreciler,
            kKasa,
            itilecekSablonlar,
            itilecekOdalama,
            itilecekKilitler
          );
        }
        setBulutDurumu("Senkron (Canlı)");
        setTimeout(() => {
          uzaktanGuncelleniyorRef.current = false;
        }, 400);
      } else if (ilkAcilis) {
        bulutIlkOkumaTamamRef.current = true;
        const kTurlar = JSON.parse(
          localStorage.getItem("nurusiyah_turlar_v3") ||
            JSON.stringify(VARSAYILAN_TURLAR)
        );
        const kSilinen = JSON.parse(
          localStorage.getItem("nurusiyah_silinen_turlar_v3") || "[]"
        );
        const kUmreciler = JSON.parse(
          localStorage.getItem("nurusiyah_umreciler_v3") || "[]"
        );
        const kKasa = JSON.parse(
          localStorage.getItem("nurusiyah_kasa_v2") || "[]"
        );
        await bulutaYaz(
          kTurlar,
          kSilinen,
          kUmreciler,
          kKasa,
          undefined,
          odalamaHaritasiRef.current,
          kilitliOdalarHaritasiRef.current
        );
      }
    } catch {
      setBulutDurumu("Çevrimdışı (Yerel)");
    }
  }, []);

  useEffect(() => {
    const kayitliTurlar = localStorage.getItem("nurusiyah_turlar_v3");
    const kayitliSilinenler = localStorage.getItem("nurusiyah_silinen_turlar_v3");
    const kayitliUmreciler = localStorage.getItem("nurusiyah_umreciler_v3");
    const kayitliKasa = localStorage.getItem("nurusiyah_kasa_v2");
    const { odalama, kilitler } = yerelOdalariOku();
    odalamaHaritasiRef.current = odalama;
    kilitliOdalarHaritasiRef.current = kilitler;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate app data from browser storage.
    setOdalamaHaritasi(odalama);
    setKilitliOdalarHaritasi(kilitler);
    if (kayitliTurlar) setTurlar(JSON.parse(kayitliTurlar));
    if (kayitliSilinenler) setSilinenTurlar(JSON.parse(kayitliSilinenler));
    if (kayitliUmreciler) setUmreciler(JSON.parse(kayitliUmreciler));
    if (kayitliKasa) {
      try {
        const islemler: unknown = JSON.parse(kayitliKasa);
        // Hydrate the overview's cash total from persisted transactions.
        if (Array.isArray(islemler)) setKasaAramaListesi(islemler as Islem[]);
      } catch {
        setKasaAramaListesi([]);
      }
    }
    setYuklendi(true);
  }, []);

  useEffect(() => {
    if (acilisGoster || !yuklendi) return;
    buluttanCek(true);
    const senkronZamanlayici = setInterval(() => buluttanCek(false), 10000);
    return () => clearInterval(senkronZamanlayici);
  }, [acilisGoster, yuklendi, buluttanCek]);

  useEffect(() => {
    const kasaDegisti = (event: Event) => {
      const islemler = (event as CustomEvent<Islem[]>).detail;
      if (Array.isArray(islemler)) setKasaAramaListesi(islemler);
    };
    window.addEventListener("nurusiyah:kasa-guncellendi", kasaDegisti);
    return () => window.removeEventListener("nurusiyah:kasa-guncellendi", kasaDegisti);
  }, []);

  useEffect(() => {
    if (yuklendi && bulutIlkOkumaTamamRef.current) {
      localStorage.setItem("nurusiyah_turlar_v3", JSON.stringify(turlar));
      localStorage.setItem(
        "nurusiyah_silinen_turlar_v3",
        JSON.stringify(silinenTurlar)
      );
      localStorage.setItem("nurusiyah_umreciler_v3", JSON.stringify(umreciler));

      if (!uzaktanGuncelleniyorRef.current) {
        bulutaYaz(turlar, silinenTurlar, umreciler);
      }
    }
  }, [turlar, silinenTurlar, umreciler, yuklendi]);

  const kurlariCek = useCallback(async () => {
    setKurGuncelleniyor(true);
    try {
      let tryOrani = 0;
      let sarOrani = 0;
      try {
        const yanit = await fetch(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json?t=${Date.now()}`,
          { cache: "no-store" }
        );
        const veri = await yanit.json();
        if (veri?.usd?.try && veri?.usd?.sar) {
          tryOrani = Number(veri.usd.try);
          sarOrani = Number(veri.usd.sar);
        }
      } catch {
        const yedekYanit = await fetch("https://open.er-api.com/v6/latest/USD", {
          cache: "no-store",
        });
        const yedekVeri = await yedekYanit.json();
        if (yedekVeri?.rates?.TRY && yedekVeri?.rates?.SAR) {
          tryOrani = Number(yedekVeri.rates.TRY);
          sarOrani = Number(yedekVeri.rates.SAR);
        }
      }

      if (tryOrani > 0 && sarOrani > 0) {
        let modlar = kurModlari;
        let sabitDegerler: { usdKur?: number; sarKur?: number; usdSarKur?: number } = {};
        try {
          const hamMod = localStorage.getItem("nurusiyah_kur_modlari_v2");
          if (hamMod) modlar = { ...modlar, ...JSON.parse(hamMod) };
          sabitDegerler = JSON.parse(
            localStorage.getItem("nurusiyah_sabit_kurlar_v2") || "{}"
          );
        } catch {}

        const sabitUsd = Number(sabitDegerler.usdKur) || usdKur;
        const sabitSar = Number(sabitDegerler.sarKur) || sarKur;
        const sabitUsdSar = Number(sabitDegerler.usdSarKur) || usdSarKur;

        const guncelUsd = modlar.usdTrySabit ? sabitUsd : Number(tryOrani.toFixed(2));
        const guncelUsdSar = modlar.usdSarSabit
          ? sabitUsdSar
          : Number(sarOrani.toFixed(2));

        if (!modlar.usdTrySabit) setUsdKur(guncelUsd);
        else setUsdKur(sabitUsd);

        if (!modlar.usdSarSabit) setUsdSarKur(guncelUsdSar);
        else setUsdSarKur(sabitUsdSar);

        if (!modlar.sarTrySabit) {
          const oran = guncelUsdSar > 0 ? guncelUsdSar : sarOrani;
          setSarKur(Number((guncelUsd / oran).toFixed(2)));
        } else {
          setSarKur(sabitSar);
        }

        const simdi = new Date();
        setSonKurSaati(
          simdi.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
        );
      }
    } catch {
      setSonKurSaati("Bağlantı Hatası");
    } finally {
      setKurGuncelleniyor(false);
    }
  }, [kurModlari]);

  useEffect(() => {
    if (acilisGoster) return;
    if (kurModlari.usdTrySabit && kurModlari.sarTrySabit && kurModlari.usdSarSabit) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch exchange rates after splash completes.
    kurlariCek();
    const zamanlayici = setInterval(kurlariCek, 30 * 60 * 1000);
    return () => clearInterval(zamanlayici);
  }, [acilisGoster, kurlariCek, kurModlari]);

  const merkezEkleModuDegistir = (yeniMod: boolean) => {
    titresimVer(12);
    setMerkezEkleModu(yeniMod);
    localStorage.setItem(
      "nurusiyah_merkez_ekle_modu_v1",
      yeniMod ? "yeni" : "klasik"
    );
    if (!yeniMod && aktifSekme === "yeni") {
      navigasyonKaydet({ sekme: "genel-bakis", turDetayId: null });
    }
    setYedekMesaji(
      yeniMod
        ? 'Yeni düzen aktif: Ortada "+ Yeni" merkezi açıldı.'
        : "Klasik 6 sekmeli düzene geçildi."
    );
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const yeniDuzenSecimiTamamla = (yeniKullan: boolean) => {
    localStorage.setItem("nurusiyah_yeni_duzen_popup_v1", "1");
    setYeniDuzenPopupAcik(false);
    merkezEkleModuDegistir(yeniKullan);
  };

  const sekmeyeGec = (yeniSekmeId: string) => {
    titresimVer(14);
    const guncelleme: Partial<NavigasyonDurumu> = {
      sekme: yeniSekmeId,
      eksikFiltre: false,
    };

    if (!sekmeHafizasi.turlar) {
      guncelleme.turDetayId = null;
      if (yeniSekmeId === "turlar") {
        guncelleme.turAlt = "aktif";
      }
    }
    if (yeniSekmeId === "yeni") {
      if (pasaportTaramaAktifVeyaTaslakVarMi()) {
        guncelleme.yeniAlt = "yolcu";
        altSekmeyeGit("pasaport-tara");
      }
    } else if (yeniSekmeId === "umreciler") {
      if (!merkezEkleModu && pasaportTaramaAktifVeyaTaslakVarMi()) {
        guncelleme.umreciMod = "kayit-al";
        altSekmeyeGit("pasaport-tara");
      } else if (!sekmeHafizasi.umreciler) {
        guncelleme.umreciMod = "liste";
      }
    } else if (yeniSekmeId === "kasa" && !sekmeHafizasi.kasa) {
      guncelleme.kasaAlt = "rapor";
    } else if (yeniSekmeId === "yazdir" && !sekmeHafizasi.yazdir) {
      setYazdirCiktiModu("yolcu-listesi");
    } else if (yeniSekmeId === "ayarlar" && !sekmeHafizasi.ayarlar) {
      guncelleme.ayarlarAlt = "menu";
    }

    navigasyonKaydet(guncelleme);
    if (bulutGecikmeRef.current) clearTimeout(bulutGecikmeRef.current);
    bulutGecikmeRef.current = setTimeout(() => buluttanCek(false), 450);
  };

  const anaSayfayaSifirla = () => {
    titresimVer(14);
    const baslangicDurumu: NavigasyonDurumu = {
      sekme: "genel-bakis",
      turDetayId: null,
      turAlt: "aktif",
      kasaAlt: "rapor",
      umreciMod: "liste",
      yeniAlt: "tur",
      ayarlarAlt: "menu",
      eksikFiltre: false,
    };
    durumuUygula(baslangicDurumu);
    setNavGecmis({ yigin: [baslangicDurumu], indeks: 0 });
    buluttanCek(false);
  };

  useEffect(() => {
    const track = pagerTrackRef.current;
    if (!track) return;
    if (seciliTurDetayId !== null) {
      const turSayfa = track.children[1] as HTMLElement | undefined;
      if (turSayfa) turSayfa.scrollTop = 0;
      return;
    }
    const zamanlayici = setTimeout(() => {
      Array.from(track.children).forEach((sayfa, idx) => {
        if (idx !== suAnkiSekmeIndex) {
          (sayfa as HTMLElement).scrollTop = 0;
        }
      });
    }, 320);
    return () => clearTimeout(zamanlayici);
  }, [aktifSekme, seciliTurDetayId, suAnkiSekmeIndex]);

  const kulpTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    kulpBaslangicXRef.current = e.touches[0].clientX;
    kulpHareketEttiRef.current = false;
    kulpGuncelXRef.current = menuAcik ? PANEL_GENISLIK : 0;
  };

  const kulpTouchMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (kulpBaslangicXRef.current === null) return;
    const delta = e.touches[0].clientX - kulpBaslangicXRef.current;
    if (Math.abs(delta) > 6) {
      kulpHareketEttiRef.current = true;
    }
    const taban = menuAcik ? PANEL_GENISLIK : 0;
    const yeniX = Math.max(0, Math.min(PANEL_GENISLIK, taban + delta));
    kulpGuncelXRef.current = yeniX;
    panelPozisyonuUygula(yeniX, false);
  };

  const kulpTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (kulpHareketEttiRef.current) {
      const esik = menuAcik ? PANEL_GENISLIK * 0.65 : PANEL_GENISLIK * 0.35;
      const acilsinMi = kulpGuncelXRef.current > esik;
      if (acilsinMi !== menuAcik) {
        titresimVer(16);
      }
      setMenuAcik(acilsinMi);
      panelPozisyonuUygula(acilsinMi ? PANEL_GENISLIK : 0, true);
    }
    kulpBaslangicXRef.current = null;
  };

  const kulpClick = () => {
    if (kulpHareketEttiRef.current) {
      kulpHareketEttiRef.current = false;
      return;
    }
    titresimVer(14);
    setMenuAcik((prev) => !prev);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const hedef = e.target as HTMLElement;
    const yatayKutu = hedef.closest(".overflow-x-auto") as HTMLElement | null;
    const yatayKutuKayiyorMu =
      yatayKutu && yatayKutu.scrollWidth > yatayKutu.clientWidth + 4;

    if (
      yatayKutuKayiyorMu ||
      hedef.closest("input") ||
      hedef.closest("select") ||
      hedef.closest("textarea") ||
      hedef.closest("[draggable='true']")
    ) {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
    yatayKaydirmaKilitRef.current = null;
    pagerDeltaXRef.current = 0;
  };

  const handleTouchCancel = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pagerPozisyonuUygula(0, true);
    pagerDeltaXRef.current = 0;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    yatayKaydirmaKilitRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;

    const deltaX = e.touches[0].clientX - touchStartXRef.current;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;

    if (yatayKaydirmaKilitRef.current === null) {
      if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
        yatayKaydirmaKilitRef.current = Math.abs(deltaX) > Math.abs(deltaY) * 1.05;
      }
    }

    if (!yatayKaydirmaKilitRef.current) return;

    if (yanPanelModu !== "kapali" && menuAcik) {
      if (deltaX < 0) {
        const yeniX = Math.max(0, PANEL_GENISLIK + deltaX);
        kulpGuncelXRef.current = yeniX;
        panelPozisyonuUygula(yeniX, false);
      }
      return;
    }

    if (yanPanelModu !== "kapali" && suAnkiSekmeIndex === 0 && deltaX > 0) {
      const yeniX = Math.min(PANEL_GENISLIK, deltaX);
      kulpGuncelXRef.current = yeniX;
      panelPozisyonuUygula(yeniX, false);
      return;
    }

    if (aktifSekme === "turlar" && seciliTurDetayId) return;

    let efektifDelta = deltaX;
    if (suAnkiSekmeIndex === sekmeSirasi.length - 1 && deltaX < 0) {
      efektifDelta = deltaX * 0.25;
    }

    pagerDeltaXRef.current = efektifDelta;

    if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(() => {
      pagerPozisyonuUygula(efektifDelta, false);
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (touchStartXRef.current === null || touchStartYRef.current === null) {
      return;
    }

    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;

    if (
      yanPanelModu !== "kapali" &&
      yatayKaydirmaKilitRef.current &&
      (menuAcik || (suAnkiSekmeIndex === 0 && deltaX > 0))
    ) {
      const esik = menuAcik ? PANEL_GENISLIK * 0.65 : PANEL_GENISLIK * 0.35;
      const acilsinMi = kulpGuncelXRef.current > esik;
      if (acilsinMi !== menuAcik) titresimVer(16);
      setMenuAcik(acilsinMi);
      panelPozisyonuUygula(acilsinMi ? PANEL_GENISLIK : 0, true);
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      yatayKaydirmaKilitRef.current = null;
      return;
    }

    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
    const yatayKaydirmaMi =
      yatayKaydirmaKilitRef.current ??
      (Math.abs(deltaX) > 18 && Math.abs(deltaX) > Math.abs(deltaY) * 1.1);

    const gecenSureMs = Math.max(1, Date.now() - touchStartTimeRef.current);
    const kaydirmaHizi = Math.abs(deltaX) / gecenSureMs;
    const hizliKaydirma = kaydirmaHizi > 0.22 && Math.abs(deltaX) > 22;
    const gecisEsigi = Math.min(52, ekranGenisligi * 0.13);
    const gecisYeterli = Math.abs(deltaX) > gecisEsigi || hizliKaydirma;

    if (
      yatayKaydirmaMi &&
      !menuAcik &&
      !(aktifSekme === "turlar" && seciliTurDetayId)
    ) {
      if (deltaX < 0 && gecisYeterli && suAnkiSekmeIndex < sekmeSirasi.length - 1) {
        sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex + 1]);
      } else if (deltaX > 0 && gecisYeterli && suAnkiSekmeIndex > 0) {
        sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex - 1]);
      } else {
        pagerPozisyonuUygula(0, true);
      }
    } else {
      pagerPozisyonuUygula(0, true);
    }

    pagerDeltaXRef.current = 0;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    yatayKaydirmaKilitRef.current = null;
  };

  const handleFormEnterGecis = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    const hedef = e.target as HTMLElement;
    if (!hedef || hedef.tagName !== "INPUT") return;

    const inputEl = hedef as HTMLInputElement;
    if (
      inputEl.type === "submit" ||
      inputEl.type === "button" ||
      inputEl.type === "checkbox" ||
      inputEl.type === "radio" ||
      inputEl.type === "file"
    ) {
      return;
    }

    const form = inputEl.closest("form");
    if (!form) return;

    const kutular = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "input:not([type='hidden']):not([type='checkbox']):not([type='radio']):not([type='file']):not([type='submit']):not([type='button']):not(:disabled), select:not(:disabled), textarea:not(:disabled)"
      )
    ).filter((el) => el.offsetParent !== null);

    const suAnkiIndeks = kutular.indexOf(inputEl);
    if (suAnkiIndeks > -1 && suAnkiIndeks < kutular.length - 1) {
      e.preventDefault();
      const sonraki = kutular[suAnkiIndeks + 1];
      sonraki.focus();
      if ("select" in sonraki && typeof sonraki.select === "function") {
        try {
          sonraki.select();
        } catch {
          // Date gibi inputlarda select desteklenmez, sessiz geç
        }
      }
    }
  };

  const handleTurKaydet = (paket: TurPaketi, duzenlemeMi: boolean) => {
    if (duzenlemeMi) {
      const eskiTur = turlar.find((t) => t.id === paket.id);
      setTurlar(turlar.map((t) => (t.id === paket.id ? paket : t)));
      if (!eskiTur) return;

      const standartFiyatBul = (turObj: TurPaketi, u: Umreci) => {
        let taban =
          u.odaTipi === "2 Kişilik"
            ? turObj.fiyat2Li
            : u.odaTipi === "3 Kişilik"
            ? turObj.fiyat3Lu
            : u.odaTipi === "4 Kişilik"
            ? turObj.fiyat4Lu
            : 0;
        if (u.yolcuTipi === "Bebek") {
          taban = turObj.fiyatBebek ?? Math.round(turObj.fiyat4Lu * 0.45);
        } else if (u.yolcuTipi === "Çocuk") {
          taban = turObj.fiyatCocuk ?? Math.round(turObj.fiyat4Lu * 0.75);
        }
        return Math.max(0, taban);
      };

      const guncelUmreciler = umreciler.map((u) => {
        if (u.turId !== paket.id || u.ucretsizMi) return u;
        const eskiStandart = standartFiyatBul(eskiTur, u);
        const yeniStandart = standartFiyatBul(paket, u);
        // Sadece eski standart liste fiyatıyla birebir eşleşenleri güncelle; pazarlıklı veya boş (0) fiyatları koru
        if (eskiStandart <= 0 || u.toplamTutar !== eskiStandart) return u;
        const yeniOdenen =
          yeniStandart > 0 ? Math.min(yeniStandart, u.odenenTutar) : u.odenenTutar;
        const guncelU = {
          ...u,
          toplamTutar: yeniStandart,
          odenenTutar: yeniOdenen,
        };
        if (yeniOdenen < u.odenenTutar) {
          kasaTahsilatKaydiniEsitle(
            u,
            guncelU,
            yeniOdenen - u.odenenTutar,
            yeniOdenen,
            false
          );
        }
        return guncelU;
      });
      setUmreciler(guncelUmreciler);
    } else {
      setTurlar([paket, ...turlar]);
    }
  };

  const handleTurSil = (turId: number) => {
    const silinecek = turlar.find((t) => t.id === turId);
    if (!silinecek) return;
    setTurlar(turlar.filter((t) => t.id !== turId));
    setSilinenTurlar([silinecek, ...silinenTurlar]);
  };

  const handleTurGeriYukle = (turId: number) => {
    const geriAlinacak = silinenTurlar.find((t) => t.id === turId);
    if (!geriAlinacak) return;
    setSilinenTurlar(silinenTurlar.filter((t) => t.id !== turId));
    setTurlar([geriAlinacak, ...turlar]);
  };

  const handleTurKaliciSil = (turId: number) => {
    setSilinenTurlar(silinenTurlar.filter((t) => t.id !== turId));
  };

  const handleUmreciEkle = (yeni: Umreci) => {
    titresimVer([15, 25, 15]);
    setUmreciler([yeni, ...umreciler]);
  };

  const handleTopluUmreciEkle = (
    yeniler: Umreci[],
    guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[]
  ) => {
    titresimVer([15, 25, 15]);
    setUmreciler((prev) => {
      const guncellenmisListe = prev.map((u) => {
        const eslesen = guncellenecekler.find(
          (g) => g.id === u.id && (g.turId === undefined || g.turId === u.turId)
        );
        if (!eslesen) return u;
        const yeniToplam =
          eslesen.toplamTutar !== undefined ? Number(eslesen.toplamTutar) : u.toplamTutar;
        const yeniOdenen =
          eslesen.odenenTutar !== undefined
            ? yeniToplam > 0
              ? Math.min(yeniToplam, Math.max(0, Number(eslesen.odenenTutar)))
              : Math.max(0, Number(eslesen.odenenTutar))
            : yeniToplam > 0
            ? Math.min(yeniToplam, u.odenenTutar)
            : u.odenenTutar;
        const yeniPasaportNo = eslesen.pasaportNo || u.pasaportNo;

        return {
          ...u,
          adSoyad: eslesen.adSoyad || u.adSoyad,
          pasaportNo: yeniPasaportNo,
          tcNo: eslesen.tcNo || u.tcNo,
          telefon: eslesen.telefon || u.telefon,
          odaTipi: eslesen.odaTipi || u.odaTipi,
          cantaTeslim:
            eslesen.cantaTeslim !== undefined ? eslesen.cantaTeslim : u.cantaTeslim,
          dogumTarihi: eslesen.dogumTarihi || u.dogumTarihi,
          cinsiyet: eslesen.cinsiyet || u.cinsiyet,
          uyruk: eslesen.uyruk || u.uyruk,
          pasaportVerilisTarihi:
            eslesen.pasaportVerilisTarihi || u.pasaportVerilisTarihi,
          pasaportGecerlilikTarihi:
            eslesen.pasaportGecerlilikTarihi || u.pasaportGecerlilikTarihi,
          yolcuTipi: eslesen.yolcuTipi || u.yolcuTipi,
          pnrKodu: eslesen.pnrKodu || u.pnrKodu,
          hocaMi: eslesen.hocaMi !== undefined ? eslesen.hocaMi : u.hocaMi,
          referansKisiMi:
            eslesen.referansKisiMi !== undefined
              ? eslesen.referansKisiMi
              : u.referansKisiMi,
          hocaOzelPrimUsd:
            eslesen.hocaOzelPrimUsd !== undefined
              ? eslesen.hocaOzelPrimUsd
              : u.hocaOzelPrimUsd,
          referansHoca:
            eslesen.referansHoca !== undefined
              ? eslesen.referansHoca
              : u.referansHoca,
          referansOzelPrimUsd:
            eslesen.referansOzelPrimUsd !== undefined
              ? eslesen.referansOzelPrimUsd
              : u.referansOzelPrimUsd,
          ucretsizMi:
            eslesen.ucretsizMi !== undefined ? eslesen.ucretsizMi : u.ucretsizMi,
          indirimUsd:
            eslesen.indirimUsd !== undefined ? eslesen.indirimUsd : u.indirimUsd,
          toplamTutar: yeniToplam,
          odenenTutar: yeniOdenen,
          pasaportTeslim: Boolean(
            yeniPasaportNo || eslesen.pasaportTeslim || u.pasaportTeslim
          ),
        };
      });

      // Aynı tura aynı pasaport / T.C. veya ID ile mükerrer eklemeyi engelle
      const benzersizYeniler = yeniler.filter((yeni, idx, arr) => {
        const pas = (yeni.pasaportNo || "").trim().toUpperCase();
        const tc = (yeni.tcNo || "").trim();
        const ayniTurdeVar = guncellenmisListe.some(
          (m) =>
            m.id === yeni.id ||
            (m.turId === yeni.turId &&
              ((pas && (m.pasaportNo || "").trim().toUpperCase() === pas) ||
                (tc && (m.tcNo || "").trim() === tc)))
        );
        if (ayniTurdeVar) return false;
        const oncekiIndex = arr.findIndex(
          (x) =>
            x.turId === yeni.turId &&
            ((pas && (x.pasaportNo || "").trim().toUpperCase() === pas) ||
              (tc && (x.tcNo || "").trim() === tc))
        );
        return oncekiIndex === -1 || oncekiIndex === idx;
      });

      return [...benzersizYeniler, ...guncellenmisListe];
    });
  };

  const kasaMetinNorm = (s: string) =>
    (s || "")
      .replace(/[İIı]/g, "i")
      .replace(/[Ğğ]/g, "g")
      .replace(/[Üü]/g, "u")
      .replace(/[Şş]/g, "s")
      .replace(/[Öö]/g, "o")
      .replace(/[Çç]/g, "c")
      .toLowerCase()
      .trim();

  const kasaTahsilatKaydiniEsitle = (
    eskiYolcu: Umreci,
    yeniYolcu: Umreci,
    farkUsd: number,
    yeniOdenenUsd: number,
    yoksaOlustur: boolean
  ): Islem[] | null => {
    let mevcutKasa: Islem[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
      if (Array.isArray(parsed)) mevcutKasa = parsed;
    } catch {
      mevcutKasa = [];
    }

    const eskiTurAdi =
      turlar.find((t) => t.id === eskiYolcu.turId)?.ad || "Umre Turu";
    const yeniTurAdi =
      turlar.find((t) => t.id === yeniYolcu.turId)?.ad || eskiTurAdi;

    const eskiAdNorm = kasaMetinNorm(eskiYolcu.adSoyad);
    const yeniAdNorm = kasaMetinNorm(yeniYolcu.adSoyad);
    const eskiTurNorm = kasaMetinNorm(eskiTurAdi);
    const yeniTurNorm = kasaMetinNorm(yeniTurAdi);

    const adCikar = (aciklamaMetin: string) =>
      kasaMetinNorm(
        (aciklamaMetin || "")
          .replace(/\s+Tur Ödemesi$/i, "")
          .replace(/\s+Ödeme Düzeltme \/ İade$/i, "")
      );

    const yolcuyaAitTahsilatMi = (item: Islem) => {
      const tahsilatTuru =
        item.yontem === "Tahsilat" || item.kategori === "Ödeme İadesi";
      if (!tahsilatTuru) return false;
      if (item.umreciId !== undefined) return item.umreciId === eskiYolcu.id;
      const itemAd = adCikar(item.aciklama);
      const itemTur = kasaMetinNorm(item.tur);
      return (
        (itemAd === eskiAdNorm || itemAd === yeniAdNorm) &&
        (itemTur === eskiTurNorm || itemTur === yeniTurNorm)
      );
    };

    const eslesenler = mevcutKasa.filter(yolcuyaAitTahsilatMi);

    if (eslesenler.length === 0) {
      if (!yoksaOlustur || farkUsd <= 0) return null;
      const yeniKayit: Islem = {
        id: Date.now(),
        tarih: new Date().toLocaleDateString("tr-TR"),
        tip: "Gelir",
        kategori: "Umreci Tur Tahsilatı",
        aciklama: yeniYolcu.adSoyad + " Tur Ödemesi",
        tur: yeniTurAdi,
        tutar: Math.abs(farkUsd),
        doviz: "USD",
        yontem: "Tahsilat",
        umreciId: yeniYolcu.id,
        arsivlendi: false,
      };
      const yeniListe = [yeniKayit, ...mevcutKasa];
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
      window.dispatchEvent(
        new CustomEvent("nurusiyah:kasa-senkron", { detail: yeniListe })
      );
      setKasaAramaListesi(yeniListe);
      return yeniListe;
    }

    const mevcutNetUsd = eslesenler.reduce((acc, item) => {
      const tutarUsd =
        item.doviz === "TL"
          ? usdKur > 0
            ? item.tutar / usdKur
            : item.tutar
          : item.doviz === "SAR"
          ? usdKur > 0
            ? (item.tutar * sarKur) / usdKur
            : item.tutar
          : item.tutar;
      return acc + (item.tip === "Gelir" ? tutarUsd : -tutarUsd);
    }, 0);

    const hedefTutarUsd =
      farkUsd !== 0
        ? Math.max(0, Number((mevcutNetUsd + farkUsd).toFixed(2)))
        : Math.max(0, Number(mevcutNetUsd.toFixed(2)));
    const sinirliHedefUsd =
      farkUsd < 0 ? Math.min(yeniOdenenUsd, hedefTutarUsd) : hedefTutarUsd;

    const eslesenIdSet = new Set(eslesenler.map((x) => x.id));
    const anaKayit = eslesenler[0];
    const digerleri = mevcutKasa.filter((x) => !eslesenIdSet.has(x.id));

    let yeniListe: Islem[];
    if (sinirliHedefUsd <= 0) {
      yeniListe = digerleri;
    } else {
      const guncelKayit: Islem = {
        ...anaKayit,
        tarih:
          farkUsd !== 0
            ? new Date().toLocaleDateString("tr-TR")
            : anaKayit.tarih,
        tip: "Gelir",
        kategori: "Umreci Tur Tahsilatı",
        aciklama: yeniYolcu.adSoyad + " Tur Ödemesi",
        tur: yeniTurAdi,
        tutar: sinirliHedefUsd,
        doviz: "USD",
        yontem: "Tahsilat",
        umreciId: yeniYolcu.id,
      };
      const ilkIndex = mevcutKasa.findIndex((x) => x.id === anaKayit.id);
      const eklemeYeri = Math.min(Math.max(0, ilkIndex), digerleri.length);
      yeniListe = [
        ...digerleri.slice(0, eklemeYeri),
        guncelKayit,
        ...digerleri.slice(eklemeYeri),
      ];
    }

    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
    window.dispatchEvent(
      new CustomEvent("nurusiyah:kasa-senkron", { detail: yeniListe })
    );
    setKasaAramaListesi(yeniListe);
    return yeniListe;
  };

  const handleUmreciGuncelle = (guncel: Umreci) => {
    const sinirliOdenen = guncel.ucretsizMi
      ? 0
      : guncel.toplamTutar > 0
      ? Math.min(guncel.toplamTutar, Math.max(0, Number(guncel.odenenTutar)))
      : Math.max(0, Number(guncel.odenenTutar));

    const eskiYolcu = umreciler.find((u) => u.id === guncel.id);
    const guncelYolcu = { ...guncel, odenenTutar: sinirliOdenen };

    if (eskiYolcu) {
      const odenenDustuMu = sinirliOdenen < eskiYolcu.odenenTutar;
      const kimlikVeyaTurDegistiMi =
        eskiYolcu.adSoyad !== guncelYolcu.adSoyad ||
        eskiYolcu.turId !== guncelYolcu.turId;

      if (odenenDustuMu || kimlikVeyaTurDegistiMi) {
        kasaTahsilatKaydiniEsitle(
          eskiYolcu,
          guncelYolcu,
          odenenDustuMu ? sinirliOdenen - eskiYolcu.odenenTutar : 0,
          sinirliOdenen,
          false
        );
      }
    }

    setUmreciler((prev) =>
      prev.map((u) => (u.id === guncel.id ? guncelYolcu : u))
    );
  };

  const handleTopluPnrAta = (turId: number, pnrKodu: string) => {
    setUmreciler(
      umreciler.map((u) =>
        u.turId === turId ? { ...u, pnrKodu: pnrKodu.toUpperCase() } : u
      )
    );
  };

  const handleOdemeEkle = (umreciId: number, tutarUsd: number) => {
    const yolcu = umreciler.find((u) => u.id === umreciId);
    if (!yolcu || tutarUsd === 0) return;

    const yeniOdenen =
      yolcu.toplamTutar > 0
        ? Math.min(yolcu.toplamTutar, Math.max(0, yolcu.odenenTutar + tutarUsd))
        : Math.max(0, yolcu.odenenTutar + tutarUsd);
    const gercekFark = yeniOdenen - yolcu.odenenTutar;

    if (gercekFark === 0) return;

    titresimVer([15, 25, 15]);
    const guncelYolcu = { ...yolcu, odenenTutar: yeniOdenen };
    const guncelUmreciler = umreciler.map((u) =>
      u.id === umreciId ? guncelYolcu : u
    );

    const yeniKasaListesi = kasaTahsilatKaydiniEsitle(
      yolcu,
      guncelYolcu,
      gercekFark,
      yeniOdenen,
      true
    );

    setUmreciler(guncelUmreciler);
    bulutaYaz(
      turlar,
      silinenTurlar,
      guncelUmreciler,
      yeniKasaListesi ?? undefined
    );
  };

  const handleKasaGuncelle = (yeniKasaListesi: Islem[]) => {
    titresimVer(15);
    sonKayitZamaniRef.current = Date.now();
    setKasaAramaListesi(yeniKasaListesi);
    bulutaYaz(turlar, silinenTurlar, umreciler, yeniKasaListesi);
  };

  const handleSablonGuncelle = (yeniSablonListesi: unknown[]) => {
    titresimVer(12);
    sonKayitZamaniRef.current = Date.now();
    bulutaYaz(turlar, silinenTurlar, umreciler, undefined, yeniSablonListesi);
  };

  const handleKalemAdetGuncelle = (yeniAdetler: Record<string, number>) => {
    sonKayitZamaniRef.current = Date.now();
    localStorage.setItem(
      "nurusiyah_kalem_adet_v1",
      JSON.stringify(yeniAdetler)
    );
    bulutaYaz(turlar, silinenTurlar, umreciler);
  };

  const kurAyariniBulutaIsle = (gecikmeli = false) => {
    sonKayitZamaniRef.current = Date.now();
    if (kurKayitZamanlayiciRef.current) {
      clearTimeout(kurKayitZamanlayiciRef.current);
    }
    if (gecikmeli) {
      kurKayitZamanlayiciRef.current = setTimeout(() => {
        bulutaYaz(turlar, silinenTurlar, umreciler);
      }, 600);
    } else {
      bulutaYaz(turlar, silinenTurlar, umreciler);
    }
  };

  const handleOdalamaGuncelle = (
    turId: number,
    yeniOdalar: OdaKarti[],
    yeniKilitler?: Record<number, boolean>,
    sehir: "mekke" | "medine" = "mekke"
  ) => {
    titresimVer(10);
    const mekkeAnahtar = String(turId);
    const medineAnahtar = `${turId}_medine`;

    const guncelOdalama: Record<string, OdaKarti[]> =
      sehir === "mekke"
        ? {
            ...odalamaHaritasiRef.current,
            [mekkeAnahtar]: yeniOdalar,
            [medineAnahtar]: yeniOdalar,
          }
        : {
            ...odalamaHaritasiRef.current,
            [medineAnahtar]: yeniOdalar,
          };

    const guncelKilitler: Record<string, Record<number, boolean>> =
      yeniKilitler !== undefined
        ? sehir === "mekke"
          ? {
              ...kilitliOdalarHaritasiRef.current,
              [mekkeAnahtar]: yeniKilitler,
              [medineAnahtar]: yeniKilitler,
            }
          : {
              ...kilitliOdalarHaritasiRef.current,
              [medineAnahtar]: yeniKilitler,
            }
        : kilitliOdalarHaritasiRef.current;

    odalamaHaritasiRef.current = guncelOdalama;
    kilitliOdalarHaritasiRef.current = guncelKilitler;
    setOdalamaHaritasi(guncelOdalama);
    if (yeniKilitler !== undefined) {
      setKilitliOdalarHaritasi(guncelKilitler);
    }
    yerelOdalariYaz(guncelOdalama, guncelKilitler);

    kayitBekleyenOdalamaRef.current = true;
    sonKayitZamaniRef.current = Date.now();
    bulutaYaz(
      turlar,
      silinenTurlar,
      umreciler,
      undefined,
      undefined,
      guncelOdalama,
      guncelKilitler
    );
  };

  const handleUmreciSil = (id: number) => {
    setUmreciler(umreciler.filter((u) => u.id !== id));
  };

  const handlePasaportToggle = (id: number) => {
    titresimVer(12);
    setUmreciler(
      umreciler.map((u) => (u.id === id ? { ...u, pasaportTeslim: !u.pasaportTeslim } : u))
    );
  };

  const handleCantaToggle = (id: number) => {
    titresimVer(12);
    setUmreciler(
      umreciler.map((u) => (u.id === id ? { ...u, cantaTeslim: !u.cantaTeslim } : u))
    );
  };

  const handleVizeDegistir = (id: number) => {
    titresimVer(12);
    const sira: Umreci["vizeDurumu"][] = ["Başvurulmadı", "Bekliyor", "Onaylandı"];
    setUmreciler(
      umreciler.map((u) => {
        if (u.id !== id) return u;
        const sonraki = (sira.indexOf(u.vizeDurumu) + 1) % sira.length;
        return { ...u, vizeDurumu: sira[sonraki] };
      })
    );
  };

  const yedektenVeriyiUygula = async (veriPaketi: {
    turlar: TurPaketi[];
    silinenTurlar?: TurPaketi[];
    umreciler: Umreci[];
    kasa?: unknown[];
    excelSablonlar?: unknown[];
    odalamaV2?: Record<string, OdaKarti[]>;
    kilitliOdalarV2?: Record<string, Record<number, boolean>>;
  }) => {
    setTurlar(veriPaketi.turlar);
    setSilinenTurlar(veriPaketi.silinenTurlar || []);
    setUmreciler(veriPaketi.umreciler);
    if (Array.isArray(veriPaketi.kasa)) {
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(veriPaketi.kasa));
      window.dispatchEvent(
        new CustomEvent("nurusiyah:kasa-senkron", { detail: veriPaketi.kasa })
      );
      setKasaAramaListesi(veriPaketi.kasa as Islem[]);
    }
    if (Array.isArray(veriPaketi.excelSablonlar)) {
      localStorage.setItem(
        "nurusiyah_excel_sablonlar_v1",
        JSON.stringify(veriPaketi.excelSablonlar)
      );
      setSablonYenileKey((p) => p + 1);
    }
    if (veriPaketi.odalamaV2 && typeof veriPaketi.odalamaV2 === "object") {
      const kilitler =
        veriPaketi.kilitliOdalarV2 && typeof veriPaketi.kilitliOdalarV2 === "object"
          ? veriPaketi.kilitliOdalarV2
          : {};
      odalamaHaritasiRef.current = veriPaketi.odalamaV2;
      kilitliOdalarHaritasiRef.current = kilitler;
      setOdalamaHaritasi(veriPaketi.odalamaV2);
      setKilitliOdalarHaritasi(kilitler);
      yerelOdalariYaz(veriPaketi.odalamaV2, kilitler);
    }
    bulutIlkOkumaTamamRef.current = true;
    await bulutaYaz(
      veriPaketi.turlar,
      veriPaketi.silinenTurlar || [],
      veriPaketi.umreciler,
      veriPaketi.kasa || [],
      veriPaketi.excelSablonlar,
      veriPaketi.odalamaV2,
      veriPaketi.kilitliOdalarV2
    );
    setYedekMesaji("Yedek başarıyla geri yüklendi ve buluta işlendi!");
    setTimeout(() => setYedekMesaji(""), 4000);
  };

const handleYedekIndir = async () => {
    const kasaVerisi = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const sablonVerisi = JSON.parse(
      localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]"
    );
    const yedekPaketi = {
      surum: MEVCUT_SURUM,
      tarih: new Date().toISOString(),
      turlar,
      silinenTurlar,
      umreciler,
      kasa: kasaVerisi,
      excelSablonlar: sablonVerisi,
      odalamaV2: odalamaHaritasiRef.current,
      kilitliOdalarV2: kilitliOdalarHaritasiRef.current,
    };
    const dosyaAdi = `Nurusiyah_Panel_Yedek_${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(yedekPaketi, null, 2)], {
      type: "application/json",
    });
    await dosyaIndir(blob, dosyaAdi);
    setYedekMesaji("JSON yedek dosyası başarıyla indirildi.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const handleYedekYukle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    const okuyucu = new FileReader();
    okuyucu.onload = async (olay) => {
      try {
        const icerik = JSON.parse(String(olay.target?.result || "{}"));
        if (Array.isArray(icerik.turlar) && Array.isArray(icerik.umreciler)) {
          await yedektenVeriyiUygula(icerik);
        } else {
          setYedekMesaji("Hata: Dosyada geçerli tur veya umreci verisi bulunamadı.");
          setTimeout(() => setYedekMesaji(""), 4000);
        }
      } catch {
        setYedekMesaji("Hata: Geçersiz JSON yedek dosyası.");
        setTimeout(() => setYedekMesaji(""), 4000);
      }
    };
    okuyucu.readAsText(dosya);
    e.target.value = "";
  };

  const temaDegistir = () => {
    titresimVer(12);
    const yeni = !koyuTema;
    setKoyuTema(yeni);
    localStorage.setItem("nurusiyah_koyu_tema", String(yeni));
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("ns-dark", yeni);
    }
  };

  const vurguRengiDegistir = (renk: VurguRengi) => {
    titresimVer(10);
    setVurguRengi(renk);
    localStorage.setItem("nurusiyah_vurgu_rengi", renk);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.classList.forEach((className) => {
        if (className.startsWith("ns-accent-")) root.classList.remove(className);
      });
      root.classList.add(`ns-accent-${renk}`);
    }
  };

  const yaziBoyutuDegistir = (boyut: YaziBoyutuSecenegi) => {
    titresimVer(10);
    setYaziBoyutu(boyut);
    localStorage.setItem("nurusiyah_yazi_boyutu", boyut);
  };

  const genelBakisStiliDegistir = (stil: GenelBakisStili) => {
    titresimVer(10);
    setGenelBakisStili(stil);
    localStorage.setItem("nurusiyah_gb_stili", stil);
  };

  const altBarStiliDegistir = (yeniStil: AltBarStili) => {
    titresimVer(12);
    setAltBarStili(yeniStil);
    localStorage.setItem("nurusiyah_alt_bar_stili", yeniStil);
  };

  const yanPanelModuDegistir = (yeniMod: YanPanelModu) => {
    titresimVer(12);
    setYanPanelModu(yeniMod);
    localStorage.setItem("nurusiyah_yan_panel", yeniMod);
    if (yeniMod === "kapali") {
      setMenuAcik(false);
    }
  };

  const operasyonNotuEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniNotMetni.trim()) return;
    titresimVer(14);
    const guncel = [
      { id: Date.now(), metin: yeniNotMetni.trim(), tamamlandi: false },
      ...operasyonNotlari,
    ];
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
    setYeniNotMetni("");
  };

  const operasyonNotuToggle = (id: number) => {
    titresimVer(10);
    const guncel = operasyonNotlari.map((n) =>
      n.id === id ? { ...n, tamamlandi: !n.tamamlandi } : n
    );
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
  };

  const operasyonNotuSil = (id: number) => {
    titresimVer(10);
    const guncel = operasyonNotlari.filter((n) => n.id !== id);
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
  };

  const tamEkranDegistir = () => {
    if (electronMu) {
      console.log("__NS_TOGGLE_FULLSCREEN__");
    } else if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const pinKaydet = () => {
    if (yeniPinInput.length !== 4 || !/^\d{4}$/.test(yeniPinInput)) {
      setYedekMesaji("PIN kodu 4 rakamdan oluşmalıdır.");
      setTimeout(() => setYedekMesaji(""), 3000);
      return;
    }
    setKayitliPin(yeniPinInput);
    localStorage.setItem("nurusiyah_pin_kodu", yeniPinInput);
    setYeniPinInput("");
    setYedekMesaji("4 Haneli Güvenlik PIN Kilidi aktif edildi.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const pinKaldir = () => {
    setKayitliPin("");
    localStorage.removeItem("nurusiyah_pin_kodu");
    setYedekMesaji("Güvenlik PIN Kilidi kaldırıldı.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const devirKurulumunuUygula = async () => {
    const devirUsd = Number(devirKasaTutari) || 0;
    const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    let guncelKasa = [...mevcutKasa];

    if (devirUsd > 0) {
      const devirKaydi = {
        id: Date.now(),
        tarih: new Date().toLocaleDateString("tr-TR"),
        tip: "Gelir",
        kategori: "Diğer Gelir",
        aciklama: "Sistem Açılış / Kasa Devir Bakiyesi",
        tur: "Genel İşletme (Tur Bağımsız)",
        tutar: devirUsd,
        doviz: "USD",
        yontem: "Devir",
        arsivlendi: false,
      };
      guncelKasa = [devirKaydi, ...guncelKasa];
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(guncelKasa));
      window.dispatchEvent(
        new CustomEvent("nurusiyah:kasa-senkron", { detail: guncelKasa })
      );
      setKasaAramaListesi(guncelKasa);
    }

    const guncelUmreciler = umreciler.map((u) => {
      const girilen = devirYolcuOdemeleri[u.id];
      if (girilen === undefined || girilen.trim() === "") return u;
      const odenen = Math.min(u.toplamTutar, Math.max(0, Number(girilen) || 0));
      return { ...u, odenenTutar: odenen };
    });

    setUmreciler(guncelUmreciler);
    setDevirTamamlandi(true);
    setDevirSihirbaziAcik(false);
    localStorage.setItem("nurusiyah_devir_tamamlandi_v1", "true");

    await bulutaYaz(turlar, silinenTurlar, guncelUmreciler, guncelKasa);
    setYedekMesaji("Açılış devir bakiyesi ve geçmiş yolcu ödemeleri başarıyla işlendi!");
    setTimeout(() => setYedekMesaji(""), 4000);
  };

  const aktifTurlar = turlar.filter((t) => !turGecmisMi(t));
  const aktifTurIdSet = new Set(aktifTurlar.map((t) => t.id));
  const aktifUmreciler = umreciler.filter((u) => aktifTurIdSet.has(u.turId));

  const toplamKontenjan = aktifTurlar.reduce((acc, t) => acc + t.kontenjan, 0);
  const eksikPasaportSayisi = aktifUmreciler.filter(
    (u) => !u.pasaportTeslim
  ).length;
  const eksikVizeSayisi = aktifUmreciler.filter(
    (u) => !(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı"
  ).length;
  const eksikEvrakListesi = aktifUmreciler.filter(
    (u) =>
      !u.pasaportTeslim ||
      (!(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı")
  );
  const eksikPasaportAdet = aktifUmreciler.filter((u) => !u.pasaportTeslim).length;
  const eksikVizeAdet = aktifUmreciler.filter(
    (u) => !(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı"
  ).length;
  const eksikEvrakSayisi = eksikPasaportAdet + eksikVizeAdet;

  const beklenenToplamCiro = aktifUmreciler.reduce(
    (acc, u) => acc + (u.ucretsizMi ? 0 : Number(u.toplamTutar || 0)),
    0
  );
  const toplamTahsilEdilen = aktifUmreciler.reduce(
    (acc, u) => acc + (u.ucretsizMi ? 0 : Number(u.odenenTutar || 0)),
    0
  );
  const kasaNetUsd = kasaAramaListesi.reduce((net, hareket) => {
    const tutar = Number(hareket.tutar) || 0;
    const doviz = hareket.doviz || "USD";
    const usdTutar =
      doviz === "USD"
        ? tutar
        : doviz === "SAR"
        ? !kurModlari.sarTrySabit && usdSarKur > 0
          ? tutar / usdSarKur
          : usdKur > 0
          ? (tutar * sarKur) / usdKur
          : 0
        : usdKur > 0
        ? tutar / usdKur
        : 0;
    return net + (hareket.tip === "Gelir" ? usdTutar : -usdTutar);
  }, 0);
  const kasaOzetTutari =
    varsayilanDoviz === "USD"
      ? kasaNetUsd
      : varsayilanDoviz === "SAR"
      ? !kurModlari.sarTrySabit && usdSarKur > 0
        ? kasaNetUsd * usdSarKur
        : sarKur > 0
        ? (kasaNetUsd * usdKur) / sarKur
        : 0
      : kasaNetUsd * usdKur;
  const kasaOzetSembol = varsayilanDoviz === "TL" ? "₺" : varsayilanDoviz;

  const usdToSeciliDoviz = (usdTutar: number): number => {
    if (varsayilanDoviz === "USD") return usdTutar;
    if (varsayilanDoviz === "SAR") {
      if (!kurModlari.sarTrySabit && usdSarKur > 0) {
        return usdTutar * usdSarKur;
      }
      return sarKur > 0 ? (usdTutar * usdKur) / sarKur : 0;
    }
    return usdTutar * usdKur;
  };

  const formatSeciliDoviz = (usdTutar: number): string => {
    const cevrilmis = usdToSeciliDoviz(usdTutar);
    const sembol = varsayilanDoviz === "TL" ? "₺" : varsayilanDoviz === "SAR" ? "SAR" : "$";
    return `${cevrilmis.toLocaleString("tr-TR", {
      maximumFractionDigits: varsayilanDoviz === "TL" ? 0 : 2,
    })} ${sembol}`;
  };

  const kalanToplamAlacak = aktifUmreciler.reduce(
    (acc, u) =>
      acc +
      (u.ucretsizMi
        ? 0
        : Math.max(0, Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0))),
    0
  );
  const tahsilatOrani =
    beklenenToplamCiro > 0
      ? Math.min(100, Math.round((toplamTahsilEdilen / beklenenToplamCiro) * 100))
      : 0;

  const yaklasanTurBilgisi = (() => {
    if (aktifTurlar.length === 0) return null;
    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);
    const sirali = [...aktifTurlar].sort(
      (a, b) =>
        new Date(a.baslangicTarihi).getTime() - new Date(b.baslangicTarihi).getTime()
    );
    const gelecekTur =
      sirali.find((t) => new Date(t.baslangicTarihi).getTime() >= bugun.getTime()) ||
      sirali[0];
    const farkGun = Math.ceil(
      (new Date(gelecekTur.baslangicTarihi).getTime() - bugun.getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return { tur: gelecekTur, kalanGun: farkGun };
  })();

  const seciliDetayTuru = turlar.find((t) => t.id === seciliTurDetayId) || null;

  const menuElemanlari = merkezEkleModu
    ? [
        { id: "genel-bakis", ad: "Genel Bakış", kisaAd: "Özet", ikon: LayoutDashboard },
        { id: "turlar", ad: "Turlar & Kafileler", kisaAd: "Turlar", ikon: Plane },
        { id: "umreciler", ad: "Umreciler & Evrak", kisaAd: "Umreciler", ikon: Users },
        { id: "yeni", ad: "Yeni Ekle", kisaAd: "Yeni", ikon: PlusCircle },
        { id: "yazdir", ad: "Listeler & Excel/PDF", kisaAd: "Çıktı", ikon: Printer },
        { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
        { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
      ]
    : [
        { id: "genel-bakis", ad: "Genel Bakış", kisaAd: "Özet", ikon: LayoutDashboard },
        { id: "turlar", ad: "Turlar & Hesaplayıcı", kisaAd: "Turlar", ikon: Plane },
        { id: "umreciler", ad: "Umreciler & Evrak", kisaAd: "Umreciler", ikon: Users },
        { id: "yazdir", ad: "Listeler & Excel/PDF", kisaAd: "Çıktı", ikon: Printer },
        { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
        { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
      ];

  const sabitKomutlar: EvrenselAramaOgesi[] = [
    {
      id: "cmd-canta",
      grup: "Özellikler & Sayfalar",
      baslik: "Çanta Teslim Durumu (Aldı / Almadı)",
      altBilgi: "Umreciler → Yolcuların çanta teslim sütunu ve durumu",
      etiket: "Çanta",
      anahtarKelimeler: "canta aldi almadi bagaj valiz teslim",
      aksiyon: () => {
        const hedefKelime = trNormal(hizliAramaSorgu).includes("almadi")
          ? "Almadı"
          : trNormal(hizliAramaSorgu).includes("aldi")
          ? "Aldı"
          : "Çanta";
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla(hedefKelime, "umreciler");
      },
    },
    {
      id: "cmd-odeme-umreci",
      grup: "Özellikler & Sayfalar",
      baslik: "Ödeme & Taksit İşlemleri (Yolcu Tahsilatı)",
      altBilgi: "Umreciler → Ödeme gir, taksit böl veya kalan bakiyeyi gör",
      etiket: "Ödeme",
      anahtarKelimeler: "odeme taksit tahsilat borc bakiye kalan para al",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla("Ödeme", "umreciler");
      },
    },
    {
      id: "cmd-vize-durum",
      grup: "Özellikler & Sayfalar",
      baslik: "Vize Durumu (Başvurulmadı / Bekliyor / Onaylandı)",
      altBilgi: "Umreciler → Yolcu vize durumlarını güncelle",
      etiket: "Vize",
      anahtarKelimeler: "vize basvurulmadi bekliyor onaylandi evrak",
      aksiyon: () => {
        const qNorm = trNormal(hizliAramaSorgu);
        const hedef = qNorm.includes("bekliyor")
          ? "Bekliyor"
          : qNorm.includes("onaylandi")
          ? "Onaylandı"
          : qNorm.includes("basvurulmadi")
          ? "Başvurulmadı"
          : "Vize";
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla(hedef, "umreciler");
      },
    },
    {
      id: "cmd-gider",
      grup: "Özellikler & Sayfalar",
      baslik: "Gider / Harcama / Tahsilat Gir (Kasa)",
      altBilgi: "Kasa & Ödemeler → Yeni gelir veya gider hareketi ekle",
      etiket: "Kasa",
      anahtarKelimeler:
        "gider harcama masraf fatura tahsilat gelir para kasa nakit havale eft bilet otel",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "islem-ekle" });
        metinIleHedefeOdakla("İşlem Ekle", "kasa");
      },
    },
    {
      id: "cmd-kar",
      grup: "Özellikler & Sayfalar",
      baslik: "Tur Bazlı Net Kâr & Zarar Analizi",
      altBilgi: "Kasa & Ödemeler → Kafilelerin ciro, maliyet ve kâr raporu",
      etiket: "Finans",
      anahtarKelimeler:
        "kar zarar ciro bilanco analiz rapor kazanc maliyet ne kadar kazandik kasa",
      aksiyon: () =>
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "rapor" }),
    },
    {
      id: "cmd-umreci-ekle",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Umreci / Yolcu Kaydı Ekle",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu (Manuel, Pasaport, Excel)"
        : "Umreciler & Evrak → Manuel kayıt veya pasaport tarama",
      etiket: "Yolcu",
      anahtarKelimeler:
        "umreci ekle yolcu kayit yeni kisi musteri kaydet manuel bebek cocuk hoca",
      aksiyon: () =>
        merkezEkleModu
          ? navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" })
          : navigasyonKaydet({
              sekme: "umreciler",
              turDetayId: null,
              umreciMod: "kayit-al",
            }),
    },
    {
      id: "cmd-ocr",
      grup: "Özellikler & Sayfalar",
      baslik: "Pasaport Tara (OCR)",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu → Pasaport Tara"
        : "Umreciler → Kayıt & Güncelleme → Pasaport Tara",
      etiket: "Pasaport",
      anahtarKelimeler: "pasaport tara ocr kamera fotograf okut mrz kimlik tc okuma",
      aksiyon: () => {
        if (merkezEkleModu) {
          navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" });
          altSekmeyeGit("pasaport-tara");
          metinIleHedefeOdakla("Pasaport", "yeni");
        } else {
          navigasyonKaydet({
            sekme: "umreciler",
            turDetayId: null,
            umreciMod: "kayit-al",
          });
          altSekmeyeGit("pasaport-tara");
          metinIleHedefeOdakla("Pasaport", "umreciler");
        }
      },
    },
    {
      id: "cmd-excel-aktar",
      grup: "Özellikler & Sayfalar",
      baslik: "Excel'den Toplu Yolcu Aktar",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu → Excel Aktar"
        : "Umreciler → Kayıt & Güncelleme → Excel Aktar",
      etiket: "Excel",
      anahtarKelimeler: "excel aktar toplu yukle guncelleme xlsx csv dosya",
      aksiyon: () => {
        if (merkezEkleModu) {
          navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" });
          altSekmeyeGit("excel-aktar");
          metinIleHedefeOdakla("Excel Dosyası Seç", "yeni");
        } else {
          navigasyonKaydet({
            sekme: "umreciler",
            turDetayId: null,
            umreciMod: "kayit-al",
          });
          altSekmeyeGit("excel-aktar");
          metinIleHedefeOdakla("Excel Dosyası Seç", "umreciler");
        }
      },
    },
    {
      id: "cmd-hoca-prim",
      grup: "Özellikler & Sayfalar",
      baslik: "Kafile Hocaları, Temsilci & Prim Hakedişi",
      altBilgi: "Turlar → Tur Detayı → Hoca & Prim",
      etiket: "Prim",
      anahtarKelimeler: "hoca prim referans temsilci hakedis komisyon enver",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "turlar",
          turDetayId: turlar[0]?.id ?? null,
        });
        altSekmeyeGit("hoca-prim");
        metinIleHedefeOdakla("Prim", "turlar");
      },
    },
    {
      id: "cmd-eksik",
      grup: "Özellikler & Sayfalar",
      baslik: `Eksik Evrak & Vize Bekleyen Yolcular (${eksikEvrakSayisi} Kişi)`,
      altBilgi: "Umreciler & Evrak → Sadece pasaportu veya vizesi eksik olanlar",
      etiket: "Evrak",
      anahtarKelimeler:
        "eksik evrak pasaport teslim vize basvuru bekliyor onaylanmadi acil",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: true,
        }),
    },
    {
      id: "cmd-tur-olustur",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Tur Oluştur & Maliyet Hesaplayıcı",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Tur Oluştur & Maliyet Hesaplayıcı"
        : "Turlar & Hesaplayıcı → Uçak, otel SAR/USD fiyat ve paket hesabı",
      etiket: "Turlar",
      anahtarKelimeler:
        "tur olustur yeni kafile maliyet hesaplayici paket fiyat sar dolar ucak otel",
      aksiyon: () =>
        merkezEkleModu
          ? navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "tur" })
          : navigasyonKaydet({ sekme: "turlar", turDetayId: null, turAlt: "yeni" }),
    },
    {
      id: "cmd-odalama",
      grup: "Özellikler & Sayfalar",
      baslik: "Oda Yerleşimi & Odalama Planı",
      altBilgi: "Turlar → İlgili turu seçerek 2'li, 3'lü ve 4'lü oda dağılımını yönetin",
      etiket: "Odalar",
      anahtarKelimeler:
        "oda yerlesimi odalama 2 kisilik 3 kisilik 4 kisilik yatak aile",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "turlar",
          turDetayId: turlar[0]?.id ?? null,
        });
        altSekmeyeGit("odalar");
        metinIleHedefeOdakla("Otel Oda Yerleşimi", "turlar");
      },
    },
    {
      id: "cmd-excel-pdf",
      grup: "Özellikler & Sayfalar",
      baslik: "Excel (.xlsx) & PDF Liste Yazdır",
      altBilgi: "Listeler & Excel/PDF → Yolcu isim listesi, hoca yoklama, otobüs listesi",
      etiket: "Çıktı",
      anahtarKelimeler:
        "excel xlsx pdf yazdir cikti liste indir hoca yoklama otobus ucak pnr",
      aksiyon: () => sekmeyeGec("yazdir"),
    },
    {
      id: "cmd-oda-pdf",
      grup: "Özellikler & Sayfalar",
      baslik: "Otel Resepsiyon Oda Dağılım Listesi (PDF)",
      altBilgi: "Listeler & Excel/PDF → Otel girişi için oda oda dağılım çıktısı",
      etiket: "Oda PDF",
      anahtarKelimeler:
        "oda dagilim pdf resepsiyon otel giris check in oda listesi yazdir",
      aksiyon: () => sekmeyeGec("yazdir"),
    },
    {
      id: "cmd-tema",
      grup: "Özellikler & Sayfalar",
      baslik: "Koyu Tema (Obsidyen) & Görünüm",
      altBilgi: "Ayarlar → Görünüm, koyu tema, renk ve yazı ölçeği",
      etiket: "Görünüm",
      anahtarKelimeler: "tema koyu acik obsidyen karanlik gorunum",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gorunum" });
        metinIleHedefeOdakla("Koyu Tema", "ayarlar");
      },
    },
    ...(
      [
        { id: "gold", ad: "Klasik Altın", kw: "klasik altin sari gold tema renk" },
        { id: "emerald", ad: "Zümrüt Vaha", kw: "zumrut vaha yesil emerald tema renk" },
        { id: "sapphire", ad: "Gece Mavisi", kw: "gece mavisi mavi sapphire tema renk" },
        { id: "crimson", ad: "Kızıl Vaha", kw: "kizil vaha kirmizi bordo crimson tema renk" },
        { id: "monochrome", ad: "Siyah Beyaz", kw: "siyah beyaz monokrom gri tema renk" },
        { id: "amethyst", ad: "Mor Kehribar", kw: "mor kehribar lila amethyst tema renk" },
        { id: "turquoise", ad: "Safir Kubbe", kw: "safir kubbe turkuaz camgobegi tema renk" },
      ] as const
    ).map((r) => ({
      id: `cmd-renk-${r.id}`,
      grup: "Özellikler & Sayfalar" as const,
      baslik: `${r.ad} — Kurumsal Vurgu Rengi`,
      altBilgi: "Ayarlar → Görünüm → Kurumsal Vurgu Rengi",
      etiket: "Renk",
      anahtarKelimeler: r.kw,
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gorunum" });
        metinIleHedefeOdakla(r.ad, "ayarlar");
      },
    })),
    ...(
      [
        { ad: "Büyük Kartlar", kw: "buyuk kartlar genel bakis duzeni" },
        { ad: "Hızlı Başlangıç", kw: "hizli baslangic vitrin genel bakis" },
        { ad: "Yönetici Özeti", kw: "yonetici ozeti minimal genel bakis" },
        { ad: "Görev Odaklı", kw: "gorev odakli aksiyon genel bakis" },
        { ad: "Finans Kokpiti", kw: "finans kokpiti genel bakis" },
        { ad: "Uçuş Takvimi", kw: "ucus takvimi genel bakis" },
      ] as const
    ).map((g, i) => ({
      id: `cmd-gb-${i}`,
      grup: "Özellikler & Sayfalar" as const,
      baslik: `${g.ad} — Genel Bakış Düzeni`,
      altBilgi: "Ayarlar → Görünüm → Genel Bakış Sayfa Düzeni",
      etiket: "Düzen",
      anahtarKelimeler: g.kw,
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gorunum" });
        metinIleHedefeOdakla(g.ad, "ayarlar");
      },
    })),
    {
      id: "cmd-yan-panel",
      grup: "Özellikler & Sayfalar",
      baslik: "Sol Yan Panel (Döviz, Hesap Makinesi, Notlar, Rehber)",
      altBilgi: "Ayarlar → Görünüm → Sol Yan Panel modu",
      etiket: "Panel",
      anahtarKelimeler: "sol yan panel doviz cevirici hesap makinesi notlar rehber gizle",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gorunum" });
        metinIleHedefeOdakla("Sol Yan Panel", "ayarlar");
      },
    },
    {
      id: "cmd-alt-bar",
      grup: "Özellikler & Sayfalar",
      baslik: "Alt Menü Stili (Cam, Kapsül, Ada, Çizgili, Tam Bar)",
      altBilgi: "Ayarlar → Görünüm → Alt Menü Stili",
      etiket: "Menü",
      anahtarKelimeler: "alt menu stili bar cam kapsul ada cizgili tam bar",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gorunum" });
        metinIleHedefeOdakla("Alt Menü Stili", "ayarlar");
      },
    },
    {
      id: "cmd-fiili-kasa",
      grup: "Özellikler & Sayfalar",
      baslik: "Gerçekleşen Fiili Kasa & Net Bakiye",
      altBilgi: "Kasa & Ödemeler → Fiili kasa özeti ve gelir/gider toplamları",
      etiket: "Kasa",
      anahtarKelimeler: "gerceklesen fiili kasa net bakiye nakit kasa ozeti",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "rapor" });
        metinIleHedefeOdakla("Fiili", "kasa");
      },
    },
    {
      id: "cmd-sekme-hafiza",
      grup: "Özellikler & Sayfalar",
      baslik: "Sekme Dönüş Hafızası (Kaldığı Yerden Devam Et)",
      altBilgi: "Ayarlar → Operasyon → Sekme Dönüş Hafızası",
      etiket: "Operasyon",
      anahtarKelimeler: "sekme donus hafizasi kaldigi yerden devam et varsayilan",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "operasyon" });
        metinIleHedefeOdakla("Sekme Dönüş Hafızası", "ayarlar");
      },
    },
    {
      id: "cmd-devir",
      grup: "Özellikler & Sayfalar",
      baslik: "Sistem İlk Kurulum / Devir Sihirbazı",
      altBilgi: "Ayarlar → Veri & Bulut → Kasa devir ve geçmiş ödemeler",
      etiket: "Kurulum",
      anahtarKelimeler: "devir sihirbazi ilk kurulum acilis bakiyesi kapora",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "veri-bulut" });
        metinIleHedefeOdakla("Devir Sihirbazı", "ayarlar");
      },
    },
    {
      id: "cmd-pin",
      grup: "Özellikler & Sayfalar",
      baslik: "Ekran Güvenlik Kilidi (PIN) & Kur Ayarları",
      altBilgi: "Ayarlar → 4 haneli şifre kilidi, sabit döviz kuru ve açılış sayfası",
      etiket: "Güvenlik",
      anahtarKelimeler:
        "pin sifre kilit guvenlik doviz kur sabit acilis sayfasi operasyon",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "operasyon",
        }),
    },
    {
      id: "cmd-yedek",
      grup: "Özellikler & Sayfalar",
      baslik: "Veri Yedekleme, Otomatik Yedekler & Bulut Eşitleme",
      altBilgi: "Ayarlar → JSON yedek indir, otomatik yedekten dön, Supabase senkron",
      etiket: "Yedek",
      anahtarKelimeler:
        "yedek json geri yukle otomatik bulut supabase senkron guncelleme surum apk",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "veri-bulut",
        }),
    },
    {
      id: "cmd-kilavuz",
      grup: "Özellikler & Sayfalar",
      baslik: "Nurusiyah Panel Kullanım Kılavuzu & SSS",
      altBilgi: "Ayarlar → Tüm özelliklerin adım adım anlatımı ve sıkça sorulan sorular",
      etiket: "Yardım",
      anahtarKelimeler: "kilavuz yardim nasil kullanilir rehber aciklama sss sorular",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "kilavuz",
        }),
    },
    {
      id: "cmd-ozet",
      grup: "Özellikler & Sayfalar",
      baslik: "Genel Bakış (Ana Sayfa)",
      altBilgi: "Kafile dolulukları, alacak durumu ve özet gösterge paneli",
      etiket: "Ana Sayfa",
      anahtarKelimeler: "genel bakis ana sayfa ozet kokpit",
      aksiyon: () => sekmeyeGec("genel-bakis"),
    },
  ];

  const evrenselSonuclar = ((): EvrenselAramaOgesi[] => {
    if (!hizliAramaAcik) return [];
    const q = trNormal(hizliAramaSorgu);

    if (!q) {
      const varsayilanTurlar: EvrenselAramaOgesi[] = aktifTurlar.slice(0, 2).map((t) => ({
        id: `tur-${t.id}`,
        grup: "Turlar & Kafileler",
        baslik: t.ad,
        altBilgi: `Gidiş: ${t.baslangicTarihi} • ${
          umreciler.filter((u) => u.turId === t.id).length
        }/${t.kontenjan} Yolcu`,
        etiket: "Kafile",
        anahtarKelimeler: "",
        aksiyon: () => navigasyonKaydet({ sekme: "turlar", turDetayId: t.id }),
      }));

      const oncelikliIdler = [
        "cmd-umreci-ekle",
        "cmd-ocr",
        "cmd-gider",
        "cmd-excel-pdf",
        "cmd-eksik",
        "cmd-tur-olustur",
      ];
      // eslint-disable-next-line react-hooks/refs -- Command actions are invoked only after selection.
      const varsayilanKomutlar = oncelikliIdler
        .map((id) => sabitKomutlar.find((k) => k.id === id))
        .filter((k): k is EvrenselAramaOgesi => Boolean(k));

      return [...varsayilanTurlar, ...varsayilanKomutlar];
    }

    const kelimeler = q.split(/\s+/).filter(Boolean);
    const eslesiyorMu = (havuz: string) => {
      const normHavuz = trNormal(havuz);
      return kelimeler.every((k) => normHavuz.includes(k));
    };

    // eslint-disable-next-line react-hooks/refs -- Command actions are invoked only after selection.
    const komutSonuclari = sabitKomutlar
      .filter((item) =>
        eslesiyorMu(`${item.baslik} ${item.altBilgi} ${item.anahtarKelimeler}`)
      )
      .sort((a, b) => {
        const aBaslik = trNormal(a.baslik);
        const bBaslik = trNormal(b.baslik);
        const aSkor = aBaslik.startsWith(q) ? 3 : aBaslik.includes(q) ? 2 : 1;
        const bSkor = bBaslik.startsWith(q) ? 3 : bBaslik.includes(q) ? 2 : 1;
        return bSkor - aSkor;
      });

    const turSonuclari: EvrenselAramaOgesi[] = turlar
      .filter((t) =>
        eslesiyorMu(
          `${t.ad} ${t.baslangicTarihi} ${t.mekkeOtel} ${t.medineOtel} ${t.mekkeGece} ${t.medineGece}`
        )
      )
      .map((t) => ({
        id: `tur-${t.id}`,
        grup: "Turlar & Kafileler",
        baslik: t.ad,
        altBilgi: `Gidiş: ${t.baslangicTarihi} • ${t.mekkeGece}G Mekke + ${t.medineGece}G Medine`,
        etiket: `${umreciler.filter((u) => u.turId === t.id).length}/${t.kontenjan} Kişi`,
        anahtarKelimeler: "",
        aksiyon: () => navigasyonKaydet({ sekme: "turlar", turDetayId: t.id }),
      }));

    const umreciSonuclari: EvrenselAramaOgesi[] = umreciler
      .filter((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
        return eslesiyorMu(
          `${u.adSoyad} ${u.tcNo} ${u.pasaportNo} ${u.pnrKodu} ${u.telefon} ${u.odaTipi} ${u.vizeDurumu} ${u.referansHoca || ""} ${turAdi}`
        );
      })
      .slice(0, 6)
      .flatMap((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
        const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
        const durum = u.ucretsizMi
          ? "Ücretsiz"
          : kalan > 0
          ? `Kalan: ${kalan}$`
          : "Ödendi ✓";

        return [
          {
            id: `umreci-tur-${u.id}`,
            grup: "Umreciler" as const,
            baslik: u.adSoyad,
            altBilgi: `Tur Kartı: ${turAdi} • ${u.pasaportNo || "-"} • ${durum}`,
            etiket: "Tur Kartı",
            anahtarKelimeler: "",
            aksiyon: () => {
              navigasyonKaydet({ sekme: "turlar", turDetayId: u.turId });
              hedefeOdakla(`[data-ns-umreci="${u.id}"]`);
            },
          },
          {
            id: `umreci-liste-${u.id}`,
            grup: "Umreciler" as const,
            baslik: u.adSoyad,
            altBilgi: `Umreciler Listesi • ${turAdi} • ${u.odaTipi || "Oda Belirsiz"}`,
            etiket: "Umreciler",
            anahtarKelimeler: "",
            aksiyon: () => {
              navigasyonKaydet({
                sekme: "umreciler",
                turDetayId: null,
                umreciMod: "liste",
                eksikFiltre: false,
              });
              hedefeOdakla(`[data-ns-umreci="${u.id}"]`);
            },
          },
        ];
      });

    const kasaSonuclari: EvrenselAramaOgesi[] = kasaAramaListesi
      .filter((k) =>
        eslesiyorMu(
          `${k.tip} ${k.kategori || ""} ${k.aciklama} ${k.tur} ${k.tutar} ${k.doviz} ${k.yontem} ${k.tarih}`
        )
      )
      .slice(0, 8)
      .map((k) => ({
        id: `kasa-${k.id}`,
        grup: "Kasa Hareketleri",
        baslik: `${k.tip === "Gelir" ? "+" : "-"}${Number(k.tutar).toLocaleString("tr-TR")} ${
          k.doviz
        } — ${k.aciklama}`,
        altBilgi: `${k.tarih} • ${k.tur} • ${k.yontem}`,
        etiket: k.tip,
        anahtarKelimeler: "",
        aksiyon: () =>
          navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "hareketler" }),
      }));

    return [
      ...komutSonuclari,
      ...turSonuclari,
      ...umreciSonuclari,
      ...kasaSonuclari,
    ];
  })();

  if (ekranKilitli && kayitliPin) {
    return (
      <div className="min-h-screen bg-[#0E0E10] text-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-xs bg-[#161619] border border-zinc-800 rounded-3xl p-7 text-center space-y-5 shadow-2xl">
          <div
            style={{ color: koyuArkaPlanLogoRengi }}
            className="flex justify-center"
          >
            <Logo className="h-14 w-auto" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Nurusiyah Panel Kilitli</h2>
            <p className="text-xs text-stone-400 mt-1">
              Devam etmek için 4 haneli güvenlik PIN kodunu girin
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            value={pinGiris}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setPinGiris(val);
              if (val === kayitliPin) {
                setEkranKilitli(false);
                setPinGiris("");
              }
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = aktifHexRenk;
              e.currentTarget.style.boxShadow = `0 0 0 3px ${aktifHexRenk}33`;
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "#3f3f46";
              e.currentTarget.style.boxShadow = "none";
            }}
            style={{
              borderColor: aktifHexRenk,
              boxShadow: `0 0 0 3px ${aktifHexRenk}33`,
              outline: "none",
            }}
            placeholder="••••"
            className="w-full h-14 text-center text-2xl tracking-[0.6em] font-mono bg-[#0E0E10] border rounded-2xl transition-all"
          />
          {pinGiris.length === 4 && pinGiris !== kayitliPin && (
            <p className="text-xs text-red-400 font-semibold">Hatalı PIN kodu</p>
          )}
        </div>
      </div>
    );
  }

  const vurguSinifi =
    vurguRengi === "emerald"
      ? "ns-accent-emerald"
      : vurguRengi === "sapphire"
      ? "ns-accent-sapphire"
      : vurguRengi === "crimson"
      ? "ns-accent-crimson"
      : vurguRengi === "monochrome"
      ? "ns-accent-monochrome"
      : vurguRengi === "amethyst"
      ? "ns-accent-amethyst"
      : vurguRengi === "turquoise"
      ? "ns-accent-turquoise"
      : "ns-accent-gold";

  return (
    <div
      onKeyDown={handleFormEnterGecis}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`ns-root-bg h-[100dvh] overflow-hidden relative flex flex-col pt-3 md:pt-0 touch-pan-y ${
        animasyonAktif ? "transition-colors duration-300" : ""
      } ${koyuTema ? "ns-dark text-stone-100" : "text-stone-900"} ${
        !animasyonAktif ? "ns-no-anim" : ""
      } ${vurguSinifi}`}
    >
      {/* PROFESYONEL AÇILIŞ EKRANI */}
      {acilisGoster && (
        <div
          style={{ contain: "strict" }}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) {
              setAcilisGoster(false);
            }
          }}
          className={`fixed inset-0 z-[100] bg-[#0B0B0D] flex flex-col items-center justify-center p-6 will-change-[opacity] transform-gpu ${
            yuklendi ? "ns-splash-backdrop-run" : ""
          }`}
        >
          <div
            style={{
              color:
                vurguRengi === "monochrome" ? "#FFFFFF" : koyuArkaPlanLogoRengi,
            }}
            className={`ns-splash-logo relative flex flex-col items-center justify-center ${
              yuklendi ? "ns-splash-logo-run" : ""
            }`}
          >
            <Logo className="w-72 h-48 sm:w-80 sm:h-52 md:w-96 md:h-64 relative z-10" />
          </div>
        </div>
      )}

      {/* KÖŞE TOAST BİLDİRİMİ */}
      {yedekMesaji && (
        <div className="fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{yedekMesaji}</span>
        </div>
      )}
      {cikisUyarisiGoster && (
        <div
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 5.25rem)" }}
          className="fixed left-1/2 -translate-x-1/2 z-[110] pointer-events-none px-4 w-full max-w-xs flex justify-center animate-ns-toast"
        >
          <div className="bg-[#141416] text-white border border-[var(--ns-accent,#DFB468)]/60 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold tracking-wide text-center whitespace-nowrap">
            Çıkmak için geri tuşuna tekrar basın
          </div>
        </div>
      )}

      {/* YAN PANEL & SÜRGÜLÜ TUTAMAK */}
      {yanPanelModu !== "kapali" && (
        <>
          <button
            ref={kulpRef}
            type="button"
            onTouchStart={kulpTouchStart}
            onTouchMove={kulpTouchMove}
            onTouchEnd={kulpTouchEnd}
            onClick={kulpClick}
            title={menuAcik ? "Paneli Kapat" : "Yan Paneli Çek / Aç"}
            style={{
              top: "max(calc(env(safe-area-inset-top) + 20px), 20px)",
              transform: `translate3d(${menuAcik ? PANEL_GENISLIK : 0}px, 0, 0)`,
            }}
            className={`fixed left-0 z-[55] h-11 w-5 rounded-r-xl bg-[#151519] hover:bg-[#1E1E24] ${
              vurguRengi === "monochrome"
                ? "text-white"
                : "text-[var(--ns-accent,#DFB468)]"
            } border-y border-r border-zinc-700 shadow-md flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing will-change-transform`}
          >
            <div className="flex gap-[3px] opacity-85">
              <span className="w-[2px] h-4 rounded-full bg-current" />
              <span className="w-[2px] h-4 rounded-full bg-current" />
            </div>
          </button>

          <aside
            ref={asideRef}
            style={{
              width: `${PANEL_GENISLIK}px`,
              paddingTop: "max(env(safe-area-inset-top), 24px)",
              transform: `translate3d(${menuAcik ? 0 : -PANEL_GENISLIK}px, 0, 0)`,
            }}
            className={`fixed inset-y-2 left-0 z-50 rounded-r-3xl bg-gradient-to-b from-[#1A1A20] via-[#131317] to-[#0D0D10] text-stone-100 flex flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden border-y border-r border-zinc-700/80 px-5 pb-5 pt-7 md:pt-5 will-change-transform ${
              menuAcik ? "shadow-2xl pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="relative z-10 space-y-4 min-w-0">
              <div className="mb-2 border-b border-zinc-800/90 pb-4 flex items-center justify-center">
                <div
                  onClick={() => {
                    sekmeyeGec("genel-bakis");
                    setMenuAcik(false);
                  }}
                  style={{
                    color: vurguRengi === "monochrome" ? "#ffffff" : koyuArkaPlanLogoRengi,
                  }}
                  className="cursor-pointer flex-1 flex items-center justify-center overflow-hidden transition-colors duration-300"
                >
                  <Logo className="w-full max-h-15" />
                </div>
              </div>

              {yanPanelModu === "menu" && (
                <nav className="space-y-1.5">
                  {menuElemanlari.map((item) => {
                    const Ikon = item.ikon;
                    const secili = aktifSekme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sekmeyeGec(item.id);
                          setMenuAcik(false);
                        }}
                        className={`touch-manipulation group relative w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-200 ease-out ${
                          secili
                            ? "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-md translate-x-1"
                            : "text-stone-300 hover:bg-white/[0.07] hover:text-[var(--ns-accent,#DFB468)] hover:translate-x-1.5"
                        }`}
                      >
                        {!secili && (
                          <span className="absolute left-1.5 w-1 h-0 group-hover:h-5 rounded-full bg-[var(--ns-accent,#DFB468)] transition-all duration-200" />
                        )}
                        <Ikon className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <span>{item.ad}</span>
                      </button>
                    );
                  })}
                </nav>
              )}

              {yanPanelModu === "notlar" && (
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                    <StickyNote className="w-4 h-4 shrink-0" /> Operasyon Not Defteri
                  </div>
                  <form
                    onSubmit={operasyonNotuEkle}
                    className="flex items-center gap-1.5 w-full min-w-0"
                  >
                    <input
                      type="text"
                      placeholder="Hızlı not ekle..."
                      value={yeniNotMetni}
                      onChange={(e) => setYeniNotMetni(e.target.value)}
                      style={{
                        backgroundColor: "#1c1c23",
                        color: "#f7f6f2",
                        borderColor: "#32323e",
                      }}
                      className="flex-1 min-w-0 w-full h-9 px-3 rounded-xl border text-xs placeholder:text-stone-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="touch-manipulation h-9 w-9 rounded-xl bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-sm font-bold shrink-0 flex items-center justify-center transition hover:opacity-90"
                    >
                      +
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-72 overflow-y-auto overflow-x-hidden">
                    {operasyonNotlari.length === 0 ? (
                      <p className="text-[11px] text-stone-400 text-center py-4">
                        Henüz saha notu eklenmemiş.
                      </p>
                    ) : (
                      operasyonNotlari.map((not) => (
                        <div
                          key={not.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs min-w-0"
                        >
                          <button
                            type="button"
                            onClick={() => operasyonNotuToggle(not.id)}
                            className={`flex items-center gap-2 text-left flex-1 min-w-0 ${
                              not.tamamlandi ? "line-through text-stone-500" : "text-stone-100"
                            }`}
                          >
                            <span
                              className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                not.tamamlandi
                                  ? "bg-emerald-500 border-emerald-500 text-black"
                                  : "border-zinc-600"
                              }`}
                            >
                              {not.tamamlandi && <Check className="w-3 h-3" />}
                            </span>
                            <span className="truncate">{not.metin}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => operasyonNotuSil(not.id)}
                            className="text-stone-500 hover:text-red-400 p-0.5 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {yanPanelModu === "doviz" && (() => {
                const miktar = Number(ceviriTutar) || 0;
                const tlDegeri =
                  ceviriBirim === "USD"
                    ? miktar * usdKur
                    : ceviriBirim === "SAR"
                    ? miktar * sarKur
                    : miktar;
                const usdDegeri = usdKur > 0 ? tlDegeri / usdKur : 0;
                const sarDegeri = sarKur > 0 ? tlDegeri / sarKur : 0;

                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                        <ArrowLeftRight className="w-4 h-4" /> Anlık Döviz Çevirici
                      </span>
                      <button
                        type="button"
                        onClick={kurlariCek}
                        title="Kurları Güncelle"
                        className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-stone-300 transition"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${kurGuncelleniyor ? "animate-spin" : ""}`}
                        />
                      </button>
                    </div>

                    <input
                      type="number"
                      placeholder="Tutar girin..."
                      value={ceviriTutar}
                      onChange={(e) => {
                        const temiz = e.target.value.replace(/^0+(?=\d)/, "");
                        setCeviriTutar(temiz);
                      }}
                      style={{
                        backgroundColor: "#1c1c23",
                        color: "#f7f6f2",
                        borderColor: "#32323e",
                      }}
                      className="w-full h-10 px-3 rounded-xl border text-sm font-bold"
                    />

                    <div className="grid grid-cols-3 gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/10">
                      {(
                        [
                          { id: "USD", etiket: "USD ($)" },
                          { id: "SAR", etiket: "SAR" },
                          { id: "TRY", etiket: "TRY (₺)" },
                        ] as const
                      ).map((birim) => {
                        const secili = ceviriBirim === birim.id;
                        return (
                          <button
                            key={birim.id}
                            type="button"
                            onClick={() => setCeviriBirim(birim.id)}
                            className={`touch-manipulation py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                              secili
                                ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-xs"
                                : "text-stone-300 hover:bg-white/[0.06]"
                            }`}
                          >
                            {birim.etiket}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
                        <span className="text-stone-400">Amerikan Doları:</span>
                        <span className="font-bold text-sm text-white">
                          {usdDegeri.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} $
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
                        <span className="text-stone-400">Suudi Riyali:</span>
                        <span className="font-bold text-sm text-[var(--ns-accent,#DFB468)]">
                          {sarDegeri.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} SAR
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
                        <span className="text-stone-400">Türk Lirası:</span>
                        <span className="font-bold text-sm text-emerald-400">
                          {tlDegeri.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ₺
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {yanPanelModu === "rehber" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                    <Building2 className="w-4 h-4" /> Kafile &amp; Otel Rehberi
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {turlar.map((t) => {
                      const kisi = umreciler.filter((u) => u.turId === t.id).length;
                      return (
                        <div
                          key={t.id}
                          onClick={() => {
                            navigasyonKaydet({ sekme: "turlar", turDetayId: t.id });
                            setMenuAcik(false);
                          }}
                          className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 space-y-1 cursor-pointer transition"
                        >
                          <p className="text-xs font-bold text-white truncate">{t.ad}</p>
                          <p className="text-[11px] text-[var(--ns-accent,#DFB468)]">
                            Gidiş: {t.baslangicTarihi} • {kisi}/{t.kontenjan} Kişi
                          </p>
                          <p className="text-[10px] text-stone-400 truncate">
                            Mekke: {t.mekkeOtel || "Belirtilmedi"}
                          </p>
                          <p className="text-[10px] text-stone-400 truncate">
                            Medine: {t.medineOtel || "Belirtilmedi"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {yanPanelModu === "hesap" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                    <Calculator className="w-4 h-4" /> Hesap Makinesi
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#101014] border border-zinc-800 text-right space-y-1">
                    <div className="text-[11px] text-stone-500 h-4 font-mono truncate">
                      {hesapOnceki !== null && hesapIslem
                        ? `${hesapOnceki} ${hesapIslem}`
                        : ""}
                    </div>
                    <div className="text-2xl font-bold text-white font-mono truncate">
                      {hesapEkran}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      "C", "⌫", "÷", "×",
                      "7", "8", "9", "-",
                      "4", "5", "6", "+",
                      "1", "2", "3", "=",
                      "0", ".",
                    ].map((tus) => {
                      const islemMi = ["÷", "×", "-", "+"].includes(tus);
                      const esittirMi = tus === "=";
                      const temizleMi = tus === "C" || tus === "⌫";
                      return (
                        <button
                          key={tus}
                          type="button"
                          onClick={() => hesapTusBas(tus)}
                          className={`touch-manipulation h-11 rounded-xl font-bold text-sm transition active:scale-95 ${
                            tus === "0" ? "col-span-2" : ""
                          } ${
                            esittirMi
                              ? "row-span-2 h-full bg-gradient-to-b from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] shadow-sm"
                              : islemMi
                              ? "bg-white/10 hover:bg-white/15 text-[var(--ns-accent,#DFB468)]"
                              : temizleMi
                              ? "bg-red-500/15 hover:bg-red-500/25 text-red-300"
                              : "bg-white/[0.06] hover:bg-white/[0.12] text-white"
                          }`}
                        >
                          {tus}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="relative z-10 space-y-2.5">
              <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
                {(
                  [
                    { id: "doviz", ad: "Döviz", ikon: ArrowLeftRight },
                    { id: "hesap", ad: "Hesap", ikon: Calculator },
                    { id: "notlar", ad: "Not", ikon: StickyNote },
                    { id: "rehber", ad: "Otel", ikon: Building2 },
                    { id: "menu", ad: "Menü", ikon: LayoutDashboard },
                  ] as const
                ).map((item) => {
                  const Ikon = item.ikon;
                  const aktif = yanPanelModu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => yanPanelModuDegistir(item.id)}
                      title={item.ad}
                      className={`touch-manipulation flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[9.5px] font-bold transition ${
                        aktif
                          ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-xs"
                          : "text-stone-400 hover:bg-white/[0.07] hover:text-stone-100"
                      }`}
                    >
                      <Ikon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-full leading-none">
                        {item.ad}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white/[0.04] p-3.5 rounded-2xl text-xs space-y-1.5 border border-white/10">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-stone-400">Bulut:</span>
                  <button
                    type="button"
                    onClick={() => buluttanCek(false)}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    {bulutDurumu}
                  </button>
                </div>
                <div className="flex justify-between text-stone-300 text-[11px]">
                  <span>1 USD: {usdKur.toFixed(2)}₺</span>
                  <span>1 SAR: {sarKur.toFixed(2)}₺</span>
                </div>
              </div>
            </div>
          </aside>
        </>
      )}

      {menuAcik && yanPanelModu !== "kapali" && (
        <div
          onClick={() => setMenuAcik(false)}
          className="fixed inset-0 z-40 bg-black/30"
        />
      )}

      {guncellemeBilgisi && guncellemeModaliAcik && (
        <GuncellemeModali
          bilgi={guncellemeBilgisi}
          mevcutSurum={MEVCUT_SURUM}
          electronMu={electronMu}
          onKapat={() => setGuncellemeModaliAcik(false)}
        />
      )}

      {/* ÜST PANEL (HEADER) + TEK EVRENSEL MİNİMAL GERİ OK UCU */}
      <div className="px-3 pt-1 md:px-6 md:pt-5 lg:px-8 max-w-7xl mx-auto w-full shrink-0">

        <div className="relative mb-3">
          {/* MASAÜSTÜ: BEYAZ KUTUNUN KONUMUNU HİÇ BOZMADAN HEMEN SOL DIŞINDA MİNİMAL GERİ OK UCU */}
          <button
            type="button"
            data-ns-geri-buton="true"
            onClick={geriGit}
            disabled={gecmisIndeks <= 0}
            title="Geri Git (Alt + Sol Ok)"
            style={
              gecmisIndeks > 0
                ? {
                    color:
                      vurguRengi === "gold"
                        ? koyuTema
                          ? "#E6BE74"
                          : "#B88B4A"
                        : aktifHexRenk,
                  }
                : undefined
            }
            className={`hidden md:flex touch-manipulation items-center justify-center w-8 h-8 rounded-full md:absolute md:-left-9 md:top-1/2 md:-translate-y-1/2 z-10 transition-all ${
              gecmisIndeks > 0
                ? "hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] hover:-translate-x-0.5 active:scale-90 cursor-pointer"
                : "text-stone-400 opacity-25 cursor-default"
            }`}
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.4]" />
          </button>

          <header className="relative w-full bg-white px-4 py-2.5 md:px-6 md:py-3 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="hidden md:grid md:grid-cols-3 items-center gap-3">
              <div className="min-w-0 pl-2">
                <h2 className="text-xl font-semibold tracking-wide text-stone-800 truncate">
                  {aktifSekme === "turlar" && seciliDetayTuru
                    ? seciliDetayTuru.ad.toLocaleUpperCase("tr-TR")
                    : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
                </h2>
              </div>

              <div className="flex items-center justify-center gap-1">
                <span className="w-px h-12 bg-stone-300/80 shadow-[2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
                <div
                  onClick={anaSayfayaSifirla}
                  style={{ color: uyumluLogoRengi }}
                  className="cursor-pointer transition-all active:scale-95"
                >
                  <Logo className="h-18 scale-80 w-auto" />
                </div>
                <span className="w-px h-12 bg-stone-300/80 shadow-[-2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
              </div>

              <div className="flex items-center justify-end gap-2">
                {yanPanelModu === "kapali" && (
                  <button
                    type="button"
                    onClick={kurlariCek}
                    title={`Kurları Güncelle (Son: ${sonKurSaati})`}
                    className="touch-manipulation flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200 hover:bg-stone-100 text-left transition"
                  >
                    <div className="leading-tight text-[11px] font-semibold">
                      <div className="text-stone-800">
                        $:{" "}
                        <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                          {usdKur.toFixed(2)}₺
                        </span>
                      </div>
                      <div className="text-stone-600">
                        SAR:{" "}
                        <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                          {sarKur.toFixed(2)}₺
                        </span>
                      </div>
                    </div>
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-stone-400 shrink-0 ${
                        kurGuncelleniyor ? "animate-spin" : ""
                      }`}
                    />
                  </button>
                )}

                <div className="relative h-9 w-[74px] shrink-0">
                  <div
                    className={`absolute right-0 top-0 rounded-xl border overflow-hidden transform-gpu will-change-[width] transition-[width,background-color,border-color,box-shadow] duration-200 ease-out ${
                      hizliAramaAcik
                        ? "z-50 w-[360px] bg-white border-[var(--ns-accent,#DFB468)] shadow-2xl"
                        : "z-10 w-[74px] bg-stone-50 border-stone-200 hover:bg-stone-100 hover:border-[var(--ns-accent,#DFB468)] hover:shadow-xs cursor-pointer select-none"
                    }`}
                    onClick={() => {
                      if (!hizliAramaAcik) aramaPenceresiniAc();
                    }}
                  >
                    <div
                      className={`h-9 flex items-center ${
                        hizliAramaAcik ? "px-2 gap-1.5" : "px-3 gap-1.5"
                      }`}
                    >
                      {hizliAramaAcik ? (
                        <button
                          type="button"
                          title="Ara (En Üstteki Sonuca Git)"
                          onClick={(e) => {
                            e.stopPropagation();
                            const hedef = evrenselSonuclar[0];
                            if (hedef) {
                              hedef.aksiyon();
                              setHizliAramaAcik(false);
                              setHizliAramaSorgu("");
                            }
                          }}
                          className="touch-manipulation p-1 rounded-lg hover:bg-stone-100 active:scale-75 transition-transform duration-150 shrink-0 cursor-pointer"
                        >
                          <Search className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />
                        </button>
                      ) : (
                        <Search className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                      )}
                      {hizliAramaAcik ? (
                        <>
                          <input
                            type="text"
                            autoFocus
                            placeholder="Herhangi bir şey arayın..."
                            value={hizliAramaSorgu}
                            onChange={(e) => {
                              setHizliAramaSorgu(e.target.value);
                              setSeciliAramaIndeks(-1);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setSeciliAramaIndeks((prev) =>
                                  evrenselSonuclar.length > 0
                                    ? (prev + 1) % evrenselSonuclar.length
                                    : -1
                                );
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setSeciliAramaIndeks((prev) =>
                                  evrenselSonuclar.length > 0
                                    ? prev <= 0
                                      ? evrenselSonuclar.length - 1
                                      : prev - 1
                                    : -1
                                );
                              } else if (e.key === "Enter") {
                                const hedef =
                                  seciliAramaIndeks >= 0
                                    ? evrenselSonuclar[seciliAramaIndeks]
                                    : evrenselSonuclar[0];
                                if (hedef) {
                                  e.preventDefault();
                                  hedef.aksiyon();
                                  setHizliAramaAcik(false);
                                  setHizliAramaSorgu("");
                                }
                              }
                            }}
                            className="ns-search-input flex-1 min-w-0 text-xs font-semibold bg-transparent focus:outline-none border-none placeholder:select-none"
                          />
                          {hizliAramaSorgu && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHizliAramaSorgu("");
                                setSeciliAramaIndeks(-1);
                              }}
                              className="text-[11px] text-stone-400 hover:text-stone-700 px-1 shrink-0"
                            >
                              Temizle
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHizliAramaAcik(false);
                            }}
                            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-stone-600 whitespace-nowrap select-none">
                          Ara
                        </span>
                      )}
                    </div>

                    {hizliAramaAcik && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onMouseMove={() => {
                          if (seciliAramaIndeks !== -1) setSeciliAramaIndeks(-1);
                        }}
                        className="max-h-[340px] overflow-y-auto border-t border-stone-200 p-2 space-y-2.5 text-xs animate-ns-search-drop select-none"
                      >
                        {evrenselSonuclar.length === 0 ? (
                          <p className="text-center text-stone-400 py-8">
                            &quot;{hizliAramaSorgu}&quot; ile eşleşen bir sonuç bulunamadı.
                          </p>
                        ) : (
                          (
                            [
                              "Özellikler & Sayfalar",
                              "Turlar & Kafileler",
                              "Umreciler",
                              "Kasa Hareketleri",
                            ] as const
                          ).map((grupAdi) => {
                            const grupOgeleri = evrenselSonuclar.filter(
                              (o) => o.grup === grupAdi
                            );
                            if (grupOgeleri.length === 0) return null;

                            return (
                              <div key={grupAdi} className="space-y-0.5">
                                <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2 pb-0.5">
                                  {grupAdi} ({grupOgeleri.length})
                                </p>
                                {grupOgeleri.map((oge) => {
                                  const globalIdx = evrenselSonuclar.findIndex(
                                    (x) => x.id === oge.id
                                  );
                                  const secili = globalIdx === seciliAramaIndeks;

                                  return (
                                    <button
                                      key={oge.id}
                                      type="button"
                                      onClick={() => {
                                        oge.aksiyon();
                                        setHizliAramaAcik(false);
                                        setHizliAramaSorgu("");
                                      }}
                                      className={`ns-search-item w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left text-stone-800 ${
                                        secili ? "is-active" : ""
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="ns-search-title font-bold truncate text-xs text-stone-800">
                                          {oge.baslik}
                                        </p>
                                        <p className="ns-search-sub text-[10px] truncate mt-0.5 text-stone-500">
                                          {oge.altBilgi}
                                        </p>
                                      </div>

                                      {oge.etiket && (
                                        <span className="ns-search-badge shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 text-stone-600">
                                          {oge.etiket} →
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="md:hidden py-2.5">
              <div className="flex items-center justify-between gap-2 px-5">
                <div
                  onClick={anaSayfayaSifirla}
                  style={{ color: uyumluLogoRengi }}
                  className="cursor-pointer transition-all active:scale-95 shrink-0"
                >
                  <Logo className="h-10 scale-120 w-auto" />
                </div>

                <div className="flex items-center justify-end gap-3 shrink-0 -mr-3">
                  {yanPanelModu === "kapali" && (
                    <button
                      type="button"
                      onClick={kurlariCek}
                      className="touch-manipulation px-2 py-1 rounded-xl bg-stone-50 border border-stone-200 text-left leading-tight text-[10px] font-semibold shrink-0"
                    >
                      <div className="text-stone-800">
                        $:{" "}
                        <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                          {usdKur.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-stone-600">
                        R:{" "}
                        <span className="text-[var(--ns-accent-text,#9E7538)] font-bold">
                          {sarKur.toFixed(2)}
                        </span>
                      </div>
                    </button>
                  )}

                  <div className="relative h-8 w-[64px] shrink-0">
                    <div
                      className={`absolute right-0 top-0 rounded-xl border overflow-hidden ${
                        hizliAramaAcik
                          ? "z-50 w-[calc(100vw-48px)] max-w-[340px] bg-white border-[var(--ns-accent,#DFB468)] shadow-2xl origin-top-right animate-ns-pop"
                          : "z-10 w-[64px] bg-stone-50 border-stone-200 hover:border-[var(--ns-accent,#DFB468)] active:scale-95 cursor-pointer select-none"
                      }`}
                      onClick={() => {
                        if (!hizliAramaAcik) aramaPenceresiniAc();
                      }}
                    >
                      <div
                        className={`h-8 flex items-center ${
                          hizliAramaAcik ? "px-2 gap-1.5" : "px-2.5 gap-1"
                        }`}
                      >
                        {hizliAramaAcik ? (
                          <button
                            type="button"
                            title="Ara"
                            onClick={(e) => {
                              e.stopPropagation();
                              const hedef = evrenselSonuclar[0];
                              if (hedef) {
                                hedef.aksiyon();
                                setHizliAramaAcik(false);
                                setHizliAramaSorgu("");
                              }
                            }}
                            className="touch-manipulation p-1 rounded-lg active:scale-75 transition-transform duration-150 shrink-0"
                          >
                            <Search className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" />
                          </button>
                        ) : (
                          <Search className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                        )}
                        {hizliAramaAcik ? (
                          <>
                            <input
                              type="text"
                              autoFocus
                              placeholder="Herhangi bir şey arayın..."
                              value={hizliAramaSorgu}
                              onChange={(e) => {
                                setHizliAramaSorgu(e.target.value);
                                setSeciliAramaIndeks(-1);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  const hedef =
                                    seciliAramaIndeks >= 0
                                      ? evrenselSonuclar[seciliAramaIndeks]
                                      : evrenselSonuclar[0];
                                  if (hedef) {
                                    e.preventDefault();
                                    hedef.aksiyon();
                                    setHizliAramaAcik(false);
                                    setHizliAramaSorgu("");
                                  }
                                }
                              }}
                              className="flex-1 min-w-0 text-xs font-semibold bg-transparent focus:outline-none border-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHizliAramaAcik(false);
                              }}
                              className="p-0.5 rounded-lg text-stone-400 hover:text-stone-700 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-stone-600 whitespace-nowrap">
                            Ara
                          </span>
                        )}
                      </div>

                      {hizliAramaAcik && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="max-h-[320px] overflow-y-auto border-t border-stone-200 p-2 space-y-2.5 text-xs animate-ns-search-drop select-none"
                        >
                          {evrenselSonuclar.length === 0 ? (
                            <p className="text-center text-stone-400 py-8">
                              &quot;{hizliAramaSorgu}&quot; ile eşleşen bir sonuç bulunamadı.
                            </p>
                          ) : (
                            (
                              [
                                "Özellikler & Sayfalar",
                                "Turlar & Kafileler",
                                "Umreciler",
                                "Kasa Hareketleri",
                              ] as const
                            ).map((grupAdi) => {
                              const grupOgeleri = evrenselSonuclar.filter(
                                (o) => o.grup === grupAdi
                              );
                              if (grupOgeleri.length === 0) return null;

                              return (
                                <div key={grupAdi} className="space-y-0.5">
                                  <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2 pb-0.5">
                                    {grupAdi} ({grupOgeleri.length})
                                  </p>
                                  {grupOgeleri.map((oge) => (
                                    <button
                                      key={oge.id}
                                      type="button"
                                      onClick={() => {
                                        oge.aksiyon();
                                        setHizliAramaAcik(false);
                                        setHizliAramaSorgu("");
                                      }}
                                      className="ns-search-item w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left text-stone-800"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="ns-search-title font-bold truncate text-xs text-stone-800">
                                          {oge.baslik}
                                        </p>
                                        <p className="ns-search-sub text-[10px] truncate mt-0.5 text-stone-500">
                                          {oge.altBilgi}
                                        </p>
                                      </div>

                                      {oge.etiket && (
                                        <span className="ns-search-badge shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 text-stone-600">
                                          {oge.etiket} →
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* MOBİL: LOGO & ARA'YA DOKUNMADAN, BAŞLIĞIN SOLUNDAKİ BOŞLUKTA MİNİMAL GERİ OK UCU */}
              <div className="relative px-4 mt-1.5 flex items-center justify-center transform translate-y-2">
                <button
                  type="button"
                  data-ns-geri-buton="true"
                  onClick={geriGit}
                  disabled={gecmisIndeks <= 0}
                  title="Geri Git"
                  style={
                    gecmisIndeks > 0
                      ? {
                          color:
                            vurguRengi === "gold"
                              ? koyuTema
                                ? "#E6BE74"
                                : "#B88B4A"
                              : aktifHexRenk,
                        }
                      : undefined
                  }
                  className={`touch-manipulation absolute left-2 p-1 rounded-full transition-all ${
                    gecmisIndeks > 0
                      ? "active:scale-90 cursor-pointer"
                      : "text-stone-400 opacity-25 cursor-default"
                  }`}
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
                </button>

                <h2 className="text-base font-semibold tracking-wide text-stone-800 leading-snug inline-block truncate max-w-[78%]">
                  {aktifSekme === "turlar" && seciliDetayTuru
                    ? seciliDetayTuru.ad.toLocaleUpperCase("tr-TR")
                    : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
                </h2>
              </div>
            </div>
          </header>

          {hizliAramaAcik && (
            <div
              onClick={() => setHizliAramaAcik(false)}
              className="fixed inset-0 z-40 bg-black/15"
            />
          )}
        </div>
      </div>

      {/* 6 SAYFA YAN YANA 144 HZ GPU PAGER */}
      <div className="flex-1 w-full overflow-hidden">
        <div
          ref={pagerTrackRef}
          style={{
            transform: `translate3d(${-suAnkiSekmeIndex * ekranGenisligi}px, 0, 0)`,
          }}
          className="flex h-full will-change-transform"
        >
          {/* SAYFA 1: GENEL BAKIŞ */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility: suAnkiSekmeIndex > 1 ? "hidden" : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full space-y-5 pt-1">
{genelBakisStili === "vitrin" && (
                <div className="space-y-5 animate-ns-enter">
                  {/* 1. BÖLÜM: HIZLI AKSİYON KARTLARI */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        navigasyonKaydet({
                          sekme: "umreciler",
                          turDetayId: null,
                          umreciMod: "kayit-al",
                        })
                      }
                      className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                    >
                      <UserPlus className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                          + Yolcu Kaydı
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          Pasaport OCR veya manuel
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigasyonKaydet({ sekme: "turlar", turDetayId: null, turAlt: "yeni" })
                      }
                      className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                    >
                      <Plane className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                          Yeni Tur Planla
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          Maliyet &amp; paket hesabı
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigasyonKaydet({
                          sekme: "kasa",
                          turDetayId: null,
                          kasaAlt: "islem-ekle",
                        })
                      }
                      className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                    >
                      <PlusCircle className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                          Kasa Hareketi
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          Gelir veya gider işle
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("yazdir")}
                      className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                    >
                      <ScanLine className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                          Excel &amp; PDF Çıktı
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          Kafile ve oda listesi
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* 2. BÖLÜM: TEMEL OPERASYON METRİKLERİ */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
                    <div
                      onClick={() => sekmeyeGec("turlar")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-500">
                          Aktif Kafile
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-2xl font-bold text-stone-800">
                        {aktifTurlar.length} Tur
                      </p>
                      {yaklasanTurBilgisi ? (
                        <span className="inline-flex items-center text-[11px] font-bold bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)] px-2.5 py-1 rounded-lg w-fit">
                          {yaklasanTurBilgisi.kalanGun >= 0
                            ? `Uçuşa ${yaklasanTurBilgisi.kalanGun} gün`
                            : "Seferler aktif"}
                        </span>
                      ) : (
                        <span className="text-xs text-stone-500">Turları yönet →</span>
                      )}
                    </div>

                    <div
                      onClick={() => sekmeyeGec("umreciler")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-500">
                          Toplam Yolcu
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-2xl font-bold text-stone-800">
                        {aktifUmreciler.length}{" "}
                        <span className="text-sm font-medium text-stone-400">
                          / {toplamKontenjan}
                        </span>
                      </p>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                          style={{
                            width: `${
                              toplamKontenjan > 0
                                ? Math.min(100, Math.round((aktifUmreciler.length / toplamKontenjan) * 100))
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    <div
                      onClick={() =>
                        navigasyonKaydet({
                          sekme: "umreciler",
                          turDetayId: null,
                          umreciMod: "liste",
                          eksikFiltre: true,
                        })
                      }
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                          Eksik Evrak
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-2xl font-bold text-stone-800">
                        {eksikEvrakSayisi} Kişi
                      </p>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg w-fit ${
                          eksikEvrakSayisi > 0
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {eksikEvrakSayisi > 0 ? "Listeyi aç →" : "Tüm evraklar tamam ✓"}
                      </span>
                    </div>

                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-500">
                          Kalan Alacak
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                      <p className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)]">
                        {formatSeciliDoviz(kalanToplamAlacak)}
                      </p>
                      <span className="text-[11px] font-semibold text-stone-500">
                        Tahsilat Oranı: %{tahsilatOrani}
                      </span>
                    </div>
                  </div>

                  {/* 3. BÖLÜM: AKTİF KAFİLELER + TAHSİLAT ÖZETİ */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-xs space-y-4 h-full flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                          <div className="min-w-0">
                            <h3 className="font-bold text-stone-800 text-sm">
                              Aktif Kafileler
                            </h3>
                            <p className="text-xs text-stone-500 truncate mt-0.5">
                              Odalama, PNR ve yolcu detayları için karta dokunun
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => sekmeyeGec("turlar")}
                            className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline shrink-0"
                          >
                            Tüm Turlar →
                          </button>
                        </div>

                        <div className="space-y-3">
                          {aktifTurlar.map((tur) => {
                            const turYolculari = umreciler.filter((u) => u.turId === tur.id);
                            const dolulukYuzde = Math.min(
                              100,
                              Math.round((turYolculari.length / Math.max(1, tur.kontenjan)) * 100)
                            );
                            const tamEvrakSayisi = turYolculari.filter(
                              (u) => u.pasaportTeslim && u.vizeDurumu === "Onaylandı"
                            ).length;

                            return (
                              <div
                                key={tur.id}
                                onClick={() =>
                                  navigasyonKaydet({ sekme: "turlar", turDetayId: tur.id })
                                }
                                className="p-4 rounded-2xl border border-stone-200/80 bg-stone-50/70 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer transition-all duration-200 space-y-3"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <h4 className="font-bold text-stone-800 text-sm uppercase truncate">
                                      {tur.ad.toLocaleUpperCase("tr-TR")}
                                    </h4>
                                    <p className="text-xs text-stone-500 mt-0.5">
                                      Gidiş: {tur.baslangicTarihi} • {tur.mekkeGece}G Mekke +{" "}
                                      {tur.medineGece}G Medine
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700">
                                      Evrak: {tamEvrakSayisi}/{turYolculari.length}
                                    </span>
                                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]">
                                      {turYolculari.length}/{tur.kontenjan} Kişi
                                    </span>
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="w-full bg-stone-200/80 h-2 rounded-full overflow-hidden">
                                    <div
                                      className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                                      style={{ width: `${dolulukYuzde}%` }}
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                                    <span>Doluluk: %{dolulukYuzde}</span>
                                    <span>
                                      2&apos;li: {formatSeciliDoviz(tur.fiyat2Li)} • 3&apos;lü: {formatSeciliDoviz(tur.fiyat3Lu)} •
                                      4&apos;lü: {formatSeciliDoviz(tur.fiyat4Lu)}
                                    </span>
                                  </div>
                                  {(() => {
                                    const turKalan = turYolculari.reduce(
                                      (acc, u) =>
                                        acc +
                                        (u.ucretsizMi
                                          ? 0
                                          : Math.max(0, Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0))),
                                      0
                                    );
                                    return (
                                      <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between text-[11px]">
                                        <span className="font-medium text-stone-500">
                                          Tur Kalan Alacak
                                        </span>
                                        <span
                                          className={`font-bold ${
                                            turKalan > 0
                                              ? "text-amber-700"
                                              : "text-emerald-700"
                                          }`}
                                        >
                                          {turKalan > 0
                                            ? formatSeciliDoviz(turKalan)
                                            : "Alacak Yok ✓"}
                                        </span>
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] transition-all duration-200 shadow-xs space-y-4 h-full flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                          <div>
                            <h3 className="font-bold text-stone-800 text-sm">
                              Tahsilat Özeti
                            </h3>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Sözleşme, tahsilat ve alacak durumu
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => sekmeyeGec("kasa")}
                            className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline shrink-0"
                          >
                            Kasayı Aç →
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                            <span className="text-stone-500 block">Tahsil Edilen</span>
                            <span className="text-base font-bold text-emerald-700 mt-1 block">
                              +{formatSeciliDoviz(toplamTahsilEdilen)}
                            </span>
                          </div>
                          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                            <span className="text-stone-500 block">Toplam Sözleşme</span>
                            <span className="text-base font-bold text-stone-800 mt-1 block">
                              {formatSeciliDoviz(beklenenToplamCiro)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-stone-500">Tahsilat İlerlemesi</span>
                          <span className="text-[var(--ns-accent-text,#9E7538)]">
                            %{tahsilatOrani}
                          </span>
                        </div>
                        <div className="w-full bg-stone-200/80 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                            style={{ width: `${tahsilatOrani}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. BÖLÜM: EVRAK BEKLEYENLER */}
                  <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-xs space-y-3.5 w-full">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                      <h3 className="font-bold text-stone-800 text-sm inline-flex items-center gap-1.5">
                        <FileWarning className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                        Evrak Bekleyenler ({eksikEvrakSayisi})
                      </h3>
                      {eksikEvrakSayisi > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            navigasyonKaydet({
                              sekme: "umreciler",
                              turDetayId: null,
                              umreciMod: "liste",
                              eksikFiltre: true,
                            })
                          }
                          className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                        >
                          Tümünü Gör →
                        </button>
                      )}
                    </div>

                    {eksikEvrakListesi.length === 0 ? (
                      <div className="py-5 text-center text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl">
                        ✓ Tüm yolcuların pasaport ve vize işlemleri tamamlanmış.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {eksikEvrakListesi.slice(0, 6).map((u) => {
                          const turAdi =
                            turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                          const temizTel = (u.telefon || "").replace(/\D/g, "");
                          const wpTel = temizTel.startsWith("0")
                            ? `9${temizTel}`
                            : temizTel.startsWith("90")
                            ? temizTel
                            : temizTel
                            ? `90${temizTel}`
                            : "";
                          const wpMesaj = encodeURIComponent(
                            `Sayın ${u.adSoyad}, Nurusiyah Turizm (${turAdi}) kaydınız için eksik evrak/pasaport sürecinizi hatırlatmak isteriz.`
                          );

                          return (
                            <div
                              key={u.id}
                              className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 hover:border-[var(--ns-accent,#DFB468)] transition-all duration-200 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-stone-800 text-xs truncate">
                                  {u.adSoyad}
                                </p>
                                <p className="text-[11px] text-stone-500 truncate">
                                  {turAdi}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handlePasaportToggle(u.id)}
                                  className={`touch-manipulation px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                    u.pasaportTeslim
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-red-50 text-red-700 border-red-200"
                                  }`}
                                >
                                  {u.pasaportTeslim ? "Pasaport ✓" : "Pasaport !"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleVizeDegistir(u.id)}
                                  className="touch-manipulation px-2 py-1 rounded-lg text-[10px] font-bold bg-white border border-stone-200 text-stone-700"
                                >
                                  {u.vizeDurumu}
                                </button>
                                {wpTel && (
                                  <a
                                    href={`https://wa.me/${wpTel}?text=${wpMesaj}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="WhatsApp Hatırlatma"
                                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {genelBakisStili === "minimal" && (
                <div className="space-y-6 animate-ns-enter">
                  <div className="bg-white p-7 rounded-3xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-6">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-[var(--ns-accent-text,#9E7538)]">
                        Nurusiyah Turizm • Yönetici Özeti
                      </span>
                      <h3 className="text-2xl font-bold text-stone-900 mt-1">
                        Operasyon Durumu Genel Bakış
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        Sistemde kayıtlı toplam {aktifUmreciler.length} aktif yolcu ve {aktifTurlar.length} aktif kafile bulunmaktadır.
                      </p>
                    </div>

                    <div className="flex gap-6">
                      <div className="text-right">
                        <span className="text-xs text-stone-400 block">Aktif Yolcu</span>
                        <span className="text-2xl font-bold text-stone-800">{aktifUmreciler.length}</span>
                      </div>
                      <div className="w-px bg-stone-200" />
                      <div className="text-right">
                        <span className="text-xs text-stone-400 block">Kalan Alacak</span>
                        <span className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)]">
                          {formatSeciliDoviz(kalanToplamAlacak)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div
                      onClick={() => sekmeyeGec("turlar")}
                      className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-3"
                    >
                      <Plane className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <div>
                        <h4 className="font-bold text-stone-800 text-base">
                          Aktif Turlar ({aktifTurlar.length})
                        </h4>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Tur bazlı kalan alacak ve doluluk
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2 border-t border-stone-100 text-xs">
                        {aktifTurlar.map((t) => {
                          const tKalan = umreciler
                            .filter((u) => u.turId === t.id)
                            .reduce(
                              (acc, u) =>
                                acc +
                                (u.ucretsizMi
                                  ? 0
                                  : Math.max(
                                      0,
                                      Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0)
                                    )),
                              0
                            );
                          return (
                            <div
                              key={t.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="text-stone-600 font-medium truncate">
                                {t.ad}
                              </span>
                              <span
                                className={`font-bold shrink-0 ${
                                  tKalan > 0 ? "text-amber-700" : "text-emerald-700"
                                }`}
                              >
                                {tKalan > 0 ? formatSeciliDoviz(tKalan) : "0$ ✓"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div
                      onClick={() => sekmeyeGec("umreciler")}
                      className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-2.5"
                    >
                      <Users className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <h4 className="font-bold text-stone-800 text-base">
                        Yolcu &amp; Evrak Arşivi
                      </h4>
                      <p className="text-xs text-stone-500">Pasaport ve vize durum takibi</p>
                    </div>
                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-2.5"
                    >
                      <Wallet className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <h4 className="font-bold text-stone-800 text-base">Kasa &amp; Finans</h4>
                      <p className="text-xs text-stone-500">
                        Gelir, gider ve tur net kâr raporu
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {genelBakisStili === "aksiyon" && (
                <div className="space-y-6 animate-ns-enter">
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] uppercase tracking-wider">
                        Öncelikli Operasyon Görevleri
                      </span>
                      <h3 className="text-lg font-bold text-stone-800 mt-0.5">
                        Bugün İlgilenilmesi Gereken İşlemler
                      </h3>
                    </div>
                    <span
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        eksikEvrakSayisi > 0
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {eksikEvrakSayisi} Eksik Evrak
                    </span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <h4 className="font-bold text-stone-800 text-sm">
                      Pasaportu veya Vizesi Beklenen Yolcular
                    </h4>
                    {eksikEvrakListesi.length === 0 ? (
                      <div className="p-8 text-center text-emerald-600 font-semibold text-sm">
                        ✓ Harika! Bekleyen veya eksik evrakı olan yolcu bulunmuyor.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {eksikEvrakListesi.map((u) => {
                          const turAdi =
                            turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                          return (
                            <div
                              key={u.id}
                              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-xs transition-all duration-200 flex items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-bold text-stone-800 text-xs">{u.adSoyad}</p>
                                <p className="text-[11px] text-stone-500">{turAdi}</p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handlePasaportToggle(u.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                    u.pasaportTeslim
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-red-50 text-red-700 border-red-200"
                                  }`}
                                >
                                  {u.pasaportTeslim ? "Pasaport ✓" : "Pasaport Eksik"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleVizeDegistir(u.id)}
                                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white border border-stone-200 text-stone-700"
                                >
                                  Vize: {u.vizeDurumu}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {genelBakisStili === "finans" && (
                <div className="space-y-6 animate-ns-enter">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                    >
                      <span className="text-xs text-stone-500 font-medium">
                        Toplam Sözleşme Cirosu
                      </span>
                      <p className="text-2xl font-bold text-stone-900 mt-1">
                        {formatSeciliDoviz(beklenenToplamCiro)}
                      </p>
                      {tlKarsiligiGoster && varsayilanDoviz !== "TL" && (
                        <span className="text-[11px] text-stone-400">
                          ≈ {Math.round(beklenenToplamCiro * usdKur).toLocaleString("tr-TR")} ₺
                        </span>
                      )}
                    </div>
                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                    >
                      <span className="text-xs text-stone-500 font-medium">
                        Tahsil Edilen Tutar
                      </span>
                      <p className="text-2xl font-bold text-emerald-700 mt-1">
                        +{formatSeciliDoviz(toplamTahsilEdilen)}
                      </p>
                      <span className="text-[11px] text-stone-400">
                        Tahsilat Oranı: %{tahsilatOrani}
                      </span>
                    </div>
                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                    >
                      <span className="text-xs text-stone-500 font-medium">
                        Kalan Toplam Alacak
                      </span>
                      <p className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)] mt-1">
                        {formatSeciliDoviz(kalanToplamAlacak)}
                      </p>
                      {tlKarsiligiGoster && varsayilanDoviz !== "TL" && (
                        <span className="text-[11px] text-stone-400">
                          ≈ {Math.round(kalanToplamAlacak * usdKur).toLocaleString("tr-TR")} ₺
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                      <h4 className="font-bold text-stone-800 text-sm">
                        Tur Bazlı Finansal Dağılım
                      </h4>
                      <button
                        type="button"
                        onClick={() => sekmeyeGec("kasa")}
                        className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                      >
                        Detaylı Kasa Raporu →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {aktifTurlar.map((t) => {
                        const yolcular = umreciler.filter((u) => u.turId === t.id);
                        const ciro = yolcular.reduce(
                          (a, b) => a + (b.ucretsizMi ? 0 : Number(b.toplamTutar || 0)),
                          0
                        );
                        const odenen = yolcular.reduce(
                          (a, b) => a + (b.ucretsizMi ? 0 : Number(b.odenenTutar || 0)),
                          0
                        );
                        return (
                          <div
                            key={t.id}
                            onClick={() =>
                              navigasyonKaydet({ sekme: "turlar", turDetayId: t.id })
                            }
                            className="p-4 rounded-xl border border-stone-200 bg-stone-50 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer transition-all duration-200 space-y-2"
                          >
                            <div className="flex justify-between items-center text-sm font-bold text-stone-800">
                              <span>{t.ad}</span>
                              <span className="text-xs bg-white px-2 py-1 rounded border border-stone-200">
                                {yolcular.length} Yolcu
                              </span>
                            </div>
                            {(() => {
                              const turKalanAlacak = yolcular.reduce(
                                (acc, b) =>
                                  acc +
                                  (b.ucretsizMi
                                    ? 0
                                    : Math.max(
                                        0,
                                        Number(b.toplamTutar || 0) - Number(b.odenenTutar || 0)
                                      )),
                                0
                              );
                              return (
                                <div className="space-y-1.5 text-xs text-stone-600">
                                  <div className="flex justify-between">
                                    <span>Ciro: {formatSeciliDoviz(ciro)}</span>
                                    <span className="font-bold text-emerald-700">
                                      Tahsil: {formatSeciliDoviz(odenen)}
                                    </span>
                                  </div>
                                  <div className="pt-1.5 border-t border-stone-200/80 flex justify-between items-center">
                                    <span className="font-semibold text-stone-700">
                                      Kalan Alacak:
                                    </span>
                                    <span
                                      className={`font-extrabold ${
                                        turKalanAlacak > 0
                                          ? "text-amber-700"
                                          : "text-emerald-700"
                                      }`}
                                    >
                                      {turKalanAlacak > 0
                                        ? formatSeciliDoviz(turKalanAlacak)
                                        : "Tamamlandı ✓"}
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

{genelBakisStili === "kompakt-kart" && (
                <div className="space-y-4 animate-ns-enter">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => sekmeyeGec("turlar")}
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <Plane className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">
                        {aktifTurlar.length} Aktif Tur
                      </p>
                      <p className="text-xs text-stone-500">Kafile ve odalama yönetimi →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("umreciler")}
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <Users className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">
                        {aktifUmreciler.length} Yolcu
                      </p>
                      <p className="text-xs text-stone-500">Pasaport ve kayıt listesi →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigasyonKaydet({
                          sekme: "umreciler",
                          turDetayId: null,
                          umreciMod: "liste",
                          eksikFiltre: true,
                        })
                      }
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <AlertCircle className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">
                        {eksikEvrakSayisi} Eksik Evrak
                      </p>
                      <p className="text-xs text-stone-500">
                        {eksikEvrakSayisi > 0
                          ? `${eksikPasaportSayisi} Pasaport • ${eksikVizeSayisi} Vize →`
                          : "Tüm evraklar tamam ✓"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("kasa")}
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <Wallet className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">
                        {kasaOzetTutari.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} {kasaOzetSembol}
                      </p>
                      <p className="text-xs text-stone-500">Fiili net kasa (gelir − gider) →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("yazdir")}
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <Printer className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">Excel &amp; PDF</p>
                      <p className="text-xs text-stone-500">Yolcu ve oda çıktısı al →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("ayarlar")}
                      className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                    >
                      <Settings className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                      <p className="text-lg font-bold text-stone-800">Ayarlar</p>
                      <p className="text-xs text-stone-500">Tema, yedek ve güvenlik →</p>
                    </button>
                  </div>
                </div>
              )}

              {genelBakisStili === "takvim-odakli" && (
                <div className="space-y-4 animate-ns-enter">
                  <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ns-accent-text,#9E7538)]">
                        Sefer &amp; Uçuş Takvimi
                      </span>
                      <h3 className="text-base md:text-lg font-bold text-stone-800 mt-0.5">
                        {yaklasanTurBilgisi
                          ? `Sıradaki Kafile: ${yaklasanTurBilgisi.tur.ad}`
                          : "Planlanmış Kafile Bulunmuyor"}
                      </h3>
                    </div>
                    {yaklasanTurBilgisi && (
                      <span className="px-3.5 py-2 rounded-xl bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-xs font-extrabold shrink-0">
                        {yaklasanTurBilgisi.kalanGun >= 0
                          ? `${yaklasanTurBilgisi.kalanGun} Gün Kaldı`
                          : "Aktif Sefer"}
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                    <h4 className="font-bold text-stone-800 text-sm">
                      Tarih Sırasına Göre Kafile Akışı
                    </h4>
                    <div className="space-y-2.5">
                      {[...turlar]
                        .sort(
                          (a, b) =>
                            new Date(a.baslangicTarihi).getTime() -
                            new Date(b.baslangicTarihi).getTime()
                        )
                        .map((tur) => {
                          const kisi = umreciler.filter((u) => u.turId === tur.id).length;
                          return (
                            <div
                              key={tur.id}
                              onClick={() =>
                                navigasyonKaydet({ sekme: "turlar", turDetayId: tur.id })
                              }
                              className="group p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm flex items-center justify-between gap-3 cursor-pointer transition-all duration-200"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="px-2.5 py-1.5 rounded-lg bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)] font-mono text-xs font-bold shrink-0">
                                  {tur.baslangicTarihi}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-bold text-stone-800 text-xs md:text-sm truncate uppercase">
                                    {tur.ad.toLocaleUpperCase("tr-TR")}
                                  </p>
                                  <p className="text-[11px] text-stone-500">
                                    {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                                {kisi}/{tur.kontenjan} Yolcu →
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SAYFA 2: TURLAR & HESAPLAYICI */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("turlar") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "turlar") &&
                (Math.abs(sekmeIdx("turlar") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("turlar")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "turlar"}
                    deps={[
                      seciliDetayTuru,
                      turAltSekme,
                      merkezEkleModu,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      odalamaHaritasi,
                      kilitliOdalarHaritasi,
                      titresimAktif,
                    ]}
                  >
                    {seciliDetayTuru ? (
                      <div
                        key={`tur-detay-${seciliDetayTuru.id}`}
                        className="animate-ns-enter"
                      >
                        <TurDetay
                          tur={seciliDetayTuru}
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          turlar={turlar}
                          umreciler={umreciler}
                          kayitliOdalar={
                            odalamaHaritasi[String(seciliDetayTuru.id)] || []
                          }
                          kayitliKilitliOdalar={
                            kilitliOdalarHaritasi[String(seciliDetayTuru.id)] || {}
                          }
                          kayitliMedineOdalar={
                            odalamaHaritasi[`${seciliDetayTuru.id}_medine`]
                          }
                          kayitliMedineKilitliOdalar={
                            kilitliOdalarHaritasi[`${seciliDetayTuru.id}_medine`]
                          }
                          onOdalarDegistir={handleOdalamaGuncelle}
                          onGeriDon={() => navigasyonKaydet({ turDetayId: null })}
                          onTurGuncelle={(guncel) => handleTurKaydet(guncel, true)}
                          onTurSil={(id) => {
                            handleTurSil(id);
                            navigasyonKaydet({ turDetayId: null });
                          }}
                          onUmreciEkle={handleUmreciEkle}
                          onUmreciGuncelle={handleUmreciGuncelle}
                          onTopluPnrAta={handleTopluPnrAta}
                          onOdemeEkle={handleOdemeEkle}
                          onUmreciSil={handleUmreciSil}
                          onPasaportToggle={handlePasaportToggle}
                          onVizeDegistir={handleVizeDegistir}
                          onCantaToggle={handleCantaToggle}
                        />
                      </div>
                    ) : (
                      <div key="tur-liste" className="animate-ns-enter">
                        <TurHesaplayici
                          aktifSekme={aktifSekme}
                          disAltSekme={turAltSekme}
                          yeniTurSekmesiniGizle={merkezEkleModu}
                          onAltSekmeDegistir={(alt) =>
                            navigasyonKaydet({ turAlt: alt })
                          }
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          turlar={turlar}
                          silinenTurlar={silinenTurlar}
                          umreciler={umreciler}
                          onTurKaydet={handleTurKaydet}
                          onTurSil={handleTurSil}
                          onTurGeriYukle={handleTurGeriYukle}
                          onTurKaliciSil={handleTurKaliciSil}
                          onTurDetayAc={(id) =>
                            navigasyonKaydet({ turDetayId: id })
                          }
                        />
                      </div>
                    )}
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 3: UMRECİLER & EVRAK */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("umreciler") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "umreciler") &&
                (Math.abs(sekmeIdx("umreciler") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("umreciler")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "umreciler"}
                    deps={[
                      umreciAnaMod,
                      merkezEkleModu,
                      umreciEksikFiltresi,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      titresimAktif,
                    ]}
                  >
                    <UmreciTakip
                      aktifSekme={aktifSekme}
                      gorunumModu={merkezEkleModu ? "sadece-liste" : "tam"}
                      disAnaMod={umreciAnaMod}
                      onAnaModDegistir={(mod) =>
                        navigasyonKaydet({ umreciMod: mod })
                      }
                      turlar={turlar}
                      umreciler={umreciler}
                      varsayilanDoviz={varsayilanDoviz}
                      usdKur={usdKur}
                      sarKur={sarKur}
                      varsayilanSadeceEksikler={umreciEksikFiltresi}
                      onUmreciEkle={handleUmreciEkle}
                      onTopluUmreciEkle={handleTopluUmreciEkle}
                      onUmreciGuncelle={handleUmreciGuncelle}
                      onOdemeEkle={handleOdemeEkle}
                      onUmreciSil={handleUmreciSil}
                      onPasaportToggle={handlePasaportToggle}
                      onVizeDegistir={handleVizeDegistir}
                      onCantaToggle={handleCantaToggle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* ORTA SAYFA: + YENİ MERKEZİ (Sadece Yeni Düzende) */}
          {merkezEkleModu && (
            <div
              style={{
                width: `${ekranGenisligi}px`,
                visibility:
                  Math.abs(sekmeIdx("yeni") - suAnkiSekmeIndex) > 1
                    ? "hidden"
                    : "visible",
              }}
              className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
            >
              <div className="max-w-7xl mx-auto w-full pt-1 space-y-4">
                {yuklendi &&
                  (!acilisGoster || aktifSekme === "yeni") &&
                  (Math.abs(sekmeIdx("yeni") - suAnkiSekmeIndex) <= 1 ||
                    ziyaretEdilenSekmeler.includes("yeni")) && (
                    <SayfaKapsayici
                      aktif={aktifSekme === "yeni"}
                      deps={[
                        yeniAltSekme,
                        varsayilanDoviz,
                        usdKur,
                        sarKur,
                        turlar,
                        silinenTurlar,
                        umreciler,
                        titresimAktif,
                      ]}
                    >
                      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigasyonKaydet({ yeniAlt: "tur" })}
                          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition cursor-pointer ${
                            yeniAltSekme === "tur"
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          <Plane className="w-4 h-4 shrink-0" />
                          <span>Yeni Tur Oluştur</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => navigasyonKaydet({ yeniAlt: "yolcu" })}
                          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition cursor-pointer ${
                            yeniAltSekme === "yolcu"
                              ? "ns-grad-btn shadow-xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          <UserPlus className="w-4 h-4 shrink-0" />
                          <span>Yeni Yolcu Ekle</span>
                        </button>
                      </div>

                      {yeniAltSekme === "tur" ? (
                        <TurHesaplayici
                          aktifSekme="turlar"
                          sadeceYeniForm={true}
                          onYeniTurKaydedildi={() =>
                            navigasyonKaydet({
                              sekme: "turlar",
                              turDetayId: null,
                              turAlt: "aktif",
                            })
                          }
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          turlar={turlar}
                          silinenTurlar={silinenTurlar}
                          umreciler={umreciler}
                          onTurKaydet={handleTurKaydet}
                          onTurSil={handleTurSil}
                          onTurGeriYukle={handleTurGeriYukle}
                          onTurKaliciSil={handleTurKaliciSil}
                          onTurDetayAc={(id) =>
                            navigasyonKaydet({ sekme: "turlar", turDetayId: id })
                          }
                        />
                      ) : (
                        <UmreciTakip
                          aktifSekme="umreciler"
                          gorunumModu="sadece-kayit"
                          onListeyeGit={() =>
                            navigasyonKaydet({
                              sekme: "umreciler",
                              turDetayId: null,
                              umreciMod: "liste",
                            })
                          }
                          turlar={turlar}
                          umreciler={umreciler}
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          onUmreciEkle={handleUmreciEkle}
                          onTopluUmreciEkle={handleTopluUmreciEkle}
                          onUmreciGuncelle={handleUmreciGuncelle}
                          onOdemeEkle={handleOdemeEkle}
                          onUmreciSil={handleUmreciSil}
                          onPasaportToggle={handlePasaportToggle}
                          onVizeDegistir={handleVizeDegistir}
                          onCantaToggle={handleCantaToggle}
                        />
                      )}
                    </SayfaKapsayici>
                  )}
              </div>
            </div>
          )}

          {/* SAYFA 4: LİSTELER & EXCEL/PDF */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("yazdir") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "yazdir") &&
                (Math.abs(sekmeIdx("yazdir") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("yazdir")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "yazdir"}
                    deps={[
                      sablonYenileKey,
                      yazdirCiktiModu,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      odalamaHaritasi,
                      titresimAktif,
                    ]}
                  >
                    <ListeYazdirmaAraci
                      key={sablonYenileKey}
                      turlar={turlar}
                      umreciler={umreciler}
                      odalamaHaritasi={odalamaHaritasi}
                      disCiktiModu={yazdirCiktiModu}
                      onCiktiModuDegistir={(mod) => setYazdirCiktiModu(mod)}
                      onSablonGuncelle={handleSablonGuncelle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 5: KASA & ÖDEMELER */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("kasa") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "kasa") &&
                (Math.abs(sekmeIdx("kasa") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("kasa")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "kasa"}
                    deps={[
                      kasaAltSekme,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      usdSarKur,
                      kurModlari.sarTrySabit,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      titresimAktif,
                    ]}
                  >
                    <KasaYonetimi
                      turlar={turlar}
                      umreciler={umreciler}
                      varsayilanDoviz={varsayilanDoviz}
                      usdKur={usdKur}
                      sarKur={sarKur}
                      usdSarKur={usdSarKur}
                      sarTrySabit={kurModlari.sarTrySabit}
                      disAltSekme={kasaAltSekme}
                      onAltSekmeDegistir={(alt) =>
                        navigasyonKaydet({ kasaAlt: alt })
                      }
                      onKasaGuncelle={handleKasaGuncelle}
                      onKalemAdetGuncelle={handleKalemAdetGuncelle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 6: KATEGORİ BAZLI MODERN AYARLAR & KILAVUZ */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("ayarlar") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full space-y-4 pt-1">
              {ayarlarAltSekme === "menu" && (
                <div className="space-y-3 animate-ns-enter">
                  <div className="bg-white rounded-2xl border border-stone-200 shadow-xs divide-y divide-stone-100 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => navigasyonKaydet({ ayarlarAlt: "gorunum" })}
                      className="group touch-manipulation w-full py-4 px-5 md:py-5 md:px-6 flex items-center justify-between gap-4 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-4 md:gap-5 min-w-0">
                        <Sparkles className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Görünüm, Tema &amp; Yazı Ölçeği
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Genel bakış düzeni, yan panel modu, koyu tema ve alt menü stili
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigasyonKaydet({ ayarlarAlt: "operasyon" })}
                      className="group touch-manipulation w-full py-4 px-5 md:py-5 md:px-6 flex items-center justify-between gap-4 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-4 md:gap-5 min-w-0">
                        <Zap className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Operasyon, Döviz &amp; Güvenlik Kilidi
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            4 haneli PIN kilidi, sabit döviz kuru ve açılış ekranı
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigasyonKaydet({ ayarlarAlt: "veri-bulut" })}
                      className="group touch-manipulation w-full py-4 px-5 md:py-5 md:px-6 flex items-center justify-between gap-4 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-4 md:gap-5 min-w-0">
                        <Database className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Veri Yedekleme, Bulut &amp; Sürüm
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Otomatik günlük yedekler, JSON yedek al/yükle ve güncelleme
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigasyonKaydet({ ayarlarAlt: "kilavuz" })}
                      className="group touch-manipulation w-full py-4 px-5 md:py-5 md:px-6 flex items-center justify-between gap-4 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-4 md:gap-5 min-w-0">
                        <BookOpen className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Kullanım Kılavuzu &amp; İpuçları
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Sekme sekme kullanım rehberi ve sıkça sorulan sorular
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </div>

                  <div className="text-center text-[11px] text-stone-400 pt-1">
                    Nurusiyah Panel v{MEVCUT_SURUM} • Nurusiyah Turizm Yönetim Sistemi
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "gorunum" && (
                <div className="bg-white p-4 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4 animate-ns-enter">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {koyuTema ? (
                          <Moon className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                        ) : (
                          <Sun className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-xs md:text-sm truncate">
                            Koyu Tema (Obsidyen)
                          </p>
                          <p className="text-[11px] text-stone-500 truncate">
                            Karanlık arayüz modu
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={temaDegistir}
                        className={`touch-manipulation px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                          koyuTema
                            ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]"
                            : "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                        }`}
                      >
                        {koyuTema ? "Aktif" : "Aç"}
                      </button>
                    </div>

                    <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                        <span className="font-bold text-stone-800 text-xs md:text-sm">
                          Kurumsal Vurgu Rengi
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: "gold", ad: "Klasik Altın", hex: "#DFB468" },
                            { id: "emerald", ad: "Zümrüt Vaha", hex: "#2A9D7C" },
                            { id: "sapphire", ad: "Gece Mavisi", hex: "#4B7EA8" },
                            { id: "crimson", ad: "Kızıl Vaha", hex: "#B85C5C" },
                            { id: "monochrome", ad: "Siyah Beyaz", hex: "#71717A" },
                            { id: "amethyst", ad: "Mor Kehribar", hex: "#8B5CF6" },
                            { id: "turquoise", ad: "Safir Kubbe", hex: "#2E9AA6" },
                          ] as const
                        ).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => vurguRengiDegistir(p.id)}
                            className={`touch-manipulation flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition ${
                              vurguRengi === p.id
                                ? "bg-[#141416] text-[var(--ns-accent,#FFFFFF)] border-[#141416] shadow-xs"
                                : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            <span
                              style={{ backgroundColor: p.hex }}
                              className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                            />
                            <span className="truncate">{p.ad}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2.5">
                    <p className="font-bold text-stone-800 text-xs md:text-sm">
                      Genel Bakış Sayfa Düzeni
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "kompakt-kart", ad: "Büyük Kartlar" },
                          { id: "vitrin", ad: "Hızlı Başlangıç" },
                          { id: "minimal", ad: "Yönetici Özeti" },
                          { id: "aksiyon", ad: "Görev Odaklı" },
                          { id: "finans", ad: "Finans Kokpiti" },
                          { id: "takvim-odakli", ad: "Uçuş Takvimi" },
                        ] as const
                      ).map((konsept) => (
                        <button
                          key={konsept.id}
                          type="button"
                          onClick={() => genelBakisStiliDegistir(konsept.id)}
                          className={`touch-manipulation py-2 px-3 rounded-xl border text-left text-xs font-bold truncate transition ${
                            genelBakisStili === konsept.id
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                              : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                          }`}
                        >
                          {konsept.ad}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                        <PanelLeft className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" /> Sol Yan Panel
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: "doviz", ad: "Döviz" },
                            { id: "hesap", ad: "Hesap Mak." },
                            { id: "menu", ad: "Menü" },
                            { id: "notlar", ad: "Notlar" },
                            { id: "rehber", ad: "Rehber" },
                            { id: "kapali", ad: "Gizle" },
                          ] as const
                        ).map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => yanPanelModuDegistir(mod.id)}
                            className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              yanPanelModu === mod.id
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                                : "bg-white text-stone-600 border-stone-200"
                            }`}
                          >
                            {mod.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                        <Navigation className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" /> Alt Menü Stili
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: "cam-kapsul", ad: "Cam" },
                            { id: "yuzen-kapsul", ad: "Kapsül" },
                            { id: "minimal-ada", ad: "Ada" },
                            { id: "altin-serit", ad: "Çizgili" },
                            { id: "klasik-serit", ad: "Tam Bar" },
                          ] as const
                        ).map((stil) => (
                          <button
                            key={stil.id}
                            type="button"
                            onClick={() => altBarStiliDegistir(stil.id)}
                            className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              altBarStili === stil.id
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                                : "bg-white text-stone-600 border-stone-200"
                            }`}
                          >
                            {stil.ad}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-stone-800 text-xs md:text-sm flex items-center gap-1.5">
                        <PlusCircle className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                        Ekleme &amp; Menü Düzeni
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {merkezEkleModu
                          ? 'Yeni Düzen: Ortada "+ Yeni" merkezi (Turlar ve Umreciler sadeleştirilmiş)'
                          : "Klasik Düzen: 6 sekme (Eski görünüm)"}
                      </p>
                    </div>
                    <div className="inline-flex bg-white p-1 rounded-xl border border-stone-200 gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => merkezEkleModuDegistir(true)}
                        className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          merkezEkleModu
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                            : "text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        Yeni (+ Orta)
                      </button>
                      <button
                        type="button"
                        onClick={() => merkezEkleModuDegistir(false)}
                        className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          !merkezEkleModu
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                            : "text-stone-600 hover:bg-stone-100"
                        }`}
                      >
                        Klasik (6&apos;lı)
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Type className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                      <div className="flex items-center gap-1 bg-stone-200/70 p-0.5 rounded-lg">
                        {(
                          [
                            { id: "kucuk", ad: "Küçük" },
                            { id: "orta", ad: "Orta" },
                            { id: "buyuk", ad: "Büyük" },
                            { id: "rahat", ad: "Rahat" },
                          ] as const
                        ).map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => yaziBoyutuDegistir(sec.id)}
                            className={`touch-manipulation px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                              yaziBoyutu === sec.id
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                : "text-stone-600"
                            }`}
                          >
                            {sec.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const yeni = !animasyonAktif;
                          setAnimasyonAktif(yeni);
                          localStorage.setItem("nurusiyah_animasyon", String(yeni));
                        }}
                        className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                          animasyonAktif
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-white text-stone-500 border-stone-200"
                        }`}
                      >
                        Efekt: {animasyonAktif ? "Açık" : "Kapalı"}
                      </button>

                      <button
                        type="button"
                        onClick={tamEkranDegistir}
                        className="touch-manipulation inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                      >
                        <Maximize2 className="w-3 h-3" /> Tam Ekran
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          titresimVer(12);
                          setKoyuTema(false);
                          setVurguRengi("gold");
                          setYaziBoyutu("orta");
                          setGenelBakisStili("kompakt-kart");
                          setYanPanelModu("doviz");
                          setAltBarStili("cam-kapsul");
                          setAnimasyonAktif(true);
                          localStorage.setItem("nurusiyah_koyu_tema", "false");
                          localStorage.setItem("nurusiyah_vurgu_rengi", "gold");
                          localStorage.setItem("nurusiyah_yazi_boyutu", "orta");
                          localStorage.setItem("nurusiyah_gb_stili", "kompakt-kart");
                          localStorage.setItem("nurusiyah_yan_panel", "doviz");
                          localStorage.setItem("nurusiyah_alt_bar_stili", "cam-kapsul");
                          localStorage.setItem("nurusiyah_animasyon", "true");
                          setYedekMesaji("Görünüm ayarları varsayılana döndürüldü.");
                          setTimeout(() => setYedekMesaji(""), 3000);
                        }}
                        className="touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition"
                      >
                        Varsayılana Döndür
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "operasyon" && (
                <div className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-xs space-y-4 animate-ns-enter">
                  <div className="space-y-4 text-sm">
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-stone-800">
                          Varsayılan Açılış Sayfası
                        </p>
                        <p className="text-xs text-stone-500">
                          Uygulama başlatıldığında ilk açılacak ekran
                        </p>
                      </div>
                      <div className="w-52">
                        <OzelSecici
                          secenekler={menuElemanlari.map((m) => ({
                            value: m.id,
                            label: m.ad,
                          }))}
                          seciliDeger={acilisSekmesi}
                          onDegistir={(val) => {
                            setAcilisSekmesi(val);
                            localStorage.setItem("nurusiyah_acilis_sekme", val);
                          }}
                        />
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div>
                        <p className="font-semibold text-stone-800">
                          Sekme Dönüş Hafızası (Kaldığı Yerden Devam Et)
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Başka bir sekmeye geçip geri döndüğünüzde alt ekranın korunup korunmayacağını her bölüm için ayrı belirleyin
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {(
                          [
                            { key: "turlar", ad: "Turlar & Hesaplayıcı" },
                            { key: "umreciler", ad: "Umreciler & Evrak" },
                            { key: "yazdir", ad: "Listeler & Çıktı" },
                            { key: "kasa", ad: "Kasa & Ödemeler" },
                            { key: "ayarlar", ad: "Ayarlar & Kılavuz" },
                          ] as const
                        ).map((item) => {
                          const aktif = sekmeHafizasi[item.key];
                          return (
                            <div
                              key={item.key}
                              className="p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-stone-800 truncate">
                                  {item.ad}
                                </p>
                                <p className="text-[10px] text-stone-500">
                                  {aktif ? "Kaldığı yerden devam eder" : "Varsayılan ekrandan açılır"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => sekmeHafizasiDegistir(item.key)}
                                className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition ${
                                  aktif
                                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                    : "bg-stone-100 text-stone-600 border border-stone-200"
                                }`}
                              >
                                {aktif ? "Kaldığı Yer" : "Varsayılan"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-stone-800 text-xs md:text-sm">
                          Varsayılan Döviz Birimi
                        </p>
                        <div className="inline-flex bg-white p-1 rounded-xl border border-stone-200 gap-1">
                          {(["USD", "SAR", "TL"] as const).map((birim) => (
                            <button
                              key={birim}
                              type="button"
                              onClick={() => {
                                titresimVer(10);
                                setVarsayilanDoviz(birim);
                                localStorage.setItem("nurusiyah_varsayilan_doviz", birim);
                                window.dispatchEvent(
                                  new CustomEvent("ns:varsayilan-doviz-degisti", {
                                    detail: birim,
                                  })
                                );
                                setYedekMesaji(`Varsayılan döviz birimi ${birim} yapıldı.`);
                                setTimeout(() => setYedekMesaji(""), 2500);
                              }}
                              className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                varsayilanDoviz === birim
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              {birim}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-2">
                        <p className="font-semibold text-stone-800 text-xs md:text-sm">
                          Otomatik TL Karşılığı
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            const yeni = !tlKarsiligiGoster;
                            setTlKarsiligiGoster(yeni);
                            localStorage.setItem("nurusiyah_tl_goster", String(yeni));
                          }}
                          className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-bold ${
                            tlKarsiligiGoster
                              ? "bg-emerald-600 text-white"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {tlKarsiligiGoster ? "Göster" : "Gizle"}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Döviz Kuru İkilileri (Ayrı Ayrı Canlı / Sabit)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={kurlariCek}
                          className="text-[11px] font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                        >
                          Canlıları Yenile
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {(
                          [
                            {
                              anahtar: "usdTrySabit" as const,
                              etiket: "USD / TRY (₺)",
                              deger: usdKur,
                              degistir: (v: number) => {
                                setUsdKur(v);
                                const yeniSar =
                                  !kurModlari.sarTrySabit && usdSarKur > 0
                                    ? Number((v / usdSarKur).toFixed(2))
                                    : sarKur;
                                if (!kurModlari.sarTrySabit && usdSarKur > 0) {
                                  setSarKur(yeniSar);
                                }
                                localStorage.setItem(
                                  "nurusiyah_sabit_kurlar_v2",
                                  JSON.stringify({
                                    usdKur: v,
                                    sarKur: yeniSar,
                                    usdSarKur,
                                  })
                                );
                                kurAyariniBulutaIsle(true);
                              },
                            },
                            {
                              anahtar: "sarTrySabit" as const,
                              etiket: "SAR / TRY (₺)",
                              deger: sarKur,
                              degistir: (v: number) => {
                                setSarKur(v);
                                localStorage.setItem(
                                  "nurusiyah_sabit_kurlar_v2",
                                  JSON.stringify({ usdKur, sarKur: v, usdSarKur })
                                );
                                kurAyariniBulutaIsle(true);
                              },
                            },
                            {
                              anahtar: "usdSarSabit" as const,
                              etiket: "USD / SAR",
                              deger: usdSarKur,
                              degistir: (v: number) => {
                                setUsdSarKur(v);
                                const yeniSar =
                                  v > 0 && !kurModlari.sarTrySabit
                                    ? Number((usdKur / v).toFixed(2))
                                    : sarKur;
                                if (v > 0 && !kurModlari.sarTrySabit) {
                                  setSarKur(yeniSar);
                                }
                                localStorage.setItem(
                                  "nurusiyah_sabit_kurlar_v2",
                                  JSON.stringify({
                                    usdKur,
                                    sarKur: yeniSar,
                                    usdSarKur: v,
                                  })
                                );
                                kurAyariniBulutaIsle(true);
                              },
                            },
                          ] as const
                        ).map((ikili) => {
                          const sabit = kurModlari[ikili.anahtar];
                          return (
                            <div
                              key={ikili.anahtar}
                              className="p-3 rounded-xl bg-white border border-stone-200 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-stone-700">
                                  {ikili.etiket}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const yeniSabit = !sabit;
                                    const guncel = {
                                      ...kurModlari,
                                      [ikili.anahtar]: yeniSabit,
                                    };
                                    setKurModlari(guncel);
                                    localStorage.setItem(
                                      "nurusiyah_kur_modlari_v2",
                                      JSON.stringify(guncel)
                                    );
                                    localStorage.setItem(
                                      "nurusiyah_sabit_kurlar_v2",
                                      JSON.stringify({ usdKur, sarKur, usdSarKur })
                                    );
                                    kurAyariniBulutaIsle(false);
                                  }}
                                  className={`touch-manipulation px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                                    sabit
                                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  }`}
                                >
                                  {sabit ? "Sabit" : "Canlı"}
                                </button>
                              </div>
                              <input
                                type="number"
                                step="any"
                                disabled={!sabit}
                                value={ikili.deger || ""}
                                onChange={(e) => {
                                  const temiz = e.target.value.replace(",", ".");
                                  if (temiz === "") return;
                                  const sayi = Number(temiz);
                                  if (!Number.isNaN(sayi) && sayi >= 0) {
                                    ikili.degistir(sayi);
                                  }
                                }}
                                className="w-full h-9 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-bold disabled:bg-stone-50 disabled:text-stone-500"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Lock className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
                          <div>
                            <p className="font-semibold text-stone-800">
                              4 Haneli Ekran Güvenlik Kilidi (PIN)
                            </p>
                          </div>
                        </div>
                        {kayitliPin && (
                          <button
                            type="button"
                            onClick={pinKaldir}
                            className="text-xs font-bold text-red-600 hover:underline"
                          >
                            Kilidi Kaldır
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          placeholder={
                            kayitliPin ? "Yeni 4 haneli PIN..." : "4 haneli PIN belirleyin..."
                          }
                          value={yeniPinInput}
                          onChange={(e) =>
                            setYeniPinInput(e.target.value.replace(/\D/g, ""))
                          }
                          onFocus={(e) => {
                            e.currentTarget.style.borderColor = aktifHexRenk;
                            e.currentTarget.style.boxShadow = `0 0 0 3px ${aktifHexRenk}33`;
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.borderColor = "#d6d3d1";
                            e.currentTarget.style.boxShadow = "none";
                          }}
                          style={{ outline: "none" }}
                          className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm font-mono w-44 transition-all"
                        />
                        <button
                          type="button"
                          onClick={pinKaydet}
                          className="touch-manipulation h-10 px-4 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
                        >
                          {kayitliPin ? "Güncelle" : "Kilidi Aç"}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <FlaskConical className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-800">
                              Test &amp; Geliştirici Özellikleri
                            </p>
                            <p className="text-xs text-stone-500">
                              Pasaport tarayıcıda ham OCR logu, toplu yeni kayıt sıfırlama ve deneme yolcu üreticiyi açar
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={testOzellikleriDegistir}
                          className={`touch-manipulation px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                            testOzellikleri
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                              : "bg-white hover:bg-stone-100 text-stone-700 border border-stone-200"
                          }`}
                        >
                          {testOzellikleri ? "Açık" : "Kapalı"}
                        </button>
                      </div>

                      {testOzellikleri && (
                        <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => ornekDenemeYolculariEkle(5)}
                            className="touch-manipulation px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition"
                          >
                            +5 Deneme Yolcusu Ekle
                          </button>
                          <button
                            type="button"
                            onClick={() => ornekDenemeYolculariEkle(15)}
                            className="touch-manipulation px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition"
                          >
                            +15 Deneme Yolcusu Ekle
                          </button>
                          <button
                            type="button"
                            onClick={ornekDenemeYolculariniSil}
                            className="touch-manipulation px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition"
                          >
                            Test Yolcularını Temizle
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "veri-bulut" && (
                <div className="space-y-5 animate-ns-enter">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                      <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                        <ShieldCheck className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
                        <h3 className="font-bold text-stone-800">
                          Sistem, Bulut &amp; Sürüm Kontrolü
                        </h3>
                      </div>

                      <div className="space-y-2.5 text-sm">
                        <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                          <span className="text-stone-600 flex items-center gap-2">
                            {electronMu ? (
                              <Monitor className="w-4 h-4 text-stone-500" />
                            ) : (
                              <Smartphone className="w-4 h-4 text-stone-500" />
                            )}
                            Platform:
                          </span>
                          <span className="font-semibold text-stone-800">
                            {electronMu ? "Windows (.exe)" : "Mobil / Web"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                          <span className="text-stone-600">Sürüm:</span>
                          <span className="font-bold text-[var(--ns-accent-text,#9E7538)]">
                            v{MEVCUT_SURUM}
                          </span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                          <span className="text-stone-600">Bulut Durumu:</span>
                          <span className="font-semibold text-emerald-600">
                            {bulutDurumu}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => surumKontrolEt(true)}
                          disabled={surumKontrolEdiliyor}
                          className="touch-manipulation flex-1 flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-2.5 rounded-xl text-xs font-semibold transition"
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${
                              surumKontrolEdiliyor ? "animate-spin" : ""
                            }`}
                          />
                          Güncelleme Denetle
                        </button>
                        <button
                          type="button"
                          onClick={() => buluttanCek(false)}
                          className="touch-manipulation flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-2.5 rounded-xl text-xs font-medium transition"
                        >
                          Bulutla Eşitle
                        </button>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                      <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                        <Database className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
                        <h3 className="font-bold text-stone-800">
                          Dosya Yedekleme &amp; Geri Yükleme
                        </h3>
                      </div>

                      <p className="text-xs text-stone-500 leading-relaxed">
                        Tüm turlarınızı, umrecilerinizi ve kasa hareketlerinizi cihazınıza
                        tek bir dosya halinde indirebilir veya yedekten geri yükleyebilirsiniz.
                      </p>

                      <div className="space-y-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleYedekIndir}
                          className="touch-manipulation w-full flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-3 rounded-xl text-xs md:text-sm font-semibold transition"
                        >
                          <Download className="w-4 h-4" />
                          Tam Sistem Yedeği İndir (.json)
                        </button>

                        <label className="touch-manipulation w-full flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-3 rounded-xl text-xs md:text-sm font-semibold cursor-pointer transition">
                          <Upload className="w-4 h-4" />
                          Yedek Dosyasından (.json) Geri Yükle
                          <input
                            type="file"
                            accept=".json"
                            onChange={handleYedekYukle}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* WHATSAPP TARZI OTOMATİK GÜNLÜK YEDEK GEÇMİŞİ */}
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <History className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
                        <div>
                          <h3 className="font-bold text-stone-800 text-sm">
                            Otomatik Günlük Yedek Noktaları (Son 7 Kayıt)
                          </h3>
                          <p className="text-xs text-stone-500">
                            Sistem her gün otomatik koruma kopyası alır; dilediğinizi geri
                            yükleyebilir veya silebilirsiniz.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => otomatikYedekOlustur(true)}
                        className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-3 py-1.5 rounded-xl text-xs font-bold transition"
                      >
                        + Şimdi Yedek Noktası Al
                      </button>
                    </div>

                    {otomatikYedekler.length === 0 ? (
                      <p className="text-xs text-stone-400 text-center py-4">
                        Henüz otomatik yedek noktası oluşmamış.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {otomatikYedekler.map((yedek) => {
                          const yedekTurIdSet = new Set(
                            (yedek.veri?.turlar || []).map((t) => t.id)
                          );
                          const gercekTurSayisi =
                            yedek.veri?.turlar?.length ?? yedek.turSayisi;
                          const gercekUmreciSayisi = Array.isArray(yedek.veri?.umreciler)
                            ? yedek.veri.umreciler.filter((u) =>
                                yedekTurIdSet.has(u.turId)
                              ).length
                            : yedek.umreciSayisi;

                          return (
                            <div
                              key={yedek.id}
                              className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <p className="font-bold text-stone-800">
                                  {yedek.tarihEtiketi}
                                </p>
                                <p className="text-[11px] text-stone-500">
                                  {gercekTurSayisi} Tur • {gercekUmreciSayisi} Kayıtlı Umreci
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => yedektenVeriyiUygula(yedek.veri)}
                                  className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-3 py-1.5 rounded-lg text-xs font-bold transition"
                                >
                                  Bu Tarihe Geri Dön
                                </button>
                                <button
                                  type="button"
                                  onClick={() => otomatikYedekSil(yedek.id)}
                                  title="Bu Yedeği Sil"
                                  className="touch-manipulation p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* TEK SEFERLİK SİSTEM BAŞLANGIÇ & DEVİR SİHİRBAZI */}
                  {!devirTamamlandi ? (
                    <div className="bg-white p-6 rounded-2xl border border-[var(--ns-accent,#DFB468)] shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent-text,#8C662E)] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                            Aktif Kullanıma Geçiş Aracı
                          </span>
                          <h3 className="font-bold text-stone-800 text-sm md:text-base">
                            Sistem İlk Kurulum / Devir Sihirbazı
                          </h3>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Geliştirme süreci bitip şirketi aktif olarak bu panele geçirdiğiniz gün{" "}
                            <strong>tek seferliğine</strong> kullanın; tamamlandığında otomatik gizlenir.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!devirSihirbaziAcik) {
                              const baslangicMap: Record<number, string> = {};
                              umreciler.forEach((u) => {
                                if (u.odenenTutar > 0) baslangicMap[u.id] = String(u.odenenTutar);
                              });
                              setDevirYolcuOdemeleri(baslangicMap);
                            }
                            setDevirSihirbaziAcik((p) => !p);
                          }}
                          className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0"
                        >
                          {devirSihirbaziAcik ? "Sihirbazı Kapat" : "Kurulum Sihirbazını Aç"}
                        </button>
                      </div>

                      {devirSihirbaziAcik && (
                        <div className="pt-4 border-t border-stone-200 space-y-5 animate-ns-pop">
                          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                            <label className="block text-xs font-bold text-stone-800">
                              1. Mevcut Kasa &amp; Banka Nakit Devir Tutarı (USD $)
                            </label>
                            <p className="text-[11px] text-stone-500">
                              Geçiş yaptığınız gün şirket kasasında ve bankalarda bulunan toplam nakit tutarı girin (Geçmiş faturaları tek tek girmenize gerek kalmaz).
                            </p>
                            <input
                              type="number"
                              min={0}
                              placeholder="Örn: 18500 (Boş bırakılabilir)"
                              value={devirKasaTutari}
                              onChange={(e) => setDevirKasaTutari(e.target.value)}
                              className="w-full sm:w-64 h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                          </div>

                          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                            <div>
                              <p className="text-xs font-bold text-stone-800">
                                2. Önceden Kapora / Ödeme Almış Yolcular (Kasayı Şişirmeden İşler)
                              </p>
                              <p className="text-[11px] text-stone-500 mt-0.5">
                                Halihazırda Arabistan&apos;da olan veya gelecek turlara önceden ödeme yapmış yolcuların şu ana kadar ödediği tutarı yazın; sadece kalan alacakları takip edilir.
                              </p>
                            </div>

                            {umreciler.length === 0 ? (
                              <p className="text-xs text-stone-400 italic">
                                Sistemde henüz kayıtlı yolcu bulunmuyor. Önce yolcuları ekleyip sonra bu adımı doldurabilirsiniz.
                              </p>
                            ) : (
                              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                                {umreciler
                                  .filter((u) => !u.ucretsizMi)
                                  .map((u) => {
                                    const turAdi =
                                      turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                                    return (
                                      <div
                                        key={u.id}
                                        className="p-2.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3 text-xs"
                                      >
                                        <div className="min-w-0">
                                          <p className="font-bold text-stone-800 truncate">
                                            {u.adSoyad}
                                          </p>
                                          <p className="text-[10px] text-stone-500 truncate">
                                            {turAdi} • Paket: {u.toplamTutar}$
                                          </p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <span className="text-[10px] text-stone-400">Ödenen ($):</span>
                                          <input
                                            type="number"
                                            min={0}
                                            max={u.toplamTutar}
                                            placeholder="0"
                                            value={devirYolcuOdemeleri[u.id] ?? ""}
                                            onChange={(e) =>
                                              setDevirYolcuOdemeleri((prev) => ({
                                                ...prev,
                                                [u.id]: e.target.value,
                                              }))
                                            }
                                            className="w-24 h-8 px-2 rounded-lg border border-stone-300 bg-stone-50 text-xs font-bold text-right focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setDevirTamamlandi(true);
                                setDevirSihirbaziAcik(false);
                                localStorage.setItem("nurusiyah_devir_tamamlandi_v1", "true");
                              }}
                              className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition"
                            >
                              İşlem Yapmadan Gizle
                            </button>
                            <button
                              type="button"
                              onClick={devirKurulumunuUygula}
                              className="touch-manipulation bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold px-5 py-2.5 rounded-xl text-xs shadow-xs transition"
                            >
                              Kurulumu Tamamla ve Kapat
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setDevirTamamlandi(false);
                          setDevirSihirbaziAcik(true);
                          localStorage.removeItem("nurusiyah_devir_tamamlandi_v1");
                        }}
                        className="text-[11px] text-stone-400 hover:text-stone-600 underline"
                      >
                        İlk Kurulum / Devir Sihirbazını Tekrar Göster
                      </button>
                    </div>
                  )}
                </div>
              )}

              {ayarlarAltSekme === "kilavuz" && (
                <div className="space-y-5 animate-ns-enter">
                  {/* BÖLÜM 1: SAHA AKIŞI VE TEMEL İŞLEMLER */}
                  <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="border-b border-stone-100 pb-3">
                      <h3 className="font-bold text-stone-800 text-base">
                        Kullanım Kılavuzu
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Sıfırdan bir tur açmaktan yolcu kaydı, odalama, kasa takibi ve liste çıktısına kadar günlük iş akışı.
                      </p>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
                          1. YENİ TUR AÇMA VE PAKET MALİYETİ ÇIKARMA
                        </p>
                        <p className="font-bold text-stone-800">
                          Uçak, Otel ve Oda Fiyatlarını Nasıl Hesaplarım?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Turlar bölümüne geçip yeni tur oluştururken gidiş tarihini, kontenjanı, Mekke ve Medine gece sayılarını girersiniz. Uçak bileti tutarını dolar üzerinden, otel gecelik ücretlerini Riyal (SAR) üzerinden ve varsa ekstra giderleri yazdığınızda sistem güncel kurla maliyeti hesaplar; 2&apos;li, 3&apos;lü ve 4&apos;lü oda fiyatlarınızı belirleyip kafileyi yayına alırsınız.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
                          2. YOLCU KAYDI, PASAPORT TARAMA VE EVRAK TAKİBİ
                        </p>
                        <p className="font-bold text-stone-800">
                          Umreciyi Sisteme Nasıl Eklerim ve Eksikleri Nasıl Görürüm?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Yeni kayıt alırken isterseniz pasaport görselinden okutarak isterseniz bilgileri elle girerek yolcuyu ilgili tura eklersiniz. Kayıt sırasında oda tipini seçebilir, peşinat veya taksit düzenleyebilir, pasaport teslim ve vize durumunu işaretleyebilirsiniz. Evrakı veya vizesi eksik olanları Genel Bakış&apos;taki eksik evrak alanından veya Umreciler listesindeki filtrelerden tek seferde görebilir, durumlarını güncelleyebilir ya da WhatsApp üzerinden hatırlatma gönderebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
                          3. ODA YERLEŞİMİ, UÇUŞ PNR VE KAFA HOCASI
                        </p>
                        <p className="font-bold text-stone-800">
                          Kafile İçinde Odaları ve Hocaları Nasıl Düzenlerim?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Bir turun içine girdiğinizde yolcuları oda tiplerine göre yerleştirebilir, aynı aile/soyadlı kişileri bir araya toplayabilir, yerini değiştirmek istemediğiniz odaları kilitleyebilirsiniz. Uçuş PNR kodunu kafileye tanımlayabilir, kafile hocalarının kayıtlarını ve prim/hakediş hesaplarını ayrı bölümden takip edebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
                          4. KASA, ÖDEME ALMA VE TUR KÂRLILIĞI
                        </p>
                        <p className="font-bold text-stone-800">
                          Tahsilat ve Masrafları Kasaya Nasıl İşlerim?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Yolcudan alınan ödemeleri ve tur/ofis harcamalarını (bilet, otel, çanta, transfer, personel vb.) USD, SAR veya TL olarak kasaya girersiniz. Yolcu tahsilatı girildiğinde yolcunun kalan borcu da otomatik düşer; Tur Finans tarafında ise kafile bazında ne kadar toplandığını, ne kadar harcandığını ve net kâr/zarar durumunu görürsünüz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
                          5. LİSTE ÇIKTISI, YEDEKLEME VE HIZLI ARAMA
                        </p>
                        <p className="font-bold text-stone-800">
                          Sahaya Gönderilecek Listeleri Nasıl Alırım ve Veriyi Nasıl Korurum?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Hoca yoklama, otobüs, uçuş veya otel oda dağılım listelerini tek veya çoklu tur seçerek Excel (.xlsx) ya da yazdırılabilir/PDF formatta alabilirsiniz. Veriler hem cihazda hem bulutta tutulur; istenirse JSON yedek indirilebilir veya otomatik günlük yedek noktalarından geri dönülebilir. Aradığınız bir kişiyi, turu, işlemi veya ekranı bulmak için üstteki Ara kutusunu (veya bilgisayarda Ctrl + K) kullanabilirsiniz.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* BÖLÜM 2: SIKÇA SORULAN SORULAR (SSS) */}
                  <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="border-b border-stone-100 pb-3">
                      <h3 className="font-bold text-stone-800 text-base">
                        Sıkça Sorulan Sorular
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        İşlem yaparken sık akla gelen pratik sorular ve yanıtları.
                      </p>
                    </div>

                    <div className="divide-y divide-stone-100 text-xs sm:text-sm">
                      <div className="py-3.5 space-y-1">
                        <p className="font-bold text-stone-800">
                          Yolcunun toplam paket tutarından fazla ödeme girersem ne olur?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Sistem ödenen tutarı paket tutarıyla sınırlar; yanlışlıkla fazla girilip yolcunun eksi bakiyeye düşmesini engeller.
                        </p>
                      </div>

                      <div className="py-3.5 space-y-1">
                        <p className="font-bold text-stone-800">
                          Bir turu yanlışlıkla silersem tamamen yok olur mu?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Hayır. Silinen turlar önce silinenler/arşiv tarafında tutulur; oradan geri yükleyebilir ya da isterseniz kalıcı olarak silebilirsiniz.
                        </p>
                      </div>

                      <div className="py-3.5 space-y-1">
                        <p className="font-bold text-stone-800">
                          Otel veya tur ücretlerini sabit bir kurdan hesaplamak istersem nasıl ayarlarım?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Ayarlar içindeki Operasyon &amp; Döviz bölümünden kur modunu canlı kur yerine sabit kura çekip USD ve SAR değerlerini kendiniz belirleyebilirsiniz.
                        </p>
                      </div>

                      <div className="py-3.5 space-y-1">
                        <p className="font-bold text-stone-800">
                          İnternet bağlantısı koparsa kayıt almaya devam edebilir miyim?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Evet. İşlemler cihaz hafızasına kaydedilir; bağlantı geri geldiğinde bulut senkronu ile güncel veri eşitlenir. Risk almamak için önemli dönemlerde düzenli yedek almanız önerilir.
                        </p>
                      </div>

                      <div className="pt-3.5 space-y-1">
                        <p className="font-bold text-stone-800">
                          Tema, renk, yazı boyutu veya yerleşimi bozarsam nasıl eski haline getiririm?
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Ayarlar &gt; Görünüm bölümündeki <strong>Varsayılana Döndür</strong> tuşuna basarak görünüm tercihlerini ilk haline getirebilirsiniz.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TEK SEFERLİK YENİ DÜZEN TANITIM POP-UP'I */}
      {!acilisGoster && yuklendi && !ekranKilitli && yeniDuzenPopupAcik && (
        <div className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200 shadow-2xl p-6 space-y-4 animate-ns-pop">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#141416] text-[var(--ns-accent,#DFB468)] flex items-center justify-center shrink-0 shadow-xs">
                <PlusCircle className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent-text,#9E7538)] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                  Yeni Özellik
                </span>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                  Ortada &quot;+ Yeni&quot; Merkezi Geldi
                </h3>
              </div>
            </div>

            <div className="text-xs sm:text-sm text-stone-600 space-y-2 leading-relaxed">
              <p>
                <strong>Yeni Tur Oluştur</strong> ve <strong>Yeni Yolcu Ekle</strong>{" "}
                işlemlerini alt menünün tam ortasındaki <strong>+ Yeni</strong>{" "}
                sekmesinde topladık.
              </p>
              <p>
                <strong>Turlar</strong> ve <strong>Umreciler</strong> ekranları
                artık daha sade; mevcut kayıtları toplu tamamlamak için Umreciler
                içinde <strong>Toplu Güncelle</strong> butonu yer alıyor.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => yeniDuzenSecimiTamamla(true)}
                className="touch-manipulation ns-grad-btn py-3 px-4 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
              >
                Yeni Düzeni Kullan
              </button>
              <button
                type="button"
                onClick={() => yeniDuzenSecimiTamamla(false)}
                className="touch-manipulation py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                Klasik Düzende Kal
              </button>
            </div>

            <p className="text-[11px] text-stone-400 text-center">
              Tercihinizi dilediğiniz zaman <strong>Ayarlar → Görünüm</strong>{" "}
              bölümünden değiştirebilirsiniz.
            </p>
          </div>
        </div>
      )}

      {/* YÜKSELTİLMİŞ ALT NAVİGASYON PANELİ */}
      {(() => {
        const altGrid = merkezEkleModu
          ? "grid-cols-[1fr_1fr_1fr_auto_1fr_1fr_1fr]"
          : "grid-cols-6";
        const navMaxW = "max-w-xl";

        const ortaArtiButonu = (
          secili: boolean,
          _halkaSinifi?: string,
          yaziGoster = true
        ) => (
          <button
            key="yeni"
            type="button"
            title="Yeni Tur veya Yolcu Ekle"
            onClick={() => sekmeyeGec("yeni")}
            className="touch-manipulation relative flex flex-col items-center justify-center px-1 overflow-visible cursor-pointer"
          >
            <span
              className={`${
                yaziGoster ? "-mt-4" : "-mt-3"
              } w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border shadow-md ${
                animasyonAktif ? "transition-all duration-200" : ""
              } ${
                secili
                  ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] border-[var(--ns-accent,#DFB468)] scale-105 shadow-lg"
                  : koyuTema
                  ? "bg-[#222228] text-stone-100 border-zinc-700 hover:border-[var(--ns-accent,#DFB468)] hover:text-[var(--ns-accent,#DFB468)]"
                  : "bg-white text-stone-700 border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:text-[var(--ns-accent-text,#9E7538)]"
              }`}
            >
              <Plus className="w-5 h-5 stroke-[2.4]" />
            </span>
            {yaziGoster && (
              <span
                className={`text-[10px] mt-0.5 leading-none ${
                  secili
                    ? koyuTema
                      ? "font-bold text-[var(--ns-accent,#DFB468)]"
                      : "font-bold text-[var(--ns-accent-text,#9E7538)]"
                    : koyuTema
                    ? "font-medium text-stone-400"
                    : "font-medium text-stone-500"
                }`}
              >
                Yeni
              </span>
            )}
          </button>
        );

        if (altBarStili === "yuzen-kapsul") {
          return (
            <div
              style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
              className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
            >
              <nav
                className={`pointer-events-auto w-full ${navMaxW} rounded-2xl p-1.5 border shadow-xl overflow-visible ${
                  koyuTema
                    ? "bg-[#18181C] border-zinc-700/90"
                    : "bg-white border-stone-200/90"
                }`}
              >
                <div className={`grid ${altGrid} gap-1 items-center`}>
                  {menuElemanlari.map((item) => {
                    const Ikon = item.ikon;
                    const secili = aktifSekme === item.id;
                    if (item.id === "yeni") {
                      return ortaArtiButonu(
                        secili,
                        koyuTema ? "ring-4 ring-[#18181C]" : "ring-4 ring-white"
                      );
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => sekmeyeGec(item.id)}
                        className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-xl ${
                          animasyonAktif ? "transition-all duration-200" : ""
                        } ${
                          secili
                            ? koyuTema
                              ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent,#DFB468)]"
                              : "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]"
                            : koyuTema
                            ? "text-stone-400 hover:text-stone-100"
                            : "text-stone-500 hover:text-stone-900"
                        }`}
                      >
                        <Ikon className="w-4 h-4 md:w-5 md:h-5" />
                        <span
                          className={`text-[10px] mt-1 truncate max-w-full ${
                            secili ? "font-bold" : "font-medium"
                          }`}
                        >
                          {item.kisaAd}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          );
        }

        if (altBarStili === "minimal-ada") {
          return (
            <div
              style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 26px)" }}
              className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
            >
              <nav
                className={`pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full p-2 border shadow-2xl overflow-visible ${
                  koyuTema
                    ? "bg-[#141418] border-zinc-700/90"
                    : "bg-white border-stone-200"
                }`}
              >
                {menuElemanlari.map((item) => {
                  const Ikon = item.ikon;
                  const secili = aktifSekme === item.id;
                  if (item.id === "yeni") {
                    return (
                      <div key="yeni" className="px-0.5">
                        {ortaArtiButonu(
                          secili,
                          koyuTema ? "ring-4 ring-[#141418]" : "ring-4 ring-white"
                        )}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => sekmeyeGec(item.id)}
                      className={`touch-manipulation flex items-center justify-center gap-1.5 h-10 rounded-full ${
                        animasyonAktif ? "transition-all duration-200" : ""
                      } ${
                        secili
                          ? "px-3.5 sm:px-4 bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-xs"
                          : koyuTema
                          ? "w-9 sm:w-10 text-stone-400 hover:text-stone-100"
                          : "w-9 sm:w-10 text-stone-500 hover:text-stone-900"
                      }`}
                    >
                      <Ikon className="w-4 h-4 shrink-0" />
                      {secili && (
                        <span className="text-xs whitespace-nowrap">{item.kisaAd}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        }

        if (altBarStili === "cam-kapsul") {
          return (
            <div
              style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
              className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
            >
              <nav
                className={`pointer-events-auto w-full ${navMaxW} rounded-3xl p-1.5 border shadow-xl md:backdrop-blur-md overflow-visible ${
                  koyuTema
                    ? "bg-[#18181C]/95 md:bg-[#18181C]/75 border-white/15"
                    : "bg-white/95 md:bg-white/75 border-stone-300/70"
                }`}
              >
                <div className={`grid ${altGrid} gap-1 items-center`}>
                  {menuElemanlari.map((item) => {
                    const Ikon = item.ikon;
                    const secili = aktifSekme === item.id;
                    if (item.id === "yeni") {
                      return ortaArtiButonu(
                        secili,
                        koyuTema ? "ring-4 ring-[#18181C]/90" : "ring-4 ring-white/90"
                      );
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => sekmeyeGec(item.id)}
                        className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-2xl ${
                          animasyonAktif ? "transition-all duration-200" : ""
                        } ${
                          secili
                            ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-xs"
                            : koyuTema
                            ? "text-stone-300"
                            : "text-stone-600"
                        }`}
                      >
                        <Ikon className="w-4 h-4" />
                        <span className="text-[10px] mt-1 truncate max-w-full">
                          {item.kisaAd}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          );
        }

        if (altBarStili === "altin-serit") {
          return (
            <div
              style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}
              className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
            >
              <nav
                className={`pointer-events-auto w-full ${navMaxW} rounded-2xl px-2 py-1.5 border shadow-xl overflow-visible ${
                  koyuTema
                    ? "bg-[#141416] border-zinc-800"
                    : "bg-white border-stone-200"
                }`}
              >
                <div className={`grid ${altGrid} gap-1 items-center`}>
                  {menuElemanlari.map((item) => {
                    const Ikon = item.ikon;
                    const secili = aktifSekme === item.id;
                    if (item.id === "yeni") {
                      return ortaArtiButonu(
                        secili,
                        koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
                      );
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => sekmeyeGec(item.id)}
                        className={`touch-manipulation relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                          secili
                            ? "text-[var(--ns-accent-text,#9E7538)] font-bold"
                            : koyuTema
                            ? "text-stone-400"
                            : "text-stone-500"
                        }`}
                      >
                        {secili && (
                          <span className="w-6 h-0.5 rounded-full bg-[var(--ns-accent,#DFB468)] mb-1" />
                        )}
                        <Ikon className="w-4 h-4" />
                        <span className="text-[10px] mt-0.5 truncate max-w-full">
                          {item.kisaAd}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          );
        }

        return (
          <nav
            style={{
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 18px)",
            }}
            className={`fixed bottom-0 inset-x-0 z-40 border-t px-2 pt-2 shadow-lg overflow-visible ${
              koyuTema
                ? "bg-[#141416] border-zinc-800"
                : "bg-white border-stone-200"
            }`}
          >
            <div className={`max-w-3xl mx-auto grid ${altGrid} gap-1 items-center`}>
              {menuElemanlari.map((item) => {
                const Ikon = item.ikon;
                const secili = aktifSekme === item.id;
                if (item.id === "yeni") {
                  return ortaArtiButonu(
                    secili,
                    koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
                  );
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sekmeyeGec(item.id)}
                    className={`touch-manipulation flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                      secili
                        ? koyuTema
                          ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent,#DFB468)]"
                          : "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]"
                        : koyuTema
                        ? "text-stone-400 hover:text-stone-200"
                        : "text-stone-500 hover:text-stone-900"
                    }`}
                  >
                    <Ikon className="w-5 h-5" />
                    <span
                      className={`text-[10px] mt-1 truncate max-w-full ${
                        secili ? "font-bold" : "font-medium"
                      }`}
                    >
                      {item.kisaAd}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        );
      })()}
    </div>
  );
}
