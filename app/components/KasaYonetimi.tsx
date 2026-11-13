"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";

interface Islem {
  id: number;
  tarih: string;
  tip: "Gelir" | "Gider";
  aciklama: string;
  tur: string;
  tutar: number;
  doviz: "USD" | "TL" | "SAR";
  yontem: string;
}

export default function KasaYonetimi() {
  const [altSekme, setAltSekme] = useState<"gecmis" | "yeni-islem">("gecmis");
  const [filtreTip, setFiltreTip] = useState<"Tümü" | "Gelir" | "Gider">("Tümü");
  const [filtreDoviz, setFiltreDoviz] = useState<"Tümü" | "USD" | "SAR" | "TL">("Tümü");
  const [arama, setArama] = useState("");
  const [kayitMesaji, setKayitMesaji] = useState("");

  const [tip, setTip] = useState<"Gelir" | "Gider">("Gelir");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState("Genel Kafile İşlemi");
  const [tutar, setTutar] = useState("");
  const [doviz, setDoviz] = useState<"USD" | "TL" | "SAR">("USD");
  const [yontem, setYontem] = useState("Havale / EFT");
  const [islemler, setIslemler] = useState<Islem[]>([]);
  const [yuklendi, setYuklendi] = useState(false);

  useEffect(() => {
    const kayitli = localStorage.getItem("nurusiyah_kasa_v2");
    if (kayitli) setIslemler(JSON.parse(kayitli));
    setYuklendi(true);
  }, []);

  useEffect(() => {
    if (yuklendi) {
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(islemler));
    }
  }, [islemler, yuklendi]);

  const islemEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aciklama.trim() || !tutar) return;

    const yeniIslem: Islem = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip,
      aciklama: aciklama.trim(),
      tur: tur.trim() || "Genel Kafile İşlemi",
      tutar: Number(tutar),
      doviz,
      yontem,
    };

    setIslemler([yeniIslem, ...islemler]);
    setAciklama("");
    setTutar("");
    setKayitMesaji(
      `${yeniIslem.tip} kaydı (${yeniIslem.tutar.toLocaleString("tr-TR")} ${
        yeniIslem.doviz
      }) kasaya işlendi.`
    );
    setTimeout(() => setKayitMesaji(""), 3500);
  };

  const islemSil = (id: number) => {
    setIslemler((prev) => prev.filter((item) => item.id !== id));
  };

  const tumunuTemizle = () => {
    if (window.confirm("Tüm kasa hareket geçmişini silmek istediğinize emin misiniz?")) {
      setIslemler([]);
    }
  };

  const toplamGelirUsd = islemler
    .filter((i) => i.tip === "Gelir" && i.doviz === "USD")
    .reduce((acc, item) => acc + item.tutar, 0);

  const toplamGiderUsd = islemler
    .filter((i) => i.tip === "Gider" && i.doviz === "USD")
    .reduce((acc, item) => acc + item.tutar, 0);

  const netSarBakiye = islemler
    .filter((i) => i.doviz === "SAR")
    .reduce((acc, i) => acc + (i.tip === "Gelir" ? i.tutar : -i.tutar), 0);

  const netTlBakiye = islemler
    .filter((i) => i.doviz === "TL")
    .reduce((acc, i) => acc + (i.tip === "Gelir" ? i.tutar : -i.tutar), 0);

  const filtrelenmisIslemler = islemler.filter((i) => {
    const tipUyumu = filtreTip === "Tümü" ? true : i.tip === filtreTip;
    const dovizUyumu = filtreDoviz === "Tümü" ? true : i.doviz === filtreDoviz;
    const aramaUyumu =
      i.aciklama.toLowerCase().includes(arama.toLowerCase()) ||
      i.tur.toLowerCase().includes(arama.toLowerCase()) ||
      i.yontem.toLowerCase().includes(arama.toLowerCase());
    return tipUyumu && dovizUyumu && aramaUyumu;
  });

  return (
    <div className="space-y-6">
      {/* ÜST ÖZET KARTLARI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" /> Toplam Tahsilat (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-stone-800">
            +{toplamGelirUsd.toLocaleString("tr-TR")} $
          </p>
          <p className="text-[11px] text-stone-400 mt-1.5">
            Kayıtlı tüm USD gelir hareketleri
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1.5">
            <ArrowUpRight className="w-4 h-4 text-red-600" /> Toplam Gider (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-red-600">
            -{toplamGiderUsd.toLocaleString("tr-TR")} $
          </p>
          <p className="text-[11px] text-stone-400 mt-1.5">
            Otel, uçak ve operasyon ödemeleri
          </p>
        </div>

        <div className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 shadow-xs">
          <p className="text-xs font-medium text-[#DFB468] flex items-center gap-1.5">
            <Wallet className="w-4 h-4" /> Net USD Kasa Bakiyesi
          </p>
          <p className="text-2xl font-bold mt-1 text-white">
            {(toplamGelirUsd - toplamGiderUsd).toLocaleString("tr-TR")} $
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
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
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
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "yeni-islem"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            + Yeni Tahsilat / Gider İşle
          </button>
        </div>

        {islemler.length > 0 && altSekme === "gecmis" && (
          <button
            type="button"
            onClick={tumunuTemizle}
            className="inline-flex items-center gap-1.5 text-xs text-red-600 hover:bg-red-50 border border-red-200 px-3.5 py-2 rounded-xl font-semibold transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Tüm Geçmişi Temizle
          </button>
        )}
      </div>

      {/* 1. SEKME: KASA HAREKET GEÇMİŞİ VE FİLTRELER */}
      {altSekme === "gecmis" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Açıklama, yolcu veya kafile ara..."
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-[#C59B52]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs">
                <Filter className="w-3.5 h-3.5 text-stone-500 ml-2 mr-1" />
                {(["Tümü", "Gelir", "Gider"] as const).map((secenek) => (
                  <button
                    key={secenek}
                    type="button"
                    onClick={() => setFiltreTip(secenek)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition ${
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
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition ${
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

          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-500 text-xs">
                  <tr>
                    <th className="p-4 font-medium">Tarih</th>
                    <th className="p-4 font-medium">Tür & Açıklama</th>
                    <th className="p-4 font-medium">İlgili Kafile</th>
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
                      <tr key={item.id} className="hover:bg-stone-50">
                        <td className="p-4 text-stone-500 text-xs whitespace-nowrap">
                          {item.tarih}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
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
                        <td className="p-4 text-stone-600 text-xs">{item.tur}</td>
                        <td className="p-4 text-stone-500 text-xs">{item.yontem}</td>
                        <td
                          className={`p-4 text-right font-bold whitespace-nowrap ${
                            item.tip === "Gelir" ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {item.tip === "Gelir" ? "+" : "-"}
                          {item.tutar.toLocaleString("tr-TR")} {item.doviz}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            type="button"
                            onClick={() => islemSil(item.id)}
                            title="Bu İşlemi Sil"
                            className="inline-flex items-center bg-white border border-red-200 hover:bg-red-50 text-red-600 p-1.5 rounded-lg text-xs transition"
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

      {/* 2. SEKME: FERAH VE HİZALI YENİ GELİR / GİDER GİRİŞ FORMU */}
      {altSekme === "yeni-islem" && (
        <form
          onSubmit={islemEkle}
          className="bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-xs max-w-4xl mx-auto space-y-6"
        >
          <div className="border-b border-stone-100 pb-4">
            <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
              <PlusCircle className="w-5 h-5 text-[#B88B4A]" /> Yeni Kasa Hareketi Ekle
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Tahsilat veya operasyon giderlerini döviz cinsine göre kasaya işleyin.
            </p>
          </div>

          {kayitMesaji && (
            <div className="bg-emerald-950 text-emerald-200 border border-emerald-700 p-3.5 rounded-xl flex items-center justify-between text-xs md:text-sm font-medium">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {kayitMesaji}
              </span>
              <button
                type="button"
                onClick={() => setAltSekme("gecmis")}
                className="underline font-bold text-emerald-300"
              >
                Geçmişi Gör →
              </button>
            </div>
          )}

          {/* İşlem Tipi Seçici Kartlar */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTip("Gelir")}
              className={`p-4 rounded-xl border text-left transition flex items-center justify-between ${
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

            <button
              type="button"
              onClick={() => setTip("Gider")}
              className={`p-4 rounded-xl border text-left transition flex items-center justify-between ${
                tip === "Gider"
                  ? "bg-red-950 text-red-200 border-red-800 shadow-xs"
                  : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
              }`}
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  - Gider / Ödeme
                </p>
                <p
                  className={`text-xs mt-0.5 ${
                    tip === "Gider" ? "text-red-300" : "text-stone-400"
                  }`}
                >
                  Otel, uçak ve diğer harcamalar
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 shrink-0" />
            </button>
          </div>

          {/* Sabit Yükseklikli (h-11) Eşit Hizalı Giriş Alanları */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                İşlem Açıklaması *
              </label>
              <input
                type="text"
                placeholder="Örn: Mekke Otel Ön Ödemesi / Ahmet Yılmaz Tahsilat"
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                İlgili Tur / Kafile
              </label>
              <input
                type="text"
                placeholder="Genel Kafile İşlemi"
                value={tur}
                onChange={(e) => setTur(e.target.value)}
                className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm bg-white"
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
                <option value="Nakit">Nakit (Elden)</option>
                <option value="Havale / EFT">Banka Havale / EFT</option>
                <option value="Kredi Kartı">Kredi Kartı</option>
                <option value="Tahsilat">Yolcu Tahsilatı</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Tutar *
              </label>
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={tutar}
                onChange={(e) => setTutar(e.target.value)}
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
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs md:text-sm font-medium transition"
            >
              Geçmişe Dön
            </button>
            <button
              type="submit"
              className="bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold py-2.5 px-6 rounded-xl text-xs md:text-sm transition shadow-xs"
            >
              Kasa Hareketini Kaydet
            </button>
          </div>
        </form>
      )}
    </div>
  );
}