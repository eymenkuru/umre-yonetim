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
} from "lucide-react";
import TurHesaplayici, { TurPaketi, Umreci } from "./components/TurHesaplayici";
import TurDetay from "./components/TurDetay";
import UmreciTakip from "./components/UmreciTakip";
import KasaYonetimi from "./components/KasaYonetimi";
import ListeYazdirmaAraci from "./components/ListeYazdirmaAraci";

const SUPABASE_URL = "https://qujpptzycjoiesrmuhmw.supabase.co";
const SUPABASE_KEY = "sb_publishable_vHKonYCTIWcLekgvLi-RaA_0QvVtmJw";

const MEVCUT_SURUM = "1.0.1";
const SURUM_KONTROL_URL =
  "https://raw.githubusercontent.com/EYMEN_KULLANICI_ADIN/REPO_ADIN/main/public/version.json";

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

export default function UmreYonetimApp() {
  const [aktifSekme, setAktifSekme] = useState("genel-bakis");
  const [seciliTurDetayId, setSeciliTurDetayId] = useState<number | null>(null);
  const [umreciEksikFiltresi, setUmreciEksikFiltresi] = useState<boolean>(false);
  const [menuAcik, setMenuAcik] = useState<boolean>(true);
  const [yuklendi, setYuklendi] = useState<boolean>(false);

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
    notes?: string;
  } | null>(null);

  // KRİTİK KİLİT: Buluttan ilk okuma tamamlanmadan buluta ASLA boş veri yazılmasını engeller
  const bulutIlkOkumaTamamRef = useRef<boolean>(false);
  const uzaktanGuncelleniyorRef = useRef<boolean>(false);
  const sonKayitZamaniRef = useRef<number>(0);

  useEffect(() => {
    const surumKontrolEt = async () => {
      try {
        const res = await fetch(`${SURUM_KONTROL_URL}?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const veri = await res.json();
        if (veri && veri.version && veri.version !== MEVCUT_SURUM && veri.apkUrl) {
          setGuncellemeBilgisi(veri);
        }
      } catch {
        // Sessiz gec
      }
    };
    surumKontrolEt();
  }, []);

  const bulutaYaz = async (
    gTurlar: TurPaketi[],
    gSilinen: TurPaketi[],
    gUmreciler: Umreci[],
    gKasa?: unknown[]
  ) => {
    // Bulut senkronizasyonu henüz ilk okumasını bitirmediyse üstüne yazma!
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
        // Bulut tamamen boşsa kilidi aç ve mevcut yerel veriyi ilk kayıt olarak gönder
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
      const yanit = await fetch(
        `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json?t=${Date.now()}`,
        { cache: "no-store" }
      );
      const veri = await yanit.json();
      if (veri && veri.usd && veri.usd.try && veri.usd.sar) {
        const tryOrani = Number(veri.usd.try);
        const sarOrani = Number(veri.usd.sar);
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
    kurlariCek();
    const zamanlayici = setInterval(kurlariCek, 30 * 60 * 1000);
    return () => clearInterval(zamanlayici);
  }, [kurlariCek]);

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
          ? `${yolcu.adSoyad} - Tur Ödemesi`
          : `${yolcu.adSoyad} - Ödeme Düzeltme / İade`,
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

  const toplamKontenjan = turlar.reduce((acc, t) => acc + t.kontenjan, 0);
  const eksikEvrakSayisi = umreciler.filter(
    (u) => !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
  ).length;
  const kalanToplamAlacak = umreciler.reduce(
    (acc, u) => acc + Math.max(0, u.toplamTutar - u.odenenTutar),
    0
  );

  const seciliDetayTuru = turlar.find((t) => t.id === seciliTurDetayId) || null;

  const menuElemanlari = [
    { id: "genel-bakis", ad: "Genel Bakış", ikon: LayoutDashboard },
    { id: "turlar", ad: "Turlar & Hesaplayıcı", ikon: Plane },
    { id: "umreciler", ad: "Umreciler & Evrak", ikon: Users },
    { id: "yazdir", ad: "Listeler & PDF Yazdır", ikon: Printer },
    { id: "kasa", ad: "Kasa & Ödemeler", ikon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900 flex overflow-x-hidden">
      <aside
        className={`shrink-0 bg-[#141416] text-stone-100 flex flex-col justify-between border-r border-zinc-800 overflow-hidden transition-all duration-300 ease-in-out ${
          menuAcik ? "w-60 p-5 opacity-100" : "w-0 p-0 border-none opacity-0"
        }`}
      >
        <div className="w-50">
          <div
            onClick={() => {
              setAktifSekme("genel-bakis");
              setSeciliTurDetayId(null);
            }}
            className="mb-6 border-b border-zinc-800 pb-4 cursor-pointer flex items-center justify-center overflow-hidden"
          >
            <img
              src="/logo.png"
              alt="Nurusiyah Turizm"
              className="w-full max-h-32 object-contain scale-150"
            />
          </div>

          <nav className="space-y-2">
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setAktifSekme(item.id);
                    setSeciliTurDetayId(null);
                    setUmreciEksikFiltresi(false);
                    buluttanCek(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    secili
                      ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] font-semibold shadow-sm"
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

        <div className="w-50 bg-[#1C1C20] p-4 rounded-xl text-xs space-y-2 border border-zinc-800">
          <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-zinc-800 text-[11px]">
            <span className="text-stone-400">Bulut Veri:</span>
            <button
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
              onClick={kurlariCek}
              title="Kurları Şimdi Güncelle"
              className="hover:text-white transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${kurGuncelleniyor ? "animate-spin" : ""}`} />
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
            <span>Sürüm: v{MEVCUT_SURUM}</span>
            <span>Kur: {sonKurSaati}</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full transition-all duration-300">
        {guncellemeBilgisi && (
          <div className="mb-5 bg-gradient-to-r from-[#141416] to-zinc-800 text-white p-4 rounded-2xl border border-[#DFB468] shadow-md flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#DFB468]">
                Yeni Uygulama Güncellemesi Mevcut (v{guncellemeBilgisi.version})
              </p>
              {guncellemeBilgisi.notes && (
                <p className="text-xs text-stone-300 mt-0.5">{guncellemeBilgisi.notes}</p>
              )}
            </div>
            <a
              href={guncellemeBilgisi.apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-[#DFB468] hover:bg-[#C59B52] text-[#111113] px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition shadow-sm"
            >
              <Download className="w-4 h-4" />
              İndir ve Güncelle
            </a>
          </div>
        )}

        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuAcik(!menuAcik)}
              title={menuAcik ? "Menüyü Gizle" : "Menüyü Göster"}
              className="p-2.5 rounded-xl bg-[#141416] text-[#DFB468] hover:bg-zinc-800 shadow-sm transition shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <h2 className="text-xl md:text-2xl font-bold text-stone-800">
                {seciliDetayTuru
                  ? seciliDetayTuru.ad
                  : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
              </h2>
              <p className="text-xs md:text-sm text-stone-500">
                Nurusiyah Turizm • Kafile ve Operasyon Yönetimi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setAktifSekme("yazdir");
                setSeciliTurDetayId(null);
              }}
              className="flex items-center gap-2 bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium shadow-sm transition"
            >
              <Printer className="w-4 h-4 text-[#B88B4A]" />
              PDF Liste Çıkar
            </button>
            <button
              onClick={() => {
                setAktifSekme("turlar");
                setSeciliTurDetayId(null);
              }}
              className="flex items-center gap-2 bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium shadow-sm transition"
            >
              <Calculator className="w-4 h-4 text-[#B88B4A]" />
              Turlar & Hesapla
            </button>
            <button
              onClick={() => {
                setAktifSekme("umreciler");
                setSeciliTurDetayId(null);
                setUmreciEksikFiltresi(false);
              }}
              className="flex items-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3.5 py-2 rounded-xl text-xs md:text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Umreci Ekle
            </button>
          </div>
        </header>

        {aktifSekme === "genel-bakis" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
              <div
                onClick={() => {
                  setAktifSekme("turlar");
                  setSeciliTurDetayId(null);
                }}
                className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-sm cursor-pointer group transition"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs font-medium text-stone-500">Aktif Kafile</p>
                  <ArrowUpRight className="w-4 h-4 text-stone-300 group-hover:text-[#B88B4A] transition" />
                </div>
                <p className="text-xl md:text-2xl font-bold mt-1 text-stone-800">
                  {turlar.length} Tur
                </p>
                <p className="text-xs text-[#9E7538] font-medium mt-2">Turları yönet →</p>
              </div>

              <div
                onClick={() => {
                  setAktifSekme("umreciler");
                  setUmreciEksikFiltresi(false);
                }}
                className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-sm cursor-pointer group transition"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs font-medium text-stone-500">Kayıtlı Toplam Umreci</p>
                  <ArrowUpRight className="w-4 h-4 text-stone-300 group-hover:text-[#B88B4A] transition" />
                </div>
                <p className="text-xl md:text-2xl font-bold mt-1 text-stone-800">
                  {umreciler.length} Kişi
                </p>
                <p className="text-xs text-stone-500 mt-2">
                  Kontenjan: {toplamKontenjan} • Listeyi aç →
                </p>
              </div>

              <div
                onClick={() => {
                  setAktifSekme("umreciler");
                  setUmreciEksikFiltresi(true);
                }}
                className="bg-white p-4 md:p-5 rounded-2xl border border-[#E6C78A] bg-[#FBF6EC]/60 hover:bg-[#FBF6EC] shadow-sm cursor-pointer group transition"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs font-medium text-[#8C662E] flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Eksik Evrak
                  </p>
                  <ArrowUpRight className="w-4 h-4 text-[#B88B4A]" />
                </div>
                <p className="text-xl md:text-2xl font-bold mt-1 text-[#5E431B]">
                  {eksikEvrakSayisi} Kişi
                </p>
                <p className="text-xs text-[#9E7538] mt-2">Eksikleri filtrele →</p>
              </div>

              <div
                onClick={() => setAktifSekme("kasa")}
                className="bg-[#141416] text-white p-4 md:p-5 rounded-2xl border border-zinc-800 hover:border-[#DFB468] shadow-sm cursor-pointer group transition"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs font-medium text-stone-400">Kalan Toplam Alacak</p>
                  <ArrowUpRight className="w-4 h-4 text-stone-500 group-hover:text-[#DFB468] transition" />
                </div>
                <p className="text-xl md:text-2xl font-bold mt-1 text-[#DFB468]">
                  {kalanToplamAlacak.toLocaleString("tr-TR")} $
                </p>
                <p className="text-xs text-stone-400 mt-2">Kasa & ödemelere git →</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="font-semibold text-stone-800 mb-4">
                Aktif Turlar Doluluk Durumu (Detay için turun üzerine tıklayın)
              </h3>
              <div className="space-y-4">
                {turlar.map((tur) => {
                  const gercekKisiSayisi = umreciler.filter((u) => u.turId === tur.id).length;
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
                      className="space-y-1.5 cursor-pointer group p-2.5 rounded-xl hover:bg-stone-50 transition"
                    >
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold text-stone-800 group-hover:text-[#9E7538] transition">
                          {tur.ad}{" "}
                          <span className="text-xs font-normal text-stone-400">
                            ({tur.mekkeGece}G Mekke + {tur.medineGece}G Medine)
                          </span>
                        </span>
                        <span className="text-stone-600 font-medium">
                          {gercekKisiSayisi} / {tur.kontenjan} Kişi
                        </span>
                      </div>
                      <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden">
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
      </main>
    </div>
  );
}