"use client";

import React, { useState } from "react";
import {
  Calculator,
  Save,
  Plane,
  Building2,
  Coins,
  Users,
  Lock,
  Unlock,
  Calendar,
  MapPin,
  Edit3,
  Eye,
  X,
  Trash2,
  RotateCcw,
  Plus,
} from "lucide-react";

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
}

export interface Umreci {
  id: number;
  adSoyad: string;
  tcNo: string;
  telefon: string;
  turId: number;
  odaTipi: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  pasaportNo: string;
  pasaportTeslim: boolean;
  vizeDurumu: "Onaylandı" | "Bekliyor" | "Başvurulmadı";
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
  onTurKaydet: (tur: TurPaketi, duzenlemeMi: boolean) => void;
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
  const [altSekme, setAltSekme] = useState<"liste" | "hesaplayici" | "cop">("liste");
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);

  const [turAdi, setTurAdi] = useState("");
  const [baslangicTarihi, setBaslangicTarihi] = useState("2026-12-15");
  const [mekkeOtel, setMekkeOtel] = useState("");
  const [medineOtel, setMedineOtel] = useState("");
  const [mekkeGece, setMekkeGece] = useState(12);
  const [medineGece, setMedineGece] = useState(2);
  const [kontenjan, setKontenjan] = useState(45);

  const [ucakBiletiUsd, setUcakBiletiUsd] = useState(600);
  const [mekkeOdaGecelikSar, setMekkeOdaGecelikSar] = useState(100);
  const [medineOdaGecelikSar, setMedineOdaGecelikSar] = useState(400);

  const [satis2Li, setSatis2Li] = useState(1450);
  const [satis3Lu, setSatis3Lu] = useState(1350);
  const [satis4Lu, setSatis4Lu] = useState(1300);

  const [sabitlerKilitli, setSabitlerKilitli] = useState(true);
  const [vizeSar, setVizeSar] = useState(520);
  const [transferRehberSar, setTransferRehberSar] = useState(330);
  const [cantaZemzemTl, setCantaZemzemTl] = useState(2500);

  const hesaplaMaliyet = (kisiSayisi: number) => {
    const sarToUsd = sarKur / usdKur;
    const tlToUsd = 1 / usdKur;

    const mekkeKisiBasiUsd = ((mekkeOdaGecelikSar * mekkeGece) / kisiSayisi) * sarToUsd;
    const medineKisiBasiUsd = ((medineOdaGecelikSar * medineGece) / kisiSayisi) * sarToUsd;
    const sabitSarUsd = (vizeSar + transferRehberSar) * sarToUsd;
    const sabitTlUsd = cantaZemzemTl * tlToUsd;

    const toplamMaliyetUsd =
      ucakBiletiUsd + mekkeKisiBasiUsd + medineKisiBasiUsd + sabitSarUsd + sabitTlUsd;

    return Math.round(toplamMaliyetUsd);
  };

  const maliyet2 = hesaplaMaliyet(2);
  const maliyet3 = hesaplaMaliyet(3);
  const maliyet4 = hesaplaMaliyet(4);

  const duzenlemeyiBaslat = (tur: TurPaketi) => {
    setDuzenlenenId(tur.id);
    setTurAdi(tur.ad);
    setBaslangicTarihi(tur.baslangicTarihi);
    setMekkeOtel(tur.mekkeOtel);
    setMedineOtel(tur.medineOtel);
    setMekkeGece(tur.mekkeGece);
    setMedineGece(tur.medineGece);
    setKontenjan(tur.kontenjan);
    setUcakBiletiUsd(tur.ucakBiletiUsd);
    setMekkeOdaGecelikSar(tur.mekkeOdaGecelikSar);
    setMedineOdaGecelikSar(tur.medineOdaGecelikSar);
    setSatis2Li(tur.fiyat2Li);
    setSatis3Lu(tur.fiyat3Lu);
    setSatis4Lu(tur.fiyat4Lu);
    setAltSekme("hesaplayici");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formuSifirla = () => {
    setDuzenlenenId(null);
    setTurAdi("");
    setMekkeOtel("");
    setMedineOtel("");
    setMekkeGece(12);
    setMedineGece(2);
    setUcakBiletiUsd(600);
    setMekkeOdaGecelikSar(100);
    setMedineOdaGecelikSar(400);
  };

  const kaydetButonuTiklandi = () => {
    const varsayilanAd = `${mekkeGece + medineGece} Günlük Umre (${baslangicTarihi})`;
    const paketVerisi: TurPaketi = {
      id: duzenlenenId ?? Date.now(),
      ad: turAdi.trim() || varsayilanAd,
      baslangicTarihi,
      mekkeOtel: mekkeOtel.trim(),
      medineOtel: medineOtel.trim(),
      mekkeGece,
      medineGece,
      kontenjan,
      ucakBiletiUsd,
      mekkeOdaGecelikSar,
      medineOdaGecelikSar,
      fiyat2Li: Number(satis2Li),
      fiyat3Lu: Number(satis3Lu),
      fiyat4Lu: Number(satis4Lu),
    };

    onTurKaydet(paketVerisi, duzenlenenId !== null);
    formuSifirla();
    setAltSekme("liste");
  };

  const odaKartlari = [
    { baslik: "2 Kişilik Oda", maliyet: maliyet2, satis: satis2Li, setSatis: setSatis2Li },
    { baslik: "3 Kişilik Oda", maliyet: maliyet3, satis: satis3Lu, setSatis: setSatis3Lu },
    { baslik: "4 Kişilik Oda", maliyet: maliyet4, satis: satis4Lu, setSatis: setSatis4Lu },
  ];

  return (
    <div className="space-y-6">
      {/* ÜST ALT-SEKME ÇUBUĞU (Odaklı Görünüm: Sadece seçilen işlem ekranda görünür) */}
      <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAltSekme("liste")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "liste"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Plane className="w-4 h-4" />
            Sistemdeki Turlar ({turlar.length})
          </button>

          <button
            type="button"
            onClick={() => {
              formuSifirla();
              setAltSekme("hesaplayici");
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "hesaplayici"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            {duzenlenenId ? (
              <>
                <Edit3 className="w-4 h-4" />
                Turu Düzenle
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Yeni Tur Oluştur & Maliyet Hesapla
              </>
            )}
          </button>
        </div>

        {silinenTurlar.length > 0 && (
          <button
            type="button"
            onClick={() => setAltSekme(altSekme === "cop" ? "liste" : "cop")}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition ${
              altSekme === "cop"
                ? "bg-red-50 text-red-700 border-red-300"
                : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
            }`}
          >
            <Trash2 className="w-3.5 h-3.5 text-red-500" />
            Çöp Kutusu ({silinenTurlar.length})
          </button>
        )}
      </div>

      {/* 1. SEKME: SİSTEMDEKİ TURLAR (Sıkışık tablo yerine ferah, düzenli kartlar) */}
      {altSekme === "liste" && (
        <div className="space-y-4">
          {turlar.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center space-y-3">
              <p className="text-stone-500 text-sm">
                Sistemde henüz aktif bir tur bulunmuyor.
              </p>
              <button
                onClick={() => setAltSekme("hesaplayici")}
                className="inline-flex items-center gap-2 bg-[#141416] text-[#DFB468] px-4 py-2.5 rounded-xl text-xs font-bold"
              >
                <Plus className="w-4 h-4" /> İlk Turu Oluştur
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {turlar.map((t) => {
                const turdakiKisiSayisi = umreciler.filter((u) => u.turId === t.id).length;
                const dolulukYuzde = Math.min(
                  100,
                  Math.round((turdakiKisiSayisi / t.kontenjan) * 100)
                );

                return (
                  <div
                    key={t.id}
                    className="bg-white rounded-2xl border border-stone-200 hover:border-[#DFB468] shadow-xs p-5 flex flex-col justify-between gap-4 transition"
                  >
                    {/* Kart Üst Başlık ve Tarih */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          onClick={() => onTurDetayAc(t.id)}
                          className="text-base md:text-lg font-bold text-stone-800 hover:text-[#9E7538] text-left transition"
                        >
                          {t.ad}
                        </button>
                        <div className="flex items-center gap-2 text-xs text-stone-500 mt-1">
                          <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-700 px-2.5 py-0.5 rounded-md font-medium">
                            <Calendar className="w-3.5 h-3.5 text-[#B88B4A]" />
                            {t.baslangicTarihi}
                          </span>
                          <span>•</span>
                          <span>Toplam {t.mekkeGece + t.medineGece} Gece</span>
                        </div>
                      </div>

                      <span className="shrink-0 inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-[#FBF6EC] text-[#8C662E] border border-[#E6C78A]">
                        {turdakiKisiSayisi} / {t.kontenjan} Kişi
                      </span>
                    </div>

                    {/* Konaklama ve Doluluk Özeti */}
                    <div className="grid grid-cols-2 gap-2.5 bg-stone-50 p-3 rounded-xl border border-stone-200/70 text-xs">
                      <div>
                        <span className="text-stone-400 block text-[11px]">
                          Mekke Konaklama
                        </span>
                        <span className="font-semibold text-stone-800">
                          {t.mekkeGece} Gece{" "}
                          {t.mekkeOtel ? `• ${t.mekkeOtel}` : "• Otel Belirtilmedi"}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400 block text-[11px]">
                          Medine Konaklama
                        </span>
                        <span className="font-semibold text-stone-800">
                          {t.medineGece} Gece{" "}
                          {t.medineOtel ? `• ${t.medineOtel}` : "• Otel Belirtilmedi"}
                        </span>
                      </div>
                    </div>

                    {/* Oda Fiyat Rozetleri */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-stone-50 border border-stone-200/80 rounded-xl py-2 px-2">
                        <span className="block text-[10px] text-stone-500">2 Kişilik Oda</span>
                        <span className="text-sm font-bold text-stone-800">
                          {t.fiyat2Li} $
                        </span>
                      </div>
                      <div className="bg-stone-50 border border-stone-200/80 rounded-xl py-2 px-2">
                        <span className="block text-[10px] text-stone-500">3 Kişilik Oda</span>
                        <span className="text-sm font-bold text-stone-800">
                          {t.fiyat3Lu} $
                        </span>
                      </div>
                      <div className="bg-stone-50 border border-stone-200/80 rounded-xl py-2 px-2">
                        <span className="block text-[10px] text-stone-500">4 Kişilik Oda</span>
                        <span className="text-sm font-bold text-stone-800">
                          {t.fiyat4Lu} $
                        </span>
                      </div>
                    </div>

                    {/* Doluluk Çubuğu ve Aksiyon Butonları */}
                    <div className="space-y-3 pt-1">
                      <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#DFB468] to-[#C59B52] h-full rounded-full transition-all"
                          style={{ width: `${dolulukYuzde}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          onClick={() => onTurDetayAc(t.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#141416] hover:bg-zinc-800 text-[#E5BE76] px-3.5 py-2 rounded-xl text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" /> Kafile Detayı & Odalar
                        </button>

                        <button
                          onClick={() => duzenlemeyiBaslat(t)}
                          className="inline-flex items-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-700 px-3.5 py-2 rounded-xl text-xs font-medium transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Düzenle
                        </button>

                        <button
                          onClick={() => onTurSil(t.id)}
                          title="Turu Çöp Kutusuna Taşı"
                          className="inline-flex items-center bg-red-50 hover:bg-red-100 text-red-600 p-2 rounded-xl text-xs transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. SEKME: YENİ TUR OLUŞTUR & MALİYET HESAPLAYICI */}
      {altSekme === "hesaplayici" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div
              className={`p-5 rounded-2xl border shadow-xs space-y-4 ${
                duzenlenenId
                  ? "bg-[#FBF6EC]/60 border-[#DFB468]"
                  : "bg-white border-stone-200"
              }`}
            >
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-stone-800 flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-[#B88B4A]" />
                  {duzenlenenId
                    ? "Mevcut Turu Düzenliyorsunuz"
                    : "Yeni Tur Oluştur & Konaklama Planı"}
                </h3>
                {duzenlenenId && (
                  <button
                    onClick={() => {
                      formuSifirla();
                      setAltSekme("liste");
                    }}
                    className="text-xs flex items-center gap-1 text-red-600 hover:underline font-medium"
                  >
                    <X className="w-3.5 h-3.5" /> Düzenlemeyi İptal Et
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-500 mb-1">
                    Tur / Kafile Adı
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Ocak 14 Günlük Ekonomik Kafile"
                    value={turAdi}
                    onChange={(e) => setTurAdi(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#C59B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-500 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Gidiş Tarihi
                  </label>
                  <input
                    type="date"
                    value={baslangicTarihi}
                    onChange={(e) => setBaslangicTarihi(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200/70">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Mekke Oteli</label>
                  <input
                    type="text"
                    placeholder="Otel adı (opsiyonel)"
                    value={mekkeOtel}
                    onChange={(e) => setMekkeOtel(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Medine Oteli</label>
                  <input
                    type="text"
                    placeholder="Otel adı (opsiyonel)"
                    value={medineOtel}
                    onChange={(e) => setMedineOtel(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Mekke (Gece)</label>
                  <input
                    type="number"
                    value={mekkeGece}
                    onChange={(e) => setMekkeGece(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm font-semibold bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Medine (Gece)</label>
                  <input
                    type="number"
                    value={medineGece}
                    onChange={(e) => setMedineGece(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm font-semibold bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Kontenjan</label>
                  <input
                    type="number"
                    value={kontenjan}
                    onChange={(e) => setKontenjan(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <h3 className="font-semibold text-stone-800 flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-[#B88B4A]" /> Değişken Tur Maliyetleri
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Uçak Bileti (Kişi / USD)
                  </label>
                  <input
                    type="number"
                    value={ucakBiletiUsd}
                    onChange={(e) => setUcakBiletiUsd(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Mekke Oda/Gece (SAR)
                  </label>
                  <input
                    type="number"
                    value={mekkeOdaGecelikSar}
                    onChange={(e) => setMekkeOdaGecelikSar(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Medine Oda/Gece (SAR)
                  </label>
                  <input
                    type="number"
                    value={medineOdaGecelikSar}
                    onChange={(e) => setMedineOdaGecelikSar(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="bg-stone-100 p-5 rounded-2xl border border-stone-200 space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-stone-600" />
                  <span className="text-sm font-semibold text-stone-700">
                    Sabit Operasyon Giderleri (Varsayılan Değerler)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSabitlerKilitli(!sabitlerKilitli)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition ${
                    sabitlerKilitli
                      ? "bg-white text-stone-600 border-stone-300"
                      : "bg-[#FBF6EC] text-[#8C662E] border-[#DFB468]"
                  }`}
                >
                  {sabitlerKilitli ? (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Kilidi Aç / Düzenle
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" /> Düzenleme Açık
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Vize & Sigorta (SAR)
                  </label>
                  <input
                    type="number"
                    disabled={sabitlerKilitli}
                    value={vizeSar}
                    onChange={(e) => setVizeSar(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm disabled:bg-stone-200/70"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Transfer & Rehber (SAR)
                  </label>
                  <input
                    type="number"
                    disabled={sabitlerKilitli}
                    value={transferRehberSar}
                    onChange={(e) => setTransferRehberSar(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm disabled:bg-stone-200/70"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 mb-1">
                    Çanta & Zemzem Seti (TL)
                  </label>
                  <input
                    type="number"
                    disabled={sabitlerKilitli}
                    value={cantaZemzemTl}
                    onChange={(e) => setCantaZemzemTl(Number(e.target.value))}
                    className="w-full border border-stone-300 rounded-xl px-3 py-2 text-sm disabled:bg-stone-200/70"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SAĞ KOLON: MALİYET & MANUEL SATIŞ FİYATI */}
          <div className="bg-[#141416] text-stone-100 p-6 rounded-2xl shadow-md border border-zinc-800 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center gap-2 text-[#DFB468] text-xs font-semibold uppercase tracking-wider mb-1">
                <Calculator className="w-4 h-4" /> Maliyet & Satış Fiyatı Belirleme
              </div>
              <h3 className="text-lg font-bold text-white">
                {turAdi || `${mekkeGece + medineGece} Günlük Umre Programı`}
              </h3>
              <p className="text-xs text-stone-400 mt-1">
                {mekkeGece} Gece Mekke {mekkeOtel ? `(${mekkeOtel})` : ""} + {medineGece} Gece
                Medine {medineOtel ? `(${medineOtel})` : ""}
              </p>

              <div className="mt-5 space-y-3">
                {odaKartlari.map((oda, idx) => {
                  const netKar = oda.satis - oda.maliyet;
                  return (
                    <div
                      key={idx}
                      className="bg-[#1D1D20] border border-zinc-800 p-4 rounded-xl space-y-2.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-[#E5BE76] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" /> {oda.baslik}
                        </span>
                        <span className="text-xs bg-[#111113] text-stone-300 px-2.5 py-0.5 rounded-md border border-zinc-800">
                          Net Maliyet: <strong>{oda.maliyet} $</strong>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <label className="text-xs text-stone-400">Satış Fiyatı ($):</label>
                        <input
                          type="number"
                          step="10"
                          value={oda.satis}
                          onChange={(e) => oda.setSatis(Number(e.target.value))}
                          className="w-32 bg-[#111113] border border-[#C59B52]/50 focus:border-[#DFB468] text-white font-bold text-lg rounded-lg px-3 py-1 text-right focus:outline-none"
                        />
                      </div>

                      <div className="flex justify-between items-center text-[11px] pt-1 border-t border-zinc-800">
                        <span className="text-stone-400">
                          ≈ {Math.round(oda.satis * usdKur).toLocaleString("tr-TR")} ₺
                        </span>
                        <span
                          className={`font-semibold ${
                            netKar >= 0 ? "text-[#DFB468]" : "text-red-400"
                          }`}
                        >
                          Kişi Başı Kâr: {netKar >= 0 ? `+${netKar}` : netKar} $
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={kaydetButonuTiklandi}
              className="w-full bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-xs"
            >
              <Save className="w-4 h-4" />
              {duzenlenenId ? "Değişiklikleri Güncelle" : "Yeni Turu Sisteme Kaydet"}
            </button>
          </div>
        </div>
      )}

      {/* 3. SEKME: ÇÖP KUTUSU */}
      {altSekme === "cop" && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex justify-between items-center border-b border-stone-100 pb-3">
            <span className="text-sm font-bold text-stone-800 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" />
              Silinen Turlar (Geri yükleyebilir veya kalıcı silebilirsiniz)
            </span>
            <button
              onClick={() => setAltSekme("liste")}
              className="text-xs text-stone-500 hover:text-stone-800"
            >
              Listeye Dön
            </button>
          </div>

          {silinenTurlar.map((st) => (
            <div
              key={st.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-stone-50 border border-stone-200 px-4 py-3 rounded-xl text-xs"
            >
              <div>
                <span className="font-semibold text-stone-700 line-through">{st.ad}</span>
                <span className="text-stone-400 ml-2">({st.baslangicTarihi})</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onTurGeriYukle(st.id);
                    if (silinenTurlar.length === 1) setAltSekme("liste");
                  }}
                  className="inline-flex items-center gap-1 bg-[#FBF6EC] border border-[#DFB468] text-[#8C662E] hover:bg-[#DFB468] hover:text-[#111113] px-3 py-1.5 rounded-lg font-semibold transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Geri Yükle
                </button>
                <button
                  onClick={() => {
                    onTurKaliciSil(st.id);
                    if (silinenTurlar.length === 1) setAltSekme("liste");
                  }}
                  className="text-red-600 hover:underline px-2 py-1 font-medium"
                >
                  Kalıcı Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}