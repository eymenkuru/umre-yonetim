"use client";

// =====================================================================
// AyarlarOperasyon
// ---------------------------------------------------------------------
// Ayarlar > Operasyon, Döviz & Güvenlik Kilidi sayfası.
// Açılış sekmesi, sekme hafızası, varsayılan döviz, sabit/canlı kurlar,
// 4 haneli PIN kilidi ve Test & geliştirici özellikleri.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { TrendingUp, Lock, FlaskConical } from "lucide-react";
import OzelSecici from "../OzelSecici";
import type { AyarBolumu, MenuElemani } from "../../lib/anasayfaTipleri";

export interface AyarlarOperasyonProps {
  /** Sadece bu bölüm gösterilir (boşsa hepsi) */
  bolum?: AyarBolumu;
  menuElemanlari: MenuElemani[];
  acilisSekmesi: string;
  setAcilisSekmesi: React.Dispatch<React.SetStateAction<string>>;
  sekmeHafizasi: { turlar: boolean; umreciler: boolean; yazdir: boolean; kasa: boolean; ayarlar: boolean; };
  sekmeHafizasiDegistir: (anahtar: "turlar" | "umreciler" | "yazdir" | "kasa" | "ayarlar") => void;
  titresimVer: (kalip?: number | number[]) => void;
  setVarsayilanDoviz: React.Dispatch<React.SetStateAction<"USD" | "SAR" | "TL">>;
  setYedekMesaji: React.Dispatch<React.SetStateAction<string>>;
  varsayilanDoviz: "USD" | "SAR" | "TL";
  tlKarsiligiGoster: boolean;
  setTlKarsiligiGoster: React.Dispatch<React.SetStateAction<boolean>>;
  kurlariCek: () => Promise<void>;
  usdKur: number;
  setUsdKur: React.Dispatch<React.SetStateAction<number>>;
  kurModlari: { usdTrySabit: boolean; sarTrySabit: boolean; usdSarSabit: boolean; };
  usdSarKur: number;
  sarKur: number;
  setSarKur: React.Dispatch<React.SetStateAction<number>>;
  kurAyariniBulutaIsle: (gecikmeli?: boolean) => void;
  setUsdSarKur: React.Dispatch<React.SetStateAction<number>>;
  setKurModlari: React.Dispatch<React.SetStateAction<{ usdTrySabit: boolean; sarTrySabit: boolean; usdSarSabit: boolean; }>>;
  kayitliPin: string;
  pinKaldir: () => void;
  yeniPinInput: string;
  setYeniPinInput: React.Dispatch<React.SetStateAction<string>>;
  aktifHexRenk: "#2A9D7C" | "#4B7EA8" | "#B85C5C" | "#E4E4E7" | "#3F3F46" | "#8F79B8" | "#2E9AA6" | "#DFB468";
  pinKaydet: () => void;
  testOzellikleriDegistir: () => void;
  testOzellikleri: boolean;
  ornekDenemeYolculariEkle: (adet: number) => void;
  ornekDenemeYolculariniSil: () => void;
}

export default function AyarlarOperasyon({
  menuElemanlari,
  acilisSekmesi,
  setAcilisSekmesi,
  sekmeHafizasi,
  sekmeHafizasiDegistir,
  titresimVer,
  setVarsayilanDoviz,
  setYedekMesaji,
  varsayilanDoviz,
  tlKarsiligiGoster,
  setTlKarsiligiGoster,
  kurlariCek,
  usdKur,
  setUsdKur,
  kurModlari,
  usdSarKur,
  sarKur,
  setSarKur,
  kurAyariniBulutaIsle,
  setUsdSarKur,
  setKurModlari,
  kayitliPin,
  pinKaldir,
  yeniPinInput,
  setYeniPinInput,
  aktifHexRenk,
  pinKaydet,
  testOzellikleriDegistir,
  testOzellikleri,
  ornekDenemeYolculariEkle,
  ornekDenemeYolculariniSil,
  bolum,
}: AyarlarOperasyonProps) {
  const goster = (b: AyarBolumu) => !bolum || bolum === b;
  return (
    <div className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-xs space-y-4 animate-ns-enter">
      <div className="space-y-4 text-sm">
        {goster("acilis") && (
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-stone-800">
              Varsayılan Açılış Sayfası
            </p>
            <p className="text-xs text-stone-500">
              Uygulama başlatıldığında ilk açılacak ekran
            </p>
          </div>
          <div className="w-52">
            <OzelSecici
              secenekler={menuElemanlari.map((m) => ({
                value: m.id,
                label: m.ad,
              }))}
              seciliDeger={acilisSekmesi}
              onDegistir={(val) => {
                setAcilisSekmesi(val);
                localStorage.setItem("nurusiyah_acilis_sekme", val);
              }}
            />
          </div>
        </div>
        )}

        {goster("acilis") && (
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
          <div>
            <p className="font-semibold text-stone-800">
              Sekme Dönüş Hafızası (Kaldığı Yerden Devam Et)
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              Başka bir sekmeye geçip geri döndüğünüzde alt ekranın korunup korunmayacağını her bölüm için ayrı belirleyin
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {(
              [
                { key: "turlar", ad: "Turlar & Hesaplayıcı" },
                { key: "umreciler", ad: "Umreciler & Evrak" },
                { key: "yazdir", ad: "Listeler & Çıktı" },
                { key: "kasa", ad: "Kasa & Ödemeler" },
                { key: "ayarlar", ad: "Ayarlar & Kılavuz" },
              ] as const
            ).map((item) => {
              const aktif = sekmeHafizasi[item.key];
              return (
                <div
                  key={item.key}
                  className="p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-800 truncate">
                      {item.ad}
                    </p>
                    <p className="text-[10px] text-stone-500">
                      {aktif ? "Kaldığı yerden devam eder" : "Varsayılan ekrandan açılır"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sekmeHafizasiDegistir(item.key)}
                    className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition ${
                      aktif
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                        : "bg-stone-100 text-stone-600 border border-stone-200"
                    }`}
                  >
                    {aktif ? "Kaldığı Yer" : "Varsayılan"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        )}

        {goster("doviz") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-stone-800 text-xs md:text-sm">
              Varsayılan Döviz Birimi
            </p>
            <div className="inline-flex bg-white p-1 rounded-xl border border-stone-200 gap-1">
              {(["USD", "SAR", "TL"] as const).map((birim) => (
                <button
                  key={birim}
                  type="button"
                  onClick={() => {
                    titresimVer(10);
                    setVarsayilanDoviz(birim);
                    localStorage.setItem("nurusiyah_varsayilan_doviz", birim);
                    window.dispatchEvent(
                      new CustomEvent("ns:varsayilan-doviz-degisti", {
                        detail: birim,
                      })
                    );
                    setYedekMesaji(`Varsayılan döviz birimi ${birim} yapıldı.`);
                    setTimeout(() => setYedekMesaji(""), 2500);
                  }}
                  className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    varsayilanDoviz === birim
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                      : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {birim}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-2">
            <p className="font-semibold text-stone-800 text-xs md:text-sm">
              Otomatik TL Karşılığı
            </p>
            <button
              type="button"
              onClick={() => {
                const yeni = !tlKarsiligiGoster;
                setTlKarsiligiGoster(yeni);
                localStorage.setItem("nurusiyah_tl_goster", String(yeni));
              }}
              className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-bold ${
                tlKarsiligiGoster
                  ? "bg-emerald-600 text-white"
                  : "bg-stone-200 text-stone-700"
              }`}
            >
              {tlKarsiligiGoster ? "Göster" : "Gizle"}
            </button>
          </div>
        </div>
        )}

        {goster("doviz") && (
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <TrendingUp className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
              <p className="font-semibold text-stone-800 text-xs md:text-sm">
                Döviz Kuru İkilileri (Ayrı Ayrı Canlı / Sabit)
              </p>
              <p className="text-[11px] text-stone-500">Kasa ve tur hesaplarında kullanılan kurlar: canlı (internetten) ya da elle sabitlenmiş</p>
            </div>
            <button
              type="button"
              onClick={kurlariCek}
              className="shrink-0 text-[11px] font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
            >
              Canlıları Yenile
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(
              [
                {
                  anahtar: "usdTrySabit" as const,
                  etiket: "USD / TRY (₺)",
                  deger: usdKur,
                  degistir: (v: number) => {
                    setUsdKur(v);
                    const yeniSar =
                      !kurModlari.sarTrySabit && usdSarKur > 0
                        ? Number((v / usdSarKur).toFixed(2))
                        : sarKur;
                    if (!kurModlari.sarTrySabit && usdSarKur > 0) {
                      setSarKur(yeniSar);
                    }
                    localStorage.setItem(
                      "nurusiyah_sabit_kurlar_v2",
                      JSON.stringify({
                        usdKur: v,
                        sarKur: yeniSar,
                        usdSarKur,
                      })
                    );
                    kurAyariniBulutaIsle(true);
                  },
                },
                {
                  anahtar: "sarTrySabit" as const,
                  etiket: "SAR / TRY (₺)",
                  deger: sarKur,
                  degistir: (v: number) => {
                    setSarKur(v);
                    localStorage.setItem(
                      "nurusiyah_sabit_kurlar_v2",
                      JSON.stringify({ usdKur, sarKur: v, usdSarKur })
                    );
                    kurAyariniBulutaIsle(true);
                  },
                },
                {
                  anahtar: "usdSarSabit" as const,
                  etiket: "USD / SAR",
                  deger: usdSarKur,
                  degistir: (v: number) => {
                    setUsdSarKur(v);
                    const yeniSar =
                      v > 0 && !kurModlari.sarTrySabit
                        ? Number((usdKur / v).toFixed(2))
                        : sarKur;
                    if (v > 0 && !kurModlari.sarTrySabit) {
                      setSarKur(yeniSar);
                    }
                    localStorage.setItem(
                      "nurusiyah_sabit_kurlar_v2",
                      JSON.stringify({
                        usdKur,
                        sarKur: yeniSar,
                        usdSarKur: v,
                      })
                    );
                    kurAyariniBulutaIsle(true);
                  },
                },
              ] as const
            ).map((ikili) => {
              const sabit = kurModlari[ikili.anahtar];
              return (
                <div
                  key={ikili.anahtar}
                  className="p-3 rounded-xl bg-white border border-stone-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-700">
                      {ikili.etiket}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const yeniSabit = !sabit;
                        const guncel = {
                          ...kurModlari,
                          [ikili.anahtar]: yeniSabit,
                        };
                        setKurModlari(guncel);
                        localStorage.setItem(
                          "nurusiyah_kur_modlari_v2",
                          JSON.stringify(guncel)
                        );
                        localStorage.setItem(
                          "nurusiyah_sabit_kurlar_v2",
                          JSON.stringify({ usdKur, sarKur, usdSarKur })
                        );
                        kurAyariniBulutaIsle(false);
                      }}
                      className={`touch-manipulation px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                        sabit
                          ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {sabit ? "Sabit" : "Canlı"}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="any"
                    disabled={!sabit}
                    value={ikili.deger || ""}
                    onChange={(e) => {
                      const temiz = e.target.value.replace(",", ".");
                      if (temiz === "") return;
                      const sayi = Number(temiz);
                      if (!Number.isNaN(sayi) && sayi >= 0) {
                        ikili.degistir(sayi);
                      }
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-bold disabled:bg-stone-50 disabled:text-stone-500"
                  />
                </div>
              );
            })}
          </div>
        </div>
        )}

        {goster("guvenlik") && (
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
              <div>
                <p className="font-semibold text-stone-800">
                  4 Haneli Ekran Güvenlik Kilidi (PIN)
                </p>
                <p className="text-xs text-stone-500">
                  Uygulama her açıldığında 4 haneli şifre sorar; başkası cihazı açsa da verileri göremez
                </p>
              </div>
            </div>
            {kayitliPin && (
              <button
                type="button"
                onClick={pinKaldir}
                className="text-xs font-bold text-red-600 hover:underline"
              >
                Kilidi Kaldır
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder={
                kayitliPin ? "Yeni 4 haneli PIN..." : "4 haneli PIN belirleyin..."
              }
              value={yeniPinInput}
              onChange={(e) =>
                setYeniPinInput(e.target.value.replace(/\D/g, ""))
              }
              onFocus={(e) => {
                e.currentTarget.style.borderColor = aktifHexRenk;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${aktifHexRenk}33`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "#d6d3d1";
                e.currentTarget.style.boxShadow = "none";
              }}
              style={{ outline: "none" }}
              className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm font-mono w-44 transition-all"
            />
            <button
              type="button"
              onClick={pinKaydet}
              className="touch-manipulation h-10 px-4 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
            >
              {kayitliPin ? "Güncelle" : "Kilidi Aç"}
            </button>
          </div>
        </div>
        )}

        {goster("gelismis") && (
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FlaskConical className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-stone-800">
                  Test &amp; Geliştirici Özellikleri
                </p>
                <p className="text-xs text-stone-500">
                  Pasaport tarayıcıda ham OCR logu, toplu yeni kayıt sıfırlama ve deneme yolcu üreticiyi açar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={testOzellikleriDegistir}
              className={`touch-manipulation px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                testOzellikleri
                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                  : "bg-white hover:bg-stone-100 text-stone-700 border border-stone-200"
              }`}
            >
              {testOzellikleri ? "Açık" : "Kapalı"}
            </button>
          </div>

          {testOzellikleri && (
            <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => ornekDenemeYolculariEkle(5)}
                className="touch-manipulation px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition"
              >
                +5 Deneme Yolcusu Ekle
              </button>
              <button
                type="button"
                onClick={() => ornekDenemeYolculariEkle(15)}
                className="touch-manipulation px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition"
              >
                +15 Deneme Yolcusu Ekle
              </button>
              <button
                type="button"
                onClick={ornekDenemeYolculariniSil}
                className="touch-manipulation px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition"
              >
                Test Yolcularını Temizle
              </button>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
