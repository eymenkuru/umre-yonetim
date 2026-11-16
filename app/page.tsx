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
  Upload,
  CheckCircle2,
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
} from "lucide-react";
import TurHesaplayici, { TurPaketi, Umreci } from "./components/TurHesaplayici";
import TurDetay from "./components/TurDetay";
import UmreciTakip from "./components/UmreciTakip";
import KasaYonetimi, { Islem } from "./components/KasaYonetimi";
import ListeYazdirmaAraci from "./components/ListeYazdirmaAraci";
import OzelSecici from "./components/OzelSecici";
import Logo from "./components/Logo";
import UygulamaIkonu, {
  IKON_ARKA_PLANLARI,
  IKON_RENKLERI,
} from "./components/UygulamaIkonu";

const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

const MEVCUT_SURUM = "1.2.4";
const SURUM_KONTROL_URL =
  "https://raw.githubusercontent.com/eymenkuru/umre-yonetim/main/public/version.json";

const VARSAYILAN_TURLAR: TurPaketi[] = [
  {
    id: 1,
    ad: "Kasım 14 Günlük Ekonomik Tur",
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
    ad: "Aralık 14 Günlük Özel Kafile",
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

const SEKME_SIRASI = [
  "genel-bakis",
  "turlar",
  "umreciler",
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
type VurguRengi = "gold" | "emerald" | "sapphire" | "copper";
type YaziBoyutuSecenegi = "kucuk" | "orta" | "buyuk";
type GenelBakisStili =
  | "vitrin"
  | "minimal"
  | "aksiyon"
  | "finans"
  | "kompakt-kart"
  | "takvim-odakli";
type YanPanelModu = "kapali" | "menu" | "notlar" | "doviz" | "rehber";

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

export default function UmreYonetimApp() {
  const [acilisGoster, setAcilisGoster] = useState<boolean>(true);
  const [acilisKapaniyor, setAcilisKapaniyor] = useState<boolean>(false);

  const [aktifSekme, setAktifSekme] = useState("genel-bakis");
  const [ayarlarAltSekme, setAyarlarAltSekme] = useState<
    "menu" | "gorunum" | "operasyon" | "veri-bulut" | "kilavuz"
  >("menu");

  const [seciliTurDetayId, setSeciliTurDetayId] = useState<number | null>(null);
  const [umreciEksikFiltresi, setUmreciEksikFiltresi] = useState<boolean>(false);
  const [menuAcik, setMenuAcik] = useState<boolean>(false);
  const [yuklendi, setYuklendi] = useState<boolean>(false);

  // 144 Hz Sıfır Re-Render DOM Ref'leri
  const pagerTrackRef = useRef<HTMLDivElement>(null);
  const kulpRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  const kulpBaslangicXRef = useRef<number | null>(null);
  const kulpHareketEttiRef = useRef<boolean>(false);
  const kulpGuncelXRef = useRef<number>(0);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const yatayKaydirmaKilitRef = useRef<boolean | null>(null);
  const pagerDeltaXRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Cihaza Özel Özelleştirme State'leri
  const [altBarStili, setAltBarStili] = useState<AltBarStili>("yuzen-kapsul");
  const [yanPanelModu, setYanPanelModu] = useState<YanPanelModu>("menu");
  const [koyuTema, setKoyuTema] = useState<boolean>(false);
  const [vurguRengi, setVurguRengi] = useState<VurguRengi>("gold");
  const [ikonArkaPlan, setIkonArkaPlan] = useState<string>("obsidyen");
  const [ikonRengi, setIkonRengi] = useState<string>("altin");
  const [animasyonAktif, setAnimasyonAktif] = useState<boolean>(true);
  const [titresimAktif, setTitresimAktif] = useState<boolean>(true);
  const [yaziBoyutu, setYaziBoyutu] = useState<YaziBoyutuSecenegi>("orta");
  const [genelBakisStili, setGenelBakisStili] = useState<GenelBakisStili>("vitrin");
  const [otomatikKurAktif, setOtomatikKurAktif] = useState<boolean>(true);
  const [acilisSekmesi, setAcilisSekmesi] = useState<string>("genel-bakis");
  const [varsayilanDoviz, setVarsayilanDoviz] = useState<"USD" | "SAR" | "TL">("USD");
  const [tlKarsiligiGoster, setTlKarsiligiGoster] = useState<boolean>(true);

  // Otomatik Günlük Yedek Noktaları
  const [otomatikYedekler, setOtomatikYedekler] = useState<OtomatikYedekNoktasi[]>([]);

  // Yan Panel Araç State'leri
  const [operasyonNotlari, setOperasyonNotlari] = useState<OperasyonNotu[]>([]);
  const [yeniNotMetni, setYeniNotMetni] = useState<string>("");
  const [ceviriTutar, setCeviriTutar] = useState<string>("100");
  const [ceviriBirim, setCeviriBirim] = useState<"USD" | "SAR" | "TRY">("USD");

  // PIN Kilit Sistemi
  const [kayitliPin, setKayitliPin] = useState<string>("");
  const [ekranKilitli, setEkranKilitli] = useState<boolean>(false);
  const [pinGiris, setPinGiris] = useState<string>("");
  const [yeniPinInput, setYeniPinInput] = useState<string>("");

  // Evrensel Hızlı Arama
  const [hizliAramaAcik, setHizliAramaAcik] = useState<boolean>(false);
  const [hizliAramaSorgu, setHizliAramaSorgu] = useState<string>("");
  const [seciliAramaIndeks, setSeciliAramaIndeks] = useState<number>(0);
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
  const [kasaYenileKey, setKasaYenileKey] = useState<number>(0);
  const [guncellemeBilgisi, setGuncellemeBilgisi] = useState<{
    version: string;
    apkUrl: string;
    exeUrl?: string;
    notes?: string;
  } | null>(null);
  const [surumKontrolEdiliyor, setSurumKontrolEdiliyor] = useState<boolean>(false);
  const [ekranGenisligi, setEkranGenisligi] = useState<number>(1024);

  const bulutIlkOkumaTamamRef = useRef<boolean>(false);
  const uzaktanGuncelleniyorRef = useRef<boolean>(false);
  const sonKayitZamaniRef = useRef<number>(0);

  const koyuArkaPlanLogoRengi =
    vurguRengi === "emerald"
      ? "#2A9D7C"
      : vurguRengi === "sapphire"
      ? "#4B7EA8"
      : vurguRengi === "copper"
      ? "#C27849"
      : "#DFB468";

  const uyumluLogoRengi =
    vurguRengi === "emerald"
      ? koyuTema
        ? "#34D399"
        : "#1F7A60"
      : vurguRengi === "sapphire"
      ? koyuTema
        ? "#60A5FA"
        : "#365E80"
      : vurguRengi === "copper"
      ? koyuTema
        ? "#E08E5B"
        : "#9E5E36"
      : koyuTema
      ? "#DFB468"
      : "#C59B52";

  const suAnkiSekmeIndex = Math.max(
    0,
    SEKME_SIRASI.indexOf(aktifSekme as (typeof SEKME_SIRASI)[number])
  );

  const pagerPozisyonuUygula = useCallback(
    (deltaX: number, animasyonlu: boolean) => {
      const el = pagerTrackRef.current;
      if (!el) return;
      const efektKullan = animasyonlu && animasyonAktif;
      el.style.transition = efektKullan
        ? "transform 340ms cubic-bezier(0.18, 0.89, 0.32, 1.08)"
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

  useEffect(() => {
    pagerPozisyonuUygula(0, true);
  }, [pagerPozisyonuUygula]);

  useEffect(() => {
    panelPozisyonuUygula(menuAcik ? PANEL_GENISLIK : 0, true);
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
    const solmaZamanlayici = setTimeout(() => {
      setAcilisKapaniyor(true);
    }, 750);

    const kaldirmaZamanlayici = setTimeout(() => {
      setAcilisGoster(false);
    }, 1100);

    return () => {
      clearTimeout(solmaZamanlayici);
      clearTimeout(kaldirmaZamanlayici);
    };
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.fontSize =
        yaziBoyutu === "kucuk" ? "14.5px" : yaziBoyutu === "buyuk" ? "17.5px" : "16px";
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      setElectronMu(ua.includes("electron"));

      const kayitliBoyut = localStorage.getItem("nurusiyah_yazi_boyutu") as YaziBoyutuSecenegi;
      if (kayitliBoyut === "kucuk" || kayitliBoyut === "orta" || kayitliBoyut === "buyuk") {
        setYaziBoyutu(kayitliBoyut);
      }

      const kayitliTema = localStorage.getItem("nurusiyah_koyu_tema");
      if (kayitliTema === "true") setKoyuTema(true);

      const kayitliIkonBg = localStorage.getItem("nurusiyah_ikon_bg");
      if (kayitliIkonBg) setIkonArkaPlan(kayitliIkonBg);

      const kayitliIkonRenk = localStorage.getItem("nurusiyah_ikon_renk");
      if (kayitliIkonRenk) setIkonRengi(kayitliIkonRenk);

      const kayitliVurgu = localStorage.getItem("nurusiyah_vurgu_rengi") as VurguRengi;
      if (
        kayitliVurgu === "gold" ||
        kayitliVurgu === "emerald" ||
        kayitliVurgu === "sapphire" ||
        kayitliVurgu === "copper"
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
        kayitliYanPanel === "rehber"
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

      const kayitliAnim = localStorage.getItem("nurusiyah_animasyon");
      if (kayitliAnim === "false") setAnimasyonAktif(false);

      const kayitliTitresim = localStorage.getItem("nurusiyah_titresim");
      if (kayitliTitresim === "false") setTitresimAktif(false);

      const kayitliAcilis = localStorage.getItem("nurusiyah_acilis_sekme");
      if (kayitliAcilis) {
        setAcilisSekmesi(kayitliAcilis);
        setAktifSekme(kayitliAcilis);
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

      const kayitliOtoKur = localStorage.getItem("nurusiyah_oto_kur");
      if (kayitliOtoKur === "false") setOtomatikKurAktif(false);

      const pin = localStorage.getItem("nurusiyah_pin_kodu") || "";
      if (pin.length === 4) {
        setKayitliPin(pin);
        setEkranKilitli(true);
      }
    }
  }, []);

  // WHATSAPP TARZI OTOMATİK GÜNLÜK YEDEKLEME MOTORU (SON 7 GÜNÜ SAKLAR)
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

  useEffect(() => {
    if (yuklendi && umreciler.length > 0) {
      otomatikYedekOlustur(false);
    }
  }, [yuklendi, umreciler.length, otomatikYedekOlustur]);

  const aramaPenceresiniAc = useCallback(() => {
    try {
      const kayitliKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
      if (Array.isArray(kayitliKasa)) setKasaAramaListesi(kayitliKasa);
    } catch {
      setKasaAramaListesi([]);
    }
    setHizliAramaSorgu("");
    setSeciliAramaIndeks(0);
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
      } else if (e.key === "Escape") {
        setHizliAramaAcik(false);
        if (menuAcik) setMenuAcik(false);
      }
    };
    window.addEventListener("keydown", tusDinle);
    return () => window.removeEventListener("keydown", tusDinle);
  }, [menuAcik, hizliAramaAcik, aramaPenceresiniAc]);

  const surumKontrolEt = useCallback(async (manuelMi = false) => {
    if (manuelMi) setSurumKontrolEdiliyor(true);
    try {
      const res = await fetch(`${SURUM_KONTROL_URL}?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const veri = await res.json();
      if (veri && veri.version && veri.version !== MEVCUT_SURUM && veri.apkUrl) {
        setGuncellemeBilgisi(veri);
      } else if (manuelMi) {
        setYedekMesaji(`Uygulamanız güncel (v${MEVCUT_SURUM}).`);
        setTimeout(() => setYedekMesaji(""), 3500);
      }
    } catch {
      // Sessiz gec
    } finally {
      if (manuelMi) setSurumKontrolEdiliyor(false);
    }
  }, []);

  useEffect(() => {
    surumKontrolEt(false);
  }, [surumKontrolEt]);

  const bulutaYaz = async (
    gTurlar: TurPaketi[],
    gSilinen: TurPaketi[],
    gUmreciler: Umreci[],
    gKasa?: unknown[]
  ) => {
    sonKayitZamaniRef.current = Date.now();
    if (!bulutIlkOkumaTamamRef.current) return;

    setBulutDurumu("Kaydediliyor...");
    const kasaVerisi =
      gKasa || JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");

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
          },
          updated_at: new Date().toISOString(),
        }),
      });
      if (res.ok) {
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
          setTurlar(d.turlar);
          localStorage.setItem("nurusiyah_turlar_v3", JSON.stringify(d.turlar));
        }
        if (Array.isArray(d.silinenTurlar)) {
          setSilinenTurlar(d.silinenTurlar);
          localStorage.setItem(
            "nurusiyah_silinen_turlar_v3",
            JSON.stringify(d.silinenTurlar)
          );
        }
        if (Array.isArray(d.umreciler)) {
          setUmreciler(d.umreciler);
          localStorage.setItem(
            "nurusiyah_umreciler_v3",
            JSON.stringify(d.umreciler)
          );
        }
        if (Array.isArray(d.kasa)) {
          const mevcutKasaStr = localStorage.getItem("nurusiyah_kasa_v2") || "[]";
          const yeniKasaStr = JSON.stringify(d.kasa);
          if (mevcutKasaStr !== yeniKasaStr) {
            localStorage.setItem("nurusiyah_kasa_v2", yeniKasaStr);
            setKasaYenileKey((prev) => prev + 1);
          }
        }

        bulutIlkOkumaTamamRef.current = true;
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
        await bulutaYaz(kTurlar, kSilinen, kUmreciler, kKasa);
      }
    } catch {
      setBulutDurumu("Çevrimdışı (Yerel)");
    }
  }, []);

  useEffect(() => {
    const kayitliTurlar = localStorage.getItem("nurusiyah_turlar_v3");
    const kayitliSilinenler = localStorage.getItem("nurusiyah_silinen_turlar_v3");
    const kayitliUmreciler = localStorage.getItem("nurusiyah_umreciler_v3");
    if (kayitliTurlar) setTurlar(JSON.parse(kayitliTurlar));
    if (kayitliSilinenler) setSilinenTurlar(JSON.parse(kayitliSilinenler));
    if (kayitliUmreciler) setUmreciler(JSON.parse(kayitliUmreciler));
    setYuklendi(true);

    buluttanCek(true);
    const senkronZamanlayici = setInterval(() => buluttanCek(false), 10000);
    return () => clearInterval(senkronZamanlayici);
  }, [buluttanCek]);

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
        setUsdKur(Number(tryOrani.toFixed(2)));
        setSarKur(Number((tryOrani / sarOrani).toFixed(2)));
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
  }, []);

  useEffect(() => {
    if (!otomatikKurAktif) return;
    kurlariCek();
    const zamanlayici = setInterval(kurlariCek, 30 * 60 * 1000);
    return () => clearInterval(zamanlayici);
  }, [kurlariCek, otomatikKurAktif]);

  const sekmeyeGec = (yeniSekmeId: string) => {
    titresimVer(14);
    setAktifSekme(yeniSekmeId);
    setSeciliTurDetayId(null);
    setUmreciEksikFiltresi(false);
    buluttanCek(false);
  };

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
    if (
      hedef.closest(".overflow-x-auto") ||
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
    yatayKaydirmaKilitRef.current = null;
    pagerDeltaXRef.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;

    const deltaX = e.touches[0].clientX - touchStartXRef.current;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;

    if (yatayKaydirmaKilitRef.current === null) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        yatayKaydirmaKilitRef.current = Math.abs(deltaX) > Math.abs(deltaY) * 1.1;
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

    if (seciliTurDetayId) return;

    let efektifDelta = deltaX;
    if (suAnkiSekmeIndex === SEKME_SIRASI.length - 1 && deltaX < 0) {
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

    const gecisEsigi = Math.min(95, ekranGenisligi * 0.22);

    if (yatayKaydirmaKilitRef.current && !menuAcik && !seciliTurDetayId) {
      if (deltaX < -gecisEsigi && suAnkiSekmeIndex < SEKME_SIRASI.length - 1) {
        sekmeyeGec(SEKME_SIRASI[suAnkiSekmeIndex + 1]);
      } else if (deltaX > gecisEsigi && suAnkiSekmeIndex > 0) {
        sekmeyeGec(SEKME_SIRASI[suAnkiSekmeIndex - 1]);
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

  const handleTurKaydet = (paket: TurPaketi, duzenlemeMi: boolean) => {
    if (duzenlemeMi) {
      setTurlar(turlar.map((t) => (t.id === paket.id ? paket : t)));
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
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => {
    titresimVer([15, 25, 15]);
    setUmreciler((prev) => {
      const guncellenmisListe = prev.map((u) => {
        const eslesen = guncellenecekler.find((g) => g.id === u.id);
        if (!eslesen) return u;
        return {
          ...u,
          pasaportNo: eslesen.pasaportNo || u.pasaportNo,
          tcNo: eslesen.tcNo || u.tcNo,
          pasaportTeslim: Boolean(eslesen.pasaportNo || u.pasaportNo),
        };
      });
      return [...yeniler, ...guncellenmisListe];
    });
  };

  const handleUmreciGuncelle = (guncel: Umreci) => {
    const sinirliOdenen = Math.min(
      guncel.toplamTutar,
      Math.max(0, Number(guncel.odenenTutar))
    );
    setUmreciler(
      umreciler.map((u) =>
        u.id === guncel.id ? { ...guncel, odenenTutar: sinirliOdenen } : u
      )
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

    const yeniOdenen = Math.min(
      yolcu.toplamTutar,
      Math.max(0, yolcu.odenenTutar + tutarUsd)
    );
    const gercekFark = yeniOdenen - yolcu.odenenTutar;

    if (gercekFark === 0) return;

    titresimVer([15, 25, 15]);
    const guncelUmreciler = umreciler.map((u) =>
      u.id === umreciId ? { ...u, odenenTutar: yeniOdenen } : u
    );

    const turBilgisi = turlar.find((t) => t.id === yolcu.turId);
    const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const yeniKasaHareketi = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip: gercekFark > 0 ? "Gelir" : "Gider",
      kategori: gercekFark > 0 ? "Umreci Tur Tahsilatı" : "Ödeme İadesi",
      aciklama:
        gercekFark > 0
          ? `${yolcu.adSoyad} Tur Ödemesi`
          : `${yolcu.adSoyad} Ödeme Düzeltme / İade`,
      tur: turBilgisi?.ad || "Umre Turu",
      tutar: Math.abs(gercekFark),
      doviz: "USD",
      yontem: "Tahsilat",
    };
    const yeniKasaListesi = [yeniKasaHareketi, ...mevcutKasa];
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniKasaListesi));
    setUmreciler(guncelUmreciler);
    bulutaYaz(turlar, silinenTurlar, guncelUmreciler, yeniKasaListesi);
  };

  const handleKasaGuncelle = (yeniKasaListesi: Islem[]) => {
    titresimVer(15);
    sonKayitZamaniRef.current = Date.now();
    bulutaYaz(turlar, silinenTurlar, umreciler, yeniKasaListesi);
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
  }) => {
    setTurlar(veriPaketi.turlar);
    setSilinenTurlar(veriPaketi.silinenTurlar || []);
    setUmreciler(veriPaketi.umreciler);
    if (Array.isArray(veriPaketi.kasa)) {
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(veriPaketi.kasa));
      setKasaYenileKey((p) => p + 1);
    }
    bulutIlkOkumaTamamRef.current = true;
    await bulutaYaz(
      veriPaketi.turlar,
      veriPaketi.silinenTurlar || [],
      veriPaketi.umreciler,
      veriPaketi.kasa || []
    );
    setYedekMesaji("Yedek başarıyla geri yüklendi ve buluta işlendi!");
    setTimeout(() => setYedekMesaji(""), 4000);
  };

  const handleYedekIndir = () => {
    const kasaVerisi = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const yedekPaketi = {
      surum: MEVCUT_SURUM,
      tarih: new Date().toISOString(),
      turlar,
      silinenTurlar,
      umreciler,
      kasa: kasaVerisi,
    };
    const blob = new Blob([JSON.stringify(yedekPaketi, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Nurusiyah_Panel_Yedek_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
  };

  const vurguRengiDegistir = (renk: VurguRengi) => {
    titresimVer(10);
    setVurguRengi(renk);
    localStorage.setItem("nurusiyah_vurgu_rengi", renk);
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

  const toplamKontenjan = turlar.reduce((acc, t) => acc + t.kontenjan, 0);
  const eksikEvrakListesi = umreciler.filter(
    (u) => !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
  );
  const eksikEvrakSayisi = eksikEvrakListesi.length;

  const beklenenToplamCiro = umreciler.reduce((acc, u) => acc + u.toplamTutar, 0);
  const toplamTahsilEdilen = umreciler.reduce((acc, u) => acc + u.odenenTutar, 0);
  const kalanToplamAlacak = Math.max(0, beklenenToplamCiro - toplamTahsilEdilen);
  const tahsilatOrani =
    beklenenToplamCiro > 0
      ? Math.min(100, Math.round((toplamTahsilEdilen / beklenenToplamCiro) * 100))
      : 0;

  const yaklasanTurBilgisi = (() => {
    if (turlar.length === 0) return null;
    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);
    const sirali = [...turlar].sort(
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

  const menuElemanlari = [
    { id: "genel-bakis", ad: "Genel Bakış", kisaAd: "Özet", ikon: LayoutDashboard },
    { id: "turlar", ad: "Turlar & Hesaplayıcı", kisaAd: "Turlar", ikon: Plane },
    { id: "umreciler", ad: "Umreciler & Evrak", kisaAd: "Umreciler", ikon: Users },
    { id: "yazdir", ad: "Listeler & Excel/PDF", kisaAd: "Çıktı", ikon: Printer },
    { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
    { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
  ];

  const sabitKomutlar: EvrenselAramaOgesi[] = [
    {
      id: "cmd-gider",
      grup: "Özellikler & Sayfalar",
      baslik: "Gider / Harcama / Tahsilat Gir (Kasa)",
      altBilgi: "Kasa & Ödemeler → Yeni gelir veya gider hareketi ekle",
      etiket: "Kasa",
      anahtarKelimeler:
        "gider harcama masraf fatura odeme tahsilat gelir para kasa nakit havale eft bilet otel canta vize",
      aksiyon: () => sekmeyeGec("kasa"),
    },
    {
      id: "cmd-kar",
      grup: "Özellikler & Sayfalar",
      baslik: "Tur Bazlı Net Kâr & Zarar Analizi",
      altBilgi: "Kasa & Ödemeler → Kafilelerin ciro, maliyet ve kâr raporu",
      etiket: "Finans",
      anahtarKelimeler:
        "kar zarar ciro bilanco analiz rapor kazanc maliyet ne kadar kazandik kasa",
      aksiyon: () => sekmeyeGec("kasa"),
    },
    {
      id: "cmd-umreci-ekle",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Umreci / Yolcu Kaydı Ekle",
      altBilgi: "Umreciler & Evrak → Manuel kayıt veya pasaport tarama",
      etiket: "Yolcu",
      anahtarKelimeler:
        "umreci ekle yolcu kayit yeni kisi musteri kaydet manuel bebek cocuk hoca",
      aksiyon: () => sekmeyeGec("umreciler"),
    },
    {
      id: "cmd-ocr",
      grup: "Özellikler & Sayfalar",
      baslik: "Kamera / Fotoğraftan Pasaport Tara (OCR)",
      altBilgi: "Umreciler & Evrak → Toplu pasaport okutma ve otomatik oda atama",
      etiket: "OCR",
      anahtarKelimeler:
        "pasaport tara ocr kamera fotograf okut mrz kimlik tc okuma",
      aksiyon: () => sekmeyeGec("umreciler"),
    },
    {
      id: "cmd-eksik",
      grup: "Özellikler & Sayfalar",
      baslik: `Eksik Evrak & Vize Bekleyen Yolcular (${eksikEvrakSayisi} Kişi)`,
      altBilgi: "Umreciler & Evrak → Sadece pasaportu veya vizesi eksik olanlar",
      etiket: "Evrak",
      anahtarKelimeler:
        "eksik evrak pasaport teslim vize basvuru bekliyor onaylanmadi acil",
      aksiyon: () => {
        setAktifSekme("umreciler");
        setSeciliTurDetayId(null);
        setUmreciEksikFiltresi(true);
      },
    },
    {
      id: "cmd-tur-olustur",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Tur Oluştur & Maliyet Hesaplayıcı",
      altBilgi: "Turlar & Hesaplayıcı → Uçak, otel SAR/USD fiyat ve paket hesabı",
      etiket: "Turlar",
      anahtarKelimeler:
        "tur olustur yeni kafile maliyet hesaplayici paket fiyat sar dolar ucak otel",
      aksiyon: () => sekmeyeGec("turlar"),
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
        setAktifSekme("turlar");
        if (turlar[0]) setSeciliTurDetayId(turlar[0].id);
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
      baslik: "Tema, Renk Paleti, Yazı Boyutu & Genel Bakış Stili",
      altBilgi: "Ayarlar → Koyu tema, Altın/Zümrüt/Mavi/Bronz renkler ve görünüm",
      etiket: "Görünüm",
      anahtarKelimeler:
        "tema koyu acik renk palet zumrut mavi bronz altin yazi boyutu buyuk kucuk gorunum yan panel alt bar",
      aksiyon: () => {
        setAktifSekme("ayarlar");
        setAyarlarAltSekme("gorunum");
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
      aksiyon: () => {
        setAktifSekme("ayarlar");
        setAyarlarAltSekme("operasyon");
      },
    },
    {
      id: "cmd-yedek",
      grup: "Özellikler & Sayfalar",
      baslik: "Veri Yedekleme, Otomatik Yedekler & Bulut Eşitleme",
      altBilgi: "Ayarlar → JSON yedek indir, otomatik yedekten dön, Supabase senkron",
      etiket: "Yedek",
      anahtarKelimeler:
        "yedek json geri yukle otomatik bulut supabase senkron guncelleme surum apk",
      aksiyon: () => {
        setAktifSekme("ayarlar");
        setAyarlarAltSekme("veri-bulut");
      },
    },
    {
      id: "cmd-kilavuz",
      grup: "Özellikler & Sayfalar",
      baslik: "Nurusiyah Panel Kullanım Kılavuzu & SSS",
      altBilgi: "Ayarlar → Tüm özelliklerin adım adım anlatımı ve sıkça sorulan sorular",
      etiket: "Yardım",
      anahtarKelimeler: "kilavuz yardim nasil kullanilir rehber aciklama sss sorular",
      aksiyon: () => {
        setAktifSekme("ayarlar");
        setAyarlarAltSekme("kilavuz");
      },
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
    const q = trNormal(hizliAramaSorgu);

    if (!q) {
      const varsayilanTurlar: EvrenselAramaOgesi[] = turlar.slice(0, 3).map((t) => ({
        id: `tur-${t.id}`,
        grup: "Turlar & Kafileler",
        baslik: t.ad,
        altBilgi: `Gidiş: ${t.baslangicTarihi} • ${
          umreciler.filter((u) => u.turId === t.id).length
        }/${t.kontenjan} Yolcu`,
        etiket: "Kafile",
        anahtarKelimeler: "",
        aksiyon: () => {
          setAktifSekme("turlar");
          setSeciliTurDetayId(t.id);
        },
      }));
      return [...varsayilanTurlar, ...sabitKomutlar.slice(0, 6)];
    }

    const kelimeler = q.split(/\s+/).filter(Boolean);
    const eslesiyorMu = (havuz: string) => {
      const normHavuz = trNormal(havuz);
      return kelimeler.every((k) => normHavuz.includes(k));
    };

    const komutSonuclari = sabitKomutlar.filter((item) =>
      eslesiyorMu(`${item.baslik} ${item.altBilgi} ${item.anahtarKelimeler}`)
    );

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
        aksiyon: () => {
          setAktifSekme("turlar");
          setSeciliTurDetayId(t.id);
        },
      }));

    const umreciSonuclari: EvrenselAramaOgesi[] = umreciler
      .filter((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
        return eslesiyorMu(
          `${u.adSoyad} ${u.tcNo} ${u.pasaportNo} ${u.pnrKodu} ${u.telefon} ${u.odaTipi} ${u.vizeDurumu} ${u.referansHoca || ""} ${turAdi}`
        );
      })
      .slice(0, 10)
      .map((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
        const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
        return {
          id: `umreci-${u.id}`,
          grup: "Umreciler",
          baslik: u.adSoyad,
          altBilgi: `${turAdi} • Pasaport: ${u.pasaportNo || "-"} • ${
            u.ucretsizMi ? "Ücretsiz" : kalan > 0 ? `Kalan: ${kalan}$` : "Ödendi ✓"
          }`,
          etiket: u.odaTipi,
          anahtarKelimeler: "",
          aksiyon: () => {
            setAktifSekme("turlar");
            setSeciliTurDetayId(u.turId);
          },
        };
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
        aksiyon: () => sekmeyeGec("kasa"),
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
          <UygulamaIkonu
            arkaPlanId={ikonArkaPlan}
            ikonRenkId={ikonRengi}
            boyutSinifi="w-16 h-16 rounded-2xl mx-auto"
            svgBoyutSinifi="w-10 h-10"
          />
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
            placeholder="••••"
            className="w-full h-14 text-center text-2xl tracking-[0.6em] font-mono bg-[#0E0E10] border border-zinc-700 focus:border-[#DFB468] rounded-2xl focus:outline-none"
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
      : vurguRengi === "copper"
      ? "ns-accent-copper"
      : "";

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`ns-root-bg h-[100dvh] overflow-hidden relative flex flex-col pt-3 md:pt-0 ${
        animasyonAktif ? "transition-colors duration-300" : ""
      } ${koyuTema ? "ns-dark text-stone-100" : "text-stone-900"} ${
        !animasyonAktif ? "ns-no-anim" : ""
      } ${vurguSinifi}`}
    >
      {/* PROFESYONEL AÇILIŞ EKRANI */}
      {acilisGoster && (
        <div
          className={`fixed inset-0 z-[100] bg-[#0B0B0D] flex flex-col items-center justify-center p-6 transition-opacity duration-300 ${
            acilisKapaniyor ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div
            style={{ color: koyuArkaPlanLogoRengi }}
            className="relative flex flex-col items-center justify-center transition-colors duration-300"
          >
            <Logo className="w-72 h-48 sm:w-80 sm:h-52 md:w-96 md:h-64 relative z-10" />
          </div>
        </div>
      )}

      {/* EVRENSEL HIZLI ARAMA PENCERESİ */}
      {hizliAramaAcik && (
        <div
          onClick={() => setHizliAramaAcik(false)}
          className="fixed inset-0 z-50 bg-black/55 flex items-start justify-center pt-14 px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
          >
            <div className="p-3.5 border-b border-stone-200 flex items-center gap-3">
              <Search className="w-5 h-5 text-[#B88B4A] shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Ne arıyorsunuz? (Örn: gider, pasaport, oda, isim, PNR, kasa, tema, pdf...)"
                value={hizliAramaSorgu}
                onChange={(e) => {
                  setHizliAramaSorgu(e.target.value);
                  setSeciliAramaIndeks(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSeciliAramaIndeks((prev) =>
                      evrenselSonuclar.length > 0 ? (prev + 1) % evrenselSonuclar.length : 0
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSeciliAramaIndeks((prev) =>
                      evrenselSonuclar.length > 0
                        ? (prev - 1 + evrenselSonuclar.length) % evrenselSonuclar.length
                        : 0
                    );
                  } else if (e.key === "Enter" && evrenselSonuclar[seciliAramaIndeks]) {
                    e.preventDefault();
                    evrenselSonuclar[seciliAramaIndeks].aksiyon();
                    setHizliAramaAcik(false);
                    setHizliAramaSorgu("");
                  }
                }}
                className="flex-1 text-sm bg-transparent focus:outline-none"
              />
              {hizliAramaSorgu && (
                <button
                  type="button"
                  onClick={() => {
                    setHizliAramaSorgu("");
                    setSeciliAramaIndeks(0);
                  }}
                  className="text-xs text-stone-400 hover:text-stone-700 px-1.5"
                >
                  Temizle
                </button>
              )}
              <button
                type="button"
                onClick={() => setHizliAramaAcik(false)}
                className="p-1 text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4 text-xs">
              {evrenselSonuclar.length === 0 ? (
                <p className="text-center text-stone-400 py-8">
                  &quot;{hizliAramaSorgu}&quot; ile eşleşen bir sayfa, işlem veya kayıt bulunamadı.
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
                  const grupOgeleri = evrenselSonuclar.filter((o) => o.grup === grupAdi);
                  if (grupOgeleri.length === 0) return null;

                  return (
                    <div key={grupAdi} className="space-y-1">
                      <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2.5 pb-0.5">
                        {grupAdi} ({grupOgeleri.length})
                      </p>
                      {grupOgeleri.map((oge) => {
                        const globalIdx = evrenselSonuclar.findIndex((x) => x.id === oge.id);
                        const secili = globalIdx === seciliAramaIndeks;

                        return (
                          <button
                            key={oge.id}
                            type="button"
                            onMouseEnter={() => setSeciliAramaIndeks(globalIdx)}
                            onClick={() => {
                              oge.aksiyon();
                              setHizliAramaAcik(false);
                              setHizliAramaSorgu("");
                            }}
                            className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl text-left transition ${
                              secili
                                ? "bg-[#141416] text-white shadow-xs"
                                : "hover:bg-stone-100 text-stone-800"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                className={`font-bold truncate ${
                                  secili ? "text-[#DFB468]" : "text-stone-800"
                                }`}
                              >
                                {oge.baslik}
                              </p>
                              <p
                                className={`text-[11px] truncate mt-0.5 ${
                                  secili ? "text-stone-300" : "text-stone-500"
                                }`}
                              >
                                {oge.altBilgi}
                              </p>
                            </div>

                            {oge.etiket && (
                              <span
                                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                  secili
                                    ? "bg-zinc-800 text-[#DFB468]"
                                    : "bg-stone-100 text-stone-600"
                                }`}
                              >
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
            className="fixed left-0 z-[55] h-11 w-5 rounded-r-xl bg-[#151519] hover:bg-[#1E1E24] text-[#DFB468] border-y border-r border-zinc-700 shadow-md flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing will-change-transform"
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
            className={`fixed inset-y-2 left-0 z-50 rounded-r-3xl bg-gradient-to-b from-[#1A1A20] via-[#131317] to-[#0D0D10] text-stone-100 flex flex-col justify-between gap-4 overflow-y-auto border-y border-r border-zinc-700/80 px-5 pb-5 pt-7 md:pt-5 will-change-transform ${
              menuAcik ? "shadow-2xl pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div
              style={{
                background:
                  "radial-gradient(circle at 50% 0%, var(--ns-accent-soft), transparent 70%)",
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-tr-3xl"
            />

            <div className="relative z-10 space-y-4">
              <div className="mb-2 border-b border-zinc-800/90 pb-4 flex items-center justify-center">
                <div
                  onClick={() => {
                    sekmeyeGec("genel-bakis");
                    setMenuAcik(false);
                  }}
                  style={{ color: koyuArkaPlanLogoRengi }}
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
                        className={`touch-manipulation relative w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium whitespace-nowrap transition ${
                          secili
                            ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] font-bold shadow-md"
                            : "text-stone-300 hover:bg-white/[0.06] hover:text-[#E5BE76]"
                        }`}
                      >
                        <Ikon className="w-5 h-5 shrink-0" />
                        {item.ad}
                      </button>
                    );
                  })}
                </nav>
              )}

              {yanPanelModu === "notlar" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#DFB468]">
                    <StickyNote className="w-4 h-4" /> Operasyon Not Defteri
                  </div>
                  <form onSubmit={operasyonNotuEkle} className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Hızlı not ekle..."
                      value={yeniNotMetni}
                      onChange={(e) => setYeniNotMetni(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-stone-400 focus:outline-none focus:border-[#DFB468]"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3 rounded-xl bg-[#DFB468] text-[#111113] text-xs font-bold"
                    >
                      +
                    </button>
                  </form>

                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {operasyonNotlari.length === 0 ? (
                      <p className="text-[11px] text-stone-400 text-center py-4">
                        Henüz saha notu eklenmemiş.
                      </p>
                    ) : (
                      operasyonNotlari.map((not) => (
                        <div
                          key={not.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs"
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
                            className="text-stone-500 hover:text-red-400 p-0.5"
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
                    <div className="flex items-center gap-2 text-xs font-bold text-[#DFB468]">
                      <ArrowLeftRight className="w-4 h-4" /> Anlık Döviz Çevirici
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={ceviriTutar}
                        onChange={(e) => setCeviriTutar(e.target.value)}
                        className="w-28 h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-sm font-bold text-white focus:outline-none focus:border-[#DFB468]"
                      />
                      <select
                        value={ceviriBirim}
                        onChange={(e) =>
                          setCeviriBirim(e.target.value as "USD" | "SAR" | "TRY")
                        }
                        className="flex-1 h-10 px-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-bold text-[#DFB468]"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="SAR">SAR</option>
                        <option value="TRY">TRY (₺)</option>
                      </select>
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
                        <span className="font-bold text-sm text-[#DFB468]">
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
                  <div className="flex items-center gap-2 text-xs font-bold text-[#DFB468]">
                    <Building2 className="w-4 h-4" /> Kafile & Otel Rehberi
                  </div>
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {turlar.map((t) => {
                      const kisi = umreciler.filter((u) => u.turId === t.id).length;
                      return (
                        <div
                          key={t.id}
                          onClick={() => {
                            setAktifSekme("turlar");
                            setSeciliTurDetayId(t.id);
                            setMenuAcik(false);
                          }}
                          className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 space-y-1 cursor-pointer transition"
                        >
                          <p className="text-xs font-bold text-white truncate">{t.ad}</p>
                          <p className="text-[11px] text-[#DFB468]">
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
            </div>

            <div className="relative z-10 bg-white/[0.04] p-3.5 rounded-2xl text-xs space-y-1.5 border border-white/10">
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
          </aside>
        </>
      )}

      {menuAcik && yanPanelModu !== "kapali" && (
        <div
          onClick={() => setMenuAcik(false)}
          className="fixed inset-0 z-40 bg-black/30"
        />
      )}

      {/* ÜST PANEL (HEADER) */}
      <div className="px-3 pt-1 md:px-6 md:pt-5 lg:px-8 max-w-7xl mx-auto w-full shrink-0">
        {guncellemeBilgisi && !electronMu && (
          <div className="mb-2.5 bg-gradient-to-r from-[#141416] to-zinc-800 text-white p-3 rounded-2xl border border-[#DFB468] shadow-sm flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs md:text-sm font-bold text-[#DFB468]">
              Yeni Nurusiyah Panel Güncellemesi Mevcut (v{guncellemeBilgisi.version})
            </p>
            <a
              href={guncellemeBilgisi.apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-[#DFB468] text-[#111113] px-3 py-1.5 rounded-xl text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              Güncelle
            </a>
          </div>
        )}

        <header className="relative mb-3 bg-white px-4 py-2.5 md:px-6 md:py-3 rounded-2xl border border-stone-200/80 shadow-xs">
          {/* MASAÜSTÜ: Solda Şık Başlık | Ortada Çizgilerle Ayrılmış Dinamik Renkli Logo | En Sağda Kur & Ara */}
          <div className="hidden md:grid md:grid-cols-3 items-center gap-3">
            {/* Sol: Sayfa Başlığı */}
            <div className="min-w-0 pl-2">
              <h2 className="text-xl font-semibold tracking-wide text-stone-800 truncate">
                {seciliDetayTuru
                  ? seciliDetayTuru.ad
                  : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
              </h2>
            </div>

            {/* Orta: Logodan Uzak, Silik Gri ve Tek Tarafı Gölgeli Minimal Çizgiler */}
            <div className="flex items-center justify-center gap-1">
              <span className="w-px h-12 bg-stone-300/80 shadow-[2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
              <div
                onClick={() => sekmeyeGec("genel-bakis")}
                style={{ color: uyumluLogoRengi }}
                className="cursor-pointer transition-all active:scale-95"
              >
                <Logo className="h-18 scale-80 w-auto" />
              </div>
              <span className="w-px h-12 bg-stone-300/80 shadow-[-2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
            </div>

            {/* Sağ: Kur (Sadece Yan Panel Kapalıysa) ve En Sağda Sade Ara Butonu */}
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
                      $: <span className="text-[#9E7538] font-bold">{usdKur.toFixed(2)}₺</span>
                    </div>
                    <div className="text-stone-600">
                      SAR: <span className="text-[#9E7538] font-bold">{sarKur.toFixed(2)}₺</span>
                    </div>
                  </div>
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-stone-400 shrink-0 ${
                      kurGuncelleniyor ? "animate-spin" : ""
                    }`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={aramaPenceresiniAc}
                title="Hızlı Arama (Ctrl+K)"
                className="touch-manipulation flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 hover:bg-stone-100 text-xs font-semibold text-stone-600 transition"
              >
                <Search className="w-4 h-4 text-[#B88B4A] shrink-0" />
                <span>Ara</span>
              </button>
            </div>
          </div>

{/* MOBİL: Sola Yaslı Logo & Sağda Kur/Ara (Kutu içi kontrollü kaydırma) */}
          <div className="md:hidden py-2.5">
            <div className="flex items-center justify-between gap-2 px-5">
              {/* Sola Yaslı Dinamik Renkli Logo */}
              <div
                onClick={() => sekmeyeGec("genel-bakis")}
                style={{ color: uyumluLogoRengi }}
                className="cursor-pointer transition-all active:scale-95 shrink-0"
              >
                <Logo className="h-10 scale-120 w-auto" />
              </div>

              {/* Sağda Kur ve Ara Grubu */}
              <div className="flex items-center justify-end gap-3 shrink-0 pr-0 translate-x-3">
                {yanPanelModu === "kapali" && (
                  <button
                    type="button"
                    onClick={kurlariCek}
                    className="touch-manipulation px-2 py-1 rounded-xl bg-stone-50 border border-stone-200 text-left leading-tight text-[10px] font-semibold shrink-0"
                  >
                    <div className="text-stone-800">
                      $: <span className="text-[#9E7538] font-bold">{usdKur.toFixed(2)}</span>
                    </div>
                    <div className="text-stone-600">
                      R: <span className="text-[#9E7538] font-bold">{sarKur.toFixed(2)}</span>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={aramaPenceresiniAc}
                  className="touch-manipulation flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-600 shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-[#B88B4A]" />
                  <span>Ara</span>
                </button>
              </div>
            </div>

            {/* Alt Satır: Beyaz kutunun içinde kalarak dikeyde oynatılabilir başlık */}
            <div className="px-3 mt-1.5 text-center transform translate-y-2">
              <h2 className="text-base font-semibold tracking-wide text-stone-800 leading-snug inline-block">
                {seciliDetayTuru
                  ? seciliDetayTuru.ad
                  : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
              </h2>
            </div>
          </div>
        </header>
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
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full space-y-5 pt-1">
              {genelBakisStili === "vitrin" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => sekmeyeGec("umreciler")}
                      className="touch-manipulation flex items-center gap-2.5 p-3.5 rounded-2xl bg-[#141416] text-white border border-zinc-800 hover:border-[#DFB468] shadow-xs text-left transition"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#DFB468] text-[#111113] flex items-center justify-center shrink-0">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">+ Yolcu Kaydı</p>
                        <p className="text-[11px] text-stone-400 truncate">Manuel veya OCR</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("turlar")}
                      className="touch-manipulation flex items-center gap-2.5 p-3.5 rounded-2xl bg-white border border-stone-200 hover:border-[#DFB468] shadow-xs text-left transition"
                    >
                      <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#9E7538] flex items-center justify-center shrink-0">
                        <Plane className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-800 truncate">Yeni Tur Planla</p>
                        <p className="text-[11px] text-stone-500 truncate">Maliyet hesapla</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("kasa")}
                      className="touch-manipulation flex items-center gap-2.5 p-3.5 rounded-2xl bg-white border border-stone-200 hover:border-[#DFB468] shadow-xs text-left transition"
                    >
                      <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#9E7538] flex items-center justify-center shrink-0">
                        <PlusCircle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-800 truncate">Kasa Hareketi</p>
                        <p className="text-[11px] text-stone-500 truncate">Gelir / Gider gir</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("yazdir")}
                      className="touch-manipulation flex items-center gap-2.5 p-3.5 rounded-2xl bg-white border border-stone-200 hover:border-[#DFB468] shadow-xs text-left transition"
                    >
                      <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#9E7538] flex items-center justify-center shrink-0">
                        <ScanLine className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-800 truncate">Excel / PDF Çıktı</p>
                        <p className="text-[11px] text-stone-500 truncate">Kafile listesi al</p>
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
                    <div
                      onClick={() => sekmeyeGec("turlar")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-semibold text-stone-500">Aktif Kafile</p>
                        <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#B88B4A] transition" />
                      </div>
                      <div className="my-2">
                        <p className="text-2xl font-bold text-stone-800">{turlar.length} Tur</p>
                      </div>
                      {yaklasanTurBilgisi ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E7538] bg-[#FBF6EC] px-2.5 py-1 rounded-lg w-fit">
                          {yaklasanTurBilgisi.kalanGun >= 0
                            ? `Uçuşa ${yaklasanTurBilgisi.kalanGun} gün`
                            : "Kafileler aktif"}
                        </span>
                      ) : (
                        <span className="text-xs text-stone-500">Turları yönet →</span>
                      )}
                    </div>

                    <div
                      onClick={() => sekmeyeGec("umreciler")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-semibold text-stone-500">Toplam Yolcu</p>
                        <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#B88B4A] transition" />
                      </div>
                      <div className="my-2">
                        <p className="text-2xl font-bold text-stone-800">
                          {umreciler.length}{" "}
                          <span className="text-sm font-medium text-stone-400">
                            / {toplamKontenjan}
                          </span>
                        </p>
                      </div>
                      <div className="w-full bg-stone-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#DFB468] h-full rounded-full"
                          style={{
                            width: `${
                              toplamKontenjan > 0
                                ? Math.min(100, Math.round((umreciler.length / toplamKontenjan) * 100))
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    <div
                      onClick={() => {
                        setAktifSekme("umreciler");
                        setUmreciEksikFiltresi(true);
                      }}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-semibold text-stone-500 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Eksik Evrak
                        </p>
                        <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#B88B4A] transition" />
                      </div>
                      <div className="my-2">
                        <p className="text-2xl font-bold text-stone-800">
                          {eksikEvrakSayisi} Kişi
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg w-fit ${
                          eksikEvrakSayisi > 0
                            ? "bg-red-50 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {eksikEvrakSayisi > 0 ? "İşlem bekliyor →" : "Tüm evraklar tamam ✓"}
                      </span>
                    </div>

                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-semibold text-stone-500">Kalan Alacak</p>
                        <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-[#B88B4A] transition" />
                      </div>
                      <div className="my-2">
                        <p className="text-2xl font-bold text-[#9E7538]">
                          {kalanToplamAlacak.toLocaleString("tr-TR")} $
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-stone-500">
                        Tahsilat Oranı: %{tahsilatOrani}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                        <div>
                          <h3 className="font-bold text-stone-800 text-sm">
                            Aktif Kafileler & Hazırlık Durumu
                          </h3>
                          <p className="text-xs text-stone-500">
                            Odalama, PNR ve yolcu listesi için kafile kartına tıklayın
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => sekmeyeGec("turlar")}
                          className="text-xs font-bold text-[#9E7538] hover:underline"
                        >
                          Tüm Turlar →
                        </button>
                      </div>

                      <div className="space-y-3">
                        {turlar.map((tur) => {
                          const turYolculari = umreciler.filter((u) => u.turId === tur.id);
                          const dolulukYuzde = Math.min(
                            100,
                            Math.round((turYolculari.length / tur.kontenjan) * 100)
                          );
                          const tamEvrakSayisi = turYolculari.filter(
                            (u) => u.pasaportTeslim && u.vizeDurumu === "Onaylandı"
                          ).length;

                          return (
                            <div
                              key={tur.id}
                              onClick={() => {
                                setAktifSekme("turlar");
                                setSeciliTurDetayId(tur.id);
                              }}
                              className="p-4 rounded-2xl border border-stone-200/90 bg-stone-50/70 hover:border-[#DFB468] hover:bg-stone-50 cursor-pointer transition space-y-3 group"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <h4 className="font-bold text-stone-800 text-sm group-hover:text-[#9E7538] transition">
                                    {tur.ad}
                                  </h4>
                                  <p className="text-xs text-stone-500 mt-0.5">
                                    Gidiş: {tur.baslangicTarihi} • {tur.mekkeGece}G Mekke +{" "}
                                    {tur.medineGece}G Medine
                                  </p>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700">
                                    Evrak: {tamEvrakSayisi}/{turYolculari.length}
                                  </span>
                                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#141416] text-[#DFB468]">
                                    {turYolculari.length}/{tur.kontenjan} Kişi
                                  </span>
                                </div>
                              </div>

                              <div className="space-y-1">
                                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-[#DFB468] to-[#C59B52] h-full rounded-full"
                                    style={{ width: `${dolulukYuzde}%` }}
                                  />
                                </div>
                                <div className="flex justify-between text-[11px] text-stone-500">
                                  <span>Doluluk: %{dolulukYuzde}</span>
                                  <span>
                                    2&apos;li: {tur.fiyat2Li}$ • 3&apos;lü: {tur.fiyat3Lu}$ •
                                    4&apos;lü: {tur.fiyat4Lu}$
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-5 space-y-5">
                      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-stone-800 text-sm">
                            Kafile Tahsilat Özeti
                          </h3>
                          <button
                            type="button"
                            onClick={() => sekmeyeGec("kasa")}
                            className="text-xs font-bold text-[#9E7538] hover:underline"
                          >
                            Kasayı Aç →
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                            <span className="text-stone-500 block">Tahsil Edilen</span>
                            <span className="text-base font-bold text-emerald-700 mt-0.5 block">
                              +{toplamTahsilEdilen.toLocaleString("tr-TR")} $
                            </span>
                          </div>
                          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                            <span className="text-stone-500 block">Toplam Sözleşme</span>
                            <span className="text-base font-bold text-stone-800 mt-0.5 block">
                              {beklenenToplamCiro.toLocaleString("tr-TR")} $
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-stone-500">Tahsilat İlerlemesi</span>
                            <span className="text-[#9E7538]">%{tahsilatOrani}</span>
                          </div>
                          <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-emerald-500 to-[#DFB468] h-full rounded-full"
                              style={{ width: `${tahsilatOrani}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                          <h3 className="font-bold text-stone-800 text-sm flex items-center gap-1.5">
                            <FileWarning className="w-4 h-4 text-[#B88B4A]" /> Evrak Bekleyenler (
                            {eksikEvrakSayisi})
                          </h3>
                          {eksikEvrakSayisi > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setAktifSekme("umreciler");
                                setUmreciEksikFiltresi(true);
                              }}
                              className="text-xs font-bold text-[#9E7538] hover:underline"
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
                          <div className="space-y-2.5">
                            {eksikEvrakListesi.slice(0, 5).map((u) => {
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
                                  className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between gap-2"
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
                  </div>
                </div>
              )}

              {genelBakisStili === "minimal" && (
                <div className="space-y-6">
                  <div className="bg-white p-7 rounded-3xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-6">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-[#9E7538]">
                        Nurusiyah Turizm • Yönetici Özeti
                      </span>
                      <h3 className="text-2xl font-bold text-stone-900 mt-1">
                        Operasyon Durumu Genel Bakış
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        Sistemde kayıtlı toplam {umreciler.length} yolcu ve {turlar.length} aktif kafile bulunmaktadır.
                      </p>
                    </div>

                    <div className="flex gap-6">
                      <div className="text-right">
                        <span className="text-xs text-stone-400 block">Aktif Yolcu</span>
                        <span className="text-2xl font-bold text-stone-800">{umreciler.length}</span>
                      </div>
                      <div className="w-px bg-stone-200" />
                      <div className="text-right">
                        <span className="text-xs text-stone-400 block">Kalan Alacak</span>
                        <span className="text-2xl font-bold text-[#9E7538]">
                          {kalanToplamAlacak.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div
                      onClick={() => sekmeyeGec("turlar")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[#DFB468] cursor-pointer transition space-y-2"
                    >
                      <Plane className="w-5 h-5 text-[#B88B4A]" />
                      <h4 className="font-bold text-stone-800 text-base">
                        Aktif Turlar ({turlar.length})
                      </h4>
                      <p className="text-xs text-stone-500">
                        Kafile doluluk oranları ve uçuş takvimi
                      </p>
                    </div>
                    <div
                      onClick={() => sekmeyeGec("umreciler")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[#DFB468] cursor-pointer transition space-y-2"
                    >
                      <Users className="w-5 h-5 text-[#B88B4A]" />
                      <h4 className="font-bold text-stone-800 text-base">
                        Yolcu & Evrak Arşivi
                      </h4>
                      <p className="text-xs text-stone-500">Pasaport ve vize durum takibi</p>
                    </div>
                    <div
                      onClick={() => sekmeyeGec("kasa")}
                      className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[#DFB468] cursor-pointer transition space-y-2"
                    >
                      <Wallet className="w-5 h-5 text-[#B88B4A]" />
                      <h4 className="font-bold text-stone-800 text-base">Kasa & Finans</h4>
                      <p className="text-xs text-stone-500">
                        Gelir, gider ve tur net kâr raporu
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {genelBakisStili === "aksiyon" && (
                <div className="space-y-6">
                  <div className="bg-[#141416] text-white p-6 rounded-2xl border border-zinc-800 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold text-[#DFB468] uppercase tracking-wider">
                        Öncelikli Operasyon Görevleri
                      </span>
                      <h3 className="text-lg font-bold text-white mt-0.5">
                        Bugün İlgilenilmesi Gereken İşlemler
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold">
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
                              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-2"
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
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                      <span className="text-xs text-stone-500 font-medium">
                        Toplam Sözleşme Cirosu
                      </span>
                      <p className="text-2xl font-bold text-stone-900 mt-1">
                        {beklenenToplamCiro.toLocaleString("tr-TR")} $
                      </p>
                      {tlKarsiligiGoster && (
                        <span className="text-[11px] text-stone-400">
                          ≈ {Math.round(beklenenToplamCiro * usdKur).toLocaleString("tr-TR")} ₺
                        </span>
                      )}
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                      <span className="text-xs text-stone-500 font-medium">
                        Tahsil Edilen Tutar
                      </span>
                      <p className="text-2xl font-bold text-emerald-700 mt-1">
                        +{toplamTahsilEdilen.toLocaleString("tr-TR")} $
                      </p>
                      <span className="text-[11px] text-stone-400">
                        Tahsilat Oranı: %{tahsilatOrani}
                      </span>
                    </div>
                    <div className="bg-[#141416] text-white p-6 rounded-2xl border border-zinc-800 shadow-xs">
                      <span className="text-xs text-[#DFB468] font-medium">
                        Kalan Toplam Alacak
                      </span>
                      <p className="text-2xl font-bold text-[#DFB468] mt-1">
                        {kalanToplamAlacak.toLocaleString("tr-TR")} $
                      </p>
                      {tlKarsiligiGoster && (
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
                        className="text-xs font-bold text-[#9E7538] hover:underline"
                      >
                        Detaylı Kasa Raporu →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {turlar.map((t) => {
                        const yolcular = umreciler.filter((u) => u.turId === t.id);
                        const ciro = yolcular.reduce(
                          (a, b) => a + Number(b.toplamTutar || 0),
                          0
                        );
                        const odenen = yolcular.reduce(
                          (a, b) => a + Number(b.odenenTutar || 0),
                          0
                        );
                        return (
                          <div
                            key={t.id}
                            className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-2"
                          >
                            <div className="flex justify-between items-center text-sm font-bold text-stone-800">
                              <span>{t.ad}</span>
                              <span className="text-xs bg-white px-2 py-1 rounded border border-stone-200">
                                {yolcular.length} Yolcu
                              </span>
                            </div>
                            <div className="flex justify-between text-xs text-stone-600">
                              <span>Ciro: {ciro.toLocaleString("tr-TR")} $</span>
                              <span className="font-bold text-emerald-700">
                                Tahsil: {odenen.toLocaleString("tr-TR")} $
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {genelBakisStili === "kompakt-kart" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => sekmeyeGec("turlar")}
                      className="p-5 rounded-2xl bg-[#141416] text-white border border-zinc-800 text-left space-y-2 shadow-xs"
                    >
                      <Plane className="w-6 h-6 text-[#DFB468]" />
                      <p className="text-lg font-bold">{turlar.length} Aktif Tur</p>
                      <p className="text-xs text-stone-400">Kafile ve odalama yönetimi →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("umreciler")}
                      className="p-5 rounded-2xl bg-white border border-stone-200 text-left space-y-2 shadow-xs"
                    >
                      <Users className="w-6 h-6 text-[#9E7538]" />
                      <p className="text-lg font-bold text-stone-800">
                        {umreciler.length} Yolcu
                      </p>
                      <p className="text-xs text-stone-500">Pasaport ve kayıt listesi →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAktifSekme("umreciler");
                        setUmreciEksikFiltresi(true);
                      }}
                      className="p-5 rounded-2xl bg-white border border-stone-200 text-left space-y-2 shadow-xs"
                    >
                      <AlertCircle className="w-6 h-6 text-amber-500" />
                      <p className="text-lg font-bold text-stone-800">
                        {eksikEvrakSayisi} Eksik Evrak
                      </p>
                      <p className="text-xs text-stone-500">Bekleyen pasaport/vize →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("kasa")}
                      className="p-5 rounded-2xl bg-white border border-stone-200 text-left space-y-2 shadow-xs"
                    >
                      <Wallet className="w-6 h-6 text-emerald-600" />
                      <p className="text-lg font-bold text-stone-800">
                        {kalanToplamAlacak.toLocaleString("tr-TR")} $
                      </p>
                      <p className="text-xs text-stone-500">Kalan alacak & kasa →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("yazdir")}
                      className="p-5 rounded-2xl bg-white border border-stone-200 text-left space-y-2 shadow-xs"
                    >
                      <Printer className="w-6 h-6 text-[#9E7538]" />
                      <p className="text-lg font-bold text-stone-800">Excel & PDF</p>
                      <p className="text-xs text-stone-500">Yolcu ve oda çıktısı al →</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sekmeyeGec("ayarlar")}
                      className="p-5 rounded-2xl bg-white border border-stone-200 text-left space-y-2 shadow-xs"
                    >
                      <Settings className="w-6 h-6 text-stone-600" />
                      <p className="text-lg font-bold text-stone-800">Ayarlar</p>
                      <p className="text-xs text-stone-500">Tema, yedek ve güvenlik →</p>
                    </button>
                  </div>
                </div>
              )}

              {genelBakisStili === "takvim-odakli" && (
                <div className="space-y-4">
                  <div className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#DFB468]">
                        Sefer & Uçuş Takvimi
                      </span>
                      <h3 className="text-base md:text-lg font-bold mt-0.5">
                        {yaklasanTurBilgisi
                          ? `Sıradaki Kafile: ${yaklasanTurBilgisi.tur.ad}`
                          : "Planlanmış Kafile Bulunmuyor"}
                      </h3>
                    </div>
                    {yaklasanTurBilgisi && (
                      <span className="px-3.5 py-2 rounded-xl bg-[#DFB468] text-[#111113] text-xs font-extrabold shrink-0">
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
                              onClick={() => {
                                setAktifSekme("turlar");
                                setSeciliTurDetayId(tur.id);
                              }}
                              className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-[#DFB468] flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="px-2.5 py-1.5 rounded-lg bg-[#141416] text-[#DFB468] font-mono text-xs font-bold shrink-0">
                                  {tur.baslangicTarihi}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-bold text-stone-800 text-xs md:text-sm truncate">
                                    {tur.ad}
                                  </p>
                                  <p className="text-[11px] text-stone-500">
                                    {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-stone-700 shrink-0">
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
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {seciliDetayTuru ? (
                <TurDetay
                  tur={seciliDetayTuru}
                  turlar={turlar}
                  umreciler={umreciler}
                  onGeriDon={() => setSeciliTurDetayId(null)}
                  onUmreciEkle={handleUmreciEkle}
                  onTopluUmreciEkle={handleTopluUmreciEkle}
                  onUmreciGuncelle={handleUmreciGuncelle}
                  onTopluPnrAta={handleTopluPnrAta}
                  onOdemeEkle={handleOdemeEkle}
                  onUmreciSil={handleUmreciSil}
                  onPasaportToggle={handlePasaportToggle}
                  onVizeDegistir={handleVizeDegistir}
                />
              ) : (
                <TurHesaplayici
                  usdKur={usdKur}
                  sarKur={sarKur}
                  turlar={turlar}
                  silinenTurlar={silinenTurlar}
                  umreciler={umreciler}
                  onTurKaydet={handleTurKaydet}
                  onTurSil={handleTurSil}
                  onTurGeriYukle={handleTurGeriYukle}
                  onTurKaliciSil={handleTurKaliciSil}
                  onTurDetayAc={(id) => setSeciliTurDetayId(id)}
                />
              )}
            </div>
          </div>

          {/* SAYFA 3: UMRECİLER & EVRAK */}
          <div
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              <UmreciTakip
                turlar={turlar}
                umreciler={umreciler}
                varsayilanSadeceEksikler={umreciEksikFiltresi}
                onUmreciEkle={handleUmreciEkle}
                onTopluUmreciEkle={handleTopluUmreciEkle}
                onUmreciGuncelle={handleUmreciGuncelle}
                onOdemeEkle={handleOdemeEkle}
                onUmreciSil={handleUmreciSil}
                onPasaportToggle={handlePasaportToggle}
                onVizeDegistir={handleVizeDegistir}
              />
            </div>
          </div>

          {/* SAYFA 4: LİSTELER & EXCEL/PDF */}
          <div
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              <ListeYazdirmaAraci turlar={turlar} umreciler={umreciler} />
            </div>
          </div>

          {/* SAYFA 5: KASA & ÖDEMELER */}
          <div
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              <KasaYonetimi
                key={kasaYenileKey}
                turlar={turlar}
                umreciler={umreciler}
                varsayilanDoviz={varsayilanDoviz}
                onKasaGuncelle={handleKasaGuncelle}
              />
            </div>
          </div>

          {/* SAYFA 6: KATEGORİ BAZLI MODERN AYARLAR & KILAVUZ */}
          <div
            style={{ width: `${ekranGenisligi}px` }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 pb-32"
          >
            <div className="max-w-4xl mx-auto w-full space-y-4 pt-1">
              {ayarlarAltSekme === "menu" && (
                <div className="space-y-3">
                  <div className="bg-white rounded-2xl border border-stone-200 shadow-xs divide-y divide-stone-100 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setAyarlarAltSekme("gorunum")}
                      className="touch-manipulation w-full p-4 md:p-5 flex items-center justify-between gap-3 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 flex items-center justify-center shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Görünüm, Tema & Yazı Ölçeği
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Genel bakış düzeni, yan panel modu, koyu tema ve alt menü stili
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setAyarlarAltSekme("operasyon")}
                      className="touch-manipulation w-full p-4 md:p-5 flex items-center justify-between gap-3 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#9E7538] border border-amber-200 flex items-center justify-center shrink-0">
                          <Zap className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Operasyon, Döviz & Güvenlik Kilidi
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            4 haneli PIN kilidi, sabit döviz kuru ve açılış ekranı
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setAyarlarAltSekme("veri-bulut")}
                      className="touch-manipulation w-full p-4 md:p-5 flex items-center justify-between gap-3 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                          <Database className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Veri Yedekleme, Bulut & Sürüm
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Otomatik günlük yedekler, JSON yedek al/yükle ve güncelleme
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setAyarlarAltSekme("kilavuz")}
                      className="touch-manipulation w-full p-4 md:p-5 flex items-center justify-between gap-3 hover:bg-stone-50 text-left transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 border border-stone-200 flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-stone-800 text-sm md:text-base">
                            Kullanım Kılavuzu & İpuçları
                          </p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            Sekme sekme kullanım rehberi ve sıkça sorulan sorular
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
                    </button>
                  </div>

                  <div className="text-center text-[11px] text-stone-400 pt-1">
                    Nurusiyah Panel v{MEVCUT_SURUM} • Nurusiyah Turizm Yönetim Sistemi
                  </div>
                </div>
              )}

              {ayarlarAltSekme !== "menu" && (
                <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-2xl border border-stone-200 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setAyarlarAltSekme("menu")}
                    className="touch-manipulation inline-flex items-center gap-1.5 text-xs md:text-sm font-bold text-[#9E7538] hover:underline"
                  >
                    <ChevronLeft className="w-4 h-4" /> Ayarlar Menüsüne Dön
                  </button>
                  <span className="text-xs font-semibold text-stone-400">
                    {ayarlarAltSekme === "gorunum"
                      ? "Görünüm & Tema"
                      : ayarlarAltSekme === "operasyon"
                      ? "Operasyon & Güvenlik"
                      : ayarlarAltSekme === "veri-bulut"
                      ? "Veri & Bulut"
                      : "Kullanım Kılavuzu & SSS"}
                  </span>
                </div>
              )}

{ayarlarAltSekme === "gorunum" && (
                <div className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-xs space-y-5">
                  <div className="space-y-3 text-sm">
                    {/* UYGULAMA İKONU ARKA PLAN & İKON RENGİ ÖZELLEŞTİRİCİ */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-stone-800">
                            Uygulama İkonu Görünümü (Özel)
                          </p>
                          <p className="text-xs text-stone-500">
                            Arka plan kutusunu ve ikon rengini birbirinden bağımsız seçin
                          </p>
                        </div>
                        <UygulamaIkonu
                          arkaPlanId={ikonArkaPlan}
                          ikonRenkId={ikonRengi}
                          boyutSinifi="w-14 h-14 rounded-2xl"
                          svgBoyutSinifi="w-9 h-9"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-stone-200/70">
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-stone-500 block">
                            1. Arka Plan Zemini
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {IKON_ARKA_PLANLARI.map((bg) => (
                              <button
                                key={bg.id}
                                type="button"
                                onClick={() => {
                                  titresimVer(10);
                                  setIkonArkaPlan(bg.id);
                                  localStorage.setItem("nurusiyah_ikon_bg", bg.id);
                                }}
                                className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                                  ikonArkaPlan === bg.id
                                    ? "bg-[#141416] text-white border-[#141416] shadow-2xs"
                                    : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                <span
                                  style={{ backgroundColor: bg.bg }}
                                  className="w-3 h-3 rounded-full border border-stone-400/40 shrink-0"
                                />
                                {bg.ad}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-stone-500 block">
                            2. İkon Rengi
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {IKON_RENKLERI.map((renk) => (
                              <button
                                key={renk.id}
                                type="button"
                                onClick={() => {
                                  titresimVer(10);
                                  setIkonRengi(renk.id);
                                  localStorage.setItem("nurusiyah_ikon_renk", renk.id);
                                }}
                                className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                                  ikonRengi === renk.id
                                    ? "bg-[#141416] text-white border-[#141416] shadow-2xs"
                                    : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                <span
                                  style={{ backgroundColor: renk.hex }}
                                  className="w-3 h-3 rounded-full border border-stone-400/40 shrink-0"
                                />
                                {renk.ad}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div>
                        <p className="font-semibold text-stone-800">
                          Genel Bakış Sayfası Tasarım Konsepti
                        </p>
                        <p className="text-xs text-stone-500">
                          Ana sayfada hangi görünüm düzeninin kullanılacağını seçin
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(
                          [
                            { id: "vitrin", ad: "Hızlı Başlangıç & Vitrin", aciklama: "Kısayollar, KPI kartları ve kafile özeti" },
                            { id: "minimal", ad: "Yönetici Özeti (Minimal)", aciklama: "Göz yormayan geniş ve sade görünüm" },
                            { id: "aksiyon", ad: "Aksiyon / Görev Odaklı", aciklama: "Sadece eksik ve bekleyen işleri gösterir" },
                            { id: "finans", ad: "Finans & Patron Kokpiti", aciklama: "Ciro, tahsilat ve tur bazlı kâr tablosu" },
                            { id: "kompakt-kart", ad: "Büyük Kontrol Kutuları", aciklama: "6 ana işleme tek dokunuşlu büyük kartlar" },
                            { id: "takvim-odakli", ad: "Sefer & Uçuş Takvimi", aciklama: "Yaklaşan gidiş tarihlerine göre kronolojik akış" },
                          ] as const
                        ).map((konsept) => (
                          <button
                            key={konsept.id}
                            type="button"
                            onClick={() => genelBakisStiliDegistir(konsept.id)}
                            className={`touch-manipulation p-3 rounded-xl border text-left transition ${
                              genelBakisStili === konsept.id
                                ? "bg-[#141416] text-white border-[#141416] shadow-xs"
                                : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            <p
                              className={`text-xs font-bold ${
                                genelBakisStili === konsept.id ? "text-[#DFB468]" : "text-stone-800"
                              }`}
                            >
                              {konsept.ad}
                            </p>
                            <p
                              className={`text-[11px] mt-0.5 ${
                                genelBakisStili === konsept.id ? "text-stone-300" : "text-stone-500"
                              }`}
                            >
                              {konsept.aciklama}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center gap-3">
                        <PanelLeft className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Sol Yan Panel İşlevi & Görünürlüğü
                          </p>
                          <p className="text-xs text-stone-500">
                            Yan panel kapalıyken kurlar sağ üstte görünür
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: "kapali", ad: "Kapalı (Gizle)" },
                            { id: "menu", ad: "Klasik Menü" },
                            { id: "notlar", ad: "Operasyon Notları" },
                            { id: "doviz", ad: "Döviz Çevirici" },
                            { id: "rehber", ad: "Kafile & Otel Rehberi" },
                          ] as const
                        ).map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => yanPanelModuDegistir(mod.id)}
                            className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              yanPanelModu === mod.id
                                ? "bg-[#141416] text-[#DFB468] border-[#141416] shadow-xs"
                                : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            {mod.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center gap-3">
                        <Navigation className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Alt Navigasyon Paneli Tasarım Stili
                          </p>
                          <p className="text-xs text-stone-500">
                            Telefon alt çubuğuyla çakışmayan yükseltilmiş görünüm seçenekleri
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: "yuzen-kapsul", ad: "Yüzen Kapsül" },
                            { id: "minimal-ada", ad: "Dinamik Ada" },
                            { id: "cam-kapsul", ad: "Buzlu Cam (Glass)" },
                            { id: "altin-serit", ad: "Altın Çizgili Bar" },
                            { id: "klasik-serit", ad: "Tam Genişlik Şerit" },
                          ] as const
                        ).map((stil) => (
                          <button
                            key={stil.id}
                            type="button"
                            onClick={() => altBarStiliDegistir(stil.id)}
                            className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                              altBarStili === stil.id
                                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] border-[#C59B52] shadow-xs"
                                : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            {stil.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Palette className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Kurumsal Renk Paleti & Zemin Atmosferi
                          </p>
                          <p className="text-xs text-stone-500">
                            Cihazınıza özeldir; diğer kullanıcıları etkilemez
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            { id: "gold", ad: "Klasik Altın", hex: "#DFB468" },
                            { id: "emerald", ad: "Zümrüt Vaha", hex: "#2A9D7C" },
                            { id: "sapphire", ad: "Gece Mavisi", hex: "#4B7EA8" },
                            { id: "copper", ad: "Hicaz Bronzu", hex: "#C27849" },
                          ] as const
                        ).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => vurguRengiDegistir(p.id)}
                            className={`touch-manipulation flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              vurguRengi === p.id
                                ? "bg-[#141416] text-white border-[#141416] shadow-xs"
                                : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                            }`}
                          >
                            <span
                              style={{ backgroundColor: p.hex }}
                              className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                            />
                            {p.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Type className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Uygulama Yazı Boyutu Ölçeği
                          </p>
                          <p className="text-xs text-stone-500">
                            Tüm tablo, kart ve form metinlerini ölçeklendirir
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 bg-stone-200/70 p-1 rounded-xl">
                        {(
                          [
                            { id: "kucuk", ad: "Küçük" },
                            { id: "orta", ad: "Orta" },
                            { id: "buyuk", ad: "Büyük" },
                          ] as const
                        ).map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => yaziBoyutuDegistir(sec.id)}
                            className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              yaziBoyutu === sec.id
                                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                          >
                            {sec.ad}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        {koyuTema ? (
                          <Moon className="w-5 h-5 text-[#DFB468]" />
                        ) : (
                          <Sun className="w-5 h-5 text-[#B88B4A]" />
                        )}
                        <div>
                          <p className="font-semibold text-stone-800">
                            Koyu Tema (Obsidyen Modu)
                          </p>
                          <p className="text-xs text-stone-500">
                            Cihazınıza özel koyu görünüm modu
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={temaDegistir}
                        className={`touch-manipulation px-4 py-2 rounded-xl text-xs font-bold transition ${
                          koyuTema
                            ? "bg-[#DFB468] text-[#111113]"
                            : "bg-[#141416] text-[#DFB468]"
                        }`}
                      >
                        {koyuTema ? "Aktif" : "Aç"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                        <div>
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Geçiş Efektleri
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const yeni = !animasyonAktif;
                            setAnimasyonAktif(yeni);
                            localStorage.setItem("nurusiyah_animasyon", String(yeni));
                            if (yeni) titresimVer(12);
                          }}
                          className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            animasyonAktif
                              ? "bg-emerald-600 text-white"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {animasyonAktif ? "Açık" : "Kapalı"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                        <div>
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Dokunsal Titreşim
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const yeni = !titresimAktif;
                            setTitresimAktif(yeni);
                            localStorage.setItem("nurusiyah_titresim", String(yeni));
                            if (yeni && typeof navigator !== "undefined" && navigator.vibrate) {
                              navigator.vibrate([25, 40, 25]);
                            }
                          }}
                          className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            titresimAktif
                              ? "bg-emerald-600 text-white"
                              : "bg-stone-200 text-stone-700"
                          }`}
                        >
                          {titresimAktif ? "Açık" : "Kapalı"}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-2.5">
                        <Maximize2 className="w-4 h-4 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Tam Ekran Modu (F11)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={tamEkranDegistir}
                        className="touch-manipulation px-4 py-2 rounded-xl text-xs font-bold bg-[#141416] text-[#DFB468]"
                      >
                        Aç / Kapat
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "operasyon" && (
                <div className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-xs space-y-4">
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Kasa Varsayılan Döviz
                          </p>
                        </div>
                        <div className="w-32 shrink-0">
                          <OzelSecici
                            compact={true}
                            secenekler={[
                              { value: "USD", label: "USD ($)" },
                              { value: "SAR", label: "SAR" },
                              { value: "TL", label: "TRY (₺)" },
                            ]}
                            seciliDeger={varsayilanDoviz}
                            onDegistir={(val) => {
                              const dovizVal = val as "USD" | "SAR" | "TL";
                              setVarsayilanDoviz(dovizVal);
                              localStorage.setItem("nurusiyah_varsayilan_doviz", dovizVal);
                            }}
                          />
                        </div>
                      </div>

                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-stone-800 text-xs md:text-sm">
                            Otomatik TL Karşılığı
                          </p>
                        </div>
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

                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-stone-500" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Döviz Kuru Hesaplama Modu
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const yeni = !otomatikKurAktif;
                          setOtomatikKurAktif(yeni);
                          localStorage.setItem("nurusiyah_oto_kur", String(yeni));
                        }}
                        className={`touch-manipulation px-4 py-2 rounded-xl text-xs font-bold transition ${
                          otomatikKurAktif
                            ? "bg-emerald-600 text-white"
                            : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {otomatikKurAktif ? "Canlı Kur" : "Sabit Kur"}
                      </button>
                    </div>

                    {!otomatikKurAktif && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-stone-50 border border-[#DFB468] rounded-xl">
                        <div>
                          <label className="text-xs font-semibold text-stone-600 block mb-1.5">
                            Sabit USD Kuru (₺)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={usdKur}
                            onChange={(e) => setUsdKur(Number(e.target.value) || 0)}
                            className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-stone-600 block mb-1.5">
                            Sabit SAR Kuru (₺)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={sarKur}
                            onChange={(e) => setSarKur(Number(e.target.value) || 0)}
                            className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm font-bold"
                          />
                        </div>
                      </div>
                    )}

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Lock className="w-5 h-5 text-[#B88B4A]" />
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
                          className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm font-mono w-44"
                        />
                        <button
                          type="button"
                          onClick={pinKaydet}
                          className="touch-manipulation h-10 px-4 rounded-xl bg-[#141416] text-[#DFB468] text-xs font-bold"
                        >
                          {kayitliPin ? "Güncelle" : "Kilidi Aç"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "veri-bulut" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                      <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                        <Database className="w-5 h-5 text-[#B88B4A]" />
                        <h3 className="font-bold text-stone-800">
                          Dosya Yedekleme & Geri Yükleme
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
                          className="touch-manipulation w-full flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-4 py-3 rounded-xl text-xs md:text-sm font-semibold transition"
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

                    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                      <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                        <ShieldCheck className="w-5 h-5 text-[#B88B4A]" />
                        <h3 className="font-bold text-stone-800">
                          Sistem, Bulut & Sürüm Kontrolü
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
                          <span className="font-bold text-[#9E7538]">v{MEVCUT_SURUM}</span>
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
                          className="touch-manipulation flex-1 flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-4 py-2.5 rounded-xl text-xs font-semibold transition"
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
                  </div>

                  {/* WHATSAPP TARZI OTOMATİK GÜNLÜK YEDEK GEÇMİŞİ */}
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div className="flex items-center gap-2.5">
                        <History className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <h3 className="font-bold text-stone-800 text-sm">
                            Otomatik Günlük Yedek Noktaları (Son 7 Kayıt)
                          </h3>
                          <p className="text-xs text-stone-500">
                            Sistem her gün otomatik koruma kopyası alır; yanlış silmelerde tek
                            tıkla geri dönebilirsiniz.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => otomatikYedekOlustur(true)}
                        className="touch-manipulation bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-3 py-1.5 rounded-xl text-xs font-bold transition"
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
                        {otomatikYedekler.map((yedek) => (
                          <div
                            key={yedek.id}
                            className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <p className="font-bold text-stone-800">
                                {yedek.tarihEtiketi}
                              </p>
                              <p className="text-[11px] text-stone-500">
                                {yedek.turSayisi} Tur • {yedek.umreciSayisi} Kayıtlı Umreci
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => yedektenVeriyiUygula(yedek.veri)}
                              className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3 py-1.5 rounded-lg text-xs font-bold transition"
                            >
                              Bu Tarihe Geri Dön
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "kilavuz" && (
                <div className="space-y-5">
                  <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="border-b border-stone-100 pb-3">
                      <h3 className="font-bold text-stone-800 text-base">
                        Sekme Sekme Detaylı Nurusiyah Panel Kullanım Kılavuzu
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Uygulamadaki tüm ekranların ne işe yaradığı ve adım adım nasıl
                        kullanıldığı aşağıda açıklanmıştır.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm">
                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          1. Sekme • Genel Bakış (Özet)
                        </p>
                        <p className="font-bold text-stone-800">
                          Operasyon Kontrol Merkezi & Hızlı Başlangıç
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Aktif kafilelerin doluluk oranlarını, yaklaşan uçuşa kaç gün
                          kaldığını, toplam tahsilat ilerlemesini ve pasaportu/vizesi
                          eksik yolcuları tek bakışta gösterir. Eksik evrak satırındaki{" "}
                          <strong>WhatsApp</strong> ikonuna dokunarak yolcuya tek tıkla
                          hazır hatırlatma mesajı gönderebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          2. Sekme • Turlar & Hesaplayıcı
                        </p>
                        <p className="font-bold text-stone-800">
                          Paket Maliyeti, Akıllı Odalama, PNR & Hoca Primi
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          <strong>+ Yeni Tur &amp; Maliyet Hesapla</strong> ekranından uçak
                          bileti ($), Mekke/Medine gecelik otel fiyatlarını (SAR) ve
                          isteğe bağlı çocuk/bebek fiyatlarını girerek net kârınızı canlı
                          kurla hesaplarsınız. Aktif bir turun kartına tıkladığınızda;
                          sürükle-bırak <strong>Oda Yerleşimi</strong> yapabilir, kilitli
                          odaları sabitleyebilir, toplu <strong>Uçuş PNR</strong> kodu
                          atayabilir ve <strong>Hoca &amp; Prim</strong> sekmesinden
                          hocaların hakedişini kasaya işleyebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          3. Sekme • Umreciler & Evrak
                        </p>
                        <p className="font-bold text-stone-800">
                          Pasaport Tarama (OCR), Kafile Hocası & Tahsilat
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          <strong>+ Yeni Kayıt Al</strong> altında ister toplu pasaport
                          fotoğrafı taratabilir ister manuel form doldurabilirsiniz.{" "}
                          <strong>Ek Seçenekler</strong> kısmından kişiyi{" "}
                          <em>Kafile Hocası</em> olarak işaretleyebilir veya kayıtlı
                          hocalardan birini <em>Referans Hoca</em> olarak seçebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          4. Sekme • Listeler & Excel/PDF (Çıktı)
                        </p>
                        <p className="font-bold text-stone-800">
                          Otomatik Hizalı Excel (.xlsx) & Antetli A4 PDF
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          İster tek bir kafileyi ister tüm turları seçerek{" "}
                          <strong>Hoca Yoklama</strong>, <strong>Otobüs Listesi</strong>{" "}
                          veya <strong>Uçak / Pasaport</strong> şablonlarıyla saniyeler
                          içinde belge üretebilirsiniz. <strong>Excel (.xlsx)</strong>{" "}
                          butonu sütun genişliklerini isim uzunluğuna göre otomatik
                          ayarlar. <strong>Oda Dağılımı</strong> modu ise otel
                          resepsiyonu için oda oda yerleşim PDF&apos;i verir.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          5. Sekme • Kasa & Ödemeler
                        </p>
                        <p className="font-bold text-stone-800">
                          Gelir/Gider Takibi & Tur Net Kâr Raporu
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Umreci listesinden alınan tahsilatlar buraya otomatik gelir.
                          Toplu uçak bileti, otel ödemesi, çanta/hediye veya{" "}
                          <em>Genel İşletme (Tur Bağımsız)</em> giderlerini girdiğinizde,{" "}
                          <strong>Tur Finans &amp; Kâr Raporu</strong> sekmesinde her
                          kafilenin gerçek net kârını görebilirsiniz.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                        <p className="font-bold text-[#9E7538] text-xs uppercase tracking-wider">
                          6. Sekme • Ayarlar & Otomatik Yedek
                        </p>
                        <p className="font-bold text-stone-800">
                          Cihaza Özel Tema, PIN Kilidi & Günlük Yedek Noktaları
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Tüm tema, renk ve panel ayarları cihazınıza özeldir.{" "}
                          <strong>Veri &amp; Bulut</strong> bölümünde sistem her gün
                          otomatik yedek noktası alır; dilediğiniz zaman geçmiş bir güne
                          geri dönebilir veya JSON dosyası indirebilirsiniz.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="border-b border-stone-100 pb-3">
                      <h3 className="font-bold text-stone-800 text-base">
                        Sıkça Sorulan Sorular (SSS)
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Günlük kullanımda en çok merak edilen işlemlerin kısa cevapları
                      </p>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                        <p className="font-bold text-stone-900">
                          S: Kafile Hocası nasıl tanımlanır ve diğer yolculara referans olarak nasıl bağlanır?
                        </p>
                        <p className="text-stone-600 leading-relaxed">
                          <strong>C:</strong> Yeni yolcu eklerken (veya mevcut bir yolcuyu
                          düzenlerken) <em>+ Ek Seçenekler</em> bölümünü açıp{" "}
                          <strong>Kafile Hocası (Kafile Başı)</strong> kutusunu işaretleyin.
                          Artık diğer yolcuları eklerken <em>Referans Hoca Seçimi</em>{" "}
                          açılır listesinde bu hocayı doğrudan seçebilirsiniz.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                        <p className="font-bold text-stone-900">
                          S: Bir umreciye özel taksit planı nasıl oluşturulur?
                        </p>
                        <p className="text-stone-600 leading-relaxed">
                          <strong>C:</strong> Umreci kartındaki <strong>Ödeme</strong>{" "}
                          butonuna tıklayıp <strong>Taksit</strong> sekmesine geçin.
                          Taksit sayısını seçip planı oluşturabilir, her taksit ödendiğinde{" "}
                          <em>Öde</em> butonuna basarak otomatik kasaya işleyebilirsiniz.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                        <p className="font-bold text-stone-900">
                          S: Tema veya renk değiştirdiğimde diğer cihazlardaki kullanıcılarda değişir mi?
                        </p>
                        <p className="text-stone-600 leading-relaxed">
                          <strong>C:</strong> Hayır. Görünüm, koyu tema, alt menü stili ve
                          yazı boyutu ayarları sadece sizin cihazınıza kaydedilir.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                        <p className="font-bold text-stone-900">
                          S: Yanlışlıkla bir kayıt silinirse verileri nasıl kurtarabilirim?
                        </p>
                        <p className="text-stone-600 leading-relaxed">
                          <strong>C:</strong> <strong>Ayarlar → Veri &amp; Bulut</strong>{" "}
                          ekranındaki <em>Otomatik Günlük Yedek Noktaları</em> listesinden
                          son 7 günün kayıtlarına tek tıkla geri dönebilirsiniz.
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

      {/* YÜKSELTİLMİŞ ALT NAVİGASYON PANELİ */}
      {altBarStili === "yuzen-kapsul" && (
        <div
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
          className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
        >
          <nav
            className={`pointer-events-auto w-full max-w-xl rounded-2xl p-1.5 border shadow-xl ${
              koyuTema
                ? "bg-[#18181C] border-zinc-700/90"
                : "bg-white border-stone-200/90"
            }`}
          >
            <div className="grid grid-cols-6 gap-1">
              {menuElemanlari.map((item) => {
                const Ikon = item.ikon;
                const secili = aktifSekme === item.id;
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
                          ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                          : "bg-[#141416] text-[#DFB468] shadow-xs"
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
      )}

      {altBarStili === "minimal-ada" && (
        <div
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 26px)" }}
          className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
        >
          <nav
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full p-2 border shadow-2xl ${
              koyuTema
                ? "bg-[#141418] border-zinc-700/90"
                : "bg-white border-stone-200"
            }`}
          >
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation flex items-center justify-center gap-1.5 h-10 rounded-full ${
                    animasyonAktif ? "transition-all duration-200" : ""
                  } ${
                    secili
                      ? "px-4 bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] font-bold shadow-xs"
                      : koyuTema
                      ? "w-10 text-stone-400 hover:text-stone-100"
                      : "w-10 text-stone-500 hover:text-stone-900"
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
      )}

      {altBarStili === "cam-kapsul" && (
        <div
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
          className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
        >
          <nav
            className={`pointer-events-auto w-full max-w-xl rounded-3xl p-1.5 border shadow-xl backdrop-blur-md ${
              koyuTema
                ? "bg-[#18181C]/75 border-white/15"
                : "bg-white/75 border-stone-300/70"
            }`}
          >
            <div className="grid grid-cols-6 gap-1">
              {menuElemanlari.map((item) => {
                const Ikon = item.ikon;
                const secili = aktifSekme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sekmeyeGec(item.id)}
                    className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-2xl ${
                      animasyonAktif ? "transition-all duration-200" : ""
                    } ${
                      secili
                        ? "bg-[#DFB468] text-[#111113] font-bold shadow-xs"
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
      )}

      {altBarStili === "altin-serit" && (
        <div
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}
          className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
        >
          <nav
            className={`pointer-events-auto w-full max-w-xl rounded-2xl px-2 py-1.5 border shadow-xl ${
              koyuTema
                ? "bg-[#141416] border-zinc-800"
                : "bg-white border-stone-200"
            }`}
          >
            <div className="grid grid-cols-6 gap-1">
              {menuElemanlari.map((item) => {
                const Ikon = item.ikon;
                const secili = aktifSekme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sekmeyeGec(item.id)}
                    className={`touch-manipulation relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                      secili
                        ? "text-[#9E7538] font-bold"
                        : koyuTema
                        ? "text-stone-400"
                        : "text-stone-500"
                    }`}
                  >
                    {secili && (
                      <span className="w-6 h-0.5 rounded-full bg-[#DFB468] mb-1" />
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
      )}

      {altBarStili === "klasik-serit" && (
        <nav
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 18px)",
          }}
          className={`fixed bottom-0 inset-x-0 z-40 border-t px-2 pt-2 shadow-lg ${
            koyuTema
              ? "bg-[#141416] border-zinc-800"
              : "bg-white border-stone-200"
          }`}
        >
          <div className="max-w-3xl mx-auto grid grid-cols-6 gap-1">
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                    secili
                      ? koyuTema
                        ? "bg-[#DFB468]/15 text-[#DFB468]"
                        : "bg-[#FBF6EC] text-[#9E7538]"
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
      )}
    </div>
  );
}