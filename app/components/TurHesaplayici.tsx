"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";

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
  ucretsizMi?: boolean;
  indirimUsd?: number;
  referansHoca?: string;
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
}

const HAZIR_GIDER_SECENEKLERI: {
  ad: string;
  varsayilanTutar: number;
  doviz: "USD" | "SAR" | "TL";
  hesapTipi: "kisi-basi" | "kafile-toplam";
}[] = [
  { ad: "Vize & Sigorta", varsayilanTutar: 135, doviz: "USD", hesapTipi: "kisi-basi" },
  { ad: "Otobüs (Sakarya - İstanbul)", varsayilanTutar: 600, doviz: "TL", hesapTipi: "kisi-basi" },
  { ad: "Çanta / Bagaj Seti", varsayilanTutar: 950, doviz: "TL", hesapTipi: "kisi-basi" },
  { ad: "Zemzem Suyu (5 Lt)", varsayilanTutar: 15, doviz: "SAR", hesapTipi: "kisi-basi" },
  { ad: "Mekke İçi Transfer", varsayilanTutar: 800, doviz: "SAR", hesapTipi: "kafile-toplam" },
  { ad: "Medine İçi Transfer", varsayilanTutar: 600, doviz: "SAR", hesapTipi: "kafile-toplam" },
];

const VARSAYILAN_SABIT_GIDERLER: SabitGiderKalemi[] = [
  { id: "sg-vize", ad: "Vize & Sigorta", tutarUsd: 135, orijinalTutar: 135, doviz: "USD", hesapTipi: "kisi-basi" },
  { id: "sg-otobus", ad: "Otobüs (Sakarya - İstanbul)", tutarUsd: 17.39, orijinalTutar: 600, doviz: "TL", hesapTipi: "kisi-basi" },
  { id: "sg-canta", ad: "Çanta / Bagaj Seti", tutarUsd: 27.54, orijinalTutar: 950, doviz: "TL", hesapTipi: "kisi-basi" },
  { id: "sg-zemzem", ad: "Zemzem Suyu (5 Lt)", tutarUsd: 4, orijinalTutar: 15, doviz: "SAR", hesapTipi: "kisi-basi" },
];

const SABIT_GIDER_STORAGE_KEY = "nurusiyah_sabit_ekstra_giderler_v2";
const SABIT_GIDER_KILIT_KEY = "nurusiyah_sabit_gider_kilitli_v1";

export default function TurHesaplayici({
  aktifSekme,
  usdKur,
  sarKur,
  turlar,
  silinenTurlar,
  umreciler,
  onTurKaydet,
  onTurSil,
  onTurGeriYukle,
  onTurKaliciSil,
  onTurDetayAc,
}: Props) {
  const [altSekme, setAltSekme] = useState<"aktif" | "yeni" | "arsiv">("aktif");
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [ekFiyatlarAcik, setEkFiyatlarAcik] = useState<boolean>(false);

  const [ad, setAd] = useState("");
  const [baslangicTarihi, setBaslangicTarihi] = useState("2026-11-25");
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
  const [hocaPrimUsd, setHocaPrimUsd] = useState<number>(50);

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
    const miktar = Number(yeniGiderTutar);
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
    setHocaPrimUsd(50);
    setEkstraGiderler(sabitSablonuYukle());
    setEkFiyatlarAcik(false);
  };

  // Başka sekmeye geçip Turlar'a dönüldüğünde her zaman Aktif Turlar sayfasında açılır
  useEffect(() => {
    if (aktifSekme === "turlar") {
      setAltSekme("aktif");
      setDuzenlenenId(null);
    }
  }, [aktifSekme]);

  const duzenlemeBaslat = (tur: TurPaketi, e: React.MouseEvent) => {
    e.stopPropagation();
    setDuzenlenenId(tur.id);
    setAd(tur.ad);
    setBaslangicTarihi(tur.baslangicTarihi);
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
    setHocaPrimUsd(tur.hocaPrimUsd ?? 50);
    setEkstraGiderler(
      tur.kilitliEkstraGiderler && tur.kilitliEkstraGiderler.length > 0
        ? tur.kilitliEkstraGiderler
        : sabitSablonuYukle()
    );
    setAltSekme("yeni");
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ad.trim()) return;

    const hesaplanmisGiderler: SabitGiderKalemi[] = ekstraGiderler.map((k) => ({
      ...k,
      tutarUsd: Number(kalemKisiBasiUsdHesapla(k).toFixed(2)),
    }));

    const paket: TurPaketi = {
      id: duzenlenenId ?? Date.now(),
      ad: ad.trim(),
      baslangicTarihi,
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
      hocaPrimUsd: Number(hocaPrimUsd),
      kilitliEkstraGiderler: hesaplanmisGiderler,
    };

    onTurKaydet(paket, duzenlenenId !== null);
    formuSifirla();
    setAltSekme("aktif");
  };

  return (
    <div className="space-y-6 animate-ns-enter">
      <div className={`bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid gap-1.5 ${silinenTurlar.length > 0 ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-2'}`}>
        <button
          type="button"
          onClick={() => setAltSekme("aktif")}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "aktif"
              ? "bg-[#141416] text-[#DFB468] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Plane className="w-4 h-4 shrink-0" />
          <span className="truncate">Aktif Turlar ({turlar.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (duzenlenenId) formuSifirla();
            setAltSekme("yeni");
          }}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "yeni"
              ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span className="truncate">{duzenlenenId ? "Turu Düzenle" : "+ Yeni Tur & Hesapla"}</span>
        </button>

        {silinenTurlar.length > 0 && (
          <button
            type="button"
            onClick={() => setAltSekme("arsiv")}
            className={`col-span-2 md:col-span-1 touch-manipulation flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs md:text-sm font-bold transition ${
              altSekme === "arsiv"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span className="truncate">Silinenler ({silinenTurlar.length})</span>
          </button>
        )}
      </div>

      {altSekme === "aktif" && (
        <div key="turlar-aktif" className="space-y-4 animate-ns-enter">
          <div className="flex items-center justify-between">
            <p className="text-xs text-stone-500">
              İçine girmek, yolcu listesini, hoca primlerini veya oda yerleşimini görmek
              istediğiniz tur kartına tıklayın.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {turlar.map((tur) => {
              const kayitliSayisi = umreciler.filter((u) => u.turId === tur.id).length;
              const dolulukOrani = Math.min(100, Math.round((kayitliSayisi / tur.kontenjan) * 100));

              return (
                <div
                  key={tur.id}
                  onClick={() => onTurDetayAc(tur.id)}
                  className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs hover:border-[var(--ns-accent,#DFB468)] hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-stone-800 text-base group-hover:text-[var(--ns-accent-text,#9E7538)] transition">
                          {tur.ad}
                        </h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" /> {tur.baslangicTarihi}
                          </span>
                          <span>
                            {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => duzenlemeBaslat(tur, e)}
                          title="Turu Düzenle"
                          className="touch-manipulation p-2 text-stone-500 hover:text-[var(--ns-accent-text,#9E7538)] hover:bg-stone-100 rounded-xl transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTurSil(tur.id)}
                          title="Silinen Turlara Gönder"
                          className="touch-manipulation p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {(tur.mekkeOtel || tur.medineOtel) && (
                      <div className="flex flex-wrap gap-2 text-[11px] text-stone-600 pt-1">
                        {tur.mekkeOtel && (
                          <span className="bg-stone-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-[var(--ns-accent-text,#B88B4A)]" /> Mekke: {tur.mekkeOtel}
                          </span>
                        )}
                        {tur.medineOtel && (
                          <span className="bg-stone-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-[var(--ns-accent-text,#B88B4A)]" /> Medine: {tur.medineOtel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-stone-600 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" /> {kayitliSayisi} / {tur.kontenjan} Yolcu
                        </span>
                        <span className="text-[var(--ns-accent-text,#9E7538)]">%{dolulukOrani} Dolu</span>
                      </div>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[var(--ns-accent,#DFB468)] h-full rounded-full transition-all duration-300"
                          style={{ width: `${dolulukOrani}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                      <div className="flex flex-wrap gap-1.5 font-semibold text-stone-700">
                        <span className="bg-stone-50 px-2 py-1 rounded-md border border-stone-200/80">
                          2&apos;li: {tur.fiyat2Li}$
                        </span>
                        <span className="bg-stone-50 px-2 py-1 rounded-md border border-stone-200/80">
                          3&apos;lü: {tur.fiyat3Lu}$
                        </span>
                        <span className="bg-stone-50 px-2 py-1 rounded-md border border-stone-200/80">
                          4&apos;lü: {tur.fiyat4Lu}$
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-[var(--ns-accent-text,#9E7538)] font-bold group-hover:translate-x-0.5 transition shrink-0">
                        Yönet <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {altSekme === "yeni" && (
        <form
          key="turlar-yeni"
          onSubmit={kaydet}
          className="animate-ns-enter max-w-4xl mx-auto space-y-5"
        >
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
                <Calculator className="w-5 h-5 text-[var(--ns-accent-text,#B88B4A)]" />
                {duzenlenenId ? "Tur Paketi ve Fiyatlarını Düzenle" : "Yeni Tur Oluştur & Maliyet Hesapla"}
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Uçak bileti, otel ve ekstra giderleri belirleyip kişi başı satış fiyatlarınızı hesaplayın.
              </p>
            </div>
            <div className="bg-stone-100 text-stone-700 px-3.5 py-2 rounded-xl text-xs font-bold border border-stone-200/80">
              Kurlar: 1$ = {usdKur.toFixed(2)}₺ • 1 SAR = {sarKur.toFixed(2)}₺
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 pb-2">
              1. Kafile & Konaklama Bilgileri
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Tur / Kafile Adı *</label>
                <input
                  type="text"
                  placeholder="Örn: Ramazan 15 Günlük Özel Kafile"
                  value={ad}
                  onChange={(e) => setAd(e.target.value)}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Gidiş Tarihi</label>
                <input
                  type="date"
                  value={baslangicTarihi}
                  onChange={(e) => setBaslangicTarihi(e.target.value)}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Mekke Oteli</label>
                <input
                  type="text"
                  placeholder="Örn: Elaf Kinda"
                  value={mekkeOtel}
                  onChange={(e) => setMekkeOtel(e.target.value)}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Medine Oteli</label>
                <input
                  type="text"
                  placeholder="Örn: Anwar Al Madinah"
                  value={medineOtel}
                  onChange={(e) => setMedineOtel(e.target.value)}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 mb-1.5 truncate">Mekke (Gece)</label>
                  <input
                    type="number"
                    min={0}
                    value={mekkeGece}
                    onChange={(e) => setMekkeGece(Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2 text-sm font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 mb-1.5 truncate">Medine (Gece)</label>
                  <input
                    type="number"
                    min={0}
                    value={medineGece}
                    onChange={(e) => setMedineGece(Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2 text-sm font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 mb-1.5 truncate">Kontenjan</label>
                  <input
                    type="number"
                    min={1}
                    value={kontenjan}
                    onChange={(e) => setKontenjan(Number(e.target.value))}
                    className="w-full h-10 border border-stone-300 rounded-xl px-2 text-sm font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 pb-2">
              2. Temel Birim Maliyetleri
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Kişi Başı Uçak Bileti ($)</label>
                <input
                  type="number"
                  value={ucakBiletiUsd}
                  onChange={(e) => setUcakBiletiUsd(Number(e.target.value))}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition bg-stone-50/50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Mekke Oda Gecelik (SAR)</label>
                <input
                  type="number"
                  value={mekkeOdaGecelikSar}
                  onChange={(e) => setMekkeOdaGecelikSar(Number(e.target.value))}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition bg-stone-50/50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">Medine Oda Gecelik (SAR)</label>
                <input
                  type="number"
                  value={medineOdaGecelikSar}
                  onChange={(e) => setMedineOdaGecelikSar(Number(e.target.value))}
                  className="w-full h-10 border border-stone-300 rounded-xl px-3 text-sm font-bold text-stone-900 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition bg-stone-50/50"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />
                  3. Ekstra & Sabit Operasyon Giderleri
                </h4>
                <p className="text-[11px] text-stone-500 mt-1">
                  Kişi Başı Eklenen Toplam Maliyet:{" "}
                  <strong className="text-[var(--ns-accent-text,#9E7538)] text-sm">
                    +{kisiBasiEkstraGiderUsd.toFixed(1)} $
                  </strong>
                </p>
              </div>

              <button
                type="button"
                onClick={sablonKilidiToggle}
                className={`touch-manipulation inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-2xs ${
                  sablonKilitli
                    ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                    : "bg-stone-100 hover:bg-stone-200 text-stone-800 border-stone-200"
                }`}
              >
                {sablonKilitli ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Kilitli (Kilidi Aç)
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" /> Sabit Şablon Olarak Kilitle
                  </>
                )}
              </button>
            </div>

            {sablonKayitMesaji && (
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded-xl">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{sablonKayitMesaji}</span>
              </div>
            )}

            <div className={`space-y-2 ${sablonKilitli ? "opacity-55 pointer-events-none" : ""}`}>
              <span className="text-[11px] font-bold text-stone-500 block">
                Hızlı Gider Şablonları:
              </span>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {HAZIR_GIDER_SECENEKLERI.map((sec) => {
                  const ekliMi = ekstraGiderler.some((k) => k.ad.toLowerCase() === sec.ad.toLowerCase());
                  return (
                    <button
                      key={sec.ad}
                      type="button"
                      disabled={ekliMi || sablonKilitli}
                      onClick={() => hazirSecenekEkle(sec)}
                      className={`touch-manipulation h-9 px-3 rounded-xl text-[11px] font-semibold border transition flex items-center justify-center text-center truncate ${
                        ekliMi
                          ? "bg-stone-100 text-stone-400 border-stone-200 cursor-default"
                          : "bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border-stone-200 shadow-2xs"
                      }`}
                    >
                      <span className="truncate">{ekliMi ? `✓ ${sec.ad}` : `+ ${sec.ad}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              {ekstraGiderler.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-stone-300 bg-white text-center text-xs text-stone-500 font-medium">
                  Henüz bir ekstra gider veya hizmet eklemediniz. Yukarıdaki şablonlardan seçebilir veya aşağıdan ekleyebilirsiniz.
                </div>
              ) : (
                ekstraGiderler.map((kalem) => {
                  const kisiBasiUsd = kalemKisiBasiUsdHesapla(kalem);
                  return (
                    <div
                      key={kalem.id}
                      className={`p-3.5 rounded-xl bg-white border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                        sablonKilitli ? "opacity-80" : "hover:border-stone-300"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-stone-900 text-sm truncate">{kalem.ad}</div>
                        <div className="text-[11px] font-bold text-[var(--ns-accent-text,#9E7538)] mt-0.5">
                          Kişi Başı Yansıma: +{kisiBasiUsd.toFixed(1)} $
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          disabled={sablonKilitli}
                          value={kalem.orijinalTutar ?? kalem.tutarUsd}
                          onChange={(e) => giderKalemiGuncelle(kalem.id, "orijinalTutar", Number(e.target.value))}
                          className="w-20 h-9 px-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-bold text-sm focus:outline-none focus:border-[var(--ns-accent,#DFB468)] disabled:opacity-60 transition"
                        />
                        <select
                          disabled={sablonKilitli}
                          value={kalem.doviz || "USD"}
                          onChange={(e) => giderKalemiGuncelle(kalem.id, "doviz", e.target.value)}
                          className="w-16 h-9 px-1.5 rounded-lg border border-stone-300 bg-white text-stone-800 font-bold text-[11px] focus:outline-none focus:border-[var(--ns-accent,#DFB468)] disabled:opacity-60 transition"
                        >
                          <option value="USD">USD</option>
                          <option value="SAR">SAR</option>
                          <option value="TL">TL</option>
                        </select>
                        <select
                          disabled={sablonKilitli}
                          value={kalem.hesapTipi || "kisi-basi"}
                          onChange={(e) => giderKalemiGuncelle(kalem.id, "hesapTipi", e.target.value)}
                          className="w-28 h-9 px-2 rounded-lg border border-stone-300 bg-white text-stone-700 font-semibold text-xs focus:outline-none focus:border-[var(--ns-accent,#DFB468)] disabled:opacity-60 transition"
                        >
                          <option value="kisi-basi">Kişi Başı</option>
                          <option value="kafile-toplam">Toplam (/{aktifKontenjan})</option>
                        </select>
                        {!sablonKilitli && (
                          <button
                            type="button"
                            onClick={() => giderKalemiSil(kalem.id)}
                            title="Sil"
                            className="h-9 px-2.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-200 transition ml-1"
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
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-3 border-t border-stone-100">
                <input
                  type="text"
                  placeholder="Yeni özel gider kalemi (Örn: Rehber, Özel İkram vb.)"
                  value={yeniGiderAd}
                  onChange={(e) => setYeniGiderAd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); ozelGiderEkle(); }
                  }}
                  className="w-full sm:flex-1 h-10 px-3.5 rounded-xl border border-stone-300 text-sm font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
                <div className="flex w-full sm:w-auto items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Tutar"
                    value={yeniGiderTutar}
                    onChange={(e) => setYeniGiderTutar(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); ozelGiderEkle(); }
                    }}
                    className="w-20 h-10 px-3 rounded-xl border border-stone-300 text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  />
                  <select
                    value={yeniGiderDoviz}
                    onChange={(e) => setYeniGiderDoviz(e.target.value as "USD" | "SAR" | "TL")}
                    className="w-16 h-10 px-1 rounded-xl border border-stone-300 text-xs font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                  >
                    <option value="USD">USD</option>
                    <option value="SAR">SAR</option>
                    <option value="TL">TL</option>
                  </select>
                  <select
                    value={yeniGiderTip}
                    onChange={(e) => setYeniGiderTip(e.target.value as "kisi-basi" | "kafile-toplam")}
                    className="w-24 h-10 px-2 rounded-xl border border-stone-300 text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                  >
                    <option value="kisi-basi">Kişi Başı</option>
                    <option value="kafile-toplam">Toplam</option>
                  </select>
                  <button
                    type="button"
                    onClick={ozelGiderEkle}
                    className="h-10 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] rounded-xl px-4 text-xs font-bold transition shadow-xs shrink-0"
                  >
                    + Ekle
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 pb-2">
              4. Gerçek Maliyetler & Satış Fiyatları ($)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-stone-50 border border-[var(--ns-accent,#DFB468)] shadow-2xs space-y-2.5">
                <div className="flex justify-between text-xs font-bold text-stone-800">
                  <span>2 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet2Li}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat2Li}
                  onChange={(e) => setFiyat2Li(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3 bg-white text-base font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                />
                <p className={`text-xs font-bold ${fiyat2Li - maliyet2Li >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                  Net Kâr: {fiyat2Li - maliyet2Li >= 0 ? "+" : ""}
                  {fiyat2Li - maliyet2Li}$ (≈ {Math.round((fiyat2Li - maliyet2Li) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-[var(--ns-accent,#DFB468)] shadow-2xs space-y-2.5">
                <div className="flex justify-between text-xs font-bold text-stone-800">
                  <span>3 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet3Lu}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat3Lu}
                  onChange={(e) => setFiyat3Lu(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3 bg-white text-base font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                />
                <p className={`text-xs font-bold ${fiyat3Lu - maliyet3Lu >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                  Net Kâr: {fiyat3Lu - maliyet3Lu >= 0 ? "+" : ""}
                  {fiyat3Lu - maliyet3Lu}$ (≈ {Math.round((fiyat3Lu - maliyet3Lu) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-[var(--ns-accent,#DFB468)] shadow-2xs space-y-2.5">
                <div className="flex justify-between text-xs font-bold text-stone-800">
                  <span>4 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet4Lu}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat4Lu}
                  onChange={(e) => setFiyat4Lu(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3 bg-white text-base font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                />
                <p className={`text-xs font-bold ${fiyat4Lu - maliyet4Lu >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                  Net Kâr: {fiyat4Lu - maliyet4Lu >= 0 ? "+" : ""}
                  {fiyat4Lu - maliyet4Lu}$ (≈ {Math.round((fiyat4Lu - maliyet4Lu) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setEkFiyatlarAcik((p) => !p)}
                className="touch-manipulation inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline bg-stone-50 px-3 py-1.5 rounded-lg border border-stone-200"
              >
                <Baby className="w-4 h-4" />
                Çocuk / Bebek Fiyatları & Kafile Hocası Primi (İsteğe Bağlı)
                {ekFiyatlarAcik ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {ekFiyatlarAcik && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-stone-50 border border-stone-200">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Çocuk Fiyatı (2-11 Yaş) ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={fiyatCocuk}
                      onChange={(e) => setFiyatCocuk(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Bebek Fiyatı (0-2 Yaş) ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={fiyatBebek}
                      onChange={(e) => setFiyatBebek(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">Varsayılan Hoca Primi ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={hocaPrimUsd}
                      onChange={(e) => setHocaPrimUsd(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => { formuSifirla(); setAltSekme("aktif"); }}
              className="touch-manipulation px-5 py-3 rounded-xl bg-white border border-stone-300 text-stone-700 font-bold hover:bg-stone-100 text-sm transition shadow-sm"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="touch-manipulation bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold py-3 px-8 rounded-xl text-sm transition shadow-md flex items-center gap-2 hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              {duzenlenenId ? "Değişiklikleri Kaydet" : "Turu Yayınla ve Kaydet"}
            </button>
          </div>
        </form>
      )}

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
                    Gidiş: {tur.baslangicTarihi} • {tur.kontenjan} Kontenjan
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