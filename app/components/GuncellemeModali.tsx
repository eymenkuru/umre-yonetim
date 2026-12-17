"use client";

import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { hataKaydet } from "../lib/hataKaydi";

// Bir notu "Başlık: açıklama; açıklama" biçiminden ayırır; okunurluk için
// başlık kalın yazılır, ";" ile ayrılan parçalar ayrı satırlarda gösterilir.
const notuAyristir = (satir: string): { baslik: string; maddeler: string[] } => {
  const temiz = satir.replace(/^[-•*]\s*/, "").trim();
  const ikiNokta = temiz.indexOf(": ");
  const baslikVar = ikiNokta > 0 && ikiNokta <= 60;
  const baslik = baslikVar ? temiz.slice(0, ikiNokta).trim() : "";
  const govde = baslikVar ? temiz.slice(ikiNokta + 2).trim() : temiz;
  const maddeler = govde
    .split(/;\s+/)
    .map((m) => m.trim())
    .filter(Boolean)
    .map((m) => m.charAt(0).toLocaleUpperCase("tr-TR") + m.slice(1));
  return { baslik, maddeler: maddeler.length > 0 ? maddeler : [govde] };
};

export interface SurumNotuKaydi {
  version: string;
  notes: string[];
}

export interface GuncellemeBilgisi {
  version: string;
  minNativeVersion?: string;
  updateType?: "bundle" | "native";
  bundleUrl?: string;
  bundleSha256?: string;
  bundleSize?: number;
  apkUrl?: string;
  exeUrl?: string;
  notes?: string;
  changelog?: SurumNotuKaydi[];
}

const surumKarsilastir = (a: string, b: string): number => {
  const pa = String(a || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
};

interface Props {
  bilgi: GuncellemeBilgisi;
  mevcutSurum: string;
  electronMu: boolean;
  onKapat: () => void;
}

type Durum = "hazir" | "indiriliyor" | "indi" | "izin-gerekli" | "hata";

interface NativeUpdaterPlugin {
  downloadApk(options: { url: string }): Promise<{ path: string }>;
  installApk(): Promise<{ installed: boolean; permissionRequired?: boolean }>;
  downloadBundle(options: {
    url: string;
    version: string;
    sha256?: string;
    expectedSize?: number;
  }): Promise<{ version: string; path: string }>;
  applyBundle(): Promise<{ applied: boolean }>;
  addListener(
    eventName: "downloadProgress",
    listenerFunc: (data: {
      percent: number;
      downloadedBytes: number;
      totalBytes: number;
    }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const formatMb = (bytes: number): string => {
  if (!bytes || bytes <= 0) return "0 MB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

export default function GuncellemeModali({
  bilgi,
  mevcutSurum,
  electronMu,
  onKapat,
}: Props) {
  const [durum, setDurum] = useState<Durum>("hazir");
  const [yuzde, setYuzde] = useState<number>(0);
  const [indirilenByte, setIndirilenByte] = useState<number>(0);
  const [toplamByte, setToplamByte] = useState<number>(0);
  const [hataMesaji, setHataMesaji] = useState<string>("");
  const [androidNativeMi, setAndroidNativeMi] = useState<boolean>(false);

  const pluginRef = useRef<NativeUpdaterPlugin | null>(null);
  const bundleMi = bilgi.updateType === "bundle" && Boolean(bilgi.bundleUrl);

  useEffect(() => {
    let iptal = false;
    (async () => {
      try {
        const { Capacitor, registerPlugin } = await import("@capacitor/core");
        if (
          !iptal &&
          Capacitor.isNativePlatform() &&
          Capacitor.getPlatform() === "android"
        ) {
          pluginRef.current = registerPlugin<NativeUpdaterPlugin>("AppUpdater");
          setAndroidNativeMi(true);
        }
      } catch (hata) {
        hataKaydet("Android güncelleme eklentisi yüklenemedi (web/Electron ortamında normaldir)", hata);
      }
    })();
    return () => {
      iptal = true;
    };
  }, []);

  // Electron ana sürecinden gelen canlı indirme olaylarını dinle
  useEffect(() => {
    if (!electronMu) return;
    const dinle = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          type: "progress" | "ready" | "error";
          percent?: number;
          downloadedBytes?: number;
          totalBytes?: number;
          message?: string;
        }>
      ).detail;
      if (!detail) return;

      if (detail.type === "progress") {
        setDurum("indiriliyor");
        if (typeof detail.percent === "number") setYuzde(detail.percent);
        if (typeof detail.downloadedBytes === "number") {
          setIndirilenByte(detail.downloadedBytes);
        }
        if (typeof detail.totalBytes === "number") {
          setToplamByte(detail.totalBytes);
        }
      } else if (detail.type === "ready") {
        setYuzde(100);
        setDurum("indi");
      } else if (detail.type === "error") {
        setHataMesaji(detail.message || "Güncelleme indirilirken hata oluştu.");
        setDurum("hata");
      }
    };

    window.addEventListener("ns:update-event", dinle);
    return () => window.removeEventListener("ns:update-event", dinle);
  }, [electronMu]);

  const hedefUrl = bundleMi
    ? bilgi.bundleUrl || ""
    : electronMu
    ? bilgi.exeUrl || ""
    : bilgi.apkUrl || "";

  const tarayiciYedekUrl = electronMu ? bilgi.exeUrl || "" : bilgi.apkUrl || "";

  const surumNotGruplari: SurumNotuKaydi[] = (() => {
    if (Array.isArray(bilgi.changelog) && bilgi.changelog.length > 0) {
      const aralik = bilgi.changelog
        .filter(
          (kayit) =>
            kayit?.version &&
            Array.isArray(kayit.notes) &&
            kayit.notes.length > 0 &&
            surumKarsilastir(kayit.version, mevcutSurum) > 0 &&
            surumKarsilastir(kayit.version, bilgi.version) <= 0
        )
        .sort((a, b) => surumKarsilastir(b.version, a.version));
      if (aralik.length > 0) return aralik;
    }

    const satirlar = (bilgi.notes || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    return satirlar.length > 0
      ? [{ version: bilgi.version, notes: satirlar }]
      : [];
  })();

  const indirmeyiBaslat = async () => {
    if (!hedefUrl) {
      setHataMesaji("Bu platform için indirme bağlantısı bulunamadı.");
      setDurum("hata");
      return;
    }

    setHataMesaji("");
    setYuzde(0);
    setIndirilenByte(0);
    setToplamByte(bundleMi && bilgi.bundleSize ? bilgi.bundleSize : 0);

    // 1. WINDOWS (ELECTRON)
    if (electronMu) {
      setDurum("indiriliyor");
      if (bundleMi) {
        console.log(
          "__NS_BUNDLE_START__" +
            JSON.stringify({
              url: hedefUrl,
              version: bilgi.version,
              sha256: bilgi.bundleSha256 || "",
              expectedSize: bilgi.bundleSize || 0,
            })
        );
      } else {
        console.log(
          "__NS_UPDATE_START__" +
            JSON.stringify({
              url: hedefUrl,
              version: bilgi.version,
            })
        );
      }
      return;
    }

    // 2. ANDROID (CAPACITOR NATIVE)
    if (androidNativeMi && pluginRef.current) {
      setDurum("indiriliyor");
      let listenerHandle: { remove: () => Promise<void> } | null = null;
      try {
        listenerHandle = await pluginRef.current.addListener(
          "downloadProgress",
          (p) => {
            setYuzde(p.percent ?? 0);
            setIndirilenByte(p.downloadedBytes ?? 0);
            setToplamByte(p.totalBytes ?? 0);
          }
        );
        if (bundleMi) {
          await pluginRef.current.downloadBundle({
            url: hedefUrl,
            version: bilgi.version,
            sha256: bilgi.bundleSha256 || "",
            expectedSize: bilgi.bundleSize || 0,
          });
        } else {
          await pluginRef.current.downloadApk({ url: hedefUrl });
        }
        setYuzde(100);
        setDurum("indi");
      } catch (err) {
        const mesaj =
          err instanceof Error
            ? err.message
            : "Güncelleme indirilemedi. İnternet bağlantınızı kontrol edin.";
        setHataMesaji(mesaj);
        setDurum("hata");
      } finally {
        if (listenerHandle) {
          listenerHandle.remove().catch(() => {});
        }
      }
      return;
    }

    // 3. WEB TARAYICI YEDEĞİ
    window.open(tarayiciYedekUrl || hedefUrl, "_blank", "noopener,noreferrer");
  };

  const kurulumuBaslat = async () => {
    if (electronMu) {
      console.log(bundleMi ? "__NS_BUNDLE_APPLY__" : "__NS_UPDATE_INSTALL__");
      return;
    }

    if (androidNativeMi && pluginRef.current) {
      try {
        if (bundleMi) {
          await pluginRef.current.applyBundle();
          return;
        }
        const res = await pluginRef.current.installApk();
        if (res?.permissionRequired) {
          setDurum("izin-gerekli");
        }
      } catch (err) {
        const mesaj =
          err instanceof Error ? err.message : "Kurulum ekranı açılamadı.";
        setHataMesaji(mesaj);
        setDurum("hata");
      }
      return;
    }

    if (tarayiciYedekUrl) {
      window.open(tarayiciYedekUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      onPointerDown={(e) => {
        e.currentTarget.dataset.backdropDown =
          e.target === e.currentTarget ? "1" : "0";
      }}
      onClick={(e) => {
        const disardanBasildi = e.currentTarget.dataset.backdropDown === "1";
        e.currentTarget.dataset.backdropDown = "0";
        if (
          durum !== "indiriliyor" &&
          e.target === e.currentTarget &&
          (disardanBasildi || e.detail === 0)
        ) {
          onKapat();
        }
      }}
      className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:max-w-lg bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden animate-ns-pop"
      >
        {/* ÜST BAŞLIK */}
        <div className="bg-[#141416] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[var(--ns-accent,#DFB468)]/15 border border-[var(--ns-accent,#DFB468)]/40 flex items-center justify-center shrink-0">
              {bundleMi ? (
                <Zap className="w-5 h-5 text-[var(--ns-accent,#DFB468)]" />
              ) : (
                <Sparkles className="w-5 h-5 text-[var(--ns-accent,#DFB468)]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ns-accent,#DFB468)]">
                {bundleMi
                  ? "Hızlı Güncelleme" +
                    (bilgi.bundleSize
                      ? " • " + formatMb(bilgi.bundleSize)
                      : "")
                  : electronMu
                  ? "Windows Tam Paket"
                  : "Android Tam Paket"}
              </p>
              <h3 className="text-base font-bold text-white truncate">
                {durum === "indi"
                  ? "Güncelleme Kuruluma Hazır"
                  : durum === "indiriliyor"
                  ? "Güncelleme İndiriliyor..."
                  : "Yeni Güncelleme Hazır"}
              </h3>
            </div>
          </div>

          {durum !== "indiriliyor" && (
            <button
              type="button"
              onClick={onKapat}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* İÇERİK */}
        <div className="p-5 space-y-4 text-xs sm:text-sm">
          <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-50 border border-stone-200/80">
            <span className="text-xs font-semibold text-stone-500">Sürüm</span>
            <div className="flex items-center gap-2 font-mono text-xs font-bold">
              <span className="px-2 py-0.5 rounded-md bg-stone-200/80 text-stone-600">
                v{mevcutSurum}
              </span>
              <span className="text-stone-400">→</span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#141416] text-[var(--ns-accent,#DFB468)]">
                v{bilgi.version}
              </span>
            </div>
          </div>

          {surumNotGruplari.length > 0 &&
            (durum === "hazir" ||
              durum === "indiriliyor" ||
              durum === "indi") && (
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  {surumNotGruplari.length > 1
                    ? "Güncelleme Notları (v" +
                      mevcutSurum +
                      " → v" +
                      bilgi.version +
                      ")"
                    : "Bu Sürümdeki Yenilikler"}
                </p>
                <div className="space-y-3 max-h-[42vh] overflow-y-auto overscroll-contain pr-1 -mr-1">
                  {surumNotGruplari.map((grup) => (
                    <div key={grup.version} className="space-y-1.5">
                      {surumNotGruplari.length > 1 && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#141416] text-[var(--ns-accent,#DFB468)] font-mono text-[10px] font-bold">
                          v{grup.version}
                        </span>
                      )}
                      <ul className="space-y-1.5">
                        {grup.notes.map((satir, i) => {
                          const { baslik, maddeler } = notuAyristir(satir);
                          return (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-stone-200/70"
                            >
                              <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-[var(--ns-accent,#DFB468)] shrink-0" />
                              <div className="min-w-0 space-y-0.5">
                                {baslik && (
                                  <p className="text-[13px] font-bold text-stone-900 leading-snug">
                                    {baslik}
                                  </p>
                                )}
                                {maddeler.length === 1 ? (
                                  <p
                                    className={
                                      baslik
                                        ? "text-xs text-stone-600 leading-relaxed"
                                        : "text-[13px] font-semibold text-stone-800 leading-snug"
                                    }
                                  >
                                    {maddeler[0]}
                                  </p>
                                ) : (
                                  <ul className="space-y-0.5">
                                    {maddeler.map((m, j) => (
                                      <li
                                        key={j}
                                        className="flex items-start gap-1.5 text-xs text-stone-600 leading-relaxed"
                                      >
                                        <span className="text-stone-300 shrink-0">–</span>
                                        <span>{m}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {durum === "indiriliyor" && (
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-stone-700 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--ns-accent-text,#9E7538)]" />
                  Paket indiriliyor...
                </span>
                <span className="text-[var(--ns-accent-text,#9E7538)] font-mono">
                  %{yuzde}
                </span>
              </div>
              <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] rounded-full transition-all duration-150"
                  style={{ width: Math.max(4, Math.min(100, yuzde)) + "%" }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-stone-500 font-mono">
                <span>
                  {toplamByte > 0
                    ? formatMb(indirilenByte) + " / " + formatMb(toplamByte)
                    : indirilenByte > 0
                    ? formatMb(indirilenByte) + " indirildi"
                    : "Sunucuya bağlanılıyor..."}
                </span>
                <span>Lütfen kapatmayın</span>
              </div>
            </div>
          )}

          {durum === "indi" && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">İndirme tamamlandı!</p>
                <p className="text-emerald-800/90 leading-relaxed">
                  {bundleMi
                    ? "Uygula dediğinizde kurulum ekranı açılmadan uygulama 1-2 saniyede yeni sürüme geçer."
                    : electronMu
                    ? "Yükle dediğinizde mevcut uygulama kapanır, yeni sürüm otomatik kurulup açılır."
                    : "Yükle dediğinizde Android güncelleme onayı açılır; mevcut verileriniz silinmeden güncellenir."}
                </p>
              </div>
            </div>
          )}

          {durum === "izin-gerekli" && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 text-xs">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">Tek Seferlik Yükleme İzni Gerekli</p>
                <p className="leading-relaxed">
                  Açılan ayardan{" "}
                  <strong>&quot;Bu kaynaktan izin ver&quot;</strong> seçeneğini
                  açıp geri dönün, ardından aşağıdaki <strong>Yükle</strong>{" "}
                  tuşuna dokunun.
                </p>
              </div>
            </div>
          )}

          {durum === "hata" && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{hataMesaji || "Güncelleme işlemi başarısız oldu."}</span>
            </div>
          )}

          {/* BUTONLAR */}
          <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
            {durum === "hazir" && (
              <>
                <button
                  type="button"
                  onClick={onKapat}
                  className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 text-xs font-bold transition"
                >
                  Daha Sonra
                </button>
                <button
                  type="button"
                  onClick={indirmeyiBaslat}
                  className="touch-manipulation flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-sm hover:opacity-95 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Güncellemeyi İndir</span>
                </button>
              </>
            )}

            {(durum === "indi" || durum === "izin-gerekli") && (
              <>
                <button
                  type="button"
                  onClick={onKapat}
                  className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 text-xs font-bold transition"
                >
                  Sonra
                </button>
                <button
                  type="button"
                  onClick={kurulumuBaslat}
                  className="touch-manipulation flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-sm transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {bundleMi ? "Uygula ve Yenile" : "Yükle ve Güncelle"}
                  </span>
                </button>
              </>
            )}

            {durum === "hata" && (
              <>
                {tarayiciYedekUrl && (
                  <a
                    href={tarayiciYedekUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="touch-manipulation inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Tarayıcıdan İndir
                  </a>
                )}
                <button
                  type="button"
                  onClick={indirmeyiBaslat}
                  className="touch-manipulation inline-flex items-center gap-1.5 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-4 py-2.5 rounded-xl text-xs font-bold transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tekrar Dene
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}