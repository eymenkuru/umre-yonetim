"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Check, X, Trash2, Receipt, Plus } from "lucide-react";
import { TurPaketi, SabitGiderKalemi, Umreci } from "./TurHesaplayici";
import OzelTarihSecici from "./OzelTarihSecici";
import { bildir } from "./BildirimKutusu";
import { buyukYaz } from "../lib/buyukHarf";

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

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const tabLineRef = useRef<HTMLSpanElement>(null);
  const dot0Ref = useRef<HTMLButtonElement>(null);
  const dot1Ref = useRef<HTMLButtonElement>(null);
  const dot0FillRef = useRef<HTMLSpanElement>(null);
  const dot1FillRef = useRef<HTMLSpanElement>(null);
  const ilkRenderRef = useRef<boolean>(true);
  const rafRef = useRef<number | null>(null);
  const touchRef = useRef<{
    x: number;
    y: number;
    time: number;
    kilit: "x" | "y" | null;
  } | null>(null);

  const gecisPozisyonuUygula = useCallback(
    (progress: number, animasyonlu: boolean) => {
      const gecis = animasyonlu
        ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      const noktaGecis = animasyonlu
        ? "width 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      const dolguGecis = animasyonlu
        ? "opacity 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";

      if (trackRef.current) {
        trackRef.current.style.transition = gecis;
        trackRef.current.style.transform = `translate3d(${-(progress * 50)}%, 0, 0)`;
      }

      const p = Math.max(0, Math.min(1, progress));
      if (tabLineRef.current) {
        tabLineRef.current.style.transition = gecis;
        tabLineRef.current.style.transform = `translate3d(${(p * 100).toFixed(2)}%, 0, 0)`;
      }
      if (dot0Ref.current) {
        dot0Ref.current.style.transition = noktaGecis;
        dot0Ref.current.style.width = `${(20 - p * 14).toFixed(2)}px`;
      }
      if (dot1Ref.current) {
        dot1Ref.current.style.transition = noktaGecis;
        dot1Ref.current.style.width = `${(6 + p * 14).toFixed(2)}px`;
      }
      if (dot0FillRef.current) {
        dot0FillRef.current.style.transition = dolguGecis;
        dot0FillRef.current.style.opacity = String(Number((1 - p).toFixed(3)));
      }
      if (dot1FillRef.current) {
        dot1FillRef.current.style.transition = dolguGecis;
        dot1FillRef.current.style.opacity = String(Number(p.toFixed(3)));
      }
    },
    []
  );

  useEffect(() => {
    gecisPozisyonuUygula(sayfa, !ilkRenderRef.current);
    ilkRenderRef.current = false;
  }, [sayfa, gecisPozisyonuUygula]);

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
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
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
      // eslint-disable-next-line react-hooks/purity -- Bu satır sadece kullanıcı işleminde / zamanlayıcıda çalışır, ekran çizilirken değil (yanlış alarm).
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
    e.stopPropagation();
    const hedef = e.target as HTMLElement;
    const aktifEl = document.activeElement as HTMLElement | null;
    if (
      aktifEl &&
      (aktifEl.tagName === "INPUT" ||
        aktifEl.tagName === "TEXTAREA" ||
        aktifEl.tagName === "SELECT") &&
      (aktifEl === hedef || aktifEl.contains(hedef))
    ) {
      touchRef.current = null;
      return;
    }
    touchRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
      kilit: null,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    const t = touchRef.current;
    if (!t) return;

    const dx = e.touches[0].clientX - t.x;
    const dy = e.touches[0].clientY - t.y;

    if (t.kilit === null) {
      if (Math.abs(dx) > 7 || Math.abs(dy) > 7) {
        t.kilit = Math.abs(dx) > Math.abs(dy) * 1.05 ? "x" : "y";
        if (t.kilit === "x" && document.activeElement instanceof HTMLElement) {
          const tag = document.activeElement.tagName;
          if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
            document.activeElement.blur();
          }
        }
      }
    }

    if (t.kilit !== "x") return;

    const genislik = Math.max(1, viewportRef.current?.clientWidth || 340);
    let progress = sayfa - dx / genislik;
    if (progress < 0) progress *= 0.2;
    else if (progress > 1) progress = 1 + (progress - 1) * 0.2;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      gecisPozisyonuUygula(progress, false);
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const t = touchRef.current;
    touchRef.current = null;
    if (!t || t.kilit === "y") return;

    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    const yatayMi =
      t.kilit === "x" ||
      (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.1);

    if (!yatayMi) {
      gecisPozisyonuUygula(sayfa, true);
      return;
    }

    const genislik = Math.max(1, viewportRef.current?.clientWidth || 340);
    const sure = Math.max(1, Date.now() - t.time);
    const hiz = Math.abs(dx) / sure;
    const hizliKaydirma = hiz > 0.22 && Math.abs(dx) > 20;
    const esik = Math.min(55, genislik * 0.16);
    const gecisYeterli = Math.abs(dx) > esik || hizliKaydirma;

    if (dx < 0 && gecisYeterli && sayfa === 0) {
      setSayfa(1);
    } else if (dx > 0 && gecisYeterli && sayfa === 1) {
      setSayfa(0);
    } else {
      gecisPozisyonuUygula(sayfa, true);
    }
  };

  const handleTouchCancel = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    touchRef.current = null;
    gecisPozisyonuUygula(sayfa, true);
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
      kontenjan: Math.max(1, Number(form.kontenjan) || tur.kontenjan || 45),
      donusTarihi: form.donusTarihi || hesaplananDonus || undefined,
      mekkeOtel: (form.mekkeOtel || "").trim(),
      medineOtel: (form.medineOtel || "").trim(),
      kilitliEkstraGiderler: hesaplanmisGiderler,
    });
    bildir(`"${form.ad.trim().toLocaleUpperCase("tr-TR")}" turu güncellendi.`);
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
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onTouchCancel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className="ns-duzenle-modal w-full max-w-2xl bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-ns-pop touch-pan-y"
      >
        {/* ÜST BAŞLIK */}
        <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-stone-400 leading-none">
              Tur Paketi Düzenleme
            </p>
            <h3 className="text-sm font-bold text-stone-900 truncate mt-0.5">
              {form.ad || "İsimsiz Tur"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onKapat}
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ŞIK SAYFA BAŞLIĞI SEKMELERİ (GENEL / GİDERLER) */}
        <div className="relative px-4 border-b border-stone-200/90 bg-stone-50/60 grid grid-cols-2">
          <button
            type="button"
            onClick={() => setSayfa(0)}
            className={`touch-manipulation py-2 px-2 text-xs sm:text-[13px] tracking-tight text-center transition-colors cursor-pointer ${
              sayfa === 0
                ? "font-bold text-stone-900"
                : "font-semibold text-stone-500 hover:text-stone-800"
            }`}
          >
            Genel Bilgiler &amp; Fiyat
          </button>
          <button
            type="button"
            onClick={() => setSayfa(1)}
            className={`touch-manipulation py-2 px-2 text-xs sm:text-[13px] tracking-tight text-center inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              sayfa === 1
                ? "font-bold text-stone-900"
                : "font-semibold text-stone-500 hover:text-stone-800"
            }`}
          >
            <span>Uçak &amp; Giderler</span>
            {ekstraGiderler.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                  sayfa === 1
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                    : "bg-stone-200/80 text-stone-600"
                }`}
              >
                {ekstraGiderler.length}
              </span>
            )}
          </button>

          <div className="pointer-events-none absolute bottom-0 left-4 right-4 h-[2.5px]">
            <span
              ref={tabLineRef}
              style={{ transform: "translate3d(0%, 0, 0)" }}
              className="block w-1/2 h-full rounded-full bg-[var(--ns-accent,#DFB468)] will-change-transform"
            />
          </div>
        </div>

        {/* İÇERİK — İKİ SAYFA YAN YANA CANLI KAYDIRMALI PAGER */}
        <div
          ref={viewportRef}
          className="text-xs h-[515px] sm:h-[490px] max-h-[78vh] sm:max-h-[72vh] overflow-hidden relative"
        >
          <div
            ref={trackRef}
            style={{ transform: "translate3d(0%, 0, 0)" }}
            className="flex w-[200%] h-full will-change-transform"
          >
            {/* SAYFA 1: GENEL */}
            <div className="w-1/2 shrink-0 h-full overflow-y-auto overscroll-contain px-4 py-3">
              <div className="space-y-3">
                {/* 1. TEMEL BİLGİLER & TARİH */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Kafile Bilgileri &amp; Tarihler
                  </p>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-9 sm:col-span-10">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
                        Tur / Kafile Adı *
                      </label>
                      <input
                        type="text"
                        autoCapitalize="characters"
                        value={form.ad}
                        onChange={(e) => setForm({ ...form, ad: buyukYaz(e) })}
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2.5 font-bold text-xs uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
                        Kontenjan
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder={String(tur.kontenjan || 45)}
                        value={form.kontenjan || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            // Kutu tamamen silinebilsin (yeni değer yazmak için); boş kalırsa kaydederken eski değer korunur
                            kontenjan: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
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
                        className="h-8.5"
                      />
                    </div>
                    <div>
                      <label className="flex items-center justify-between text-[10.5px] font-semibold text-stone-500 mb-1">
                        <span>Dönüş Tarihi</span>
                        {tarihUyumsuzMu && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({ ...form, donusTarihi: hesaplananDonus })
                            }
                            className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                          >
                            Eşitle ({hesaplananDonus})
                          </button>
                        )}
                      </label>
                      <OzelTarihSecici
                        value={form.donusTarihi || ""}
                        onChange={(val) => setForm({ ...form, donusTarihi: val })}
                        className="h-8.5"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. KONAKLAMA & BİRİM MALİYETLER */}
                <div className="space-y-2 pt-2.5 border-t border-stone-100">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Oteller &amp; Birim Maliyetler
                  </p>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-6">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
                        Mekke Oteli
                      </label>
                      <input
                        type="text"
                        placeholder="OTEL ADI..."
                        autoCapitalize="characters"
                        value={form.mekkeOtel || ""}
                        onChange={(e) => setForm({ ...form, mekkeOtel: buyukYaz(e) })}
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2.5 text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                        Mekke (SAR/G)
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
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>

                    <div className="col-span-6">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
                        Medine Oteli
                      </label>
                      <input
                        type="text"
                        placeholder="OTEL ADI..."
                        autoCapitalize="characters"
                        value={form.medineOtel || ""}
                        onChange={(e) => setForm({ ...form, medineOtel: buyukYaz(e) })}
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2.5 text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                        Medine (SAR/G)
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
                        className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. ODA SATIŞ FİYATLARI & ÇOCUK/BEBEK TARİFELERİ */}
                <div className="space-y-2 pt-2.5 border-t border-stone-100">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 truncate">
                      Oda Satış Fiyatları &amp; Çocuk / Bebek Tarifeleri ($)
                    </p>
                    {(ucretsizKisiPayi > 0 || primKisiPayi > 0) && (
                      <div className="flex items-center gap-1.5 text-[10px] font-medium text-stone-400 shrink-0 tabular-nums">
                        {ucretsizKisiPayi > 0 && (
                          <span>Ücretsiz +{Math.round(ucretsizKisiPayi)}$</span>
                        )}
                        {ucretsizKisiPayi > 0 && primKisiPayi > 0 && (
                          <span className="text-stone-300">•</span>
                        )}
                        {primKisiPayi > 0 && (
                          <span>Prim +{Math.round(primKisiPayi)}$</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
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
                          <label className="block text-[10.5px] font-semibold text-stone-500 mb-1">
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
                            className="w-full h-8.5 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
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
                            className="flex items-center justify-between text-[10px] text-stone-500 mt-1 px-0.5 leading-tight"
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
                            <div className="flex items-center justify-between text-[9.5px] text-stone-400 px-0.5 leading-tight">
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

                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 truncate">
                        Çocuk Mal. ($)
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
                        className="w-full h-8 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-1 truncate">
                        Bebek Mal. ($)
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
                        className="w-full h-8 border border-stone-200 rounded-xl px-2 text-center font-bold text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SAYFA 2: GİDERLER */}
            <div className="w-1/2 shrink-0 h-full overflow-y-auto overscroll-contain px-2.5 sm:px-4 py-2.5 sm:py-3 flex flex-col">
              <div className="flex flex-col flex-1 min-h-0 space-y-2.5 sm:space-y-3">
                {/* 1. UÇAK BİLETİ, HOCA PRİMİ & ÜCRETSİZ PAYI */}
                <div className="space-y-1.5 sm:space-y-2 shrink-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Uçak Bileti, Hoca Primi &amp; Ücretsiz Yolcu Payı
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    <div>
                      <label className="block text-[10px] sm:text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8 sm:h-9 border border-stone-200 rounded-xl px-1.5 sm:px-2 text-center font-bold text-[11px] sm:text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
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
                        className="w-full h-8 sm:h-9 border border-stone-200 rounded-xl px-1.5 sm:px-2 text-center font-bold text-[11px] sm:text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-[10.5px] font-semibold text-stone-500 mb-1 truncate">
                        {kayitliUcretsizler.length > 0
                          ? `Ücretsiz (${kayitliUcretsizler.length})`
                          : "Tahmini Ücretsiz"}
                      </label>
                      {kayitliUcretsizler.length > 0 ? (
                        <div className="w-full h-8 sm:h-9 border border-stone-300 rounded-xl px-1.5 sm:px-2 bg-stone-100 text-stone-700 font-bold text-[10.5px] sm:text-[11px] flex items-center justify-center truncate">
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
                          className="w-full h-8 sm:h-9 border border-stone-200 rounded-xl px-1.5 sm:px-2 text-center font-bold text-[11px] sm:text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. EKSTRA OPERASYON GİDERLERİ */}
                <div className="flex flex-col flex-1 min-h-0 space-y-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 truncate">
                      <Receipt className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                      <span className="truncate">Ekstra &amp; Sabit Operasyon Giderleri</span>
                    </p>
                    <span className="text-[10.5px] sm:text-[11px] font-bold text-[var(--ns-accent-text,#9E7538)] shrink-0">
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
                          className="touch-manipulation px-2 py-0.5 rounded-full text-[10px] sm:text-[10.5px] font-semibold bg-stone-50 hover:bg-[#141416] text-stone-600 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 transition cursor-pointer"
                        >
                          + {sec.ad}
                        </button>
                      ))}
                    </div>
                  )}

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
                            className="px-2 sm:px-3 py-1.5 sm:py-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 sm:gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-stone-800 text-[11px] sm:text-[11.5px] truncate leading-tight">
                                {kalem.ad}
                              </p>
                              <span className="text-[9.5px] sm:text-[10px] font-semibold text-stone-500 leading-tight block">
                                +{kalemKisiBasiUsd(kalem).toFixed(1)} $ / kişi
                              </span>
                            </div>

                            <div className="grid grid-cols-[52px_38px_68px_22px] sm:grid-cols-[68px_48px_84px_28px] items-center gap-1 sm:gap-1.5 shrink-0">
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
                                className="w-full h-7 px-1 sm:px-1.5 rounded-lg border border-stone-200 bg-white text-center font-bold text-[10.5px] sm:text-[11px] tabular-nums focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  giderGuncelle(kalem.id, "doviz", sonrakiDoviz)
                                }
                                title="Para birimini değiştir (USD / SAR / TL)"
                                className="touch-manipulation w-full h-7 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-[9.5px] sm:text-[10.5px] text-center transition cursor-pointer"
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
                                className={`touch-manipulation w-full h-7 rounded-lg font-bold text-[9.5px] sm:text-[10.5px] text-center transition cursor-pointer whitespace-nowrap ${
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
                                className="touch-manipulation w-full h-7 inline-flex items-center justify-center text-stone-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* YENİ ÖZEL GİDER EKLE */}
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 sm:gap-2 shrink-0">
                    <input
                      type="text"
                      placeholder="YENİ GİDER ADI..."
                      autoCapitalize="characters"
                      value={yeniGiderAd}
                      onChange={(e) => setYeniGiderAd(buyukYaz(e))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          ozelGiderEkle();
                        }
                      }}
                      className="w-full min-w-0 h-8 px-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                    <div className="grid grid-cols-[52px_38px_68px_22px] sm:grid-cols-[68px_48px_84px_28px] items-center gap-1 sm:gap-1.5 shrink-0">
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
                        className="w-full h-8 px-1 sm:px-1.5 rounded-lg border border-stone-200 bg-white text-[10.5px] sm:text-[11px] font-bold text-center tabular-nums focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setYeniGiderDoviz((d) =>
                            d === "USD" ? "SAR" : d === "SAR" ? "TL" : "USD"
                          )
                        }
                        className="touch-manipulation w-full h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[9.5px] sm:text-[10.5px] font-bold text-center transition cursor-pointer"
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
                        className="touch-manipulation w-full h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[9.5px] sm:text-[10.5px] font-bold text-center transition cursor-pointer whitespace-nowrap"
                      >
                        {yeniGiderTip === "kafile-toplam" ? "Toplam" : "Kişi Başı"}
                      </button>
                      <button
                        type="button"
                        onClick={ozelGiderEkle}
                        title="Gideri ekle"
                        className="touch-manipulation w-full h-8 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)] inline-flex items-center justify-center transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CANLI GEÇİŞLİ SAYFA GÖSTERGE NOKTALARI */}
        <div className="py-1.5 flex items-center justify-center gap-1.5 bg-white">
          <button
            ref={dot0Ref}
            type="button"
            onClick={() => setSayfa(0)}
            aria-label="1. Sayfa: Genel"
            style={{ width: "20px" }}
            className="touch-manipulation relative h-1.5 rounded-full bg-stone-300 overflow-hidden cursor-pointer"
          >
            <span
              ref={dot0FillRef}
              style={{ opacity: 1 }}
              className="absolute inset-0 rounded-full bg-[var(--ns-accent,#DFB468)]"
            />
          </button>
          <button
            ref={dot1Ref}
            type="button"
            onClick={() => setSayfa(1)}
            aria-label="2. Sayfa: Giderler"
            style={{ width: "6px" }}
            className="touch-manipulation relative h-1.5 rounded-full bg-stone-300 overflow-hidden cursor-pointer"
          >
            <span
              ref={dot1FillRef}
              style={{ opacity: 0 }}
              className="absolute inset-0 rounded-full bg-[var(--ns-accent,#DFB468)]"
            />
          </button>
        </div>

        {/* ALT BAR */}
        <div className="px-4 py-2.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onKapat}
            className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition cursor-pointer"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={kaydet}
            className="h-9 px-5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-zinc-800 transition cursor-pointer"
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