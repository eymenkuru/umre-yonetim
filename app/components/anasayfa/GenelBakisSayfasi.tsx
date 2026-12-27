"use client";

// =====================================================================
// GenelBakisSayfasi
// ---------------------------------------------------------------------
// Genel Bakış (Özet) sekmesinin içeriği.
// Ayarlar > Görünüm'den seçilen 6 düzenin hepsi burada:
// vitrin (Büyük Kartlar), minimal (Yönetici Özeti), aksiyon (Görev Odaklı),
// finans (Finans Kokpiti), kompakt-kart (Hızlı Başlangıç), takvim-odakli (Uçuş Takvimi).
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { UserPlus, Plane, PlusCircle, ScanLine, ArrowUpRight, AlertCircle, FileWarning, MessageCircle, Users, Wallet, Printer, Settings } from "lucide-react";
import { trSayi, trSayi2 } from "../../lib/bicim";
import type { GenelBakisStili, NavigasyonDurumu } from "../../lib/anasayfaTipleri";
import { turGecmisMi, type TurPaketi, type Umreci } from "../TurHesaplayici";

export interface GenelBakisSayfasiProps {
  genelBakisStili: GenelBakisStili;
  navigasyonKaydet: (kismi: Partial<NavigasyonDurumu>) => void;
  sekmeyeGec: (yeniSekmeId: string) => void;
  aktifTurlar: TurPaketi[];
  yaklasanTurBilgisi: { tur: TurPaketi; kalanGun: number; } | null;
  aktifUmreciler: Umreci[];
  toplamKontenjan: number;
  eksikEvrakSayisi: number;
  formatSeciliDoviz: (usdTutar: number) => string;
  kalanToplamAlacak: number;
  tahsilatOrani: number;
  umreciler: Umreci[];
  toplamTahsilEdilen: number;
  beklenenToplamCiro: number;
  eksikEvrakListesi: Umreci[];
  turlar: TurPaketi[];
  handlePasaportToggle: (id: number) => void;
  handleVizeDegistir: (id: number) => void;
  tlKarsiligiGoster: boolean;
  varsayilanDoviz: "USD" | "SAR" | "TL";
  usdKur: number;
  eksikPasaportSayisi: number;
  eksikVizeSayisi: number;
  kasaOzetTutari: number;
  kasaOzetSembol: "USD" | "SAR" | "₺";
}

export default function GenelBakisSayfasi({
  genelBakisStili,
  navigasyonKaydet,
  sekmeyeGec,
  aktifTurlar,
  yaklasanTurBilgisi,
  aktifUmreciler,
  toplamKontenjan,
  eksikEvrakSayisi,
  formatSeciliDoviz,
  kalanToplamAlacak,
  tahsilatOrani,
  umreciler,
  toplamTahsilEdilen,
  beklenenToplamCiro,
  eksikEvrakListesi,
  turlar,
  handlePasaportToggle,
  handleVizeDegistir,
  tlKarsiligiGoster,
  varsayilanDoviz,
  usdKur,
  eksikPasaportSayisi,
  eksikVizeSayisi,
  kasaOzetTutari,
  kasaOzetSembol,
}: GenelBakisSayfasiProps) {
  return (
    <>
                    {genelBakisStili === "vitrin" && (
                      <div className="space-y-5 animate-ns-enter">
                        {/* 1. BÖLÜM: HIZLI AKSİYON KARTLARI */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              navigasyonKaydet({
                                sekme: "umreciler",
                                turDetayId: null,
                                umreciMod: "kayit-al",
                              })
                            }
                            className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                          >
                            <UserPlus className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                                + Yolcu Kaydı
                              </p>
                              <p className="text-[11px] text-stone-500 truncate mt-0.5">
                                Pasaport OCR veya manuel
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              navigasyonKaydet({ sekme: "turlar", turDetayId: null, turAlt: "yeni" })
                            }
                            className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                          >
                            <Plane className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                                Yeni Tur Planla
                              </p>
                              <p className="text-[11px] text-stone-500 truncate mt-0.5">
                                Maliyet &amp; paket hesabı
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              navigasyonKaydet({
                                sekme: "kasa",
                                turDetayId: null,
                                kasaAlt: "islem-ekle",
                              })
                            }
                            className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                          >
                            <PlusCircle className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                                Kasa Hareketi
                              </p>
                              <p className="text-[11px] text-stone-500 truncate mt-0.5">
                                Gelir veya gider işle
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => sekmeyeGec("yazdir")}
                            className="touch-manipulation flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs text-left transition-all duration-200 group"
                          >
                            <ScanLine className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-stone-800 truncate">
                                Excel &amp; PDF Çıktı
                              </p>
                              <p className="text-[11px] text-stone-500 truncate mt-0.5">
                                Kafile ve oda listesi
                              </p>
                            </div>
                          </button>
                        </div>

                        {/* 2. BÖLÜM: TEMEL OPERASYON METRİKLERİ */}
                        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
                          <div
                            onClick={() => sekmeyeGec("turlar")}
                            className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-stone-500">
                                Aktif Kafile
                              </span>
                              <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                            <p className="text-2xl font-bold text-stone-800">
                              {aktifTurlar.length} Tur
                            </p>
                            {yaklasanTurBilgisi ? (
                              <span className="inline-flex items-center text-[11px] font-bold bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)] px-2.5 py-1 rounded-lg w-fit">
                                {yaklasanTurBilgisi.kalanGun >= 0
                                  ? `Uçuşa ${yaklasanTurBilgisi.kalanGun} gün`
                                  : "Seferler aktif"}
                              </span>
                            ) : (
                              <span className="text-xs text-stone-500">Turları yönet →</span>
                            )}
                          </div>

                          <div
                            onClick={() => sekmeyeGec("umreciler")}
                            className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-stone-500">
                                Toplam Yolcu
                              </span>
                              <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                            <p className="text-2xl font-bold text-stone-800">
                              {aktifUmreciler.length}{" "}
                              <span className="text-sm font-medium text-stone-400">
                                / {toplamKontenjan}
                              </span>
                            </p>
                            <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                                style={{
                                  width: `${
                                    toplamKontenjan > 0
                                      ? Math.min(100, Math.round((aktifUmreciler.length / toplamKontenjan) * 100))
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>

                          <div
                            onClick={() =>
                              navigasyonKaydet({
                                sekme: "umreciler",
                                turDetayId: null,
                                umreciMod: "liste",
                                eksikFiltre: true,
                              })
                            }
                            className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                                Eksik Evrak
                              </span>
                              <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                            <p className="text-2xl font-bold text-stone-800">
                              {eksikEvrakSayisi} Kişi
                            </p>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg w-fit ${
                                eksikEvrakSayisi > 0
                                  ? "bg-red-50 text-red-700"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {eksikEvrakSayisi > 0 ? "Listeyi aç →" : "Tüm evraklar tamam ✓"}
                            </span>
                          </div>

                          <div
                            onClick={() => sekmeyeGec("kasa")}
                            className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md shadow-xs cursor-pointer group transition-all duration-200 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-stone-500">
                                Kalan Alacak
                              </span>
                              <ArrowUpRight className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </div>
                            <p className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)]">
                              {formatSeciliDoviz(kalanToplamAlacak)}
                            </p>
                            <span className="text-[11px] font-semibold text-stone-500">
                              Tahsilat Oranı: %{tahsilatOrani}
                            </span>
                          </div>
                        </div>

                        {/* 3. BÖLÜM: AKTİF KAFİLELER + TAHSİLAT ÖZETİ */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-xs space-y-4 h-full flex flex-col justify-between">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                                <div className="min-w-0">
                                  <h3 className="font-bold text-stone-800 text-sm">
                                    Aktif Kafileler
                                  </h3>
                                  <p className="text-xs text-stone-500 truncate mt-0.5">
                                    Odalama, PNR ve yolcu detayları için karta dokunun
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => sekmeyeGec("turlar")}
                                  className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline shrink-0"
                                >
                                  Tüm Turlar →
                                </button>
                              </div>

                              <div className="space-y-3">
                                {aktifTurlar.map((tur) => {
                                  const turYolculari = umreciler.filter((u) => u.turId === tur.id);
                                  const dolulukYuzde = Math.min(
                                    100,
                                    Math.round((turYolculari.length / Math.max(1, tur.kontenjan)) * 100)
                                  );
                                  const tamEvrakSayisi = turYolculari.filter(
                                    (u) => u.pasaportTeslim && u.vizeDurumu === "Onaylandı"
                                  ).length;

                                  return (
                                    <div
                                      key={tur.id}
                                      onClick={() =>
                                        navigasyonKaydet({ sekme: "turlar", turDetayId: tur.id })
                                      }
                                      className="p-4 rounded-2xl border border-stone-200/80 bg-stone-50/70 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer transition-all duration-200 space-y-3"
                                    >
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <h4 className="font-bold text-stone-800 text-sm uppercase truncate">
                                            {tur.ad.toLocaleUpperCase("tr-TR")}
                                          </h4>
                                          <p className="text-xs text-stone-500 mt-0.5">
                                            Gidiş: {tur.baslangicTarihi} • {tur.mekkeGece}G Mekke +{" "}
                                            {tur.medineGece}G Medine
                                          </p>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700">
                                            Evrak: {tamEvrakSayisi}/{turYolculari.length}
                                          </span>
                                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]">
                                            {turYolculari.length}/{tur.kontenjan} Kişi
                                          </span>
                                        </div>
                                      </div>

                                      <div className="space-y-1.5">
                                        <div className="w-full bg-stone-200/80 h-2 rounded-full overflow-hidden">
                                          <div
                                            className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                                            style={{ width: `${dolulukYuzde}%` }}
                                          />
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                                          <span>Doluluk: %{dolulukYuzde}</span>
                                          <span>
                                            2&apos;li: {formatSeciliDoviz(tur.fiyat2Li)} • 3&apos;lü: {formatSeciliDoviz(tur.fiyat3Lu)} •
                                            4&apos;lü: {formatSeciliDoviz(tur.fiyat4Lu)}
                                          </span>
                                        </div>
                                        {(() => {
                                          const turKalan = turYolculari.reduce(
                                            (acc, u) =>
                                              acc +
                                              (u.ucretsizMi
                                                ? 0
                                                : Math.max(0, Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0))),
                                            0
                                          );
                                          return (
                                            <div className="pt-2 border-t border-stone-200/70 flex items-center justify-between text-[11px]">
                                              <span className="font-medium text-stone-500">
                                                Tur Kalan Alacak
                                              </span>
                                              <span
                                                className={`font-bold ${
                                                  turKalan > 0
                                                    ? "text-amber-700"
                                                    : "text-emerald-700"
                                                }`}
                                              >
                                                {turKalan > 0
                                                  ? formatSeciliDoviz(turKalan)
                                                  : "Alacak Yok ✓"}
                                              </span>
                                            </div>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="bg-white p-5 rounded-2xl border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] transition-all duration-200 shadow-xs space-y-4 h-full flex flex-col justify-between">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                                <div>
                                  <h3 className="font-bold text-stone-800 text-sm">
                                    Tahsilat Özeti
                                  </h3>
                                  <p className="text-xs text-stone-500 mt-0.5">
                                    Sözleşme, tahsilat ve alacak durumu
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => sekmeyeGec("kasa")}
                                  className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline shrink-0"
                                >
                                  Kasayı Aç →
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                                  <span className="text-stone-500 block">Tahsil Edilen</span>
                                  <span className="text-base font-bold text-emerald-700 mt-1 block">
                                    +{formatSeciliDoviz(toplamTahsilEdilen)}
                                  </span>
                                </div>
                                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                                  <span className="text-stone-500 block">Toplam Sözleşme</span>
                                  <span className="text-base font-bold text-stone-800 mt-1 block">
                                    {formatSeciliDoviz(beklenenToplamCiro)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-2">
                              <div className="flex justify-between text-xs font-semibold">
                                <span className="text-stone-500">Tahsilat İlerlemesi</span>
                                <span className="text-[var(--ns-accent-text,#9E7538)]">
                                  %{tahsilatOrani}
                                </span>
                              </div>
                              <div className="w-full bg-stone-200/80 h-2.5 rounded-full overflow-hidden">
                                <div
                                  className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
                                  style={{ width: `${tahsilatOrani}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 4. BÖLÜM: EVRAK BEKLEYENLER */}
                        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-xs space-y-3.5 w-full">
                          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                            <h3 className="font-bold text-stone-800 text-sm inline-flex items-center gap-1.5">
                              <FileWarning className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
                              Evrak Bekleyenler ({eksikEvrakSayisi})
                            </h3>
                            {eksikEvrakSayisi > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigasyonKaydet({
                                    sekme: "umreciler",
                                    turDetayId: null,
                                    umreciMod: "liste",
                                    eksikFiltre: true,
                                  })
                                }
                                className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                              >
                                Tümünü Gör →
                              </button>
                            )}
                          </div>

                          {eksikEvrakListesi.length === 0 ? (
                            <div className="py-5 text-center text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl">
                              ✓ Tüm yolcuların pasaport ve vize işlemleri tamamlanmış.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {eksikEvrakListesi.slice(0, 6).map((u) => {
                                const turAdi =
                                  turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                                const temizTel = (u.telefon || "").replace(/\D/g, "");
                                const wpTel = temizTel.startsWith("0")
                                  ? `9${temizTel}`
                                  : temizTel.startsWith("90")
                                  ? temizTel
                                  : temizTel
                                  ? `90${temizTel}`
                                  : "";
                                const wpMesaj = encodeURIComponent(
                                  `Sayın ${u.adSoyad}, Nurusiyah Turizm (${turAdi}) kaydınız için eksik evrak/pasaport sürecinizi hatırlatmak isteriz.`
                                );

                                return (
                                  <div
                                    key={u.id}
                                    className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 hover:border-[var(--ns-accent,#DFB468)] transition-all duration-200 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-bold text-stone-800 text-xs truncate">
                                        {u.adSoyad}
                                      </p>
                                      <p className="text-[11px] text-stone-500 truncate">
                                        {turAdi}
                                      </p>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handlePasaportToggle(u.id)}
                                        className={`touch-manipulation px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                          u.pasaportTeslim
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-red-50 text-red-700 border-red-200"
                                        }`}
                                      >
                                        {u.pasaportTeslim ? "Pasaport ✓" : "Pasaport !"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleVizeDegistir(u.id)}
                                        className="touch-manipulation px-2 py-1 rounded-lg text-[10px] font-bold bg-white border border-stone-200 text-stone-700"
                                      >
                                        {u.vizeDurumu}
                                      </button>
                                      {wpTel && (
                                        <a
                                          href={`https://wa.me/${wpTel}?text=${wpMesaj}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="WhatsApp Hatırlatma"
                                          className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
                                        >
                                          <MessageCircle className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {genelBakisStili === "minimal" && (
                      <div className="space-y-6 animate-ns-enter">
                        <div className="bg-white p-7 rounded-3xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-6">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-widest text-[var(--ns-accent-text,#9E7538)]">
                              Nurusiyah Turizm • Yönetici Özeti
                            </span>
                            <h3 className="text-2xl font-bold text-stone-900 mt-1">
                              Operasyon Durumu Genel Bakış
                            </h3>
                            <p className="text-xs text-stone-500 mt-1">
                              Sistemde kayıtlı toplam {aktifUmreciler.length} aktif yolcu ve {aktifTurlar.length} aktif kafile bulunmaktadır.
                            </p>
                          </div>

                          <div className="flex gap-6">
                            <div className="text-right">
                              <span className="text-xs text-stone-400 block">Aktif Yolcu</span>
                              <span className="text-2xl font-bold text-stone-800">{aktifUmreciler.length}</span>
                            </div>
                            <div className="w-px bg-stone-200" />
                            <div className="text-right">
                              <span className="text-xs text-stone-400 block">Kalan Alacak</span>
                              <span className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)]">
                                {formatSeciliDoviz(kalanToplamAlacak)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div
                            onClick={() => sekmeyeGec("turlar")}
                            className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-3"
                          >
                            <Plane className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <div>
                              <h4 className="font-bold text-stone-800 text-base">
                                Aktif Turlar ({aktifTurlar.length})
                              </h4>
                              <p className="text-xs text-stone-500 mt-0.5">
                                Tur bazlı kalan alacak ve doluluk
                              </p>
                            </div>
                            <div className="space-y-1.5 pt-2 border-t border-stone-100 text-xs">
                              {aktifTurlar.map((t) => {
                                const tKalan = umreciler
                                  .filter((u) => u.turId === t.id)
                                  .reduce(
                                    (acc, u) =>
                                      acc +
                                      (u.ucretsizMi
                                        ? 0
                                        : Math.max(
                                            0,
                                            Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0)
                                          )),
                                    0
                                  );
                                return (
                                  <div
                                    key={t.id}
                                    className="flex items-center justify-between gap-2"
                                  >
                                    <span className="text-stone-600 font-medium truncate">
                                      {t.ad}
                                    </span>
                                    <span
                                      className={`font-bold shrink-0 ${
                                        tKalan > 0 ? "text-amber-700" : "text-emerald-700"
                                      }`}
                                    >
                                      {tKalan > 0 ? formatSeciliDoviz(tKalan) : "0$ ✓"}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          <div
                            onClick={() => sekmeyeGec("umreciler")}
                            className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-2.5"
                          >
                            <Users className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <h4 className="font-bold text-stone-800 text-base">
                              Yolcu &amp; Evrak Arşivi
                            </h4>
                            <p className="text-xs text-stone-500">Pasaport ve vize durum takibi</p>
                          </div>
                          <div
                            onClick={() => sekmeyeGec("kasa")}
                            className="group bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 space-y-2.5"
                          >
                            <Wallet className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <h4 className="font-bold text-stone-800 text-base">Kasa &amp; Finans</h4>
                            <p className="text-xs text-stone-500">
                              Gelir, gider ve tur net kâr raporu
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {genelBakisStili === "aksiyon" && (
                      <div className="space-y-6 animate-ns-enter">
                        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-4">
                          <div>
                            <span className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] uppercase tracking-wider">
                              Öncelikli Operasyon Görevleri
                            </span>
                            <h3 className="text-lg font-bold text-stone-800 mt-0.5">
                              Bugün İlgilenilmesi Gereken İşlemler
                            </h3>
                          </div>
                          <span
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                              eksikEvrakSayisi > 0
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {eksikEvrakSayisi} Eksik Evrak
                          </span>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                          <h4 className="font-bold text-stone-800 text-sm">
                            Pasaportu veya Vizesi Beklenen Yolcular
                          </h4>
                          {eksikEvrakListesi.length === 0 ? (
                            <div className="p-8 text-center text-emerald-600 font-semibold text-sm">
                              ✓ Harika! Bekleyen veya eksik evrakı olan yolcu bulunmuyor.
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {eksikEvrakListesi.map((u) => {
                                const turAdi =
                                  turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
                                return (
                                  <div
                                    key={u.id}
                                    className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-xs transition-all duration-200 flex items-center justify-between gap-2"
                                  >
                                    <div>
                                      <p className="font-bold text-stone-800 text-xs">{u.adSoyad}</p>
                                      <p className="text-[11px] text-stone-500">{turAdi}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handlePasaportToggle(u.id)}
                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                          u.pasaportTeslim
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-red-50 text-red-700 border-red-200"
                                        }`}
                                      >
                                        {u.pasaportTeslim ? "Pasaport ✓" : "Pasaport Eksik"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleVizeDegistir(u.id)}
                                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white border border-stone-200 text-stone-700"
                                      >
                                        Vize: {u.vizeDurumu}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {genelBakisStili === "finans" && (
                      <div className="space-y-6 animate-ns-enter">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div
                            onClick={() => sekmeyeGec("kasa")}
                            className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                          >
                            <span className="text-xs text-stone-500 font-medium">
                              Toplam Sözleşme Cirosu
                            </span>
                            <p className="text-2xl font-bold text-stone-900 mt-1">
                              {formatSeciliDoviz(beklenenToplamCiro)}
                            </p>
                            {tlKarsiligiGoster && varsayilanDoviz !== "TL" && (
                              <span className="text-[11px] text-stone-400">
                                ≈ {trSayi(Math.round(beklenenToplamCiro * usdKur))} ₺
                              </span>
                            )}
                          </div>
                          <div
                            onClick={() => sekmeyeGec("kasa")}
                            className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                          >
                            <span className="text-xs text-stone-500 font-medium">
                              Tahsil Edilen Tutar
                            </span>
                            <p className="text-2xl font-bold text-emerald-700 mt-1">
                              +{formatSeciliDoviz(toplamTahsilEdilen)}
                            </p>
                            <span className="text-[11px] text-stone-400">
                              Tahsilat Oranı: %{tahsilatOrani}
                            </span>
                          </div>
                          <div
                            onClick={() => sekmeyeGec("kasa")}
                            className="bg-white p-6 rounded-2xl border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md cursor-pointer transition-all duration-200 shadow-xs"
                          >
                            <span className="text-xs text-stone-500 font-medium">
                              Kalan Toplam Alacak
                            </span>
                            <p className="text-2xl font-bold text-[var(--ns-accent-text,#9E7538)] mt-1">
                              {formatSeciliDoviz(kalanToplamAlacak)}
                            </p>
                            {tlKarsiligiGoster && varsayilanDoviz !== "TL" && (
                              <span className="text-[11px] text-stone-400">
                                ≈ {trSayi(Math.round(kalanToplamAlacak * usdKur))} ₺
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                          <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                            <h4 className="font-bold text-stone-800 text-sm">
                              Tur Bazlı Finansal Dağılım
                            </h4>
                            <button
                              type="button"
                              onClick={() => sekmeyeGec("kasa")}
                              className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                            >
                              Detaylı Kasa Raporu →
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {aktifTurlar.map((t) => {
                              const yolcular = umreciler.filter((u) => u.turId === t.id);
                              const ciro = yolcular.reduce(
                                (a, b) => a + (b.ucretsizMi ? 0 : Number(b.toplamTutar || 0)),
                                0
                              );
                              const odenen = yolcular.reduce(
                                (a, b) => a + (b.ucretsizMi ? 0 : Number(b.odenenTutar || 0)),
                                0
                              );
                              return (
                                <div
                                  key={t.id}
                                  onClick={() =>
                                    navigasyonKaydet({ sekme: "turlar", turDetayId: t.id })
                                  }
                                  className="p-4 rounded-xl border border-stone-200 bg-stone-50 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer transition-all duration-200 space-y-2"
                                >
                                  <div className="flex justify-between items-center text-sm font-bold text-stone-800">
                                    <span>{t.ad}</span>
                                    <span className="text-xs bg-white px-2 py-1 rounded border border-stone-200">
                                      {yolcular.length} Yolcu
                                    </span>
                                  </div>
                                  {(() => {
                                    const turKalanAlacak = yolcular.reduce(
                                      (acc, b) =>
                                        acc +
                                        (b.ucretsizMi
                                          ? 0
                                          : Math.max(
                                              0,
                                              Number(b.toplamTutar || 0) - Number(b.odenenTutar || 0)
                                            )),
                                      0
                                    );
                                    return (
                                      <div className="space-y-1.5 text-xs text-stone-600">
                                        <div className="flex justify-between">
                                          <span>Ciro: {formatSeciliDoviz(ciro)}</span>
                                          <span className="font-bold text-emerald-700">
                                            Tahsil: {formatSeciliDoviz(odenen)}
                                          </span>
                                        </div>
                                        <div className="pt-1.5 border-t border-stone-200/80 flex justify-between items-center">
                                          <span className="font-semibold text-stone-700">
                                            Kalan Alacak:
                                          </span>
                                          <span
                                            className={`font-extrabold ${
                                              turKalanAlacak > 0
                                                ? "text-amber-700"
                                                : "text-emerald-700"
                                            }`}
                                          >
                                            {turKalanAlacak > 0
                                              ? formatSeciliDoviz(turKalanAlacak)
                                              : "Tamamlandı ✓"}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

      {genelBakisStili === "kompakt-kart" && (
                      <div className="space-y-4 animate-ns-enter">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <button
                            type="button"
                            onClick={() => sekmeyeGec("turlar")}
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <Plane className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">
                              {aktifTurlar.length} Aktif Tur
                            </p>
                            <p className="text-xs text-stone-500">Kafile ve odalama yönetimi →</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => sekmeyeGec("umreciler")}
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <Users className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">
                              {aktifUmreciler.length} Yolcu
                            </p>
                            <p className="text-xs text-stone-500">Pasaport ve kayıt listesi →</p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              navigasyonKaydet({
                                sekme: "umreciler",
                                turDetayId: null,
                                umreciMod: "liste",
                                eksikFiltre: true,
                              })
                            }
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <AlertCircle className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">
                              {eksikEvrakSayisi} Eksik Evrak
                            </p>
                            <p className="text-xs text-stone-500">
                              {eksikEvrakSayisi > 0
                                ? `${eksikPasaportSayisi} Pasaport • ${eksikVizeSayisi} Vize →`
                                : "Tüm evraklar tamam ✓"}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => sekmeyeGec("kasa")}
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <Wallet className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">
                              {trSayi2(kasaOzetTutari)} {kasaOzetSembol}
                            </p>
                            <p className="text-xs text-stone-500">Fiili net kasa (gelir − gider) →</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => sekmeyeGec("yazdir")}
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <Printer className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">Excel &amp; PDF</p>
                            <p className="text-xs text-stone-500">Yolcu ve oda çıktısı al →</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => sekmeyeGec("ayarlar")}
                            className="group p-5 rounded-2xl bg-white border border-stone-200/90 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-md text-left space-y-2 shadow-xs transition-all duration-200"
                          >
                            <Settings className="w-6 h-6 text-[var(--ns-accent-text,#9E7538)] transition-transform duration-200 group-hover:scale-110" />
                            <p className="text-lg font-bold text-stone-800">Ayarlar</p>
                            <p className="text-xs text-stone-500">Tema, yedek ve güvenlik →</p>
                          </button>
                        </div>
                      </div>
                    )}

                    {genelBakisStili === "takvim-odakli" && (
                      <div className="space-y-4 animate-ns-enter">
                        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ns-accent-text,#9E7538)]">
                              Sefer &amp; Uçuş Takvimi
                            </span>
                            <h3 className="text-base md:text-lg font-bold text-stone-800 mt-0.5">
                              {yaklasanTurBilgisi
                                ? `Sıradaki Kafile: ${yaklasanTurBilgisi.tur.ad}`
                                : "Planlanmış Kafile Bulunmuyor"}
                            </h3>
                          </div>
                          {yaklasanTurBilgisi && (
                            <span className="px-3.5 py-2 rounded-xl bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-xs font-extrabold shrink-0">
                              {yaklasanTurBilgisi.kalanGun >= 0
                                ? `${yaklasanTurBilgisi.kalanGun} Gün Kaldı`
                                : "Aktif Sefer"}
                            </span>
                          )}
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                          <h4 className="font-bold text-stone-800 text-sm">
                            Tarih Sırasına Göre Kafile Akışı
                          </h4>
                          <div className="space-y-2.5">
                            {turlar
                              .filter((t) => !turGecmisMi(t))
                              .sort(
                                (a, b) =>
                                  new Date(a.baslangicTarihi).getTime() -
                                  new Date(b.baslangicTarihi).getTime()
                              )
                              .map((tur) => {
                                const kisi = umreciler.filter((u) => u.turId === tur.id).length;
                                return (
                                  <div
                                    key={tur.id}
                                    onClick={() =>
                                      navigasyonKaydet({ sekme: "turlar", turDetayId: tur.id })
                                    }
                                    className="group p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:-translate-y-0.5 hover:shadow-sm flex items-center justify-between gap-3 cursor-pointer transition-all duration-200"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <span className="px-2.5 py-1.5 rounded-lg bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)] font-mono text-xs font-bold shrink-0">
                                        {tur.baslangicTarihi}
                                      </span>
                                      <div className="min-w-0">
                                        <p className="font-bold text-stone-800 text-xs md:text-sm truncate uppercase">
                                          {tur.ad.toLocaleUpperCase("tr-TR")}
                                        </p>
                                        <p className="text-[11px] text-stone-500">
                                          {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
                                        </p>
                                      </div>
                                    </div>
                                    <span className="text-xs font-bold text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                                      {kisi}/{tur.kontenjan} Yolcu →
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      </div>
                    )}
    </>
  );
}
