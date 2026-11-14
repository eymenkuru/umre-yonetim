"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  Wallet,
  Filter,
  Trash2,
  Search,
  CheckCircle2,
  Receipt,
  PieChart,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Users,
  RotateCcw,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import TurSecici from "./TurSecici";

export interface Islem {
  id: number;
  tarih: string;
  tip: "Gelir" | "Gider";
  kategori?: string;
  aciklama: string;
  tur: string;
  tutar: number;
  doviz: "USD" | "TL" | "SAR";
  yontem: string;
}

interface KasaProps {
  turlar?: TurPaketi[];
  umreciler?: Umreci[];
  varsayilanDoviz?: "USD" | "SAR" | "TL";
  onKasaGuncelle?: (yeniListe: Islem[]) => void;
}

const GIDER_KATEGORILERI = [
  "Uçak Bileti Ödemesi",
  "Mekke Otel Ödemesi",
  "Medine Otel Ödemesi",
  "Vize & Sigorta İşlemleri",
  "Çanta, İhram & Malzeme",
  "Transfer & Rehberlik",
  "Ofis & Genel Gider",
  "Diğer",
];

const GELIR_KATEGORILERI = [
  "Umreci Tur Tahsilatı",
  "Ekstra Hizmet / Vize Geliri",
  "Kapora / Ön Ödeme",
  "Diğer",
];

export default function KasaYonetimi({
  turlar = [],
  umreciler = [],
  varsayilanDoviz = "USD",
  onKasaGuncelle,
}: KasaProps) {
  const [altSekme, setAltSekme] = useState<"gecmis" | "yeni-islem" | "tur-kar">(
    "gecmis"
  );
  const [filtreTip, setFiltreTip] = useState<"Tümü" | "Gelir" | "Gider">("Tümü");
  const [filtreDoviz, setFiltreDoviz] = useState<"Tümü" | "USD" | "SAR" | "TL">(
    "Tümü"
  );
  const [filtreTur, setFiltreTur] = useState<string>("tumu");
  const [arama, setArama] = useState("");
  const [kayitMesaji, setKayitMesaji] = useState("");
  const [silinenSonIslem, setSilinenSonIslem] = useState<Islem | null>(null);
  const [acikDetayTur, setAcikDetayTur] = useState<string | null>(null);

  const [tip, setTip] = useState<"Gelir" | "Gider">("Gider");
  const [kategori, setKategori] = useState<string>("Uçak Bileti Ödemesi");
  const [ozelKategori, setOzelKategori] = useState<string>("");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState<string>(
    turlar[0]?.ad || "Genel İşletme / Ortak"
  );
  const [tutar, setTutar] = useState("");
  const [doviz, setDoviz] = useState<"USD" | "TL" | "SAR">(varsayilanDoviz);
  const [yontem, setYontem] = useState("Havale / EFT");
  const [islemler, setIslemler] = useState<Islem[]>([]);

  const aciklamaRef = useRef<HTMLInputElement>(null);
  const tutarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDoviz(varsayilanDoviz);
  }, [varsayilanDoviz]);

  useEffect(() => {
    try {
      const kayitli = localStorage.getItem("nurusiyah_kasa_v2");
      if (kayitli) {
        const parsed = JSON.parse(kayitli);
        if (Array.isArray(parsed)) setIslemler(parsed);
      }
    } catch {
      // Hata durumunda sessiz gec
    }
  }, []);

  useEffect(() => {
    if (turlar.length > 0 && tur === "Genel İşletme / Ortak") {
      setTur(turlar[0].ad);
    }
  }, [turlar, tur]);

  const degisikligiKaydet = (yeniListe: Islem[]) => {
    setIslemler(yeniListe);
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
    if (onKasaGuncelle) {
      onKasaGuncelle(yeniListe);
    }
  };

  const tipDegistir = (yeniTip: "Gelir" | "Gider") => {
    setTip(yeniTip);
    setKategori(
      yeniTip === "Gider" ? GIDER_KATEGORILERI[0] : GELIR_KATEGORILERI[0]
    );
    setOzelKategori("");
  };

  const islemEkle = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const sayisalTutar = Number(String(tutar).replace(",", "."));
    if (!sayisalTutar || isNaN(sayisalTutar) || sayisalTutar <= 0) return;

    const secilenKategori =
      kategori === "Diğer"
        ? ozelKategori.trim() || "Diğer İşlem"
        : kategori;

    const sonAciklama = aciklama.trim()
      ? `${secilenKategori} - ${aciklama.trim()}`
      : secilenKategori;

    const yeniIslem: Islem = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip,
      kategori: secilenKategori,
      aciklama: sonAciklama,
      tur: tur || "Genel İşletme / Ortak",
      tutar: sayisalTutar,
      doviz,
      yontem,
    };

    const guncelListe = [yeniIslem, ...islemler];
    degisikligiKaydet(guncelListe);

    setAciklama("");
    setTutar("");
    setOzelKategori("");
    setKayitMesaji(
      `${yeniIslem.tip} (${yeniIslem.tutar.toLocaleString("tr-TR")} ${
        yeniIslem.doviz
      }) "${yeniIslem.tur}" hesabına işlendi.`
    );
    setTimeout(() => setKayitMesaji(""), 4000);
    setTimeout(() => tutarRef.current?.focus(), 50);
  };

  const islemSil = (item: Islem) => {
    setSilinenSonIslem(item);
    const guncelListe = islemler.filter((i) => i.id !== item.id);
    degisikligiKaydet(guncelListe);
    setTimeout(() => {
      setSilinenSonIslem((mevcut) => (mevcut?.id === item.id ? null : mevcut));
    }, 6000);
  };

  const silinenIslemiGeriAl = () => {
    if (!silinenSonIslem) return;
    const guncelListe = [silinenSonIslem, ...islemler];
    degisikligiKaydet(guncelListe);
    setSilinenSonIslem(null);
    setKayitMesaji("Kasa hareketi geri yüklendi.");
    setTimeout(() => setKayitMesaji(""), 3000);
  };

  const tumunuTemizle = () => {
    if (
      window.confirm(
        "Tüm kasa hareket geçmişini silmek istediğinize emin misiniz?"
      )
    ) {
      degisikligiKaydet([]);
    }
  };

  const toplamGelirUsd = islemler
    .filter((i) => i.tip === "Gelir" && i.doviz === "USD")
    .reduce((acc, item) => acc + Number(item.tutar || 0), 0);

  const toplamGiderUsd = islemler
    .filter((i) => i.tip === "Gider" && i.doviz === "USD")
    .reduce((acc, item) => acc + Number(item.tutar || 0), 0);

  const netUsdBakiye = toplamGelirUsd - toplamGiderUsd;

  const netSarBakiye = islemler
    .filter((i) => i.doviz === "SAR")
    .reduce(
      (acc, i) =>
        acc + (i.tip === "Gelir" ? Number(i.tutar || 0) : -Number(i.tutar || 0)),
      0
    );

  const netTlBakiye = islemler
    .filter((i) => i.doviz === "TL")
    .reduce(
      (acc, i) =>
        acc + (i.tip === "Gelir" ? Number(i.tutar || 0) : -Number(i.tutar || 0)),
      0
    );

  const mevcutTurIsimleri = Array.from(
    new Set([
      ...turlar.map((t) => t.ad),
      ...islemler.map((i) => i.tur).filter(Boolean),
    ])
  );

  const filtrelenmisIslemler = islemler.filter((i) => {
    const tipUyumu = filtreTip === "Tümü" ? true : i.tip === filtreTip;
    const dovizUyumu = filtreDoviz === "Tümü" ? true : i.doviz === filtreDoviz;
    const turUyumu =
      filtreTur === "tumu"
        ? true
        : i.tur === filtreTur ||
          turlar.find((t) => String(t.id) === filtreTur)?.ad === i.tur;
    const aramaUyumu =
      i.aciklama.toLowerCase().includes(arama.toLowerCase()) ||
      i.tur.toLowerCase().includes(arama.toLowerCase()) ||
      (i.kategori || "").toLowerCase().includes(arama.toLowerCase());
    return tipUyumu && dovizUyumu && turUyumu && aramaUyumu;
  });

  return (
    <div className="space-y-6 animate-ns-enter">
      {/* KÖŞE TOAST BİLDİRİMİ */}
      {kayitMesaji && (
        <div className="animate-ns-toast fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="flex-1">{kayitMesaji}</span>
          <button
            type="button"
            onClick={() => setAltSekme("gecmis")}
            className="underline font-bold text-[#DFB468] shrink-0"
          >
            Gör →
          </button>
        </div>
      )}

      {/* GERİ AL (UNDO) BİLDİRİMİ */}
      {silinenSonIslem && (
        <div className="animate-ns-toast fixed bottom-24 left-4 z-50 bg-[#141416] text-stone-200 border border-[#DFB468] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs md:text-sm font-medium">
          <span>Kasa hareketi silindi.</span>
          <button
            type="button"
            onClick={silinenIslemiGeriAl}
            className="inline-flex items-center gap-1 bg-[#DFB468] text-[#111113] px-3 py-1 rounded-xl text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Geri Al
          </button>
        </div>
      )}

      {/* ÜST ÖZET KARTLARI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" /> Toplam Gelir /
            Tahsilat (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-emerald-700">
            +{toplamGelirUsd.toLocaleString("tr-TR")} $
          </p>
          <p className="text-[11px] text-stone-400 mt-1.5">
            Yolcu ödemeleri ve diğer tahsilatlar
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4 text-red-600" /> Toplam Gider /
            Harcama (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-red-600">
            -{toplamGiderUsd.toLocaleString("tr-TR")} $
          </p>
          <p className="text-[11px] text-stone-400 mt-1.5">
            Uçak bileti, otel, vize ve malzeme ödemeleri
          </p>
        </div>

        <div className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 shadow-xs">
          <p className="text-xs font-medium text-[#DFB468] flex items-center gap-1.5">
            <Wallet className="w-4 h-4" /> Gerçek Net USD Kasa / Kâr
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              netUsdBakiye >= 0 ? "text-white" : "text-red-400"
            }`}
          >
            {netUsdBakiye >= 0 ? "+" : ""}
            {netUsdBakiye.toLocaleString("tr-TR")} $
          </p>
          <div className="flex items-center gap-3 text-[11px] text-stone-400 mt-1.5">
            <span>SAR Net: {netSarBakiye.toLocaleString("tr-TR")} SAR</span>
            <span>•</span>
            <span>TL Net: {netTlBakiye.toLocaleString("tr-TR")} ₺</span>
          </div>
        </div>
      </div>

      {/* ÜST ODAKLI ALT-SEKME ÇUBUĞU */}
      <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAltSekme("gecmis")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "gecmis"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Receipt className="w-4 h-4" />
            Kasa Hareket Geçmişi ({islemler.length})
          </button>

          <button
            type="button"
            onClick={() => setAltSekme("yeni-islem")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "yeni-islem"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            + Yeni Gider / Tahsilat İşle
          </button>

          <button
            type="button"
            onClick={() => setAltSekme("tur-kar")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "tur-kar"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <PieChart className="w-4 h-4" />
            Detaylı Tur Finans & Kâr Raporu
          </button>
        </div>

        {islemler.length > 0 && altSekme === "gecmis" && (
          <button
            type="button"
            onClick={tumunuTemizle}
            className="touch-manipulation inline-flex items-center gap-1.5 text-xs text-red-600 hover:bg-red-50 border border-red-200 px-3.5 py-2 rounded-xl font-semibold transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Tüm Geçmişi Temizle
          </button>
        )}
      </div>

      {/* 1. SEKME: KASA HAREKET GEÇMİŞİ VE FİLTRELER */}
      {altSekme === "gecmis" && (
        <div key="gecmis" className="space-y-4 animate-ns-enter">
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Açıklama, kategori veya kafile ara..."
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-[#C59B52]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-56">
                <TurSecici
                  turlar={turlar}
                  seciliDeger={filtreTur}
                  onDegistir={(val) => setFiltreTur(val)}
                  tumunuGoster={true}
                  tumuEtiketi="Tüm Turlar / Kafileler"
                  genelIsletmeGoster={true}
                  compact={true}
                />
              </div>

              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs">
                <Filter className="w-3.5 h-3.5 text-stone-500 ml-2 mr-1" />
                {(["Tümü", "Gelir", "Gider"] as const).map((secenek) => (
                  <button
                    key={secenek}
                    type="button"
                    onClick={() => setFiltreTip(secenek)}
                    className={`touch-manipulation px-3 py-1 rounded-lg font-semibold transition ${
                      filtreTip === secenek
                        ? "bg-[#141416] text-[#DFB468] shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {secenek}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs">
                {(["Tümü", "USD", "SAR", "TL"] as const).map((dSecenek) => (
                  <button
                    key={dSecenek}
                    type="button"
                    onClick={() => setFiltreDoviz(dSecenek)}
                    className={`touch-manipulation px-2.5 py-1 rounded-lg font-semibold transition ${
                      filtreDoviz === dSecenek
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    {dSecenek}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MOBİL KART GÖRÜNÜMÜ (md:hidden) */}
          <div className="md:hidden space-y-2.5">
            {filtrelenmisIslemler.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center text-stone-400 text-sm">
                Bu filtreye uygun kasa hareketi bulunmuyor.
              </div>
            ) : (
              filtrelenmisIslemler.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          item.tip === "Gelir"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {item.tip}
                      </span>
                      <span className="text-[11px] text-stone-400">{item.tarih}</span>
                    </div>
                    <p className="font-bold text-stone-800 text-xs truncate">
                      {item.aciklama}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {item.tur} • {item.yontem}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-bold text-sm whitespace-nowrap ${
                        item.tip === "Gelir" ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {item.tip === "Gelir" ? "+" : "-"}
                      {Number(item.tutar).toLocaleString("tr-TR")} {item.doviz}
                    </span>
                    <button
                      type="button"
                      onClick={() => islemSil(item)}
                      className="touch-manipulation p-1.5 rounded-lg border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* MASAÜSTÜ TABLO GÖRÜNÜMÜ (hidden md:block) */}
          <div className="hidden md:block bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-500 text-xs">
                  <tr>
                    <th className="p-4 font-medium">Tarih</th>
                    <th className="p-4 font-medium">Kategori & Açıklama</th>
                    <th className="p-4 font-medium">İlgili Tur / Kafile</th>
                    <th className="p-4 font-medium">Ödeme Yöntemi</th>
                    <th className="p-4 font-medium text-right">Tutar</th>
                    <th className="p-4 font-medium text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filtrelenmisIslemler.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-stone-400">
                        Bu filtreye uygun kasa hareketi bulunmuyor.
                      </td>
                    </tr>
                  ) : (
                    filtrelenmisIslemler.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-50 transition-colors">
                        <td className="p-4 text-stone-500 text-xs whitespace-nowrap">
                          {item.tarih}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                                item.tip === "Gelir"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}
                            >
                              {item.tip}
                            </span>
                            <span className="font-semibold text-stone-800">
                              {item.aciklama}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 text-xs font-medium">
                            {item.tur}
                          </span>
                        </td>
                        <td className="p-4 text-stone-500 text-xs">{item.yontem}</td>
                        <td
                          className={`p-4 text-right font-bold whitespace-nowrap ${
                            item.tip === "Gelir" ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {item.tip === "Gelir" ? "+" : "-"}
                          {Number(item.tutar).toLocaleString("tr-TR")} {item.doviz}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => islemSil(item)}
                            title="Bu İşlemi Sil"
                            className="touch-manipulation inline-flex items-center bg-white border border-red-200 hover:bg-red-50 text-red-600 p-1.5 rounded-lg text-xs transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. SEKME: KLAVYE ODAKLI YENİ GELİR / GİDER FORMU */}
      {altSekme === "yeni-islem" && (
        <form
          key="yeni-islem"
          onSubmit={islemEkle}
          className="animate-ns-enter bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-xs max-w-4xl mx-auto space-y-6"
        >
          <div className="border-b border-stone-100 pb-4">
            <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
              <PlusCircle className="w-5 h-5 text-[#B88B4A]" /> Yeni Kasa
              Hareketi Ekle
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Tutarı girip <strong>Enter</strong> tuşuna basarak hareketi doğrudan
              kaydedebilirsiniz.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => tipDegistir("Gider")}
              className={`touch-manipulation p-4 rounded-xl border text-left transition flex items-center justify-between ${
                tip === "Gider"
                  ? "bg-red-950 text-red-200 border-red-800 shadow-xs"
                  : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  - Gider / Harcama
                </p>
                <p
                  className={`text-xs mt-0.5 ${
                    tip === "Gider" ? "text-red-300" : "text-stone-400"
                  }`}
                >
                  Uçak bileti, otel, çanta, vize ödemeleri
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => tipDegistir("Gelir")}
              className={`touch-manipulation p-4 rounded-xl border text-left transition flex items-center justify-between ${
                tip === "Gelir"
                  ? "bg-[#141416] text-[#DFB468] border-[#141416] shadow-xs"
                  : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  + Gelir / Tahsilat
                </p>
                <p
                  className={`text-xs mt-0.5 ${
                    tip === "Gelir" ? "text-stone-300" : "text-stone-400"
                  }`}
                >
                  Kasaya giren ödemeler
                </p>
              </div>
              <ArrowDownLeft className="w-5 h-5 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Hangi Tur / Kafile İçin? *
              </label>
              <TurSecici
                turlar={turlar}
                umreciler={umreciler}
                seciliDeger={tur}
                onDegistir={(val) => {
                  if (val === "Genel İşletme / Ortak") {
                    setTur("Genel İşletme / Ortak");
                  } else {
                    const secilenTurObj = turlar.find((t) => String(t.id) === val);
                    setTur(secilenTurObj ? secilenTurObj.ad : val);
                  }
                }}
                genelIsletmeGoster={true}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                İşlem Türü / Kategorisi *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm bg-white font-semibold"
              >
                {(tip === "Gider" ? GIDER_KATEGORILERI : GELIR_KATEGORILERI).map(
                  (kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  )
                )}
              </select>
            </div>

            {kategori === "Diğer" && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#9E7538] mb-1.5">
                  Diğer İşlem Türünü Yazın *
                </label>
                <input
                  type="text"
                  placeholder="Örn: Zemzem Bidonu Ödemesi / Reklam Gideri"
                  value={ozelKategori}
                  onChange={(e) => setOzelKategori(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      aciklamaRef.current?.focus();
                    }
                  }}
                  className="w-full h-11 border border-[#DFB468] rounded-xl px-3.5 text-sm focus:outline-none"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Ek Açıklama / Not (İsteğe Bağlı)
              </label>
              <input
                ref={aciklamaRef}
                type="text"
                placeholder="Örn: THY 25 Kişilik Grup Blokesi / 1. Taksit"
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    tutarRef.current?.focus();
                  }
                }}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Ödeme Yöntemi
              </label>
              <select
                value={yontem}
                onChange={(e) => setYontem(e.target.value)}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm bg-stone-50 font-medium"
              >
                <option value="Havale / EFT">Banka Havale / EFT</option>
                <option value="Nakit">Nakit (Elden)</option>
                <option value="Kredi Kartı">Kredi Kartı</option>
                <option value="Tahsilat">Yolcu Tahsilatı</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Tutar *
              </label>
              <input
                ref={tutarRef}
                type="number"
                step="any"
                min="0.01"
                autoFocus
                placeholder="Örn: 10000"
                value={tutar}
                onChange={(e) => setTutar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    islemEkle();
                  }
                }}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-bold focus:outline-none focus:border-[#C59B52]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Para Birimi (Döviz)
              </label>
              <select
                value={doviz}
                onChange={(e) => setDoviz(e.target.value as "USD" | "TL" | "SAR")}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm bg-stone-50 font-bold"
              >
                <option value="USD">USD ($) - Amerikan Doları</option>
                <option value="SAR">SAR - Suudi Riyali</option>
                <option value="TL">TRY (₺) - Türk Lirası</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setAltSekme("gecmis")}
              className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs md:text-sm font-medium transition"
            >
              Geçmişe Dön
            </button>
            <button
              type="submit"
              className="touch-manipulation bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold py-2.5 px-6 rounded-xl text-xs md:text-sm transition shadow-xs"
            >
              Kasa Hareketini Kaydet
            </button>
          </div>
        </form>
      )}

      {/* 3. SEKME: DETAYLI TUR BAZLI FİNANSAL ANALİZ & NET KÂR RAPORU */}
      {altSekme === "tur-kar" && (
        <div key="tur-kar" className="space-y-5 animate-ns-enter">
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4 mb-5">
              <div>
                <h3 className="font-bold text-stone-800 text-base flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#B88B4A]" /> Kafile & Tur
                  Bazlı Detaylı Finansal Analiz (USD)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Her turun beklenen paket cirosu, kasaya giren tahsilatlar,
                  yolculardan kalan alacaklar ve kategori bazlı gider dağılımı
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAltSekme("yeni-islem")}
                className="touch-manipulation bg-[#141416] text-[#DFB468] px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-zinc-800 transition"
              >
                + Gider / Gelir Ekle
              </button>
            </div>

            <div className="space-y-5">
              {mevcutTurIsimleri.map((turAdi) => {
                const ilgiliTurObj = turlar.find((t) => t.ad === turAdi);
                const turYolculari = ilgiliTurObj
                  ? umreciler.filter((u) => u.turId === ilgiliTurObj.id)
                  : [];

                const beklenenPaketCirosu = turYolculari.reduce(
                  (acc, u) => acc + Number(u.toplamTutar || 0),
                  0
                );
                const yolcuOdenenToplam = turYolculari.reduce(
                  (acc, u) => acc + Number(u.odenenTutar || 0),
                  0
                );
                const yolcuKalanAlacak = Math.max(
                  0,
                  beklenenPaketCirosu - yolcuOdenenToplam
                );

                const turIslemleri = islemler.filter((i) => i.tur === turAdi);
                const kasaGelirUsd = turIslemleri
                  .filter((i) => i.tip === "Gelir" && i.doviz === "USD")
                  .reduce((a, b) => a + Number(b.tutar || 0), 0);
                const kasaGiderUsd = turIslemleri
                  .filter((i) => i.tip === "Gider" && i.doviz === "USD")
                  .reduce((a, b) => a + Number(b.tutar || 0), 0);

                const gercekNetKar = kasaGelirUsd - kasaGiderUsd;
                const tahminiNihaiKar =
                  (beklenenPaketCirosu > 0 ? beklenenPaketCirosu : kasaGelirUsd) -
                  kasaGiderUsd;

                const karMarjiYuzde =
                  kasaGelirUsd > 0
                    ? Math.round((gercekNetKar / kasaGelirUsd) * 100)
                    : 0;

                const kategoriHaritalama: Record<string, number> = {};
                turIslemleri
                  .filter((i) => i.tip === "Gider" && i.doviz === "USD")
                  .forEach((g) => {
                    const katAdi = g.kategori || "Genel Gider";
                    kategoriHaritalama[katAdi] =
                      (kategoriHaritalama[katAdi] || 0) + Number(g.tutar || 0);
                  });

                const kategoriListesi = Object.entries(kategoriHaritalama).sort(
                  (a, b) => b[1] - a[1]
                );

                const detayAcik = acikDetayTur === turAdi;

                return (
                  <div
                    key={turAdi}
                    className="p-5 md:p-6 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-900 text-base">
                            {turAdi}
                          </h4>
                          {ilgiliTurObj && (
                            <span className="inline-flex items-center gap-1 text-xs bg-white border border-stone-200 px-2.5 py-0.5 rounded-lg text-stone-600 font-semibold">
                              <Users className="w-3.5 h-3.5 text-[#B88B4A]" />{" "}
                              {turYolculari.length} / {ilgiliTurObj.kontenjan}{" "}
                              Yolcu
                            </span>
                          )}
                        </div>
                        {ilgiliTurObj && (
                          <p className="text-xs text-stone-500 mt-0.5">
                            Gidiş: {ilgiliTurObj.baslangicTarihi} •{" "}
                            {ilgiliTurObj.mekkeGece}G Mekke +{" "}
                            {ilgiliTurObj.medineGece}G Medine
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                            gercekNetKar >= 0
                              ? "bg-emerald-950 text-emerald-300 border-emerald-800"
                              : "bg-red-950 text-red-300 border-red-800"
                          }`}
                        >
                          Mevcut Kasa Net: {gercekNetKar >= 0 ? "+" : ""}
                          {gercekNetKar.toLocaleString("tr-TR")} $ (%{karMarjiYuzde})
                        </div>

                        {ilgiliTurObj && (
                          <div className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#141416] text-[#DFB468] border border-zinc-800">
                            Alacaklar Dahil Tahmini Kâr:{" "}
                            {tahminiNihaiKar >= 0 ? "+" : ""}
                            {tahminiNihaiKar.toLocaleString("tr-TR")} $
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-white border border-stone-200/80">
                        <span className="text-stone-500 block">
                          Toplam Sözleşme Cirosu
                        </span>
                        <span className="font-bold text-stone-800 text-base mt-0.5 block">
                          {beklenenPaketCirosu.toLocaleString("tr-TR")} $
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-stone-200/80">
                        <span className="text-stone-500 block">
                          Kasaya Giren Tahsilat
                        </span>
                        <span className="font-bold text-emerald-700 text-base mt-0.5 block">
                          +{kasaGelirUsd.toLocaleString("tr-TR")} $
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-stone-200/80">
                        <span className="text-stone-500 block">
                          Yolculardan Kalan Alacak
                        </span>
                        <span className="font-bold text-amber-700 text-base mt-0.5 block">
                          {yolcuKalanAlacak.toLocaleString("tr-TR")} $
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-stone-200/80">
                        <span className="text-stone-500 block">
                          Toplam Maliyet / Gider
                        </span>
                        <span className="font-bold text-red-600 text-base mt-0.5 block">
                          -{kasaGiderUsd.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                    </div>

                    {kategoriListesi.length > 0 && (
                      <div className="bg-white p-4 rounded-xl border border-stone-200/80 space-y-2.5">
                        <p className="text-xs font-bold text-stone-700">
                          Gider Kalemleri Dağılımı (Maliyet Kırılımı)
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {kategoriListesi.map(([katAdi, katTutar]) => {
                            const oran =
                              kasaGiderUsd > 0
                                ? Math.round((katTutar / kasaGiderUsd) * 100)
                                : 0;
                            return (
                              <div key={katAdi} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="font-medium text-stone-700">
                                    {katAdi}
                                  </span>
                                  <span className="font-bold text-red-600">
                                    -{katTutar.toLocaleString("tr-TR")} $ (%{oran})
                                  </span>
                                </div>
                                <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                                  <div
                                    className="bg-red-500 h-full rounded-full transition-all duration-300"
                                    style={{ width: `${oran}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-1">
                      <span className="text-xs text-stone-400">
                        Bu tura ait toplam {turIslemleri.length} kasa hareketi
                        kayıtlı
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAcikDetayTur(detayAcik ? null : turAdi)
                        }
                        className="touch-manipulation inline-flex items-center gap-1 text-xs font-bold text-[#9E7538] hover:underline"
                      >
                        {detayAcik ? (
                          <>
                            Hareket Listesini Gizle{" "}
                            <ChevronUp className="w-4 h-4" />
                          </>
                        ) : (
                          <>
                            Tüm Hareket Dökümünü Göster{" "}
                            <ChevronDown className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>

                    {detayAcik && (
                      <div className="animate-ns-pop bg-white rounded-xl border border-stone-200 overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-stone-100 text-stone-600">
                            <tr>
                              <th className="p-2.5">Tarih</th>
                              <th className="p-2.5">Açıklama</th>
                              <th className="p-2.5">Yöntem</th>
                              <th className="p-2.5 text-right">Tutar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {turIslemleri.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="p-4 text-center text-stone-400"
                                >
                                  Henüz kayıtlı hareket yok.
                                </td>
                              </tr>
                            ) : (
                              turIslemleri.map((h) => (
                                <tr key={h.id}>
                                  <td className="p-2.5 text-stone-500">
                                    {h.tarih}
                                  </td>
                                  <td className="p-2.5 font-semibold text-stone-800">
                                    {h.aciklama}
                                  </td>
                                  <td className="p-2.5 text-stone-500">
                                    {h.yontem}
                                  </td>
                                  <td
                                    className={`p-2.5 text-right font-bold ${
                                      h.tip === "Gelir"
                                        ? "text-emerald-700"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {h.tip === "Gelir" ? "+" : "-"}
                                    {Number(h.tutar).toLocaleString("tr-TR")}{" "}
                                    {h.doviz}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}