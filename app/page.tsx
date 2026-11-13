"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  Plane,
  Users,
  Wallet,
  Calculator,
  AlertCircle,
  Plus,
  TrendingUp,
  RefreshCw,
  Menu,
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
  CalendarClock,
  FileSpreadsheet,
  MessageCircle,
  Sparkles,
  FileWarning,
  Navigation,
  Maximize2,
} from "lucide-react";
import TurHesaplayici, { TurPaketi, Umreci } from "./components/TurHesaplayici";
import TurDetay from "./components/TurDetay";
import UmreciTakip from "./components/UmreciTakip";
import KasaYonetimi from "./components/KasaYonetimi";
import ListeYazdirmaAraci from "./components/ListeYazdirmaAraci";

const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

const MEVCUT_SURUM = "1.1.0";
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

type AltBarStili = "yuzen-kapsul" | "minimal-ada" | "klasik-serit";

export default function UmreYonetimApp() {
  const [aktifSekme, setAktifSekme] = useState("genel-bakis");
  const [genelBakisAltSekme, setGenelBakisAltSekme] = useState<
    "ozet" | "acil-liste" | "finans"
  >("ozet");
  const [ayarlarAltSekme, setAyarlarAltSekme] = useState<
    "gorunum" | "veri-bulut" | "kilavuz"
  >("gorunum");

  const [seciliTurDetayId, setSeciliTurDetayId] = useState<number | null>(null);
  const [umreciEksikFiltresi, setUmreciEksikFiltresi] = useState<boolean>(false);
  const [menuAcik, setMenuAcik] = useState<boolean>(false);
  const [yuklendi, setYuklendi] = useState<boolean>(false);

  const [altBarModu, setAltBarModu] = useState<boolean>(true);
  const [altBarStili, setAltBarStili] = useState<AltBarStili>("yuzen-kapsul");
  const [koyuTema, setKoyuTema] = useState<boolean>(false);
  const [yaziBoyutuBuyuk, setYaziBoyutuBuyuk] = useState<boolean>(false);
  const [otomatikKurAktif, setOtomatikKurAktif] = useState<boolean>(true);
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

  const bulutIlkOkumaTamamRef = useRef<boolean>(false);
  const uzaktanGuncelleniyorRef = useRef<boolean>(false);
  const sonKayitZamaniRef = useRef<number>(0);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      setElectronMu(ua.includes("electron"));

      const kayitliBoyut = localStorage.getItem("nurusiyah_yazi_buyuk");
      if (kayitliBoyut === "true") setYaziBoyutuBuyuk(true);

      const kayitliTema = localStorage.getItem("nurusiyah_koyu_tema");
      if (kayitliTema === "true") setKoyuTema(true);

      const kayitliNav = localStorage.getItem("nurusiyah_alt_bar");
      if (kayitliNav === "false") setAltBarModu(false);

      const kayitliStil = localStorage.getItem("nurusiyah_alt_bar_stili") as AltBarStili;
      if (
        kayitliStil === "yuzen-kapsul" ||
        kayitliStil === "minimal-ada" ||
        kayitliStil === "klasik-serit"
      ) {
        setAltBarStili(kayitliStil);
      }

      const kayitliOtoKur = localStorage.getItem("nurusiyah_oto_kur");
      if (kayitliOtoKur === "false") setOtomatikKurAktif(false);
    }
  }, []);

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
    if (!bulutIlkOkumaTamamRef.current) return;

    sonKayitZamaniRef.current = Date.now();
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
    if (!ilkAcilis && Date.now() - sonKayitZamaniRef.current < 4000) return;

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

  useEffect(() => {
    if (!yuklendi) return;
    let sonKasa = localStorage.getItem("nurusiyah_kasa_v2") || "[]";
    const kasaKontrol = setInterval(() => {
      const guncelKasa = localStorage.getItem("nurusiyah_kasa_v2") || "[]";
      if (
        guncelKasa !== sonKasa &&
        !uzaktanGuncelleniyorRef.current &&
        bulutIlkOkumaTamamRef.current
      ) {
        sonKasa = guncelKasa;
        bulutaYaz(turlar, silinenTurlar, umreciler, JSON.parse(guncelKasa));
      }
    }, 2000);
    return () => clearInterval(kasaKontrol);
  }, [yuklendi, turlar, silinenTurlar, umreciler]);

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
    setAktifSekme(yeniSekmeId);
    setSeciliTurDetayId(null);
    setUmreciEksikFiltresi(false);
    buluttanCek(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const hedef = e.target as HTMLElement;
    if (
      hedef.closest(".overflow-x-auto") ||
      hedef.closest("input") ||
      hedef.closest("select") ||
      hedef.closest("textarea")
    ) {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartYRef.current);

    if (Math.abs(deltaX) > 65 && Math.abs(deltaX) > deltaY * 1.4) {
      if (menuAcik && deltaX < 0) {
        setMenuAcik(false);
      } else if (!menuAcik && deltaX > 0 && touchStartXRef.current < 45) {
        setMenuAcik(true);
      } else if (!menuAcik && altBarModu && !seciliTurDetayId) {
        const suAnkiIndex = SEKME_SIRASI.indexOf(
          aktifSekme as (typeof SEKME_SIRASI)[number]
        );
        if (suAnkiIndex !== -1) {
          if (deltaX < 0 && suAnkiIndex < SEKME_SIRASI.length - 1) {
            sekmeyeGec(SEKME_SIRASI[suAnkiIndex + 1]);
          } else if (deltaX > 0 && suAnkiIndex > 0) {
            sekmeyeGec(SEKME_SIRASI[suAnkiIndex - 1]);
          }
        }
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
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
    setUmreciler([yeni, ...umreciler]);
  };

  const handleTopluUmreciEkle = (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => {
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

    const guncelUmreciler = umreciler.map((u) =>
      u.id === umreciId ? { ...u, odenenTutar: yeniOdenen } : u
    );

    const turBilgisi = turlar.find((t) => t.id === yolcu.turId);
    const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const yeniKasaHareketi = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip: gercekFark > 0 ? "Gelir" : "Gider",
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

  const handleUmreciSil = (id: number) => {
    setUmreciler(umreciler.filter((u) => u.id !== id));
  };

  const handlePasaportToggle = (id: number) => {
    setUmreciler(
      umreciler.map((u) => (u.id === id ? { ...u, pasaportTeslim: !u.pasaportTeslim } : u))
    );
  };

  const handleVizeDegistir = (id: number) => {
    const sira: Umreci["vizeDurumu"][] = ["Başvurulmadı", "Bekliyor", "Onaylandı"];
    setUmreciler(
      umreciler.map((u) => {
        if (u.id !== id) return u;
        const sonraki = (sira.indexOf(u.vizeDurumu) + 1) % sira.length;
        return { ...u, vizeDurumu: sira[sonraki] };
      })
    );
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
    a.download = `NS_Panel_Yedek_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setYedekMesaji("JSON yedek dosyası başarıyla indirildi.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const handleExcelCsvIndir = () => {
    const baslik =
      "Sira;Ad Soyad;TC Kimlik No;Pasaport No;Telefon;Tur Adi;Oda Tipi;Vize Durumu;Toplam Tutar ($);Odenen ($);Kalan ($)\n";
    const satirlar = umreciler
      .map((u, idx) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";
        const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
        return `${idx + 1};${u.adSoyad};${u.tcNo || "-"};${u.pasaportNo || "-"};${
          u.telefon || "-"
        };${turAdi};${u.odaTipi};${u.vizeDurumu};${u.toplamTutar};${
          u.odenenTutar
        };${kalan}`;
      })
      .join("\n");

    const blob = new Blob(["\uFEFF" + baslik + satirlar], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NS_Panel_Umreciler_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setYedekMesaji("Excel (.csv) tablosu başarıyla indirildi.");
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
          setTurlar(icerik.turlar);
          setSilinenTurlar(icerik.silinenTurlar || []);
          setUmreciler(icerik.umreciler);
          if (Array.isArray(icerik.kasa)) {
            localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(icerik.kasa));
            setKasaYenileKey((p) => p + 1);
          }
          bulutIlkOkumaTamamRef.current = true;
          await bulutaYaz(
            icerik.turlar,
            icerik.silinenTurlar || [],
            icerik.umreciler,
            icerik.kasa || []
          );
          setYedekMesaji("Yedek başarıyla geri yüklendi ve buluta işlendi!");
          setTimeout(() => setYedekMesaji(""), 4000);
        }
      } catch {
        setYedekMesaji("Hata: Geçersiz yedek dosyası formatı.");
        setTimeout(() => setYedekMesaji(""), 4000);
      }
    };
    okuyucu.readAsText(dosya);
  };

  const temaDegistir = () => {
    const yeni = !koyuTema;
    setKoyuTema(yeni);
    localStorage.setItem("nurusiyah_koyu_tema", String(yeni));
  };

  const navigasyonModuDegistir = (yeniAltBar: boolean) => {
    setAltBarModu(yeniAltBar);
    localStorage.setItem("nurusiyah_alt_bar", String(yeniAltBar));
  };

  const altBarStiliDegistir = (yeniStil: AltBarStili) => {
    setAltBarStili(yeniStil);
    localStorage.setItem("nurusiyah_alt_bar_stili", yeniStil);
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
    { id: "yazdir", ad: "Listeler & PDF Yazdır", kisaAd: "PDF", ikon: Printer },
    { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
    { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
  ];

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`min-h-screen relative overflow-x-hidden touch-pan-y transition-colors duration-200 ${
        koyuTema ? "ns-dark bg-[#0E0E10] text-stone-100" : "bg-[#F7F6F2] text-stone-900"
      } ${yaziBoyutuBuyuk ? "text-[106%]" : ""}`}
    >
      {/* KOYU TEMA STİL MOTORU */}
      {koyuTema && (
        <style>{`
          .ns-dark .bg-white { background-color: #161619 !important; color: #F3F2EE !important; }
          .ns-dark .bg-stone-50, .ns-dark .bg-stone-100, .ns-dark .bg-stone-100\\/70 { background-color: #1F1F24 !important; color: #D6D3CD !important; }
          .ns-dark .border-stone-200, .ns-dark .border-stone-200\\/80, .ns-dark .border-stone-200\\/70, .ns-dark .border-stone-300, .ns-dark .border-stone-100 { border-color: #2A2A32 !important; }
          .ns-dark .divide-stone-100 > :not([hidden]) ~ :not([hidden]), .ns-dark .divide-stone-200 > :not([hidden]) ~ :not([hidden]) { border-color: #26262E !important; }
          .ns-dark .text-stone-900, .ns-dark .text-stone-800 { color: #F5F4F0 !important; }
          .ns-dark .text-stone-700, .ns-dark .text-stone-600 { color: #C7C4BE !important; }
          .ns-dark .text-stone-500, .ns-dark .text-stone-400 { color: #8E8B84 !important; }
          .ns-dark input:not([type="checkbox"]), .ns-dark select, .ns-dark textarea {
            background-color: #121215 !important;
            color: #F5F4F0 !important;
            border-color: #32323A !important;
          }
          .ns-dark tr.hover\\:bg-stone-50:hover, .ns-dark .hover\\:bg-stone-50:hover, .ns-dark .hover\\:bg-stone-100:hover {
            background-color: #232329 !important;
          }
          .ns-dark .odd\\:bg-white:nth-child(odd) { background-color: #161619 !important; }
          .ns-dark .even\\:bg-stone-50\\/60:nth-child(even) { background-color: #1C1C21 !important; }
        `}</style>
      )}

      {/* 60 FPS GPU HIZLANDIRMALI FLOATING YAN MENÜ */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#141416] text-stone-100 flex flex-col justify-between gap-4 overflow-y-auto border-r border-zinc-800 p-5 will-change-transform transition-transform duration-200 ease-out ${
          menuAcik
            ? "translate-x-0 shadow-2xl pointer-events-auto"
            : "-translate-x-full pointer-events-none"
        }`}
      >
        <div>
          <div className="mb-6 border-b border-zinc-800 pb-4 flex items-center justify-between gap-2">
            <div
              onClick={() => {
                sekmeyeGec("genel-bakis");
                setMenuAcik(false);
              }}
              className="cursor-pointer flex-1 flex items-center justify-center overflow-hidden"
            >
              <img
                src="/logo.png"
                alt="NS Panel"
                className="w-full max-h-24 object-contain scale-125"
              />
            </div>

            <button
              type="button"
              onClick={() => setMenuAcik(false)}
              title="Menüyü Kapat"
              className="touch-manipulation p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-zinc-800/60 transition shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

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
                  className={`touch-manipulation w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    secili
                      ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] font-semibold shadow-xs"
                      : "text-stone-300 hover:bg-[#1E1E22] hover:text-[#E5BE76]"
                  }`}
                >
                  <Ikon className="w-5 h-5 shrink-0" />
                  {item.ad}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="bg-[#1C1C20] p-4 rounded-xl text-xs space-y-2 border border-zinc-800">
          <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-zinc-800 text-[11px]">
            <span className="text-stone-400">Bulut Veri:</span>
            <button
              type="button"
              onClick={() => buluttanCek(false)}
              title="Şimdi Eşitle"
              className="font-semibold text-emerald-400 hover:underline"
            >
              {bulutDurumu}
            </button>
          </div>

          <div className="flex items-center justify-between text-[#DFB468] font-semibold">
            <span className="flex items-center gap-1 whitespace-nowrap">
              <TrendingUp className="w-3.5 h-3.5 shrink-0" /> Canlı Kurlar
            </span>
            <button
              type="button"
              onClick={kurlariCek}
              title="Kurları Şimdi Güncelle"
              className="hover:text-white transition"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${kurGuncelleniyor ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          <div className="flex justify-between pt-1 text-stone-300">
            <span>1 USD:</span>
            <span className="font-bold text-sm text-white">{usdKur.toFixed(2)} ₺</span>
          </div>
          <div className="flex justify-between text-stone-300">
            <span>1 SAR:</span>
            <span className="font-bold text-sm text-white">{sarKur.toFixed(2)} ₺</span>
          </div>
          <div className="text-[10px] text-stone-500 pt-1 border-t border-zinc-800 flex justify-between">
            <span>NS Panel v{MEVCUT_SURUM}</span>
            <span>Kur: {sonKurSaati}</span>
          </div>
        </div>
      </aside>

      {menuAcik && (
        <div
          onClick={() => setMenuAcik(false)}
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] transition-opacity"
        />
      )}

      {/* ANA İÇERİK ALANI */}
      <div className={`min-h-screen w-full ${altBarModu ? "pb-28" : "pb-8"}`}>
        <main className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {guncellemeBilgisi && !electronMu && (
            <div className="mb-5 bg-gradient-to-r from-[#141416] to-zinc-800 text-white p-4 rounded-2xl border border-[#DFB468] shadow-md flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#DFB468]">
                  Yeni NS Panel Güncellemesi Mevcut (v{guncellemeBilgisi.version})
                </p>
                {guncellemeBilgisi.notes && (
                  <p className="text-xs text-stone-300 mt-0.5">{guncellemeBilgisi.notes}</p>
                )}
              </div>
              <a
                href={guncellemeBilgisi.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-[#DFB468] hover:bg-[#C59B52] text-[#111113] px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition shadow-xs"
              >
                <Download className="w-4 h-4" />
                APK İndir ve Güncelle
              </a>
            </div>
          )}

          <header className="flex items-center justify-between gap-3 mb-6 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              {!menuAcik && (
                <button
                  type="button"
                  onClick={() => setMenuAcik(true)}
                  title="Menüyü Aç"
                  className="touch-manipulation p-2 rounded-xl text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition shrink-0"
                >
                  <Menu className="w-6 h-6" />
                </button>
              )}

              <div className="truncate">
                <h2 className="text-base md:text-xl font-bold text-stone-800 truncate">
                  {seciliDetayTuru
                    ? seciliDetayTuru.ad
                    : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
                </h2>
                <p className="text-xs text-stone-500 truncate">
                  NS Panel • Kafile ve Operasyon Yönetimi
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Kompakt Canlı Kur Rozeti */}
              <button
                type="button"
                onClick={kurlariCek}
                title={`Kurları Güncelle (Son: ${sonKurSaati})`}
                className="touch-manipulation flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200 hover:bg-stone-100 text-[11px] md:text-xs font-semibold text-stone-700 transition"
              >
                <span className="text-[#9E7538] font-bold">
                  $: {usdKur.toFixed(2)}₺
                </span>
                <span className="text-stone-300 hidden sm:inline">|</span>
                <span className="text-[#9E7538] font-bold hidden sm:inline">
                  SAR: {sarKur.toFixed(2)}₺
                </span>
                <RefreshCw
                  className={`w-3 h-3 text-stone-400 ${
                    kurGuncelleniyor ? "animate-spin" : ""
                  }`}
                />
              </button>

              {/* Hızlı Koyu / Açık Tema Değiştirici */}
              <button
                type="button"
                onClick={temaDegistir}
                title={koyuTema ? "Açık Temaya Geç" : "Koyu Temaya Geç"}
                className="touch-manipulation p-2 rounded-xl bg-stone-50 border border-stone-200 hover:bg-stone-100 text-stone-700 transition"
              >
                {koyuTema ? (
                  <Sun className="w-4 h-4 text-[#DFB468]" />
                ) : (
                  <Moon className="w-4 h-4 text-stone-600" />
                )}
              </button>

              {/* Klasik Üst Kısayollar */}
              {!altBarModu && (
                <>
                  <button
                    type="button"
                    onClick={() => sekmeyeGec("yazdir")}
                    className="hidden md:flex items-center gap-2 bg-stone-50 border border-stone-200 hover:bg-stone-100 text-stone-800 px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium transition"
                  >
                    <Printer className="w-4 h-4 text-[#B88B4A]" />
                    PDF Liste Çıkar
                  </button>
                  <button
                    type="button"
                    onClick={() => sekmeyeGec("turlar")}
                    className="hidden md:flex items-center gap-2 bg-stone-50 border border-stone-200 hover:bg-stone-100 text-stone-800 px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium transition"
                  >
                    <Calculator className="w-4 h-4 text-[#B88B4A]" />
                    Turlar & Hesapla
                  </button>
                  <button
                    type="button"
                    onClick={() => sekmeyeGec("umreciler")}
                    className="flex items-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3.5 py-2 rounded-xl text-xs md:text-sm font-semibold shadow-xs transition"
                  >
                    <Plus className="w-4 h-4" />
                    Umreci Ekle
                  </button>
                </>
              )}
            </div>
          </header>

          {/* GENEL BAKIŞ */}
          {aktifSekme === "genel-bakis" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
                <div
                  onClick={() => sekmeyeGec("turlar")}
                  className="bg-white p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-medium text-stone-500">Aktif Kafile</p>
                    <ArrowUpRight className="w-4 h-4 text-stone-300 group-hover:text-[#B88B4A] transition" />
                  </div>
                  <p className="text-2xl font-bold mt-1 text-stone-800">
                    {turlar.length} Tur
                  </p>
                  <p className="text-xs text-[#9E7538] font-medium mt-2">
                    {yaklasanTurBilgisi
                      ? yaklasanTurBilgisi.kalanGun >= 0
                        ? `En yakın uçuşa ${yaklasanTurBilgisi.kalanGun} gün`
                        : "Turları yönet →"
                      : "Turları yönet →"}
                  </p>
                </div>

                <div
                  onClick={() => sekmeyeGec("umreciler")}
                  className="bg-white p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs cursor-pointer group transition"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-medium text-stone-500">
                      Kayıtlı Toplam Umreci
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-stone-300 group-hover:text-[#B88B4A] transition" />
                  </div>
                  <p className="text-2xl font-bold mt-1 text-stone-800">
                    {umreciler.length} Kişi
                  </p>
                  <p className="text-xs text-stone-500 mt-2">
                    Kontenjan: {toplamKontenjan} • Listeyi aç →
                  </p>
                </div>

                <div
                  onClick={() => setGenelBakisAltSekme("acil-liste")}
                  className="bg-white p-5 rounded-2xl border border-[#E6C78A] bg-[#FBF6EC]/60 hover:bg-[#FBF6EC] shadow-xs cursor-pointer group transition"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-medium text-[#8C662E] flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Eksik Evrak Radarı
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-[#B88B4A]" />
                  </div>
                  <p className="text-2xl font-bold mt-1 text-[#5E431B]">
                    {eksikEvrakSayisi} Kişi
                  </p>
                  <p className="text-xs text-[#9E7538] mt-2">
                    Acil işlem listesini göster →
                  </p>
                </div>

                <div
                  onClick={() => setGenelBakisAltSekme("finans")}
                  className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 hover:border-[#DFB468] shadow-xs cursor-pointer group transition"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-medium text-stone-400">
                      Kalan Toplam Alacak
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-stone-500 group-hover:text-[#DFB468] transition" />
                  </div>
                  <p className="text-2xl font-bold mt-1 text-[#DFB468]">
                    {kalanToplamAlacak.toLocaleString("tr-TR")} $
                  </p>
                  <p className="text-xs text-stone-400 mt-2">
                    Tahsilat Oranı: %{tahsilatOrani} →
                  </p>
                </div>
              </div>

              <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGenelBakisAltSekme("ozet")}
                    className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                      genelBakisAltSekme === "ozet"
                        ? "bg-[#141416] text-[#DFB468] shadow-xs"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    <Plane className="w-4 h-4" />
                    Kafile Doluluk & Uçuş Takvimi
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenelBakisAltSekme("acil-liste")}
                    className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                      genelBakisAltSekme === "acil-liste"
                        ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    <FileWarning className="w-4 h-4" />
                    Acil Evrak & Vize Takibi ({eksikEvrakSayisi})
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenelBakisAltSekme("finans")}
                    className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                      genelBakisAltSekme === "finans"
                        ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                        : "text-stone-600 hover:bg-stone-100"
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    Finansal Tahsilat Özeti
                  </button>
                </div>
              </div>

              {genelBakisAltSekme === "ozet" && (
                <div className="space-y-4">
                  {yaklasanTurBilgisi && (
                    <div className="bg-[#141416] text-stone-100 p-5 rounded-2xl border border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="p-3 rounded-xl bg-[#DFB468]/15 text-[#DFB468] border border-[#DFB468]/30">
                          <CalendarClock className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-[#DFB468] font-bold">
                            Sıradaki Kafile Uçuşu
                          </span>
                          <h4 className="text-base md:text-lg font-bold text-white">
                            {yaklasanTurBilgisi.tur.ad}
                          </h4>
                          <p className="text-xs text-stone-400">
                            Gidiş Tarihi: {yaklasanTurBilgisi.tur.baslangicTarihi} •{" "}
                            {yaklasanTurBilgisi.tur.mekkeGece}G Mekke +{" "}
                            {yaklasanTurBilgisi.tur.medineGece}G Medine
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="block text-xl font-bold text-[#DFB468]">
                            {yaklasanTurBilgisi.kalanGun >= 0
                              ? `${yaklasanTurBilgisi.kalanGun} Gün Kaldı`
                              : "Tamamlandı / Aktif"}
                          </span>
                          <span className="text-xs text-stone-400">
                            {
                              umreciler.filter(
                                (u) => u.turId === yaklasanTurBilgisi.tur.id
                              ).length
                            }{" "}
                            / {yaklasanTurBilgisi.tur.kontenjan} Yolcu Hazır
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAktifSekme("turlar");
                            setSeciliTurDetayId(yaklasanTurBilgisi.tur.id);
                          }}
                          className="touch-manipulation bg-[#DFB468] hover:bg-[#C59B52] text-[#111113] px-4 py-2.5 rounded-xl text-xs font-bold transition"
                        >
                          Kafileyi Aç →
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
                    <h3 className="font-semibold text-stone-800 mb-4 text-sm">
                      Aktif Turlar Doluluk Durumu (Detay için turun üzerine tıklayın)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {turlar.map((tur) => {
                        const gercekKisiSayisi = umreciler.filter(
                          (u) => u.turId === tur.id
                        ).length;
                        const yuzde = Math.min(
                          100,
                          Math.round((gercekKisiSayisi / tur.kontenjan) * 100)
                        );
                        return (
                          <div
                            key={tur.id}
                            onClick={() => {
                              setAktifSekme("turlar");
                              setSeciliTurDetayId(tur.id);
                            }}
                            className="space-y-2.5 cursor-pointer group p-4 rounded-xl border border-stone-200/80 hover:border-[#DFB468] hover:bg-stone-50/60 transition"
                          >
                            <div className="flex justify-between items-center text-sm">
                              <span className="font-bold text-stone-800 group-hover:text-[#9E7538] transition">
                                {tur.ad}
                              </span>
                              <span className="text-xs bg-stone-100 text-stone-700 px-2.5 py-1 rounded-lg font-semibold">
                                {gercekKisiSayisi} / {tur.kontenjan} Kişi (%{yuzde})
                              </span>
                            </div>
                            <p className="text-xs text-stone-500">
                              {tur.baslangicTarihi} • {tur.mekkeGece}G Mekke +{" "}
                              {tur.medineGece}G Medine • {tur.fiyat4Lu}$&apos;dan başlayan
                            </p>
                            <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-[#DFB468] to-[#C59B52] h-full rounded-full transition-all"
                                style={{ width: `${yuzde}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {genelBakisAltSekme === "acil-liste" && (
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <h3 className="font-bold text-stone-800 text-sm">
                        Pasaportu veya Vizesi Eksik Yolcular ({eksikEvrakSayisi} Kişi)
                      </h3>
                      <p className="text-xs text-stone-500">
                        Durumu tek tıkla güncelleyebilir veya WhatsApp üzerinden evrak
                        hatırlatması gönderebilirsiniz.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAktifSekme("umreciler");
                        setUmreciEksikFiltresi(true);
                      }}
                      className="text-xs font-semibold text-[#9E7538] hover:underline"
                    >
                      Tam Evrak Tablosuna Git →
                    </button>
                  </div>

                  {eksikEvrakListesi.length === 0 ? (
                    <div className="p-8 text-center text-emerald-600 font-semibold text-sm">
                      ✓ Harika! Kayıtlı tüm umrecilerin pasaport ve vize evrakları tamamlanmış.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {eksikEvrakListesi.slice(0, 12).map((u) => {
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
                            className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="font-bold text-stone-800 text-sm">{u.adSoyad}</p>
                              <p className="text-xs text-stone-500">{turAdi}</p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handlePasaportToggle(u.id)}
                                className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                  u.pasaportTeslim
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-red-50 text-red-700 border-red-200"
                                }`}
                              >
                                {u.pasaportTeslim ? "Pasaport Tamam" : "Pasaport Eksik"}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleVizeDegistir(u.id)}
                                className="touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-stone-200 text-stone-700"
                              >
                                Vize: {u.vizeDurumu}
                              </button>

                              {wpTel && (
                                <a
                                  href={`https://wa.me/${wpTel}?text=${wpMesaj}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp Hatırlatma Gönder"
                                  className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {genelBakisAltSekme === "finans" && (
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <h3 className="font-bold text-stone-800 text-sm">
                        Kafile Tahsilat & Alacak Analizi
                      </h3>
                      <p className="text-xs text-stone-500">
                        Kayıtlı umrecilerin toplam paket tutarları ve tahsil edilen bakiye
                        oranı
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sekmeyeGec("kasa")}
                      className="text-xs font-semibold text-[#9E7538] hover:underline"
                    >
                      Kasa & Ödemelere Git →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                      <span className="text-xs text-stone-500">
                        Beklenen Toplam Tur Cirosu
                      </span>
                      <p className="text-xl font-bold text-stone-800 mt-1">
                        {beklenenToplamCiro.toLocaleString("tr-TR")} $
                      </p>
                      <span className="text-[11px] text-stone-400">
                        ≈ {Math.round(beklenenToplamCiro * usdKur).toLocaleString("tr-TR")}{" "}
                        ₺
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                      <span className="text-xs text-stone-500">
                        Tahsil Edilen Toplam Tutar
                      </span>
                      <p className="text-xl font-bold text-emerald-600 mt-1">
                        +{toplamTahsilEdilen.toLocaleString("tr-TR")} $
                      </p>
                      <span className="text-[11px] text-stone-400">
                        Tahsilat Oranı: %{tahsilatOrani}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                      <span className="text-xs text-stone-500">
                        Yolculardan Kalan Alacak
                      </span>
                      <p className="text-xl font-bold text-red-600 mt-1">
                        {kalanToplamAlacak.toLocaleString("tr-TR")} $
                      </p>
                      <span className="text-[11px] text-stone-400">
                        ≈ {Math.round(kalanToplamAlacak * usdKur).toLocaleString("tr-TR")} ₺
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-stone-600">Genel Tahsilat İlerlemesi</span>
                      <span className="text-[#9E7538]">%{tahsilatOrani} Tamamlandı</span>
                    </div>
                    <div className="w-full bg-stone-200 h-3 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-[#DFB468] h-full rounded-full transition-all"
                        style={{ width: `${tahsilatOrani}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {aktifSekme === "turlar" &&
            (seciliDetayTuru ? (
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
            ))}

          {aktifSekme === "umreciler" && (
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
          )}

          {aktifSekme === "yazdir" && (
            <ListeYazdirmaAraci turlar={turlar} umreciler={umreciler} />
          )}

          {aktifSekme === "kasa" && <KasaYonetimi key={kasaYenileKey} />}

          {/* AYARLAR & KILAVUZ */}
          {aktifSekme === "ayarlar" && (
            <div className="space-y-6">
              {yedekMesaji && (
                <div className="bg-emerald-950 text-emerald-200 border border-emerald-700 p-4 rounded-2xl flex items-center gap-3 text-sm font-medium">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  {yedekMesaji}
                </div>
              )}

              <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAyarlarAltSekme("gorunum")}
                  className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                    ayarlarAltSekme === "gorunum"
                      ? "bg-[#141416] text-[#DFB468] shadow-xs"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Görünüm, Tema & Navigasyon
                </button>

                <button
                  type="button"
                  onClick={() => setAyarlarAltSekme("veri-bulut")}
                  className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                    ayarlarAltSekme === "veri-bulut"
                      ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  <Database className="w-4 h-4" />
                  Veri Yedekleme, Excel & Güncelleme
                </button>

                <button
                  type="button"
                  onClick={() => setAyarlarAltSekme("kilavuz")}
                  className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                    ayarlarAltSekme === "kilavuz"
                      ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  Uygulama Kullanım Kılavuzu
                </button>
              </div>

              {ayarlarAltSekme === "gorunum" && (
                <div className="bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-xs max-w-4xl space-y-5">
                  <div className="border-b border-stone-100 pb-3">
                    <h3 className="font-bold text-stone-800 text-base">
                      Görünüm, Tema, Navigasyon ve Döviz Tercihleri
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      NS Panel arayüzünü ve alt gezinme panelini kullanım tarzınıza göre
                      özelleştirin.
                    </p>
                  </div>

                  <div className="space-y-3 text-sm">
                    {/* Navigasyon Düzeni + Alt Stil Seçeneği */}
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Navigation className="w-5 h-5 text-[#B88B4A]" />
                          <div>
                            <p className="font-semibold text-stone-800">
                              Gezinme & Navigasyon Düzeni
                            </p>
                            <p className="text-xs text-stone-500">
                              Alt navigasyon paneli veya klasik üst kısayol butonları
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 bg-stone-200/70 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => navigasyonModuDegistir(true)}
                            className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              altBarModu
                                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                          >
                            Alt Navigasyon Paneli
                          </button>
                          <button
                            type="button"
                            onClick={() => navigasyonModuDegistir(false)}
                            className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              !altBarModu
                                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                          >
                            Klasik Üst Kısayollar
                          </button>
                        </div>
                      </div>

                      {altBarModu && (
                        <div className="pt-3 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-stone-600">
                            Alt Panel Tasarım Stili:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                { id: "yuzen-kapsul", ad: "Yüzen Kapsül (Dock)" },
                                { id: "minimal-ada", ad: "Minimal Dinamik Ada" },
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
                      )}
                    </div>

                    {/* Koyu Tema Seçici */}
                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        {koyuTema ? (
                          <Moon className="w-5 h-5 text-[#DFB468]" />
                        ) : (
                          <Sun className="w-5 h-5 text-[#B88B4A]" />
                        )}
                        <div>
                          <p className="font-semibold text-stone-800">
                            Koyu Tema (Obsidyen & Altın Modu)
                          </p>
                          <p className="text-xs text-stone-500">
                            Gece kullanımında göz yormayan koyu antrasit tasarım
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
                        {koyuTema ? "Koyu Tema Aktif" : "Koyu Temaya Geç"}
                      </button>
                    </div>

                    {/* Tam Ekran Modu Seçici */}
                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        <Maximize2 className="w-5 h-5 text-[#B88B4A]" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Tam Ekran Modu (F11)
                          </p>
                          <p className="text-xs text-stone-500">
                            Pencere kenarlıklarını gizleyerek tam ekran çalışır (ESC ile
                            çıkar)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={tamEkranDegistir}
                        className="touch-manipulation px-4 py-2 rounded-xl text-xs font-bold bg-[#141416] text-[#DFB468] hover:bg-zinc-800 transition"
                      >
                        Tam Ekran Aç / Kapat
                      </button>
                    </div>

                    {/* Büyük Yazı Boyutu */}
                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        <Type className="w-5 h-5 text-stone-500" />
                        <div>
                          <p className="font-semibold text-stone-800">Büyük Yazı Boyutu</p>
                          <p className="text-xs text-stone-500">
                            Tablo ve metinleri daha okunaklı olacak şekilde büyütür
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const yeni = !yaziBoyutuBuyuk;
                          setYaziBoyutuBuyuk(yeni);
                          localStorage.setItem("nurusiyah_yazi_buyuk", String(yeni));
                        }}
                        className={`touch-manipulation px-4 py-2 rounded-xl text-xs font-bold transition ${
                          yaziBoyutuBuyuk
                            ? "bg-[#DFB468] text-[#111113]"
                            : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {yaziBoyutuBuyuk ? "Büyük Yazı Aktif" : "Standart Boyut"}
                      </button>
                    </div>

                    {/* Döviz Kuru Modu */}
                    <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <div className="flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-stone-500" />
                        <div>
                          <p className="font-semibold text-stone-800">
                            Döviz Kuru Hesaplama Modu
                          </p>
                          <p className="text-xs text-stone-500">
                            Canlı piyasa kurunu çekebilir veya kendi kurunuzu
                            sabitleyebilirsiniz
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
                        {otomatikKurAktif ? "Canlı Kur Aktif" : "Manuel Sabit Kur"}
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
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "veri-bulut" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                    <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                      <Database className="w-5 h-5 text-[#B88B4A]" />
                      <h3 className="font-bold text-stone-800">
                        Yedekleme & Excel Tablo Çıktısı
                      </h3>
                    </div>

                    <p className="text-xs text-stone-500 leading-relaxed">
                      Tüm verilerinizi bilgisayarınıza veya telefonunuza yedekleyebilir,
                      istediğiniz zaman geri yükleyebilir veya tüm yolcu listesini Excel
                      (.csv) formatında indirebilirsiniz.
                    </p>

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleExcelCsvIndir}
                        className="touch-manipulation w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 rounded-xl text-xs md:text-sm font-semibold transition"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        Tüm Umreci Listesini Excel (.CSV) İndir
                      </button>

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
                          Çalışan Platform:
                        </span>
                        <span className="font-semibold text-stone-800">
                          {electronMu
                            ? "Windows Masaüstü (.exe)"
                            : "Mobil / Web Panel"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                        <span className="text-stone-600">Yüklü Sürüm:</span>
                        <span className="font-bold text-[#9E7538]">v{MEVCUT_SURUM}</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                        <span className="text-stone-600">Supabase Bulut Durumu:</span>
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
                        className="touch-manipulation flex-1 flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${
                            surumKontrolEdiliyor ? "animate-spin" : ""
                          }`}
                        />
                        Güncellemeleri Denetle
                      </button>
                      <button
                        type="button"
                        onClick={() => buluttanCek(false)}
                        className="touch-manipulation flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-2.5 rounded-xl text-xs md:text-sm font-medium transition"
                      >
                        Bulutla Şimdi Eşitle
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {ayarlarAltSekme === "kilavuz" && (
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                    <BookOpen className="w-5 h-5 text-[#B88B4A]" />
                    <h3 className="font-bold text-stone-800">
                      NS Panel Hızlı Kullanım Kılavuzu
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-sm">
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        1. Tur Oluşturma & Maliyet Hesabı
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        <strong>Turlar & Hesaplayıcı</strong> sekmesinden{" "}
                        <em>+ Yeni Tur Oluştur</em> alt sekmesine geçerek uçak bileti ($),
                        Mekke/Medine gecelik oda fiyatlarını (SAR) girip 2&apos;li, 3&apos;lü
                        ve 4&apos;lü oda maliyetlerini anında hesaplayabilirsiniz.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        2. Kamera ile Pasaport Okutma (OCR)
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        <strong>Umreciler & Evrak</strong> sekmesinde{" "}
                        <em>Kamera İle Pasaport Tara</em> alt sekmesini açarak pasaportun
                        altındaki MRZ kodunu okutabilir; TC, Pasaport No ve İsim bilgilerini
                        otomatik doldurabilirsiniz.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        3. Tahsilat ve Kasa Entegrasyonu
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        Bir umreciye ödeme eklediğinizde veya iade girdiğinizde bu tutar{" "}
                        <strong>Kasa & Ödemeler</strong> sekmesine otomatik olarak
                        Gelir/Gider hareketi şeklinde işlenir.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        4. Otel Oda & Uçuş PDF Listesi
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        <strong>Listeler & PDF Yazdır</strong> sekmesinden seçtiğiniz
                        kafilenin oda dağılımını, PNR listesini veya yoklama tablosunu tek
                        tıkla A4 PDF formatında yazdırabilirsiniz.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        5. Alt Sekme Çubuğu & Kaydırma
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        Ekranın altındaki yüzen panele dokunarak veya telefonda ekranı
                        sağa/sola kaydırarak sekmeler arasında hızlıca geçiş
                        yapabilirsiniz.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
                      <p className="font-bold text-stone-800">
                        6. Canlı Bulut Senkronizasyonu
                      </p>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        Yaptığınız her değişiklik anında Supabase bulut veritabanına
                        kaydedilir. Bilgisayardaki <strong>NS Panel (.exe)</strong> ve
                        telefonlardaki <strong>Android (.apk)</strong> aynı anda güncel
                        veriyi görür.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ÖZELLEŞTİRİLEBİLİR MODERN ALT NAVİGASYON PANELİ */}
      {altBarModu && (
        <>
          {/* 1. SEÇENEK: YÜZEN KAPSÜL (FLOATING DOCK) */}
          {altBarStili === "yuzen-kapsul" && (
            <div className="fixed bottom-4 inset-x-0 z-40 px-3 pointer-events-none flex justify-center">
              <nav
                className={`pointer-events-auto w-full max-w-xl rounded-2xl p-1.5 border backdrop-blur-xl shadow-xl transition-colors ${
                  koyuTema
                    ? "bg-[#18181C]/95 border-zinc-700/80 shadow-black/50"
                    : "bg-white/95 border-stone-200/90 shadow-stone-900/10"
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
                        className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all duration-150 ${
                          secili
                            ? koyuTema
                              ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                              : "bg-[#141416] text-[#DFB468] shadow-xs"
                            : koyuTema
                            ? "text-stone-400 hover:text-stone-100 hover:bg-zinc-800/70"
                            : "text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                        }`}
                      >
                        <Ikon
                          className={`w-4 h-4 md:w-5 md:h-5 transition-transform ${
                            secili ? "scale-105" : ""
                          }`}
                        />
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

          {/* 2. SEÇENEK: MİNİMAL DİNAMİK ADA */}
          {altBarStili === "minimal-ada" && (
            <div className="fixed bottom-4 inset-x-0 z-40 px-3 pointer-events-none flex justify-center">
              <nav
                className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full p-2 border backdrop-blur-xl shadow-xl transition-colors ${
                  koyuTema
                    ? "bg-[#18181C]/95 border-zinc-700/80 shadow-black/50"
                    : "bg-white/95 border-stone-200/90 shadow-stone-900/10"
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
                      className={`touch-manipulation flex items-center justify-center gap-1.5 h-10 rounded-full transition-all duration-200 ${
                        secili
                          ? "px-4 bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] font-bold shadow-xs"
                          : koyuTema
                          ? "w-10 text-stone-400 hover:text-stone-100 hover:bg-zinc-800"
                          : "w-10 text-stone-500 hover:text-stone-900 hover:bg-stone-100"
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

          {/* 3. SEÇENEK: TAM GENİŞLİK ŞERİT */}
          {altBarStili === "klasik-serit" && (
            <nav
              className={`fixed bottom-0 inset-x-0 z-40 border-t px-2 py-1.5 backdrop-blur-md shadow-lg ${
                koyuTema
                  ? "bg-[#141416]/95 border-zinc-800"
                  : "bg-white/95 border-stone-200"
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
                      className={`touch-manipulation flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition ${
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
        </>
      )}
    </div>
  );
}