"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, X, Trash2, Receipt, Plus } from "lucide-react";
import { TurPaketi, SabitGiderKalemi, Umreci } from "./TurHesaplayici";
import OzelTarihSecici from "./OzelTarihSecici";

interface Props {
  tur: TurPaketi;
  umreciler?: Umreci[];
  usdKur?: number;
  sarKur?: number;
  onKaydet: (guncel: TurPaketi) => void;
  onKapat: () => void;
}

const HAZIR_GIDER_SECENEKLERI: {
  ad: string;
  varsayilanTutar: number;
  doviz: "USD" | "SAR" | "TL";
  hesapTipi: "kisi-basi" | "kafile-toplam";
}[] = [
  { ad: "Vize & Sigorta", varsayilanTutar: 120, doviz: "USD", hesapTipi: "kisi-basi" },
  { ad: "Otobüs (Sakarya - İstanbul)", varsayilanTutar: 14000, doviz: "TL", hesapTipi: "kafile-toplam" },
  { ad: "Çanta / Bagaj Seti", varsayilanTutar: 20, doviz: "USD", hesapTipi: "kisi-basi" },
  { ad: "Zemzem Suyu (5 Lt)", varsayilanTutar: 12.5, doviz: "SAR", hesapTipi: "kisi-basi" },
  { ad: "Suudi Arabistan İçi Ulaşım (Mekke-Medine & Harem)", varsayilanTutar: 3500, doviz: "SAR", hesapTipi: "kafile-toplam" },
  { ad: "Piknik Gideri", varsayilanTutar: 10, doviz: "SAR", hesapTipi: "kisi-basi" },
  { ad: "Nur Dağı Gezisi", varsayilanTutar: 300, doviz: "SAR", hesapTipi: "kafile-toplam" },
  { ad: "Mekke Yemek", varsayilanTutar: 440, doviz: "SAR", hesapTipi: "kisi-basi" },
  { ad: "Medine Yemek", varsayilanTutar: 80, doviz: "SAR", hesapTipi: "kisi-basi" },
];

const donusHesapla = (baslangic: string, toplamGece: number): string => {
  const m = (baslangic || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + Math.max(0, toplamGece));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

export default function TurDuzenleModali({
  tur,
  umreciler = [],
  usdKur = 34.5,
  sarKur = 9.2,
  onKaydet,
  onKapat,
}: Props) {
  const [ornekUcretsiz, setOrnekUcretsiz] = useState<number>(0);
  const [sayfa, setSayfa] = useState<0 | 1>(0);
  const [form, setForm] = useState<TurPaketi>(() => ({
    ...tur,
    donusTarihi:
      tur.donusTarihi ||
      donusHesapla(
        tur.baslangicTarihi,
        (Number(tur.mekkeGece) || 0) + (Number(tur.medineGece) || 0)
      ),
  }));
  const [ekstraGiderler, setEkstraGiderler] = useState<SabitGiderKalemi[]>(() =>
    Array.isArray(tur.kilitliEkstraGiderler) ? [...tur.kilitliEkstraGiderler] : []
  );

  const [yeniGiderAd, setYeniGiderAd] = useState("");
  const [yeniGiderTutar, setYeniGiderTutar] = useState("");
  const [yeniGiderDoviz, setYeniGiderDoviz] = useState<"USD" | "SAR" | "TL">("USD");
  const [yeniGiderTip, setYeniGiderTip] = useState<"kisi-basi" | "kafile-toplam">(
    "kisi-basi"
  );

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const geriDinle = (e: Event) => {
      e.preventDefault();
      onKapat();
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [onKapat]);

  const sarToUsd = usdKur > 0 ? sarKur / usdKur : 0.2666;
  const aktifKontenjan = Math.max(1, Number(form.kontenjan) || 45);

  const kalemKisiBasiUsd = (kalem: SabitGiderKalemi): number => {
    const tutar = Number(kalem.orijinalTutar ?? kalem.tutarUsd) || 0;
    const doviz = kalem.doviz || "USD";
    const tip = kalem.hesapTipi || "kisi-basi";
    let usdTutar = tutar;
    if (doviz === "SAR") usdTutar = tutar * sarToUsd;
    else if (doviz === "TL") usdTutar = usdKur > 0 ? tutar / usdKur : 0;
    return tip === "kafile-toplam" ? usdTutar / aktifKontenjan : usdTutar;
  };

  const kisiBasiEkstraUsd = ekstraGiderler.reduce(
    (acc, k) => acc + kalemKisiBasiUsd(k),
    0
  );
  const toplamOdaUsd =
    ((Number(form.mekkeGece) || 0) * (Number(form.mekkeOdaGecelikSar) || 0) +
      (Number(form.medineGece) || 0) * (Number(form.medineOdaGecelikSar) || 0)) *
    sarToUsd;

  const bazMaliyet = (bolen: 2 | 3 | 4) =>
    Math.round(
      (Number(form.ucakBiletiUsd) || 0) + toplamOdaUsd / bolen + kisiBasiEkstraUsd
    );

  const turYolculari = umreciler.filter((u) => Number(u.turId) === Number(tur.id));
  const varsayilanPrim =
    form.hocaPrimUsd !== undefined
      ? Number(form.hocaPrimUsd) || 0
      : Number(tur.hocaPrimUsd) || 50;

  const kayitliUcretsizler = turYolculari.filter((u) => u.ucretsizMi);
  const kayitliOdeyenler = turYolculari.filter((u) => !u.ucretsizMi);
  const bolenOdeyenSayisi =
    kayitliOdeyenler.length > 0
      ? kayitliOdeyenler.length
      : Math.max(1, aktifKontenjan - (kayitliUcretsizler.length || ornekUcretsiz));

  const kisiBazMaliyet = (u: Umreci) => {
    if (u.yolcuTipi === "Bebek") return Number(form.maliyetBebek ?? 220);
    if (u.yolcuTipi === "Çocuk") {
      return Number(form.maliyetCocuk ?? (Number(form.ucakBiletiUsd) || 0) + 120);
    }
    const bolen = u.odaTipi === "2 Kişilik" ? 2 : u.odaTipi === "4 Kişilik" ? 4 : 3;
    return (Number(form.ucakBiletiUsd) || 0) + toplamOdaUsd / bolen + kisiBasiEkstraUsd;
  };

  const ucretsizKisiPayi = (() => {
    if (kayitliUcretsizler.length > 0) {
      const toplamUcretsizMal = kayitliUcretsizler.reduce(
        (acc, u) => acc + kisiBazMaliyet(u),
        0
      );
      return toplamUcretsizMal / bolenOdeyenSayisi;
    }
    if (ornekUcretsiz > 0 && aktifKontenjan > ornekUcretsiz) {
      return (ornekUcretsiz * bazMaliyet(2)) / (aktifKontenjan - ornekUcretsiz);
    }
    return 0;
  })();

  const toplamGercekPrim = (() => {
    let toplam = 0;
    turYolculari.forEach((yolcu) => {
      if (yolcu.hocaMi || yolcu.referansKisiMi) return;
      const refAdi = (yolcu.referansHoca || "").trim();
      if (!refAdi) return;
      const anahtar = refAdi.toLocaleLowerCase("tr-TR");
      const eslesen = turYolculari.find(
        (u) =>
          (u.hocaMi || u.referansKisiMi) &&
          u.adSoyad.trim().toLocaleLowerCase("tr-TR") === anahtar
      );
      if (yolcu.referansOzelPrimUsd !== undefined) {
        toplam += Number(yolcu.referansOzelPrimUsd) || 0;
      } else if (eslesen && eslesen.hocaOzelPrimUsd !== undefined) {
        toplam += Number(eslesen.hocaOzelPrimUsd) || 0;
      } else {
        toplam += varsayilanPrim;
      }
    });
    return toplam;
  })();

  const primKisiPayi =
    toplamGercekPrim > 0 && bolenOdeyenSayisi > 0
      ? toplamGercekPrim / bolenOdeyenSayisi
      : 0;

  const nihaiMaliyet = (bolen: 2 | 3 | 4) =>
    Math.round(bazMaliyet(bolen) + ucretsizKisiPayi + primKisiPayi);

  const hesaplananDonus = donusHesapla(
    form.baslangicTarihi,
    (Number(form.mekkeGece) || 0) + (Number(form.medineGece) || 0)
  );
  const tarihUyumsuzMu = Boolean(
    form.donusTarihi && hesaplananDonus && form.donusTarihi !== hesaplananDonus
  );

  const geceVeyaBaslangicGuncelle = (
    yeniBaslangic: string,
    yeniMekke: number,
    yeniMedine: number
  ) => {
    const eskiHesap = donusHesapla(
      form.baslangicTarihi,
      (Number(form.mekkeGece) || 0) + (Number(form.medineGece) || 0)
    );
    const yeniHesap = donusHesapla(yeniBaslangic, yeniMekke + yeniMedine);
    const donusOtomatikMi = !form.donusTarihi || form.donusTarihi === eskiHesap;
    setForm({
      ...form,
      baslangicTarihi: yeniBaslangic,
      mekkeGece: yeniMekke,
      medineGece: yeniMedine,
      donusTarihi: donusOtomatikMi ? yeniHesap : form.donusTarihi,
    });
  };

  const hazirGiderEkle = (sec: (typeof HAZIR_GIDER_SECENEKLERI)[number]) => {
    if (ekstraGiderler.some((k) => k.ad.toLowerCase() === sec.ad.toLowerCase())) {
      return;
    }
    const yeni: SabitGiderKalemi = {
      id: `sg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ad: sec.ad,
      tutarUsd: 0,
      orijinalTutar: sec.varsayilanTutar,
      doviz: sec.doviz,
      hesapTipi: sec.hesapTipi,
    };
    yeni.tutarUsd = Number(kalemKisiBasiUsd(yeni).toFixed(2));
    setEkstraGiderler((prev) => [...prev, yeni]);
  };

  const ozelGiderEkle = () => {
    const miktar = Number(String(yeniGiderTutar).replace(",", "."));
    if (!yeniGiderAd.trim() || isNaN(miktar) || miktar <= 0) return;
    const yeni: SabitGiderKalemi = {
      id: `sg-${Date.now()}`,
      ad: yeniGiderAd.trim(),
      tutarUsd: 0,
      orijinalTutar: miktar,
      doviz: yeniGiderDoviz,
      hesapTipi: yeniGiderTip,
    };
    yeni.tutarUsd = Number(kalemKisiBasiUsd(yeni).toFixed(2));
    setEkstraGiderler((prev) => [...prev, yeni]);
    setYeniGiderAd("");
    setYeniGiderTutar("");
  };

  const giderGuncelle = (
    id: string,
    alan: "orijinalTutar" | "doviz" | "hesapTipi",
    deger: number | string
  ) => {
    setEkstraGiderler((prev) =>
      prev.map((k) => {
        if (k.id !== id) return k;
        const guncel = { ...k, [alan]: deger };
        guncel.tutarUsd = Number(kalemKisiBasiUsd(guncel).toFixed(2));
        return guncel;
      })
    );
  };

  const giderSil = (id: string) => {
    setEkstraGiderler((prev) => prev.filter((k) => k.id !== id));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const hedef = e.target as HTMLElement;
    if (hedef.closest("input, textarea, select")) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && sayfa === 0) setSayfa(1);
      else if (dx > 0 && sayfa === 1) setSayfa(0);
    }
  };

  const kaydet = () => {
    if (!form.ad.trim()) return;
    const hesaplanmisGiderler = ekstraGiderler.map((k) => ({
      ...k,
      tutarUsd: Number(kalemKisiBasiUsd(k).toFixed(2)),
    }));
    onKaydet({
      ...form,
      ad: form.ad.trim().toLocaleUpperCase("tr-TR"),
      donusTarihi: form.donusTarihi || hesaplananDonus || undefined,
      mekkeOtel: (form.mekkeOtel || "").trim(),
      medineOtel: (form.medineOtel || "").trim(),
      kilitliEkstraGiderler: hesaplanmisGiderler,
    });
    onKapat();
  };

  if (typeof document === "undefined") return null;

  const eklenebilirHazirlar = HAZIR_GIDER_SECENEKLERI.filter(
    (sec) => !ekstraGiderler.some((k) => k.ad.toLowerCase() === sec.ad.toLowerCase())
  );

  return createPortal(
    <div
      onPointerDown={(e) => {
        e.currentTarget.dataset.backdropDown =
          e.target === e.currentTarget ? "1" : "0";
      }}
      onClick={(e) => {
        const disardanBasildi = e.currentTarget.dataset.backdropDown === "1";
        e.currentTarget.dataset.backdropDown = "0";
        if (e.target === e.currentTarget && (disardanBasildi || e.detail === 0)) {
          onKapat();
        }
      }}
      className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="ns-duzenle-modal w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-ns-pop"
      >
        {/* BAŞLIK + SADE SAYFA SEÇİCİ */}
        <div className="px-4 py-2.5 border-b border-stone-100 flex items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-bold text-stone-900 truncate min-w-0">
            Turu Düzenle — {form.ad}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-xl bg-stone-100 border border-stone-200/90 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSayfa(0)}
                className={`touch-manipulation px-3 py-1 rounded-lg transition cursor-pointer ${
                  sayfa === 0
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs font-bold"
                    : "text-stone-600 hover:text-stone-900 font-semibold"
                }`}
              >
                Genel
              </button>
              <button
                type="button"
                onClick={() => setSayfa(1)}
                className={`touch-manipulation px-3 py-1 rounded-lg transition cursor-pointer ${
                  sayfa === 1
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs font-bold"
                    : "text-stone-600 hover:text-stone-900 font-semibold"
                }`}
              >
                Giderler
              </button>
            </div>

            <button
              type="button"
              onClick={onKapat}
              className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* İÇERİK — İKİ SAYFA AYNI SABİT YÜKSEKLİKTE */}
        <div className="px-4 py-3 text-xs h-[505px] max-h-[72vh] overflow-y-auto flex flex-col">
          {sayfa === 0 ? (
            <div key="tur-modal-p1" className="space-y-3 animate-ns-enter">
              {/* 1. TEMEL BİLGİLER & TARİH */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Kafile Bilgileri &amp; Tarihler
                </p>
                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-9 sm:col-span-10">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Tur / Kafile Adı *
                    </label>
                    <input
                      type="text"
                      value={form.ad}
                      onChange={(e) => setForm({ ...form, ad: e.target.value })}
                      className="w-full h-9 border border-stone-200 rounded-xl px-3 font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Kontenjan
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.kontenjan || ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          kontenjan: Math.max(1, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Gidiş Tarihi
                    </label>
                    <OzelTarihSecici
                      value={form.baslangicTarihi || ""}
                      onChange={(val) =>
                        geceVeyaBaslangicGuncelle(
                          val,
                          Number(form.mekkeGece) || 0,
                          Number(form.medineGece) || 0
                        )
                      }
                      className="h-9"
                    />
                  </div>
                  <div>
                    <label className="flex items-center justify-between text-[11px] font-semibold text-stone-500 mb-1">
                      <span>Dönüş Tarihi</span>
                      {tarihUyumsuzMu && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, donusTarihi: hesaplananDonus })
                          }
                          className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                        >
                          Geceye Eşitle ({hesaplananDonus})
                        </button>
                      )}
                    </label>
                    <OzelTarihSecici
                      value={form.donusTarihi || ""}
                      onChange={(val) => setForm({ ...form, donusTarihi: val })}
                      className="h-9"
                    />
                  </div>
                </div>
              </div>

              {/* 2. KONAKLAMA & BİRİM MALİYETLER */}
              <div className="space-y-2 pt-2.5 border-t border-stone-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Oteller &amp; Birim Maliyetler
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                  <div className="col-span-2 sm:col-span-6">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Mekke Oteli
                    </label>
                    <input
                      type="text"
                      placeholder="Otel adı..."
                      value={form.mekkeOtel || ""}
                      onChange={(e) => setForm({ ...form, mekkeOtel: e.target.value })}
                      className="w-full h-9 border border-stone-200 rounded-xl px-3 bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Mekke Gece
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.mekkeGece}
                      onChange={(e) =>
                        geceVeyaBaslangicGuncelle(
                          form.baslangicTarihi,
                          Math.max(0, Number(e.target.value) || 0),
                          Number(form.medineGece) || 0
                        )
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2.5 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Mekke Oda (SAR/G)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.mekkeOdaGecelikSar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          mekkeOdaGecelikSar: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2.5 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-6">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Medine Oteli
                    </label>
                    <input
                      type="text"
                      placeholder="Otel adı..."
                      value={form.medineOtel || ""}
                      onChange={(e) => setForm({ ...form, medineOtel: e.target.value })}
                      className="w-full h-9 border border-stone-200 rounded-xl px-3 bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Medine Gece
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.medineGece}
                      onChange={(e) =>
                        geceVeyaBaslangicGuncelle(
                          form.baslangicTarihi,
                          Number(form.mekkeGece) || 0,
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2.5 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Medine Oda (SAR/G)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.medineOdaGecelikSar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          medineOdaGecelikSar: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2.5 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                </div>
              </div>

              {/* 3. ODA SATIŞ FİYATLARI & ÇOCUK/BEBEK TARİFELERİ */}
              <div className="space-y-2.5 pt-2.5 border-t border-stone-100">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Oda Satış Fiyatları &amp; Çocuk / Bebek Tarifeleri ($)
                  </p>
                  {(ucretsizKisiPayi > 0 || primKisiPayi > 0) && (
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-800">
                      {ucretsizKisiPayi > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200">
                          Ücretsiz: +{Math.round(ucretsizKisiPayi)}$
                        </span>
                      )}
                      {primKisiPayi > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200">
                          Prim: +{Math.round(primKisiPayi)}$
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { key: "fiyat2Li", label: "2 Kişilik ($)", bolen: 2 as const },
                      { key: "fiyat3Lu", label: "3 Kişilik ($)", bolen: 3 as const },
                      { key: "fiyat4Lu", label: "4 Kişilik ($)", bolen: 4 as const },
                    ] as const
                  ).map((o) => {
                    const baz = bazMaliyet(o.bolen);
                    const mal = nihaiMaliyet(o.bolen);
                    const kar = (form[o.key] || 0) - mal;
                    const refMal = mal + varsayilanPrim;
                    const refKar = (form[o.key] || 0) - refMal;
                    return (
                      <div key={o.key}>
                        <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                          {o.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={form[o.key] || ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              [o.key]: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full h-9 border border-stone-200 rounded-xl px-2.5 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                        />
                        <div
                          title={`Baz: ${baz}$${
                            ucretsizKisiPayi > 0
                              ? ` + Ücretsiz: ${Math.round(ucretsizKisiPayi)}$`
                              : ""
                          }${
                            primKisiPayi > 0
                              ? ` + Prim: ${Math.round(primKisiPayi)}$`
                              : ""
                          }`}
                          className="flex items-center justify-between text-[10px] text-stone-500 mt-1 px-0.5"
                        >
                          <span>Mal: {mal}$</span>
                          <span
                            className={`font-bold ${
                              kar >= 0 ? "text-emerald-700" : "text-red-600"
                            }`}
                          >
                            {kar >= 0 ? "+" : ""}
                            {kar}$
                          </span>
                        </div>
                        {primKisiPayi === 0 && varsayilanPrim > 0 && (
                          <div className="flex items-center justify-between text-[9.5px] text-stone-400 px-0.5">
                            <span>Ref: {refMal}$</span>
                            <span
                              className={`font-semibold ${
                                refKar >= 0
                                  ? "text-[var(--ns-accent-text,#9E7538)]"
                                  : "text-red-500"
                              }`}
                            >
                              {refKar >= 0 ? "+" : ""}
                              {refKar}$
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Çocuk Satış ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="900"
                      value={form.fiyatCocuk ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fiyatCocuk:
                            e.target.value === ""
                              ? undefined
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Çocuk Maliyet ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder={String((Number(form.ucakBiletiUsd) || 0) + 120)}
                      value={form.maliyetCocuk ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          maliyetCocuk:
                            e.target.value === ""
                              ? undefined
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Bebek Satış ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="550"
                      value={form.fiyatBebek ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fiyatBebek:
                            e.target.value === ""
                              ? undefined
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Bebek Maliyet ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="220"
                      value={form.maliyetBebek ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          maliyetBebek:
                            e.target.value === ""
                              ? undefined
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              key="tur-modal-p2"
              className="flex flex-col flex-1 min-h-0 space-y-3 animate-ns-enter"
            >
              {/* 1. UÇAK BİLETİ, HOCA PRİMİ & ÜCRETSİZ PAYI */}
              <div className="space-y-2 shrink-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Uçak Bileti, Hoca Primi &amp; Ücretsiz Yolcu Payı
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Uçak Bileti ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.ucakBiletiUsd || ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          ucakBiletiUsd: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      Hoca Primi ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="50"
                      value={form.hocaPrimUsd ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          hocaPrimUsd:
                            e.target.value === ""
                              ? undefined
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                      {kayitliUcretsizler.length > 0
                        ? `Ücretsiz (${kayitliUcretsizler.length} kayıtlı)`
                        : "Tahmini Ücretsiz"}
                    </label>
                    {kayitliUcretsizler.length > 0 ? (
                      <div className="w-full h-9 border border-amber-200 rounded-xl px-2 bg-amber-50/70 text-amber-900 font-bold text-[11px] flex items-center justify-center">
                        +{Math.round(ucretsizKisiPayi)}$ / kişi
                      </div>
                    ) : (
                      <input
                        type="number"
                        min={0}
                        max={Math.max(0, aktifKontenjan - 1)}
                        placeholder="0"
                        value={ornekUcretsiz || ""}
                        onChange={(e) =>
                          setOrnekUcretsiz(
                            e.target.value === "" ? 0 : Math.max(0, Number(e.target.value))
                          )
                        }
                        className="w-full h-9 border border-stone-200 rounded-xl px-2 text-center font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 2. EKSTRA OPERASYON GİDERLERİ */}
              <div className="flex flex-col flex-1 min-h-0 space-y-2 pt-2.5 border-t border-stone-100">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                    Ekstra &amp; Sabit Operasyon Giderleri
                  </p>
                  <span className="text-[11px] font-bold text-[var(--ns-accent-text,#9E7538)]">
                    +{kisiBasiEkstraUsd.toFixed(1)} $ / kişi
                  </span>
                </div>

                {eklenebilirHazirlar.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    {eklenebilirHazirlar.map((sec) => (
                      <button
                        key={sec.ad}
                        type="button"
                        onClick={() => hazirGiderEkle(sec)}
                        className="touch-manipulation px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-stone-50 hover:bg-[#141416] text-stone-600 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 transition cursor-pointer"
                      >
                        + {sec.ad}
                      </button>
                    ))}
                  </div>
                )}

                {/* GİDER LİSTESİ: KALAN YÜKSEKLİĞİ DOLDURUR, SAĞ SÜTUNLAR SABİT HİZALI */}
                <div className="flex-1 min-h-[120px] overflow-y-auto divide-y divide-stone-100 border border-stone-200/80 rounded-xl bg-white">
                  {ekstraGiderler.length === 0 ? (
                    <p className="p-6 text-center text-[11px] text-stone-400">
                      Kayıtlı ekstra gider kalemi yok. Yukarıdan hızlıca veya aşağıdan özel ekleyebilirsiniz.
                    </p>
                  ) : (
                    ekstraGiderler.map((kalem) => {
                      const doviz = kalem.doviz || "USD";
                      const tip = kalem.hesapTipi || "kisi-basi";
                      const sonrakiDoviz =
                        doviz === "USD" ? "SAR" : doviz === "SAR" ? "TL" : "USD";
                      return (
                        <div
                          key={kalem.id}
                          className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-stone-800 text-[11.5px] truncate">
                              {kalem.ad}
                            </p>
                            <span className="text-[10px] font-semibold text-[var(--ns-accent-text,#9E7538)]">
                              +{kalemKisiBasiUsd(kalem).toFixed(1)} $ / kişi
                            </span>
                          </div>

                          <div className="grid grid-cols-[68px_48px_84px_28px] items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={(kalem.orijinalTutar ?? kalem.tutarUsd) || ""}
                              onChange={(e) => {
                                const temiz = e.target.value.replace(",", ".");
                                giderGuncelle(
                                  kalem.id,
                                  "orijinalTutar",
                                  temiz === "" ? 0 : Number(temiz)
                                );
                              }}
                              className="w-full h-7 px-1.5 rounded-lg border border-stone-200 bg-white text-center font-bold text-[11px] tabular-nums focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                giderGuncelle(kalem.id, "doviz", sonrakiDoviz)
                              }
                              title="Para birimini değiştir (USD / SAR / TL)"
                              className="touch-manipulation w-full h-7 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[10.5px] text-center transition cursor-pointer"
                            >
                              {doviz}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                giderGuncelle(
                                  kalem.id,
                                  "hesapTipi",
                                  tip === "kisi-basi" ? "kafile-toplam" : "kisi-basi"
                                )
                              }
                              title={
                                tip === "kafile-toplam"
                                  ? `Kafile Toplam (÷${aktifKontenjan} kişi) — Kişi Başı yapmak için tıklayın`
                                  : "Kişi Başı — Kafile Toplam yapmak için tıklayın"
                              }
                              className={`touch-manipulation w-full h-7 rounded-lg font-bold text-[10.5px] text-center transition cursor-pointer whitespace-nowrap ${
                                tip === "kafile-toplam"
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                  : "bg-stone-100 hover:bg-stone-200 text-stone-700"
                              }`}
                            >
                              {tip === "kafile-toplam" ? "Toplam" : "Kişi Başı"}
                            </button>
                            <button
                              type="button"
                              onClick={() => giderSil(kalem.id)}
                              title="Gideri sil"
                              className="touch-manipulation w-7 h-7 inline-flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* YENİ ÖZEL GİDER EKLE — ÜSTTEKİ SÜTUNLARLA HİZALI */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 shrink-0">
                  <input
                    type="text"
                    placeholder="Yeni gider adı..."
                    value={yeniGiderAd}
                    onChange={(e) => setYeniGiderAd(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        ozelGiderEkle();
                      }
                    }}
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                  />
                  <div className="grid grid-cols-[68px_48px_84px_28px] items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <input
                      type="number"
                      min={0}
                      placeholder="Tutar"
                      value={yeniGiderTutar}
                      onChange={(e) => setYeniGiderTutar(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          ozelGiderEkle();
                        }
                      }}
                      className="w-full h-8 px-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-bold text-center tabular-nums focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setYeniGiderDoviz((d) =>
                          d === "USD" ? "SAR" : d === "SAR" ? "TL" : "USD"
                        )
                      }
                      className="touch-manipulation w-full h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10.5px] font-bold text-center transition cursor-pointer"
                    >
                      {yeniGiderDoviz}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setYeniGiderTip((t) =>
                          t === "kisi-basi" ? "kafile-toplam" : "kisi-basi"
                        )
                      }
                      className="touch-manipulation w-full h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10.5px] font-bold text-center transition cursor-pointer whitespace-nowrap"
                    >
                      {yeniGiderTip === "kafile-toplam" ? "Toplam" : "Kişi Başı"}
                    </button>
                    <button
                      type="button"
                      onClick={ozelGiderEkle}
                      title="Gideri ekle"
                      className="touch-manipulation w-7 h-8 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)] inline-flex items-center justify-center transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SAYFA GÖSTERGE NOKTALARI */}
        <div className="py-1.5 flex items-center justify-center gap-1.5 bg-white">
          {([0, 1] as const).map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSayfa(idx)}
              aria-label={idx === 0 ? "1. Sayfa: Genel" : "2. Sayfa: Giderler"}
              className={`touch-manipulation h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                sayfa === idx
                  ? "w-5 bg-[var(--ns-accent,#DFB468)]"
                  : "w-1.5 bg-stone-300 hover:bg-stone-400"
              }`}
            />
          ))}
        </div>

        {/* ALT BAR: SADECE İPTAL / KAYDET */}
        <div className="px-4 py-2.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onKapat}
            className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={kaydet}
            className="h-9 px-5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-zinc-800 transition"
          >
            <Check className="w-3.5 h-3.5" />
            Değişiklikleri Kaydet
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}