"use client";

// =====================================================================
// ORTAK BİLDİRİM KUTUSU
// ---------------------------------------------------------------------
// Uygulamadaki tüm "kaydedildi / silindi / indirildi" onay kutuları bu
// tek bileşenden çizilir; tasarım ve animasyon yalnızca burada (ve
// globals.css'teki .ns-bildirim-* sınıflarında) değiştirilir.
// - Varsayılan: ekranın altında (telefonda ortada, geniş ekranda sağda) yüzen kutu.
// - satirIci: sayfanın içinde, bulunduğu yerde duran şerit (aynı görünüm).
// Kapanırken kısa bir çıkış animasyonu oynar: bunun için bileşeni koşulsuz
// çizip `mesaj`ı boşaltmak yeterlidir ({x && <BildirimKutusu/>} da çalışır, animasyonsuz kapanır).
// =====================================================================

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, CalendarCheck, CheckCircle2, Info, Trash2, X } from "lucide-react";

import { useBildirimStili } from "../lib/bildirimStili";

export type BildirimTuru = "basari" | "hata" | "bilgi" | "silme" | "onay" | "soru";

type Stil = {
  ikon: React.ElementType;
  kutu: string;
  daire: string;
  yazi: string;
  eylem: string;
  kapat: string;
  halka: string;
};

// Saydam (cam) görünüm: renkli yarı saydam zemin + bulanık arka plan
const TUR_STILI: Record<BildirimTuru, Stil> = {
  basari: {
    ikon: CheckCircle2,
    kutu: "bg-emerald-500/15 border-emerald-500/35 shadow-[0_12px_32px_-10px_rgba(5,150,105,0.45)]",
    daire: "bg-emerald-500 text-white",
    yazi: "text-emerald-950",
    eylem: "bg-white/70 hover:bg-white text-emerald-800",
    kapat: "text-emerald-800/60 hover:text-emerald-900 hover:bg-emerald-500/15",
    halka: "rgba(16,185,129,0.45)",
  },
  bilgi: {
    ikon: Info,
    kutu: "bg-emerald-500/15 border-emerald-500/35 shadow-[0_12px_32px_-10px_rgba(5,150,105,0.45)]",
    daire: "bg-emerald-500 text-white",
    yazi: "text-emerald-950",
    eylem: "bg-white/70 hover:bg-white text-emerald-800",
    kapat: "text-emerald-800/60 hover:text-emerald-900 hover:bg-emerald-500/15",
    halka: "rgba(16,185,129,0.45)",
  },
  silme: {
    ikon: Trash2,
    kutu: "bg-emerald-500/15 border-emerald-500/35 shadow-[0_12px_32px_-10px_rgba(5,150,105,0.45)]",
    daire: "bg-emerald-600 text-white",
    yazi: "text-emerald-950",
    eylem: "bg-white/70 hover:bg-white text-emerald-800",
    kapat: "text-emerald-800/60 hover:text-emerald-900 hover:bg-emerald-500/15",
    halka: "rgba(16,185,129,0.45)",
  },
  hata: {
    ikon: AlertCircle,
    kutu: "bg-rose-500/15 border-rose-500/35 shadow-[0_12px_32px_-10px_rgba(225,29,72,0.45)]",
    daire: "bg-rose-500 text-white",
    yazi: "text-rose-950",
    eylem: "bg-white/70 hover:bg-white text-rose-800",
    kapat: "text-rose-800/60 hover:text-rose-900 hover:bg-rose-500/15",
    halka: "rgba(244,63,94,0.45)",
  },
  // Silmeden önce sorulan soru (SilmeOnayi)
  onay: {
    ikon: Trash2,
    kutu: "bg-rose-50/95 border-rose-500/35 shadow-[0_12px_32px_-10px_rgba(225,29,72,0.45)]",
    daire: "bg-rose-500 text-white",
    yazi: "text-rose-950",
    eylem: "bg-rose-600 hover:bg-rose-700 text-white",
    kapat: "text-rose-800/60 hover:text-rose-900 hover:bg-rose-500/15",
    halka: "rgba(244,63,94,0.45)",
  },
  // Silme dışındaki sorular (SilmeOnayi, sakin: true)
  soru: {
    ikon: CalendarCheck,
    kutu: "bg-white border-stone-200 shadow-2xl",
    daire: "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]",
    yazi: "text-stone-900",
    eylem: "ns-grad-btn",
    kapat: "text-stone-400 hover:text-stone-700 hover:bg-stone-100",
    halka: "rgba(223,180,104,0.45)",
  },
};

/** Mesaj bir hata bildiriyorsa (ör. "oluşturulamadı") tür otomatik "hata" olur */
const turuBul = (mesaj: React.ReactNode, tur?: BildirimTuru): BildirimTuru => {
  if (tur) return tur;
  if (typeof mesaj === "string" && /hata|oluşturulamadı|başarısız|yapılamadı|kaydedilemedi|ulaşılamadı|alınamadı|yüklenemedi|tekrar deneyin/i.test(mesaj)) return "hata";
  return "basari";
};

type Ozellikler = {
  mesaj: React.ReactNode;
  tur?: BildirimTuru;
  /** Kutudaki isteğe bağlı buton (ör. "Listeye Git", "Geri Al") */
  eylem?: { etiket: React.ReactNode; onClick: () => void };
  /** Verilirse sağda kapatma (×) düğmesi çıkar */
  onKapat?: () => void;
  satirIci?: boolean;
  /** Ana butonun solunda duran sade butonlar (ör. "Vazgeç") */
  yanEylemler?: { etiket: React.ReactNode; onClick: () => void }[];
};

// Sade görünümde renk kutunun sınıfından gelir (globals.css > .ns-bs); ikonun rengi iki görünümde aynıdır
const sadeStil = (t: BildirimTuru): Stil =>
  t === "soru"
    ? { ...TUR_STILI.soru, kutu: "ns-bs bg-white border-stone-200" }
    : {
        ...TUR_STILI[t],
        kutu: `ns-bs ${t === "hata" || t === "onay" ? "ns-bs-kirmizi" : "ns-bs-yesil"}`,
        yazi: "",
        eylem: t === "onay" ? TUR_STILI.onay.eylem : "ns-bs-dugme",
        kapat: "ns-bs-kapat",
      };

const CIKIS_SURESI = 260;

export default function BildirimKutusu(props: Ozellikler) {
  const { mesaj } = props;
  const sade = useBildirimStili() === "sade";
  // Mesaj boşaldığında son görünümü kısa bir süre daha tutup çıkış animasyonunu oynatırız
  const [son, setSon] = useState<Ozellikler | null>(mesaj ? props : null);
  const anahtar = typeof mesaj === "string" ? mesaj : mesaj ? "dugum" : "";
  const [sonAnahtar, setSonAnahtar] = useState(anahtar);
  // Kutunun kimliği: yeni bir mesaj gelince animasyon baştan oynar, kapanırken aynı kutu kalır
  const [kutuAnahtari, setKutuAnahtari] = useState(anahtar);
  if (anahtar !== sonAnahtar) {
    setSonAnahtar(anahtar);
    if (mesaj) {
      setSon(props);
      setKutuAnahtari(anahtar);
    }
  }

  useEffect(() => {
    if (mesaj || !son) return;
    const id = setTimeout(() => setSon(null), CIKIS_SURESI);
    return () => clearTimeout(id);
  }, [mesaj, son]);

  const cikiyor = !mesaj;
  const p = mesaj ? props : son;
  if (!p || !p.mesaj) return null;

  const t = turuBul(p.mesaj, p.tur);
  const stil = sade ? sadeStil(t) : TUR_STILI[t];
  const Ikon = stil.ikon;

  const kutu = (
    <div
      key={kutuAnahtari}
      role={t === "onay" || t === "soru" ? "alertdialog" : t === "hata" ? "alert" : "status"}
      className={`pointer-events-auto relative overflow-hidden flex items-center gap-3 border ${
        sade ? "" : "backdrop-blur-xl backdrop-saturate-150"
      } rounded-2xl pl-2.5 pr-2.5 py-2.5 text-xs sm:text-sm font-semibold ${stil.kutu} ${stil.yazi} ${
        p.satirIci ? "w-full" : "max-w-md"
      } ${cikiyor ? "ns-bildirim-cik" : "ns-bildirim-gir"}`}
    >
      {/* Girişte kutunun üstünden bir kez geçen hafif parıltı */}
      {!sade && (
        <span
          aria-hidden="true"
          className="ns-bildirim-parilti pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
        />
      )}
      <span
        className={`ns-bildirim-ikon ${Ikon === CheckCircle2 ? "ns-tik" : ""} relative shrink-0 h-8 w-8 rounded-full inline-flex items-center justify-center ${stil.daire}`}
        style={{ ["--ns-bildirim-halka" as string]: stil.halka }}
      >
        <Ikon className="w-[18px] h-[18px]" strokeWidth={2.4} />
      </span>
      <span className="relative flex-1 min-w-0 leading-snug">{p.mesaj}</span>
      {p.yanEylemler?.map((y, i) => (
        <button
          key={i}
          type="button"
          onClick={y.onClick}
          className={`relative shrink-0 inline-flex items-center rounded-xl px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition ${
            t === "soru"
              ? "bg-stone-100 hover:bg-stone-200 text-stone-700"
              : sade
              ? "ns-bs-dugme"
              : "bg-rose-900/10 hover:bg-rose-900/20 text-rose-950"
          }`}
        >
          {y.etiket}
        </button>
      ))}
      {p.eylem && (
        <button
          type="button"
          onClick={p.eylem.onClick}
          className={`relative shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold shadow-2xs transition ${stil.eylem}`}
        >
          {p.eylem.etiket}
        </button>
      )}
      {p.onKapat && (
        <button
          type="button"
          onClick={p.onKapat}
          aria-label="Kapat"
          className={`relative shrink-0 h-7 w-7 inline-flex items-center justify-center rounded-lg transition ${stil.kapat}`}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  if (p.satirIci) return kutu;
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 5.75rem)" }}
      className={`fixed inset-x-0 px-4 pointer-events-none flex justify-center sm:justify-end ${
        t === "onay" || t === "soru" ? `z-[10001] ${cikiyor ? "" : "ns-onay-yuva"}` : "ns-bildirim-yuva z-[999]"
      }`}
    >
      {kutu}
    </div>,
    document.body
  );
}

// =====================================================================
// GENEL BİLDİRİM (her yerden çağrılabilir)
// ---------------------------------------------------------------------
// bildir("Tur kaydedildi") → ekranın altında ortak bildirim kutusu çıkar.
// Kutuyu <GenelBildirim /> çizer (app/page.tsx'te bir kez yer alır).
// Kendi durumunu tutmayan bileşenler (tur, umreci, oda işlemleri) bunu kullanır.
// =====================================================================

type GenelBildirimVerisi = {
  mesaj: string;
  tur?: BildirimTuru;
  eylem?: { etiket: React.ReactNode; onClick: () => void };
  /** Ekranda kalma süresi (ms) */
  sure?: number;
};

const OLAY_ADI = "ns-genel-bildirim";

export const bildir = (mesaj: string, secenek: Omit<GenelBildirimVerisi, "mesaj"> = {}) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<GenelBildirimVerisi>(OLAY_ADI, { detail: { mesaj, ...secenek } }));
};

export function GenelBildirim() {
  const [veri, setVeri] = useState<(GenelBildirimVerisi & { no: number }) | null>(null);

  useEffect(() => {
    let sayac = 0;
    const dinle = (e: Event) => {
      const d = (e as CustomEvent<GenelBildirimVerisi>).detail;
      sayac += 1;
      setVeri({ ...d, no: sayac });
    };
    window.addEventListener(OLAY_ADI, dinle);
    return () => window.removeEventListener(OLAY_ADI, dinle);
  }, []);

  // Her yeni bildirimde süre baştan başlar
  useEffect(() => {
    if (!veri) return;
    const id = setTimeout(() => setVeri(null), veri.sure ?? (veri.eylem ? 6000 : 4000));
    return () => clearTimeout(id);
  }, [veri]);

  return (
    <BildirimKutusu
      mesaj={veri?.mesaj ?? ""}
      tur={veri?.tur}
      eylem={
        veri?.eylem
          ? {
              etiket: veri.eylem.etiket,
              onClick: () => {
                veri.eylem?.onClick();
                setVeri(null);
              },
            }
          : undefined
      }
      onKapat={() => setVeri(null)}
    />
  );
}

// =====================================================================
// SİLME ONAYI (her yerden çağrılabilir)
// ---------------------------------------------------------------------
// Silmeden önceki "silinsin mi?" sorusu da bildirim kutusunun yerinde ve görünümünde
// çıkar; onaylanınca yerini "silindi" bildirimi alır. Kutuyu <SilmeOnayi /> çizer
// (app/page.tsx'te bir kez yer alır). Düğme olarak SilDugmesi.tsx kullanılır.
// =====================================================================

export type SilmeSorusu = {
  /** Neyin silineceği: "<ad> silinsin mi?" diye sorulur */
  ad?: string;
  /** Hazır cümle yetmiyorsa sorunun tamamı */
  soru?: React.ReactNode;
  /** Sorunun altındaki küçük açıklama (ör. "Geri alınamaz.") */
  aciklama?: string;
  /** Kırmızı butonun yazısı */
  onayEtiketi?: string;
  digerSecenek?: { etiket: string; onClick: () => void };
  /** Silme olmayan sorularda kırmızı yerine sade görünüm */
  sakin?: boolean;
  vazgecEtiketi?: string;
  onOnayla: () => void;
};

const SORU_OLAYI = "ns-silme-sorusu";

export const silmeSor = (soru: SilmeSorusu) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SilmeSorusu>(SORU_OLAYI, { detail: soru }));
};

export function SilmeOnayi() {
  const [soru, setSoru] = useState<SilmeSorusu | null>(null);

  useEffect(() => {
    const dinle = (e: Event) => setSoru((e as CustomEvent<SilmeSorusu>).detail);
    window.addEventListener(SORU_OLAYI, dinle);
    return () => window.removeEventListener(SORU_OLAYI, dinle);
  }, []);

  // Esc ve geri tuşu yalnızca soruyu kapatır; altındaki pencereye geçmez
  useEffect(() => {
    if (!soru) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setSoru(null);
    };
    const geri = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      setSoru(null);
    };
    window.addEventListener("keydown", tus, true);
    window.addEventListener("ns:geri-kapat-liste", geri, true);
    return () => {
      window.removeEventListener("keydown", tus, true);
      window.removeEventListener("ns:geri-kapat-liste", geri, true);
    };
  }, [soru]);

  // Dışarı dokunma soruyu kapatır; dokunuş arkadaki sayfaya geçmez
  const durdur = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div onClick={durdur} onPointerDown={durdur} onTouchStart={durdur} onTouchMove={durdur} onTouchEnd={durdur}>
      {soru &&
        createPortal(
          <div onClick={() => setSoru(null)} className="ns-onay-perde fixed inset-0 z-[10000]" />,
          document.body
        )}
      <BildirimKutusu
        tur={soru?.sakin ? "soru" : "onay"}
        mesaj={
          soru ? (
            <>
              {soru.soru ?? (
                <>
                  <strong>{soru.ad}</strong> silinsin mi?
                </>
              )}
              {soru.aciklama && (
                <span className="block mt-0.5 text-[11px] font-medium opacity-75">{soru.aciklama}</span>
              )}
            </>
          ) : (
            ""
          )
        }
        yanEylemler={
          soru
            ? [
                { etiket: soru.vazgecEtiketi ?? "Vazgeç", onClick: () => setSoru(null) },
                ...(soru.digerSecenek
                  ? [
                      {
                        etiket: soru.digerSecenek.etiket,
                        onClick: () => {
                          setSoru(null);
                          soru.digerSecenek?.onClick();
                        },
                      },
                    ]
                  : []),
              ]
            : undefined
        }
        eylem={
          soru
            ? {
                etiket: soru.onayEtiketi ?? "Sil",
                onClick: () => {
                  setSoru(null);
                  soru.onOnayla();
                },
              }
            : undefined
        }
      />
    </div>
  );
}
