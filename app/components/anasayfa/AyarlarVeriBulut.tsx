"use client";

// =====================================================================
// AyarlarVeriBulut
// ---------------------------------------------------------------------
// Ayarlar > Veri Yedekleme, Bulut & Sürüm sayfası.
// Sistem/bulut/sürüm kontrol kartı, yedek indir/yükle, otomatik günlük
// yedek geçmişi ve tek seferlik Sistem Başlangıç & Devir Sihirbazı.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { ShieldCheck, Monitor, Smartphone, RefreshCw, Database, Download, Upload, History, Trash2 } from "lucide-react";
import type { OnKayit } from "../../lib/onKayit";
import type { AyarBolumu, OtomatikYedekNoktasi } from "../../lib/anasayfaTipleri";
import { type TurPaketi, type Umreci } from "../TurHesaplayici";
import { type OdaKarti } from "../TurDetay";
import SilDugmesi from "../SilDugmesi";

export interface AyarlarVeriBulutProps {
  /** Sadece bu bölüm gösterilir (boşsa hepsi) */
  bolum?: AyarBolumu;
  electronMu: boolean;
  bulutDurumu: string;
  surumKontrolEt: (manuelMi?: boolean) => Promise<void>;
  surumKontrolEdiliyor: boolean;
  buluttanCek: (ilkAcilis?: boolean) => Promise<void>;
  handleYedekIndir: () => Promise<void>;
  handleYedekYukle: (e: React.ChangeEvent<HTMLInputElement>) => void;
  otomatikYedekOlustur: (manuelTetik?: boolean) => void;
  otomatikYedekler: OtomatikYedekNoktasi[];
  yedektenVeriyiUygula: (veriPaketi: { turlar: TurPaketi[]; silinenTurlar?: TurPaketi[]; umreciler: Umreci[]; kasa?: unknown[]; excelSablonlar?: unknown[]; onKayitlar?: OnKayit[]; odalamaV2?: Record<string, OdaKarti[]>; kilitliOdalarV2?: Record<string, Record<number, boolean>>; }) => Promise<void>;
  otomatikYedekSil: (id: string) => void;
  devirTamamlandi: boolean;
  devirSihirbaziAcik: boolean;
  umreciler: Umreci[];
  setDevirYolcuOdemeleri: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  setDevirSihirbaziAcik: React.Dispatch<React.SetStateAction<boolean>>;
  devirKasaTutari: string;
  setDevirKasaTutari: React.Dispatch<React.SetStateAction<string>>;
  turlar: TurPaketi[];
  devirYolcuOdemeleri: Record<number, string>;
  setDevirTamamlandi: React.Dispatch<React.SetStateAction<boolean>>;
  devirKurulumunuUygula: () => Promise<void>;
  MEVCUT_SURUM: string;
}

export default function AyarlarVeriBulut({
  electronMu,
  bulutDurumu,
  surumKontrolEt,
  surumKontrolEdiliyor,
  buluttanCek,
  handleYedekIndir,
  handleYedekYukle,
  otomatikYedekOlustur,
  otomatikYedekler,
  yedektenVeriyiUygula,
  otomatikYedekSil,
  devirTamamlandi,
  devirSihirbaziAcik,
  umreciler,
  setDevirYolcuOdemeleri,
  setDevirSihirbaziAcik,
  devirKasaTutari,
  setDevirKasaTutari,
  turlar,
  devirYolcuOdemeleri,
  setDevirTamamlandi,
  devirKurulumunuUygula,
  MEVCUT_SURUM,
  bolum,
}: AyarlarVeriBulutProps) {
  const goster = (b: AyarBolumu) => !bolum || bolum === b;
  return (
    <div className="space-y-5 animate-ns-enter">
      {goster("yedek") && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
            <h3 className="font-bold text-stone-800">
              Sistem, Bulut &amp; Sürüm Kontrolü
            </h3>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
              <span className="text-stone-600 flex items-center gap-2">
                {electronMu ? (
                  <Monitor className="w-4 h-4 text-stone-500" />
                ) : (
                  <Smartphone className="w-4 h-4 text-stone-500" />
                )}
                Platform:
              </span>
              <span className="font-semibold text-stone-800">
                {electronMu ? "Windows (.exe)" : "Mobil / Web"}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
              <span className="text-stone-600">Sürüm:</span>
              <span className="font-bold text-[var(--ns-accent-text,#9E7538)]">
                v{MEVCUT_SURUM}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
              <span className="text-stone-600">Bulut Durumu:</span>
              <span className="font-semibold text-emerald-600">
                {bulutDurumu}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => surumKontrolEt(true)}
              disabled={surumKontrolEdiliyor}
              className="touch-manipulation flex-1 flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  surumKontrolEdiliyor ? "animate-spin" : ""
                }`}
              />
              Güncelleme Denetle
            </button>
            <button
              type="button"
              onClick={() => buluttanCek(false)}
              className="touch-manipulation flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-2.5 rounded-xl text-xs font-medium transition"
            >
              Bulutla Eşitle
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <Database className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
            <h3 className="font-bold text-stone-800">
              Dosya Yedekleme &amp; Geri Yükleme
            </h3>
          </div>

          <p className="text-xs text-stone-500 leading-relaxed">
            Tüm turlarınızı, umrecilerinizi ve kasa hareketlerinizi cihazınıza
            tek bir dosya halinde indirebilir veya yedekten geri yükleyebilirsiniz.
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleYedekIndir}
              className="touch-manipulation w-full flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-3 rounded-xl text-xs md:text-sm font-semibold transition"
            >
              <Download className="w-4 h-4" />
              Tam Sistem Yedeği İndir (.json)
            </button>

            <label className="touch-manipulation w-full flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 px-4 py-3 rounded-xl text-xs md:text-sm font-semibold cursor-pointer transition">
              <Upload className="w-4 h-4" />
              Yedek Dosyasından (.json) Geri Yükle
              <input
                type="file"
                accept=".json"
                onChange={handleYedekYukle}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
      )}

      {/* WHATSAPP TARZI OTOMATİK GÜNLÜK YEDEK GEÇMİŞİ */}
      {goster("yedek") && (
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
            <div>
              <h3 className="font-bold text-stone-800 text-sm">
                Otomatik Günlük Yedek Noktaları (Son 7 Kayıt)
              </h3>
              <p className="text-xs text-stone-500">
                Sistem her gün otomatik koruma kopyası alır; dilediğinizi geri
                yükleyebilir veya silebilirsiniz.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => otomatikYedekOlustur(true)}
            className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-3 py-1.5 rounded-xl text-xs font-bold transition"
          >
            + Şimdi Yedek Noktası Al
          </button>
        </div>

        {otomatikYedekler.length === 0 ? (
          <p className="text-xs text-stone-400 text-center py-4">
            Henüz otomatik yedek noktası oluşmamış.
          </p>
        ) : (
          <div className="space-y-2">
            {otomatikYedekler.map((yedek) => {
              const yedekTurIdSet = new Set(
                (yedek.veri?.turlar || []).map((t) => t.id)
              );
              const gercekTurSayisi =
                yedek.veri?.turlar?.length ?? yedek.turSayisi;
              const gercekUmreciSayisi = Array.isArray(yedek.veri?.umreciler)
                ? yedek.veri.umreciler.filter((u) =>
                    yedekTurIdSet.has(u.turId)
                  ).length
                : yedek.umreciSayisi;

              return (
                <div
                  key={yedek.id}
                  className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-stone-800">
                      {yedek.tarihEtiketi}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {gercekTurSayisi} Tur • {gercekUmreciSayisi} Kayıtlı Umreci
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => yedektenVeriyiUygula(yedek.veri)}
                      className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-3 py-1.5 rounded-lg text-xs font-bold transition"
                    >
                      Bu Tarihe Geri Dön
                    </button>
                    <SilDugmesi
                      title="Bu Yedeği Sil"
                      soru={
                        <>
                          <strong>{yedek.tarihEtiketi}</strong> yedeği silinsin mi?
                        </>
                      }
                      aciklama="Bu işlem geri alınamaz."
                      onOnayla={() => otomatikYedekSil(yedek.id)}
                      className="touch-manipulation p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </SilDugmesi>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* TEK SEFERLİK SİSTEM BAŞLANGIÇ & DEVİR SİHİRBAZI */}
      {goster("gelismis") &&
        (!devirTamamlandi ? (
        <div className="bg-white p-6 rounded-2xl border border-[var(--ns-accent,#DFB468)] shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent-text,#8C662E)] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                Aktif Kullanıma Geçiş Aracı
              </span>
              <h3 className="font-bold text-stone-800 text-sm md:text-base">
                Sistem İlk Kurulum / Devir Sihirbazı
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Geliştirme süreci bitip şirketi aktif olarak bu panele geçirdiğiniz gün{" "}
                <strong>tek seferliğine</strong> kullanın; tamamlandığında otomatik gizlenir.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!devirSihirbaziAcik) {
                  const baslangicMap: Record<number, string> = {};
                  umreciler.forEach((u) => {
                    if (u.odenenTutar > 0) baslangicMap[u.id] = String(u.odenenTutar);
                  });
                  setDevirYolcuOdemeleri(baslangicMap);
                }
                setDevirSihirbaziAcik((p) => !p);
              }}
              className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0"
            >
              {devirSihirbaziAcik ? "Sihirbazı Kapat" : "Kurulum Sihirbazını Aç"}
            </button>
          </div>

          {devirSihirbaziAcik && (
            <div className="pt-4 border-t border-stone-200 space-y-5 animate-ns-pop">
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <label className="block text-xs font-bold text-stone-800">
                  1. Mevcut Kasa &amp; Banka Nakit Devir Tutarı (USD $)
                </label>
                <p className="text-[11px] text-stone-500">
                  Geçiş yaptığınız gün şirket kasasında ve bankalarda bulunan toplam nakit tutarı girin (Geçmiş faturaları tek tek girmenize gerek kalmaz).
                </p>
                <input
                  type="number"
                  min={0}
                  placeholder="Örn: 18500 (Boş bırakılabilir)"
                  value={devirKasaTutari}
                  onChange={(e) => setDevirKasaTutari(e.target.value)}
                  className="w-full sm:w-64 h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                />
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                <div>
                  <p className="text-xs font-bold text-stone-800">
                    2. Önceden Kapora / Ödeme Almış Yolcular (Kasayı Şişirmeden İşler)
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Halihazırda Arabistan&apos;da olan veya gelecek turlara önceden ödeme yapmış yolcuların şu ana kadar ödediği tutarı yazın; sadece kalan alacakları takip edilir.
                  </p>
                </div>

                {umreciler.length === 0 ? (
                  <p className="text-xs text-stone-400 italic">
                    Sistemde henüz kayıtlı yolcu bulunmuyor. Önce yolcuları ekleyip sonra bu adımı doldurabilirsiniz.
                  </p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {umreciler
                      .filter((u) => !u.ucretsizMi)
                      .map((u) => {
                        const turAdi =
                          turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                        return (
                          <div
                            key={u.id}
                            className="p-2.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-stone-800 truncate">
                                {u.adSoyad}
                              </p>
                              <p className="text-[10px] text-stone-500 truncate">
                                {turAdi} • Paket: {u.toplamTutar}$
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] text-stone-400">Ödenen ($):</span>
                              <input
                                type="number"
                                min={0}
                                max={u.toplamTutar}
                                placeholder="0"
                                value={devirYolcuOdemeleri[u.id] ?? ""}
                                onChange={(e) =>
                                  setDevirYolcuOdemeleri((prev) => ({
                                    ...prev,
                                    [u.id]: e.target.value,
                                  }))
                                }
                                className="w-24 h-8 px-2 rounded-lg border border-stone-300 bg-stone-50 text-xs font-bold text-right focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDevirTamamlandi(true);
                    setDevirSihirbaziAcik(false);
                    localStorage.setItem("nurusiyah_devir_tamamlandi_v1", "true");
                  }}
                  className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition"
                >
                  İşlem Yapmadan Gizle
                </button>
                <button
                  type="button"
                  onClick={devirKurulumunuUygula}
                  className="touch-manipulation bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold px-5 py-2.5 rounded-xl text-xs shadow-xs transition"
                >
                  Kurulumu Tamamla ve Kapat
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-right">
          <button
            type="button"
            onClick={() => {
              setDevirTamamlandi(false);
              setDevirSihirbaziAcik(true);
              localStorage.removeItem("nurusiyah_devir_tamamlandi_v1");
            }}
            className="text-[11px] text-stone-400 hover:text-stone-600 underline"
          >
            İlk Kurulum / Devir Sihirbazını Tekrar Göster
          </button>
        </div>
      ))}
    </div>
  );
}
