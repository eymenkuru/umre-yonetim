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
  Archive,
  RotateCcw,
  ArrowRightCircle,
  CheckCircle2,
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
  arsivlendi?: boolean;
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
  const [altSekme, setAltSekme] = useState<"rapor" | "hareketler" | "islem-ekle">("hareketler");
  const [islemler, setIslemler] = useState<Islem[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [arsivGoster, setArsivGoster] = useState(false);
  const [silmeOnayId, setSilmeOnayId] = useState<number | null>(null);
  const [bildirim, setBildirim] = useState("");

  const [tip, setTip] = useState<"Gelir" | "Gider">("Gider");
  const [kategori, setKategori] = useState<string>("Uçak Bileti Ödemesi");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState(turlar[0]?.ad ?? "Genel İşletme (Tur Bağımsız)");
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

  const bildirimGoster = (mesaj: string) => {
    setBildirim(mesaj);
    setTimeout(() => setBildirim(""), 3500);
  };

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
      arsivlendi: false,
    };

    const guncel = [yeniIslem, ...islemler];
    kasaKaydetVeBildir(guncel);
    setAciklama("");
    setTutar(0);
    setAltSekme("hareketler");
    bildirimGoster("İşlem kasaya başarıyla kaydedildi.");
  };

  const listedenGizleArsivle = (id: number) => {
    const guncel = islemler.map((i) => (i.id === id ? { ...i, arsivlendi: true } : i));
    kasaKaydetVeBildir(guncel);
    setSilmeOnayId(null);
    bildirimGoster("Kayıt listeden gizlendi (Kasa bakiyesi korundu).");
  };

  const kasadanKaliciSil = (id: number) => {
    const guncel = islemler.filter((i) => i.id !== id);
    kasaKaydetVeBildir(guncel);
    setSilmeOnayId(null);
    bildirimGoster("Kayıt silindi ve tutar kasadan düşüldü.");
  };

  const tumGecmisiArsivle = () => {
    const guncel = islemler.map((i) => ({ ...i, arsivlendi: true }));
    kasaKaydetVeBildir(guncel);
    bildirimGoster("Geçmiş liste temizlendi. Net Kasa bakiyeniz korundu!");
  };

  const arsivdenGeriGetir = () => {
    const guncel = islemler.map((i) => ({ ...i, arsivlendi: false }));
    kasaKaydetVeBildir(guncel);
    setArsivGoster(false);
    bildirimGoster("Arşivlenen kayıtlar listeye geri yüklendi.");
  };

  const kafileMaliyetiniKasayaAktar = (t: TurPaketi, kisiSayisi: number) => {
    if (kisiSayisi === 0) {
      bildirimGoster("Bu turda henüz kayıtlı yolcu bulunmuyor.");
      return;
    }

    const dahaOnceAktarildiMi = islemler.some(
      (i) => i.tur === t.ad && i.aciklama.includes("Otomatik Kafile Maliyet Aktarımı")
    );
    if (dahaOnceAktarildiMi) {
      bildirimGoster("Bu kafilenin temel maliyeti zaten kasaya aktarılmış.");
      return;
    }

    const kisiBasiEkstra = (t.kilitliEkstraGiderler || []).reduce((acc, k) => acc + k.tutarUsd, 0);
    const toplamOdaSar = t.mekkeGece * t.mekkeOdaGecelikSar + t.medineGece * t.medineOdaGecelikSar;
    const kisiBasiOdaUsd = (toplamOdaSar * 0.2666) / 3;
    const tahminiToplamMaliyet = Math.round(
      kisiSayisi * (t.ucakBiletiUsd + kisiBasiOdaUsd + kisiBasiEkstra)
    );

    const yeniGider: Islem = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip: "Gider",
      kategori: "Uçak Bileti Ödemesi",
      aciklama: `Otomatik Kafile Maliyet Aktarımı (${kisiSayisi} Yolcu)`,
      tur: t.ad,
      tutar: tahminiToplamMaliyet,
      doviz: "USD",
      yontem: "Havale / EFT",
      arsivlendi: false,
    };

    kasaKaydetVeBildir([yeniGider, ...islemler]);
    bildirimGoster(`${t.ad} için ${tahminiToplamMaliyet.toLocaleString("tr-TR")}$ maliyet kasaya işlendi.`);
  };

  // Kasa bakiyesi HER ZAMAN tüm (arşivlenmiş dahil) işlemlerden hesaplanır; böylece geçmişi temizlemek bakiyeyi bozmaz!
  const usdGelir = islemler.filter((i) => i.tip === "Gelir" && i.doviz === "USD").reduce((a, b) => a + b.tutar, 0);
  const usdGider = islemler.filter((i) => i.tip === "Gider" && i.doviz === "USD").reduce((a, b) => a + b.tutar, 0);
  const netUsd = usdGelir - usdGider;

  const gorunenIslemler = islemler.filter((i) => (arsivGoster ? true : !i.arsivlendi));
  const arsivliSayisi = islemler.filter((i) => i.arsivlendi).length;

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
    <div className="space-y-4">
      {bildirim && (
        <div className="fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{bildirim}</span>
        </div>
      )}

      {/* 3 ANA FİNANS ÖZET KARTI (MOBİLDE VE WEBDE YAN YANA MİNİMAL & SADECE DOLAR) */}
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <div className="bg-[#141416] text-white p-3 md:p-4 rounded-2xl border border-zinc-800 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-[#DFB468] font-semibold truncate">
              Net Kasa
            </p>
            <p className="text-sm md:text-xl font-bold text-white mt-0.5 truncate">
              {netUsd.toLocaleString("tr-TR")} $
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-[#DFB468]/15 text-[#DFB468] border border-[#DFB468]/30 rounded-xl shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 md:p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-stone-500 font-semibold truncate">
              Toplam Gelir
            </p>
            <p className="text-sm md:text-xl font-bold text-emerald-700 mt-0.5 truncate">
              +{usdGelir.toLocaleString("tr-TR")} $
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 md:p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-stone-500 font-semibold truncate">
              Toplam Gider
            </p>
            <p className="text-sm md:text-xl font-bold text-red-700 mt-0.5 truncate">
              -{usdGider.toLocaleString("tr-TR")} $
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-red-50 text-red-700 border border-red-200 rounded-xl shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* TEK SATIRDA 3'LÜ SEKME SEÇİCİ */}
      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setAltSekme("rapor")}
          className={`touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition ${
            altSekme === "rapor"
              ? "bg-[#141416] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <BarChart3 className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${altSekme === "rapor" ? "text-[#DFB468]" : ""}`} />
          <span className="truncate">Tur Finans</span>
        </button>

        <button
          type="button"
          onClick={() => setAltSekme("hareketler")}
          className={`touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition ${
            altSekme === "hareketler"
              ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Hareketler</span>
        </button>

        <button
          type="button"
          onClick={() => setAltSekme("islem-ekle")}
          className={`touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition ${
            altSekme === "islem-ekle"
              ? "bg-[#141416] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <PlusCircle className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${altSekme === "islem-ekle" ? "text-[#DFB468]" : ""}`} />
          <span className="truncate">+ İşlem Ekle</span>
        </button>
      </div>

      {altSekme === "rapor" && (
        <div className="space-y-5 animate-ns-enter">
          <div className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-sm space-y-5">
            <div className="border-b border-stone-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#9E7538]">Kapsamlı Finansal Analiz</span>
              <h3 className="font-bold text-stone-900 text-base md:text-lg mt-0.5">Kafile Bazlı Ciro, Tahsilat ve Net Kâr Raporu</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {turlar.map((t) => {
                const turYolculari = umreciler.filter((u) => u.turId === t.id);
                const sozlesmeCiro = turYolculari.reduce((a, b) => a + Number(b.toplamTutar || 0), 0);
                const tahsilEdilen = turYolculari.reduce((a, b) => a + Number(b.odenenTutar || 0), 0);
                const kalanAlacak = Math.max(0, sozlesmeCiro - tahsilEdilen);
                const turGiderleriUsd = islemler.filter(
                  (i) => i.tip === "Gider" && i.doviz === "USD" && i.tur === t.ad && i.kategori !== "Ödeme İadesi"
                ).reduce((a, b) => a + b.tutar, 0);
                const tahminiNetKar = sozlesmeCiro - turGiderleriUsd;
                const tahsilatYuzde = sozlesmeCiro > 0 ? Math.min(100, Math.round((tahsilEdilen / sozlesmeCiro) * 100)) : 0;

                return (
                  <div key={t.id} className="p-4 rounded-2xl bg-stone-50 border border-stone-200 shadow-2xs space-y-3.5 hover:border-[var(--ns-accent,#DFB468)] transition-all">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/60 pb-2.5">
                      <div>
                        <h4 className="font-bold text-stone-900 text-sm md:text-base">{t.ad}</h4>
                        <p className="text-[11px] text-stone-500 mt-0.5">{turYolculari.length} / {t.kontenjan} Yolcu • Gidiş: {t.baslangicTarihi}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold shadow-2xs ${tahminiNetKar >= 0 ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
                        Net Kâr: {tahminiNetKar >= 0 ? "+" : ""}{tahminiNetKar.toLocaleString("tr-TR")} $
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block font-medium">Toplam Ciro</span>
                        <span className="font-bold text-stone-900 text-xs sm:text-sm mt-0.5 block">{sozlesmeCiro.toLocaleString("tr-TR")} $</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block font-medium">Tahsil Edilen</span>
                        <span className="font-bold text-emerald-700 text-xs sm:text-sm mt-0.5 block">{tahsilEdilen.toLocaleString("tr-TR")} $</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block font-medium">Kalan Alacak</span>
                        <span className="font-bold text-amber-700 text-xs sm:text-sm mt-0.5 block">{kalanAlacak.toLocaleString("tr-TR")} $</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200/80">
                        <span className="text-[10px] text-stone-500 block font-medium">İşlenen Gider</span>
                        <span className="font-bold text-red-600 text-xs sm:text-sm mt-0.5 block">-{turGiderleriUsd.toLocaleString("tr-TR")} $</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold text-stone-600">
                        <span>Tahsilat Oranı</span>
                        <span className="text-[#9E7538]">%{tahsilatYuzde}</span>
                      </div>
                      <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--ns-accent,#DFB468)] rounded-full transition-all duration-300"
                          style={{ width: `${tahsilatYuzde}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-stone-200/60 flex justify-end">
                      <button
                        type="button"
                        onClick={() => kafileMaliyetiniKasayaAktar(t, turYolculari.length)}
                        className="touch-manipulation inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3 py-1.5 rounded-lg transition"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5" /> Kafile Maliyetini Kasaya İşle
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {kategoriOzeti.length > 0 && (
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-sm space-y-3">
              <h3 className="font-bold text-stone-800 text-sm flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#B88B4A]" /> Gider Kategorileri Dağılımı (USD)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {kategoriOzeti.map(([katAdi, toplam]) => (
                  <div key={katAdi} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-700">{katAdi}</span>
                    <span className="font-bold text-red-600">-{toplam.toLocaleString("tr-TR")} $</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {altSekme === "islem-ekle" && (
        <form onSubmit={islemEkle} className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-sm space-y-5 animate-ns-enter">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-bold text-stone-900 text-base flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#B88B4A]" /> Yeni Gelir / Gider Hareketi Ekle
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">Kasaya nakit, havale veya kredi kartı ile giren/çıkan tutarları kaydedin.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">İşlem Türü & Kategori</label>
              <div className="grid grid-cols-12 gap-1.5">
                <div className="col-span-5">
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
                      setKategori(yeniTip === "Gelir" ? "Umreci Tur Tahsilatı" : "Uçak Bileti Ödemesi");
                    }}
                  />
                </div>
                <div className="col-span-7">
                  <OzelSecici
                    compact={true}
                    secenekler={(tip === "Gelir" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI).map((k) => ({ value: k, label: k }))}
                    seciliDeger={kategori}
                    onDegistir={(val) => setKategori(val)}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">İlgili Kafile / Tur</label>
              <OzelSecici
                compact={true}
                secenekler={[{ value: "Genel İşletme (Tur Bağımsız)", label: "Genel İşletme (Tur Bağımsız)" }, ...turlar.map((t) => ({ value: t.ad, label: t.ad }))]}
                seciliDeger={tur}
                onDegistir={(val) => setTur(val)}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">Açıklama *</label>
              <input
                type="text"
                placeholder="Örn: 45 Kişilik THY Uçak Ödemesi"
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                className="w-full h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-sm font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition bg-stone-50 focus:bg-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">Tutar & Para Birimi *</label>
              <div className="grid grid-cols-12 gap-1.5">
                <input
                  type="number"
                  min={1}
                  placeholder="0"
                  value={tutar || ""}
                  onChange={(e) => setTutar(Number(e.target.value))}
                  className="col-span-7 h-10 border border-stone-300 rounded-xl px-3 text-xs sm:text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition bg-stone-50 focus:bg-white"
                  required
                />
                <div className="col-span-5">
                  <OzelSecici
                    compact={true}
                    secenekler={[{ value: "USD", label: "USD ($)" }, { value: "SAR", label: "SAR" }, { value: "TL", label: "TL (₺)" }]}
                    seciliDeger={doviz}
                    onDegistir={(val) => setDoviz(val as "USD" | "SAR" | "TL")}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5">Ödeme Yöntemi</label>
              <OzelSecici
                compact={true}
                secenekler={[{ value: "Nakit", label: "Nakit" }, { value: "Havale / EFT", label: "Havale / EFT" }, { value: "Kredi Kartı", label: "Kredi Kartı" }]}
                seciliDeger={yontem}
                onDegistir={(val) => setYontem(val)}
              />
            </div>

            <button
              type="submit"
              className="h-10 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] font-bold px-6 rounded-xl text-xs sm:text-sm transition shadow-xs flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> Kasaya İşle
            </button>
          </div>
        </form>
      )}

      {altSekme === "hareketler" && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden animate-ns-enter">
          <div className="p-4 border-b border-stone-100 bg-stone-50 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-stone-900 flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-[#B88B4A]" /> Kasa Hareketleri ({gorunenIslemler.length})
            </h3>

            <div className="flex items-center gap-2">
              {arsivliSayisi > 0 && (
                <button
                  type="button"
                  onClick={() => setArsivGoster((p) => !p)}
                  className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  {arsivGoster ? "Arşivi Gizle" : `Arşivi Göster (${arsivliSayisi})`}
                </button>
              )}

              {gorunenIslemler.some((i) => !i.arsivlendi) && (
                <button
                  type="button"
                  onClick={tumGecmisiArsivle}
                  title="Kasa bakiyesini bozmadan ekrandaki geçmiş listesini temizler"
                  className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#141416] text-[#DFB468] hover:bg-zinc-800 transition"
                >
                  <Archive className="w-3 h-3" /> Geçmişi Temizle
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-stone-50/70 border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-3.5">Tarih</th>
                  <th className="p-3.5">Kategori & Açıklama</th>
                  <th className="p-3.5">İlgili Tur</th>
                  <th className="p-3.5">Yöntem</th>
                  <th className="p-3.5">Tutar</th>
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {gorunenIslemler.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-stone-400">
                      Görüntülenecek kasa hareketi bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  gorunenIslemler.map((item) => (
                    <tr key={item.id} className={`hover:bg-stone-50/80 transition ${item.arsivlendi ? "opacity-60" : ""}`}>
                      <td className="p-3.5 text-stone-500 text-[11px] sm:text-xs whitespace-nowrap">
                        <span className="flex items-center gap-1.5 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" /> {item.tarih}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          {item.kategori && (
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                              {item.kategori}
                            </span>
                          )}
                          {item.arsivlendi && (
                            <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              Arşivli
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-stone-800 text-[11px] sm:text-xs">{item.aciklama}</div>
                      </td>
                      <td className="p-3.5 text-[11px] sm:text-xs text-stone-500 font-medium max-w-[150px] truncate">{item.tur}</td>
                      <td className="p-3.5 text-xs">
                        <span className="bg-stone-100 px-2 py-0.5 rounded-md text-stone-600 font-medium text-[10px] sm:text-[11px]">
                          {item.yontem}
                        </span>
                      </td>
                      <td
                        className={`p-3.5 font-bold whitespace-nowrap text-xs sm:text-sm ${
                          item.tip === "Gelir" ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {item.tip === "Gelir" ? "+" : "-"}
                        {item.tutar.toLocaleString("tr-TR")} {item.doviz}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        {silmeOnayId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => listedenGizleArsivle(item.id)}
                              className="px-2 py-1 rounded bg-stone-800 text-[#DFB468] text-[10px] font-bold"
                            >
                              Listeden Gizle
                            </button>
                            <button
                              type="button"
                              onClick={() => kasadanKaliciSil(item.id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold"
                            >
                              Kasadan Düş
                            </button>
                            <button
                              type="button"
                              onClick={() => setSilmeOnayId(null)}
                              className="px-1.5 py-1 rounded bg-stone-200 text-stone-700 text-[10px] font-bold"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSilmeOnayId(item.id)}
                            className="text-stone-400 hover:text-red-600 transition p-1.5 rounded-lg hover:bg-red-50"
                            title="Kaydı Sil veya Gizle"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}