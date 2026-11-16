"use client";

import React, { useState, useEffect } from "react";
import {
  PlusCircle,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Calendar,
  FileText,
  BarChart3,
  PieChart,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import OzelSecici from "./OzelSecici";

export interface Islem {
  id: number;
  tarih: string;
  tip: "Gelir" | "Gider";
  kategori: string;
  aciklama: string;
  tur: string;
  tutar: number;
  doviz: "USD" | "SAR" | "TL";
  yontem: string;
}

interface Props {
  turlar: TurPaketi[];
  umreciler?: Umreci[];
  varsayilanDoviz?: "USD" | "SAR" | "TL";
  onKasaGuncelle?: (guncelListe: Islem[]) => void;
}

const GIDER_KATEGORILERI = [
  "Uçak Bileti Ödemesi",
  "Mekke / Medine Otel Ödemesi",
  "Transfer & Rehberlik",
  "Çanta / Hediye & Malzeme",
  "Vize & Sigorta",
  "Ofis / Genel Gider",
];

const GELIR_KATEGORILERI = [
  "Umreci Tur Tahsilatı",
  "Ekstra Hizmet / Vize Geliri",
  "Diğer Gelir",
];

export default function KasaYonetimi({
  turlar,
  umreciler = [],
  varsayilanDoviz = "USD",
  onKasaGuncelle,
}: Props) {
  const [altSekme, setAltSekme] = useState<"hareketler" | "rapor">("hareketler");
  const [islemler, setIslemler] = useState<Islem[]>([]);
  const [yuklendi, setYuklendi] = useState(false);

  const [tip, setTip] = useState<"Gelir" | "Gider">("Gider");
  const [kategori, setKategori] = useState<string>("Uçak Bileti Ödemesi");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState(
    turlar[0]?.ad ?? "Genel İşletme (Tur Bağımsız)"
  );
  const [tutar, setTutar] = useState<number>(0);
  const [doviz, setDoviz] = useState<"USD" | "SAR" | "TL">(varsayilanDoviz);
  const [yontem, setYontem] = useState("Nakit");

  useEffect(() => {
    setDoviz(varsayilanDoviz);
  }, [varsayilanDoviz]);

  useEffect(() => {
    const kayitli = localStorage.getItem("nurusiyah_kasa_v2");
    if (kayitli) {
      setIslemler(JSON.parse(kayitli));
    } else {
      setIslemler([]);
    }
    setYuklendi(true);
  }, []);

  const kasaKaydetVeBildir = (yeniListe: Islem[]) => {
    setIslemler(yeniListe);
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
    if (onKasaGuncelle) onKasaGuncelle(yeniListe);
  };

  const islemEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aciklama.trim() || tutar <= 0) return;

    const yeniIslem: Islem = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip,
      kategori,
      aciklama: aciklama.trim(),
      tur,
      tutar,
      doviz,
      yontem,
    };

    const guncel = [yeniIslem, ...islemler];
    kasaKaydetVeBildir(guncel);
    setAciklama("");
    setTutar(0);
  };

  const islemSil = (id: number) => {
    const guncel = islemler.filter((i) => i.id !== id);
    kasaKaydetVeBildir(guncel);
  };

  const usdGelir = islemler
    .filter((i) => i.tip === "Gelir" && i.doviz === "USD")
    .reduce((a, b) => a + b.tutar, 0);
  const usdGider = islemler
    .filter((i) => i.tip === "Gider" && i.doviz === "USD")
    .reduce((a, b) => a + b.tutar, 0);

  const tlGelir = islemler
    .filter((i) => i.tip === "Gelir" && i.doviz === "TL")
    .reduce((a, b) => a + b.tutar, 0);
  const tlGider = islemler
    .filter((i) => i.tip === "Gider" && i.doviz === "TL")
    .reduce((a, b) => a + b.tutar, 0);

  const sarGelir = islemler
    .filter((i) => i.tip === "Gelir" && i.doviz === "SAR")
    .reduce((a, b) => a + b.tutar, 0);
  const sarGider = islemler
    .filter((i) => i.tip === "Gider" && i.doviz === "SAR")
    .reduce((a, b) => a + b.tutar, 0);

  const netUsd = usdGelir - usdGider;
  const netTl = tlGelir - tlGider;
  const netSar = sarGelir - sarGider;

  const kategoriOzeti = Object.entries(
    islemler
      .filter((i) => i.tip === "Gider" && i.doviz === "USD")
      .reduce<Record<string, number>>((acc, item) => {
        const kat = item.kategori || "Diğer Gider";
        acc[kat] = (acc[kat] || 0) + item.tutar;
        return acc;
      }, {})
  ).sort((a, b) => b[1] - a[1]);

  if (!yuklendi) return null;

  return (
    <div className="space-y-6">
      {/* TUTARLI 3 ANA FİNANS ÖZET KARTI: NET KASA BAKİYESİ | TOPLAM GELİR | TOPLAM GİDER */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. KART: NET KASA DURUMU */}
        <div className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-[#DFB468] font-semibold">
                Net Kasa Bakiyesi (Mevcut)
              </p>
              <p className="text-2xl font-bold text-white mt-1">
                {netUsd.toLocaleString("tr-TR")} $
              </p>
            </div>
            <div className="p-2.5 bg-[#DFB468]/15 text-[#DFB468] border border-[#DFB468]/30 rounded-xl shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800 text-[11px] font-semibold">
            <span className="px-2 py-0.5 rounded-md bg-zinc-900 text-stone-300 border border-zinc-700/80">
              TL: {netTl >= 0 ? "+" : ""}
              {netTl.toLocaleString("tr-TR")} ₺
            </span>
            <span className="px-2 py-0.5 rounded-md bg-zinc-900 text-stone-300 border border-zinc-700/80">
              SAR: {netSar >= 0 ? "+" : ""}
              {netSar.toLocaleString("tr-TR")}
            </span>
          </div>
        </div>

        {/* 2. KART: TOPLAM GELİR & TAHSİLATLAR */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-stone-500 font-semibold">
                Toplam Gelir & Tahsilat
              </p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">
                +{usdGelir.toLocaleString("tr-TR")} $
              </p>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 text-[11px] font-semibold text-stone-500">
            <span>TL Gelir: +{tlGelir.toLocaleString("tr-TR")} ₺</span>
            {sarGelir > 0 && (
              <span>• SAR: +{sarGelir.toLocaleString("tr-TR")}</span>
            )}
          </div>
        </div>

        {/* 3. KART: TOPLAM GİDER & HARCAMALAR */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-stone-500 font-semibold">
                Toplam Gider & Maliyetler
              </p>
              <p className="text-2xl font-bold text-red-700 mt-1">
                -{usdGider.toLocaleString("tr-TR")} $
              </p>
            </div>
            <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded-xl shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 text-[11px] font-semibold text-stone-500">
            <span>TL Gider: -{tlGider.toLocaleString("tr-TR")} ₺</span>
            <span>• SAR Gider: -{sarGider.toLocaleString("tr-TR")}</span>
          </div>
        </div>
      </div>

      {/* ALT SEKME SEÇİCİ */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setAltSekme("hareketler")}
          className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "hareketler"
              ? "bg-[#141416] text-[#DFB468] shadow-xs"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          <FileText className="w-4 h-4" /> Kasa Hareketleri & İşlem Ekle
        </button>
        <button
          type="button"
          onClick={() => setAltSekme("rapor")}
          className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold transition ${
            altSekme === "rapor"
              ? "bg-[#141416] text-[#DFB468] shadow-xs"
              : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
          }`}
        >
          <BarChart3 className="w-4 h-4" /> Tur Finans & Kâr Raporu
        </button>
      </div>

      {altSekme === "rapor" ? (
        <div className="space-y-6">
          <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="border-b border-stone-100 pb-3">
              <h3 className="font-bold text-stone-800 text-base">
                Kafile Bazlı Ciro, Tahsilat ve Net Kâr Analizi (USD)
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Yolcu sözleşmeleri, tahsil edilen ödemeler ve kasadan o tura işlenen giderler karşılaştırılır.
              </p>
            </div>

            <div className="space-y-3">
              {turlar.map((t) => {
                const turYolculari = umreciler.filter((u) => u.turId === t.id);
                const sozlesmeCiro = turYolculari.reduce(
                  (a, b) => a + Number(b.toplamTutar || 0),
                  0
                );
                const tahsilEdilen = turYolculari.reduce(
                  (a, b) => a + Number(b.odenenTutar || 0),
                  0
                );
                const kalanAlacak = Math.max(0, sozlesmeCiro - tahsilEdilen);
                const turGiderleriUsd = islemler
                  .filter(
                    (i) =>
                      i.tip === "Gider" &&
                      i.doviz === "USD" &&
                      i.tur === t.ad &&
                      i.kategori !== "Ödeme İadesi"
                  )
                  .reduce((a, b) => a + b.tutar, 0);

                const tahminiNetKar = sozlesmeCiro - turGiderleriUsd;
                const tahsilatYuzde =
                  sozlesmeCiro > 0
                    ? Math.min(100, Math.round((tahsilEdilen / sozlesmeCiro) * 100))
                    : 0;

                return (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl bg-stone-50 border border-stone-200/90 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-stone-900 text-sm md:text-base">
                          {t.ad}
                        </h4>
                        <p className="text-xs text-stone-500">
                          {turYolculari.length} / {t.kontenjan} Kayıtlı Yolcu • Gidiş: {t.baslangicTarihi}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-xl text-xs font-bold ${
                          tahminiNetKar >= 0
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        Net Kâr: {tahminiNetKar >= 0 ? "+" : ""}
                        {tahminiNetKar.toLocaleString("tr-TR")} $
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                        <span className="text-stone-400 block">Toplam Ciro</span>
                        <span className="font-bold text-stone-800 text-sm">
                          {sozlesmeCiro.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                        <span className="text-stone-400 block">Tahsil Edilen</span>
                        <span className="font-bold text-emerald-700 text-sm">
                          {tahsilEdilen.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                        <span className="text-stone-400 block">Kalan Alacak</span>
                        <span className="font-bold text-amber-700 text-sm">
                          {kalanAlacak.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200">
                        <span className="text-stone-400 block">İşlenen Gider</span>
                        <span className="font-bold text-red-600 text-sm">
                          -{turGiderleriUsd.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-stone-500">
                        <span>Tahsilat Oranı</span>
                        <span>%{tahsilatYuzde}</span>
                      </div>
                      <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#DFB468] to-[#C59B52] rounded-full"
                          style={{ width: `${tahsilatYuzde}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {kategoriOzeti.length > 0 && (
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-3">
              <h3 className="font-bold text-stone-800 text-sm flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#B88B4A]" /> Gider Kategorileri Dağılımı (USD)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {kategoriOzeti.map(([katAdi, toplam]) => (
                  <div
                    key={katAdi}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-stone-700">{katAdi}</span>
                    <span className="font-bold text-red-700">
                      -{toplam.toLocaleString("tr-TR")} $
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <form
            onSubmit={islemEkle}
            className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4"
          >
            <h3 className="font-semibold text-stone-800 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#B88B4A]" /> Yeni Gelir / Gider Hareketi Ekle
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  İşlem Türü & Kategori
                </label>
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-4">
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "Gelir", label: "+ Gelir" },
                        { value: "Gider", label: "- Gider" },
                      ]}
                      seciliDeger={tip}
                      onDegistir={(val) => {
                        const yeniTip = val as "Gelir" | "Gider";
                        setTip(yeniTip);
                        setKategori(
                          yeniTip === "Gelir"
                            ? "Umreci Tur Tahsilatı"
                            : "Uçak Bileti Ödemesi"
                        );
                      }}
                    />
                  </div>
                  <div className="col-span-8">
                    <OzelSecici
                      compact={true}
                      secenekler={(
                        tip === "Gelir" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI
                      ).map((k) => ({ value: k, label: k }))}
                      seciliDeger={kategori}
                      onDegistir={(val) => setKategori(val)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  İlgili Kafile / Tur
                </label>
                <OzelSecici
                  compact={true}
                  secenekler={[
                    {
                      value: "Genel İşletme (Tur Bağımsız)",
                      label: "Genel İşletme (Tur Bağımsız)",
                    },
                    ...turlar.map((t) => ({ value: t.ad, label: t.ad })),
                  ]}
                  seciliDeger={tur}
                  onDegistir={(val) => setTur(val)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Açıklama *
                </label>
                <input
                  type="text"
                  placeholder="Örn: 45 Kişilik THY Uçak Ödemesi"
                  value={aciklama}
                  onChange={(e) => setAciklama(e.target.value)}
                  className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs focus:outline-none focus:border-[#C59B52]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Tutar & Para Birimi *
                </label>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="number"
                    min={1}
                    placeholder="0"
                    value={tutar || ""}
                    onChange={(e) => setTutar(Number(e.target.value))}
                    className="col-span-7 h-9 border border-stone-300 rounded-xl px-3 text-xs font-bold focus:outline-none focus:border-[#C59B52]"
                    required
                  />
                  <div className="col-span-5">
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "USD", label: "USD ($)" },
                        { value: "SAR", label: "SAR" },
                        { value: "TL", label: "TL (₺)" },
                      ]}
                      seciliDeger={doviz}
                      onDegistir={(val) => setDoviz(val as "USD" | "SAR" | "TL")}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Ödeme Yöntemi
                </label>
                <OzelSecici
                  compact={true}
                  secenekler={[
                    { value: "Nakit", label: "Nakit" },
                    { value: "Havale / EFT", label: "Havale / EFT" },
                    { value: "Kredi Kartı", label: "Kredi Kartı" },
                  ]}
                  seciliDeger={yontem}
                  onDegistir={(val) => setYontem(val)}
                />
              </div>

              <button
                type="submit"
                className="h-9 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] font-semibold px-4 rounded-xl text-xs transition shadow-xs"
              >
                + Kasaya İşle
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
              <h3 className="font-semibold text-stone-800 flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4 text-[#B88B4A]" /> Kasa Hareketleri ({islemler.length})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 text-xs">
                  <tr>
                    <th className="p-4">Tarih</th>
                    <th className="p-4">Kategori & Açıklama</th>
                    <th className="p-4">İlgili Tur</th>
                    <th className="p-4">Yöntem</th>
                    <th className="p-4">Tutar</th>
                    <th className="p-4 text-right">Sil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {islemler.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-stone-400">
                        Henüz kayıtlı bir kasa hareketi bulunmuyor.
                      </td>
                    </tr>
                  ) : (
                    islemler.map((item) => (
                      <tr key={item.id} className="hover:bg-stone-50">
                        <td className="p-4 text-stone-500 text-xs whitespace-nowrap">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" /> {item.tarih}
                          </span>
                        </td>
                        <td className="p-4">
                          {item.kategori && (
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 mb-1">
                              {item.kategori}
                            </span>
                          )}
                          <div className="font-medium text-stone-800">{item.aciklama}</div>
                        </td>
                        <td className="p-4 text-xs text-stone-500">{item.tur}</td>
                        <td className="p-4 text-xs">
                          <span className="bg-stone-100 px-2.5 py-1 rounded-md text-stone-700 font-medium">
                            {item.yontem}
                          </span>
                        </td>
                        <td
                          className={`p-4 font-bold whitespace-nowrap ${
                            item.tip === "Gelir" ? "text-[#9E7538]" : "text-red-700"
                          }`}
                        >
                          {item.tip === "Gelir" ? "+" : "-"}
                          {item.tutar.toLocaleString("tr-TR")} {item.doviz}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => islemSil(item.id)}
                            className="text-stone-400 hover:text-red-600 transition p-1"
                            title="Kaydı Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}