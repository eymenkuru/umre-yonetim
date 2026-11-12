"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  Wallet,
  Filter,
  Trash2,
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
  const [filtreTip, setFiltreTip] = useState<"Tümü" | "Gelir" | "Gider">("Tümü");
  const [tip, setTip] = useState<"Gelir" | "Gider">("Gelir");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState("Genel Kafile İşlemi");
  const [tutar, setTutar] = useState("");
  const [doviz, setDoviz] = useState<"USD" | "TL" | "SAR">("USD");
  const [yontem] = useState("Havale / EFT");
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
      aciklama,
      tur,
      tutar: Number(tutar),
      doviz,
      yontem,
    };

    setIslemler([yeniIslem, ...islemler]);
    setAciklama("");
    setTutar("");
  };

  // Tek bir işlemi silme (Üstteki toplam rakamlar anında güncellenir)
  const islemSil = (id: number) => {
    setIslemler((prev) => prev.filter((item) => item.id !== id));
  };

  // Deneme amaçlı girilen tüm kasa geçmişini tek tıkla sıfırlama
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

  const filtrelenmisIslemler = islemler.filter((i) =>
    filtreTip === "Tümü" ? true : i.tip === filtreTip
  );

  return (
    <div className="space-y-6">
      {/* ÜST ÖZET KARTLARI (İşlem silindiğinde anında güncellenir) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1">
            <ArrowDownLeft className="w-4 h-4 text-[#B88B4A]" /> Toplam Tahsilat (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-stone-800">
            +{toplamGelirUsd.toLocaleString("tr-TR")} $
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-xs font-medium text-stone-500 flex items-center gap-1">
            <ArrowUpRight className="w-4 h-4 text-red-600" /> Toplam Gider (USD)
          </p>
          <p className="text-2xl font-bold mt-1 text-red-600">
            -{toplamGiderUsd.toLocaleString("tr-TR")} $
          </p>
        </div>

        <div className="bg-[#141416] text-white p-5 rounded-2xl border border-zinc-800 shadow-sm">
          <p className="text-xs font-medium text-[#DFB468] flex items-center gap-1">
            <Wallet className="w-4 h-4" /> Net USD Kasa Bakiyesi
          </p>
          <p className="text-2xl font-bold mt-1 text-white">
            {(toplamGelirUsd - toplamGiderUsd).toLocaleString("tr-TR")} $
          </p>
        </div>
      </div>

      {/* YENİ KASA HAREKETİ EKLEME FORMU */}
      <form
        onSubmit={islemEkle}
        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4"
      >
        <h3 className="font-semibold text-stone-800 flex items-center gap-2 text-sm">
          <PlusCircle className="w-4 h-4 text-[#B88B4A]" /> Yeni Tahsilat veya Gider İşle
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={tip}
            onChange={(e) => setTip(e.target.value as "Gelir" | "Gider")}
            className={`border rounded-xl px-3 py-2 text-sm font-semibold ${
              tip === "Gelir"
                ? "border-[#DFB468] bg-[#FBF6EC] text-[#8C662E]"
                : "border-red-300 bg-red-50 text-red-800"
            }`}
          >
            <option value="Gelir">+ Gelir (Tahsilat)</option>
            <option value="Gider">- Gider (Ödeme)</option>
          </select>

          <input
            type="text"
            placeholder="Açıklama (Örn: Otel Ön Ödemesi)"
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            className="lg:col-span-2 border border-stone-300 rounded-xl px-3 py-2 text-sm"
            required
          />

          <input
            type="text"
            placeholder="İlgili Tur / Kafile"
            value={tur}
            onChange={(e) => setTur(e.target.value)}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
          />

          <div className="flex gap-1">
            <input
              type="number"
              placeholder="Tutar"
              value={tutar}
              onChange={(e) => setTutar(e.target.value)}
              className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm"
              required
            />
            <select
              value={doviz}
              onChange={(e) => setDoviz(e.target.value as "USD" | "TL" | "SAR")}
              className="border border-stone-300 rounded-xl px-2 py-2 text-sm bg-white font-medium"
            >
              <option value="USD">$</option>
              <option value="TL">₺</option>
              <option value="SAR">SAR</option>
            </select>
          </div>

          <button
            type="submit"
            className="bg-[#141416] hover:bg-zinc-800 text-[#DFB468] font-semibold py-2 px-4 rounded-xl text-sm transition"
          >
            Kaydet
          </button>
        </div>
      </form>

      {/* FİLTRE VE HAREKET TABLOSU */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-sm text-stone-800">Kasa Hareket Geçmişi</span>
          <div className="flex flex-wrap items-center gap-2">
            {islemler.length > 0 && (
              <button
                type="button"
                onClick={tumunuTemizle}
                className="inline-flex items-center gap-1 text-xs text-red-600 hover:bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl font-medium transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> Tüm Geçmişi Temizle
              </button>
            )}
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs">
              <Filter className="w-3.5 h-3.5 text-stone-500 ml-2 mr-1" />
              {(["Tümü", "Gelir", "Gider"] as const).map((secenek) => (
                <button
                  key={secenek}
                  onClick={() => setFiltreTip(secenek)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    filtreTip === secenek
                      ? "bg-[#141416] text-[#DFB468] shadow-sm"
                      : "text-stone-500 hover:text-stone-700"
                  }`}
                >
                  {secenek}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 text-xs">
              <tr>
                <th className="p-4 font-medium">Tarih</th>
                <th className="p-4 font-medium">Açıklama</th>
                <th className="p-4 font-medium">İlgili Kafile</th>
                <th className="p-4 font-medium">Yöntem</th>
                <th className="p-4 font-medium text-right">Tutar</th>
                <th className="p-4 font-medium text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtrelenmisIslemler.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-stone-400">
                    Henüz kasa hareketi girilmedi. Yukarıdan gelir veya gider ekleyebilirsiniz.
                  </td>
                </tr>
              ) : (
                filtrelenmisIslemler.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50">
                    <td className="p-4 text-stone-500 text-xs">{item.tarih}</td>
                    <td className="p-4 font-medium text-stone-800">{item.aciklama}</td>
                    <td className="p-4 text-stone-600 text-xs">{item.tur}</td>
                    <td className="p-4 text-stone-500 text-xs">{item.yontem}</td>
                    <td
                      className={`p-4 text-right font-bold ${
                        item.tip === "Gelir" ? "text-[#9E7538]" : "text-red-600"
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
  );
}