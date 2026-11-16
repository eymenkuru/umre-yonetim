"use client";

import React, { useState } from "react";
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
} from "lucide-react";

export interface SabitGiderKalemi {
  id: string;
  ad: string;
  tutarUsd: number;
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

export default function TurHesaplayici({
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

  const sarToUsdOrani = usdKur > 0 ? sarKur / usdKur : 0.2666;
  const toplamOdaSar =
    mekkeGece * mekkeOdaGecelikSar + medineGece * medineOdaGecelikSar;
  const toplamOdaUsd = toplamOdaSar * sarToUsdOrani;

  const maliyet2Li = Math.round(ucakBiletiUsd + toplamOdaUsd / 2);
  const maliyet3Lu = Math.round(ucakBiletiUsd + toplamOdaUsd / 3);
  const maliyet4Lu = Math.round(ucakBiletiUsd + toplamOdaUsd / 4);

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
    setEkFiyatlarAcik(false);
  };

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
    setAltSekme("yeni");
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ad.trim()) return;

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
    };

    onTurKaydet(paket, duzenlenenId !== null);
    formuSifirla();
    setAltSekme("aktif");
  };

  return (
    <div className="space-y-6 animate-ns-enter">
      {/* ÜST ODAKLI ALT-SEKME ÇUBUĞU */}
      <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAltSekme("aktif")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "aktif"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Plane className="w-4 h-4" />
            Aktif Turlar ({turlar.length})
          </button>

          <button
            type="button"
            onClick={() => {
              if (duzenlenenId) formuSifirla();
              setAltSekme("yeni");
            }}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "yeni"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Calculator className="w-4 h-4" />
            {duzenlenenId ? "Turu Düzenle" : "+ Yeni Tur & Maliyet Hesapla"}
          </button>

          {silinenTurlar.length > 0 && (
            <button
              type="button"
              onClick={() => setAltSekme("arsiv")}
              className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
                altSekme === "arsiv"
                  ? "bg-stone-800 text-white shadow-xs"
                  : "text-stone-500 hover:bg-stone-100"
              }`}
            >
              <Trash2 className="w-4 h-4" />
              Silinenler ({silinenTurlar.length})
            </button>
          )}
        </div>
      </div>

      {/* 1. SEKME: AKTİF TURLAR */}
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
              const dolulukOrani = Math.min(
                100,
                Math.round((kayitliSayisi / tur.kontenjan) * 100)
              );

              return (
                <div
                  key={tur.id}
                  onClick={() => onTurDetayAc(tur.id)}
                  className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs hover:border-[#DFB468] hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="font-bold text-stone-800 text-base group-hover:text-[#9E7538] transition">
                          {tur.ad}
                        </h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#B88B4A]" />{" "}
                            {tur.baslangicTarihi}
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
                          className="touch-manipulation p-2 text-stone-500 hover:text-[#9E7538] hover:bg-stone-100 rounded-xl transition"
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
                            <Building2 className="w-3 h-3 text-[#B88B4A]" /> Mekke:{" "}
                            {tur.mekkeOtel}
                          </span>
                        )}
                        {tur.medineOtel && (
                          <span className="bg-stone-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-[#B88B4A]" /> Medine:{" "}
                            {tur.medineOtel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-stone-600 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-[#B88B4A]" /> {kayitliSayisi} /{" "}
                          {tur.kontenjan} Yolcu
                        </span>
                        <span className="text-[#9E7538]">%{dolulukOrani} Dolu</span>
                      </div>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#DFB468] to-[#C59B52] h-full rounded-full transition-all duration-300"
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
                      <span className="inline-flex items-center gap-0.5 text-[#9E7538] font-bold group-hover:translate-x-0.5 transition shrink-0">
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

      {/* 2. SEKME: TUR OLUŞTURMA VE MALİYET HESAPLAYICI */}
      {altSekme === "yeni" && (
        <form
          key="turlar-yeni"
          onSubmit={kaydet}
          className="animate-ns-enter bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-xs max-w-4xl mx-auto space-y-6"
        >
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
                <Calculator className="w-5 h-5 text-[#B88B4A]" />
                {duzenlenenId
                  ? "Tur Paketi ve Fiyatlarını Düzenle"
                  : "Yeni Tur Oluştur & Maliyet Hesapla"}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Uçak bileti ve gecelik otel tutarlarını girin; oda başına gerçek
                maliyetiniz canlı kurla otomatik hesaplansın.
              </p>
            </div>
            <span className="text-xs bg-stone-100 text-stone-600 px-3 py-1.5 rounded-xl font-semibold">
              1 USD = {usdKur.toFixed(2)}₺ • 1 SAR = {sarKur.toFixed(2)}₺
            </span>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              1. Kafile & Otel Bilgileri
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Tur / Kafile Adı *
                </label>
                <input
                  type="text"
                  placeholder="Örn: Ramazan 15 Günlük Özel Kafile"
                  value={ad}
                  onChange={(e) => setAd(e.target.value)}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-medium focus:outline-none focus:border-[#C59B52]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Gidiş Tarihi
                </label>
                <input
                  type="date"
                  value={baslangicTarihi}
                  onChange={(e) => setBaslangicTarihi(e.target.value)}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Mekke Oteli (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Elaf Kinda / Voco"
                  value={mekkeOtel}
                  onChange={(e) => setMekkeOtel(e.target.value)}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Medine Oteli (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Anwar Al Madinah"
                  value={medineOtel}
                  onChange={(e) => setMedineOtel(e.target.value)}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Mekke Gece
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={mekkeGece}
                    onChange={(e) => setMekkeGece(Number(e.target.value))}
                    className="w-full h-11 border border-stone-300 rounded-xl px-2.5 text-sm font-semibold text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Medine Gece
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={medineGece}
                    onChange={(e) => setMedineGece(Number(e.target.value))}
                    className="w-full h-11 border border-stone-300 rounded-xl px-2.5 text-sm font-semibold text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Kontenjan
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={kontenjan}
                    onChange={(e) => setKontenjan(Number(e.target.value))}
                    className="w-full h-11 border border-stone-300 rounded-xl px-2.5 text-sm font-semibold text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-stone-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              2. Birim Maliyet Girdileri
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Kişi Başı Uçak Bileti ($)
                </label>
                <input
                  type="number"
                  value={ucakBiletiUsd}
                  onChange={(e) => setUcakBiletiUsd(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Mekke Oda Gecelik (SAR)
                </label>
                <input
                  type="number"
                  value={mekkeOdaGecelikSar}
                  onChange={(e) => setMekkeOdaGecelikSar(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Medine Oda Gecelik (SAR)
                </label>
                <input
                  type="number"
                  value={medineOdaGecelikSar}
                  onChange={(e) => setMedineOdaGecelikSar(Number(e.target.value))}
                  className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-bold"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-stone-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              3. Hesaplanan Maliyetler & Satış Fiyatları ($)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-stone-700">2 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet2Li}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat2Li}
                  onChange={(e) => setFiyat2Li(Number(e.target.value))}
                  className="w-full h-11 border border-[#DFB468] rounded-xl px-3 bg-white text-base font-bold"
                />
                <p
                  className={`text-xs font-bold ${
                    fiyat2Li - maliyet2Li >= 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  Net Kâr: {fiyat2Li - maliyet2Li >= 0 ? "+" : ""}
                  {fiyat2Li - maliyet2Li}$ (≈{" "}
                  {Math.round((fiyat2Li - maliyet2Li) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-stone-700">3 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet3Lu}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat3Lu}
                  onChange={(e) => setFiyat3Lu(Number(e.target.value))}
                  className="w-full h-11 border border-[#DFB468] rounded-xl px-3 bg-white text-base font-bold"
                />
                <p
                  className={`text-xs font-bold ${
                    fiyat3Lu - maliyet3Lu >= 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  Net Kâr: {fiyat3Lu - maliyet3Lu >= 0 ? "+" : ""}
                  {fiyat3Lu - maliyet3Lu}$ (≈{" "}
                  {Math.round((fiyat3Lu - maliyet3Lu) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-stone-700">4 Kişilik Oda</span>
                  <span className="text-stone-500">Maliyet: {maliyet4Lu}$</span>
                </div>
                <input
                  type="number"
                  value={fiyat4Lu}
                  onChange={(e) => setFiyat4Lu(Number(e.target.value))}
                  className="w-full h-11 border border-[#DFB468] rounded-xl px-3 bg-white text-base font-bold"
                />
                <p
                  className={`text-xs font-bold ${
                    fiyat4Lu - maliyet4Lu >= 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  Net Kâr: {fiyat4Lu - maliyet4Lu >= 0 ? "+" : ""}
                  {fiyat4Lu - maliyet4Lu}$ (≈{" "}
                  {Math.round((fiyat4Lu - maliyet4Lu) * usdKur).toLocaleString("tr-TR")}₺)
                </p>
              </div>
            </div>

            {/* İSTEĞE BAĞLI ÇOCUK / BEBEK FİYATLARI & HOCA PRİMİ */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setEkFiyatlarAcik((p) => !p)}
                className="touch-manipulation inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E7538] hover:underline"
              >
                <Baby className="w-4 h-4" />
                Çocuk / Bebek Fiyatları & Kafile Hocası Primi (İsteğe Bağlı)
                {ekFiyatlarAcik ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {ekFiyatlarAcik && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Çocuk Fiyatı (2-11 Yaş) ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={fiyatCocuk}
                      onChange={(e) => setFiyatCocuk(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Bebek Fiyatı (0-2 Yaş) ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={fiyatBebek}
                      onChange={(e) => setFiyatBebek(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Hoca Kişi Başı Primi ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={hocaPrimUsd}
                      onChange={(e) => setHocaPrimUsd(Number(e.target.value))}
                      className="w-full h-10 border border-stone-300 rounded-xl px-3 bg-white text-sm font-bold"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={() => {
                formuSifirla();
                setAltSekme("aktif");
              }}
              className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs md:text-sm font-medium transition"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="touch-manipulation inline-flex items-center gap-2 bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold py-2.5 px-6 rounded-xl text-xs md:text-sm transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {duzenlenenId ? "Değişiklikleri Kaydet" : "Turu Yayınla ve Kaydet"}
            </button>
          </div>
        </form>
      )}

      {/* 3. SEKME: SİLİNEN TURLAR ARŞİVİ */}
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
              Yanlışlıkla sildiğiniz turları geri yükleyebilir veya kalıcı olarak
              kaldırabilirsiniz.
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
                  <span className="text-xs text-stone-500 block">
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