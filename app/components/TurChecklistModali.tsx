"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ClipboardCheck,
  Plus,
  Trash2,
  X,
  RotateCcw,
  Pencil,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import { hataKaydet } from "../lib/hataKaydi";

export interface TurChecklistMaddesi {
  id: string;
  metin: string;
  tamamlandi: boolean;
  not?: string;
}

export const VARSAYILAN_TUR_CHECKLIST: Omit<TurChecklistMaddesi, "id">[] = [
  { metin: "Pasaportlar toplandı", tamamlandi: false },
  { metin: "Vizeler alındı", tamamlandi: false },
  { metin: "Uçak biletleri alındı", tamamlandi: false },
  { metin: "Yaka kartları hazırlandı", tamamlandi: false },
  { metin: "Eşarplar dağıtıldı", tamamlandi: false },
  { metin: "Valiz ve çantalar dağıtıldı", tamamlandi: false },
  { metin: "WhatsApp grubu kuruldu", tamamlandi: false },
];

const varsayilanListeUret = (turId: number): TurChecklistMaddesi[] =>
  VARSAYILAN_TUR_CHECKLIST.map((m, idx) => ({
    id: "def-" + turId + "-" + (idx + 1),
    metin: m.metin,
    tamamlandi: false,
    not: "",
  }));

const ESKI_KALDIRILAN_METINLER = new Set([
  "Uçak biletleri ve PNR kesinleşti",
  "Mekke & Medine otel rezervasyonları teyit edildi",
  "Eşarp / valiz / çanta malzemeleri dağıtıldı",
  "Transfer ve otobüs organizasyonu onaylandı",
  "Kafile bilgilendirme duyurusu yapıldı",
]);

const eskiChecklistGuncelle = (
  liste: TurChecklistMaddesi[],
  turId: number
): { liste: TurChecklistMaddesi[]; degisti: boolean } => {
  const eskiVar = liste.some((m) => ESKI_KALDIRILAN_METINLER.has(m.metin));
  if (!eskiVar) return { liste, degisti: false };

  const harita = new Map(liste.map((m) => [m.metin, m]));
  const yeniMetinSet = new Set(VARSAYILAN_TUR_CHECKLIST.map((m) => m.metin));

  const eslesmeBul = (yeniMetin: string): TurChecklistMaddesi | undefined => {
    if (harita.has(yeniMetin)) return harita.get(yeniMetin);
    if (yeniMetin === "Uçak biletleri alındı") {
      return harita.get("Uçak biletleri ve PNR kesinleşti");
    }
    if (
      yeniMetin === "Eşarplar dağıtıldı" ||
      yeniMetin === "Valiz ve çantalar dağıtıldı"
    ) {
      return harita.get("Eşarp / valiz / çanta malzemeleri dağıtıldı");
    }
    return undefined;
  };

  const guncelVarsayilanlar: TurChecklistMaddesi[] =
    VARSAYILAN_TUR_CHECKLIST.map((v, idx) => {
      const eski = eslesmeBul(v.metin);
      return {
        id: "def-" + turId + "-" + (idx + 1),
        metin: v.metin,
        tamamlandi: Boolean(eski?.tamamlandi),
        not: eski?.not || "",
      };
    });

  const ozelMaddeler = liste.filter(
    (m) => !ESKI_KALDIRILAN_METINLER.has(m.metin) && !yeniMetinSet.has(m.metin)
  );

  return {
    liste: [...guncelVarsayilanlar, ...ozelMaddeler],
    degisti: true,
  };
};

export const turChecklistGetir = (
  tur: TurPaketi & { checklist?: TurChecklistMaddesi[] }
): TurChecklistMaddesi[] => {
  let hamListe: TurChecklistMaddesi[] | null = null;

  if (Array.isArray(tur.checklist) && tur.checklist.length > 0) {
    hamListe = tur.checklist;
  } else if (typeof window !== "undefined") {
    try {
      const kayitli = localStorage.getItem("nurusiyah_checklist_v1_" + tur.id);
      if (kayitli) {
        const parsed = JSON.parse(kayitli);
        if (Array.isArray(parsed) && parsed.length > 0) hamListe = parsed;
      }
    } catch (hata) {
      hataKaydet("Tur checklist kaydı okunamadı", hata);
    }
  }

  if (!hamListe) return varsayilanListeUret(tur.id);

  const sonuc = eskiChecklistGuncelle(hamListe, tur.id);
  if (sonuc.degisti && typeof window !== "undefined") {
    try {
      localStorage.setItem(
        "nurusiyah_checklist_v1_" + tur.id,
        JSON.stringify(sonuc.liste)
      );
    } catch (hata) {
      hataKaydet("Tur checklist kaydedilemedi", hata);
    }
  }
  return sonuc.liste;
};

const otoChecklistDurumuBul = (
  metin: string,
  turId: number,
  umreciler?: Umreci[]
): { tamam: boolean; yapilan: number; toplam: number } | null => {
  if (!Array.isArray(umreciler)) return null;
  const turYolculari = umreciler.filter(
    (u) => Number(u.turId) === Number(turId)
  );

  if (metin === "Pasaportlar toplandı") {
    const toplam = turYolculari.length;
    const yapilan = turYolculari.filter((u) => u.pasaportTeslim).length;
    return {
      tamam: toplam > 0 && yapilan === toplam,
      yapilan,
      toplam,
    };
  }

  if (metin === "Vizeler alındı") {
    const hedef = turYolculari.filter(
      (u) => !(u.muafGiderler || []).includes("vize")
    );
    const yapilan = hedef.filter((u) => u.vizeDurumu === "Onaylandı").length;
    return {
      tamam: turYolculari.length > 0 && yapilan === hedef.length,
      yapilan,
      toplam: hedef.length,
    };
  }

  if (metin === "Valiz ve çantalar dağıtıldı") {
    const hedef = turYolculari.filter(
      (u) => !(u.muafGiderler || []).includes("canta")
    );
    const yapilan = hedef.filter((u) => Boolean(u.cantaTeslim)).length;
    return {
      tamam: turYolculari.length > 0 && yapilan === hedef.length,
      yapilan,
      toplam: hedef.length,
    };
  }

  return null;
};

export const turChecklistOzet = (
  tur: TurPaketi & { checklist?: TurChecklistMaddesi[] },
  umreciler?: Umreci[]
) => {
  const liste = turChecklistGetir(tur);
  const tamamlanan = liste.filter((m) => {
    const oto = otoChecklistDurumuBul(m.metin, tur.id, umreciler);
    return m.tamamlandi || Boolean(oto?.tamam);
  }).length;
  return { tamamlanan, toplam: liste.length };
};

interface Props {
  tur: TurPaketi & { checklist?: TurChecklistMaddesi[] };
  umreciler?: Umreci[];
  onTurGuncelle?: (guncel: TurPaketi & { checklist?: TurChecklistMaddesi[] }) => void;
  onKapat: () => void;
}

export default function TurChecklistModali({
  tur,
  umreciler,
  onTurGuncelle,
  onKapat,
}: Props) {
  const [maddeler, setMaddeler] = useState<TurChecklistMaddesi[]>(() =>
    turChecklistGetir(tur)
  );
  const [yeniMetin, setYeniMetin] = useState("");
  const [yeniNot, setYeniNot] = useState("");
  const [duzenlenenNotId, setDuzenlenenNotId] = useState<string | null>(null);
  const [duzenlenenNotMetni, setDuzenlenenNotMetni] = useState("");

  useEffect(() => {
    if (
      onTurGuncelle &&
      Array.isArray(tur.checklist) &&
      tur.checklist.some((m) => ESKI_KALDIRILAN_METINLER.has(m.metin))
    ) {
      onTurGuncelle({ ...tur, checklist: maddeler });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const geriDinle = (e: Event) => {
      e.preventDefault();
      onKapat();
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [onKapat]);

  const kaydet = (yeniListe: TurChecklistMaddesi[]) => {
    setMaddeler(yeniListe);
    try {
      localStorage.setItem(
        "nurusiyah_checklist_v1_" + tur.id,
        JSON.stringify(yeniListe)
      );
    } catch (hata) {
      hataKaydet("Tur checklist kaydedilemedi", hata);
    }
    if (onTurGuncelle) {
      onTurGuncelle({ ...tur, checklist: yeniListe });
    }
  };

  const maddeToggle = (id: string) => {
    kaydet(
      maddeler.map((m) =>
        m.id === id ? { ...m, tamamlandi: !m.tamamlandi } : m
      )
    );
  };

  const maddeEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniMetin.trim()) return;
    const yeni: TurChecklistMaddesi = {
      id: "chk-" + Date.now(),
      metin: yeniMetin.trim(),
      tamamlandi: false,
      not: yeniNot.trim() || undefined,
    };
    kaydet([...maddeler, yeni]);
    setYeniMetin("");
    setYeniNot("");
  };

  const maddeSil = (id: string) => {
    kaydet(maddeler.filter((m) => m.id !== id));
  };

  const notKaydet = (id: string) => {
    kaydet(
      maddeler.map((m) =>
        m.id === id
          ? { ...m, not: duzenlenenNotMetni.trim() || undefined }
          : m
      )
    );
    setDuzenlenenNotId(null);
    setDuzenlenenNotMetni("");
  };

  const tamamlanan = maddeler.filter((m) => {
    const oto = otoChecklistDurumuBul(m.metin, tur.id, umreciler);
    return m.tamamlandi || Boolean(oto?.tamam);
  }).length;
  const yuzde =
    maddeler.length > 0 ? Math.round((tamamlanan / maddeler.length) * 100) : 0;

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
        if (e.target === e.currentTarget && (disardanBasildi || e.detail === 0)) {
          onKapat();
        }
      }}
      className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-ns-pop"
      >
        {/* ÜST BAŞLIK */}
        <div className="bg-[#141416] text-white px-5 py-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--ns-accent,#DFB468)]/15 border border-[var(--ns-accent,#DFB468)]/40 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5 text-[var(--ns-accent,#DFB468)]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ns-accent,#DFB468)]">
                  Tur Kontrol Listesi
                </p>
                <h3 className="text-sm sm:text-base font-bold text-white truncate uppercase">
                  {tur.ad.toLocaleUpperCase("tr-TR")}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onKapat}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-stone-400">
                {tamamlanan} / {maddeler.length} İşlem Tamamlandı
              </span>
              <span className="text-[var(--ns-accent,#DFB468)] font-mono font-bold">
                %{yuzde}
              </span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-emerald-400 rounded-full transition-all duration-300"
                style={{ width: yuzde + "%" }}
              />
            </div>
          </div>
        </div>

        {/* MADDELER LİSTESİ */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1">
          {maddeler.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-xs text-stone-400">
                Kontrol listesinde henüz madde yok.
              </p>
              <button
                type="button"
                onClick={() => kaydet(varsayilanListeUret(tur.id))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Varsayılan Maddeleri Yükle
              </button>
            </div>
          ) : (
            maddeler.map((m) => {
              const notDuzenleniyor = duzenlenenNotId === m.id;
              const oto = otoChecklistDurumuBul(m.metin, tur.id, umreciler);
              const otoTamam = Boolean(oto?.tamam);
              const etkinTamamlandi = m.tamamlandi || otoTamam;
              return (
                <div
                  key={m.id}
                  className={
                    "p-3 rounded-2xl border transition " +
                    (etkinTamamlandi
                      ? "bg-emerald-50/60 border-emerald-200/80"
                      : "bg-stone-50/70 border-stone-200/90 hover:border-stone-300")
                  }
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!otoTamam) maddeToggle(m.id);
                      }}
                      className="touch-manipulation flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={
                          "mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition " +
                          (etkinTamamlandi
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-white border-stone-300")
                        }
                      >
                        {etkinTamamlandi && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p
                            className={
                              "text-xs sm:text-sm font-semibold leading-snug " +
                              (etkinTamamlandi
                                ? "line-through text-stone-400"
                                : "text-stone-800")
                            }
                          >
                            {m.metin}
                          </p>
                          {oto && oto.toplam > 0 && (
                            <span
                              className={
                                "px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono " +
                                (otoTamam
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-stone-200/70 text-stone-600")
                              }
                            >
                              {oto.yapilan}/{oto.toplam}
                            </span>
                          )}
                        </div>
                        {m.not && !notDuzenleniyor && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[11px] font-medium text-stone-600">
                            {m.not}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="Not / Değer Ekle"
                        onClick={() => {
                          if (notDuzenleniyor) {
                            setDuzenlenenNotId(null);
                          } else {
                            setDuzenlenenNotId(m.id);
                            setDuzenlenenNotMetni(m.not || "");
                          }
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-white transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Maddeyi Sil"
                        onClick={() => maddeSil(m.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {notDuzenleniyor && (
                    <div className="mt-2 pt-2 border-t border-stone-200/70 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        placeholder="Not veya değer (Örn: 42 adet, Ödendi...)"
                        value={duzenlenenNotMetni}
                        onChange={(e) => setDuzenlenenNotMetni(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") notKaydet(m.id);
                          if (e.key === "Escape") setDuzenlenenNotId(null);
                        }}
                        className="flex-1 h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                      <button
                        type="button"
                        onClick={() => notKaydet(m.id)}
                        className="h-8 px-3 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
                      >
                        Kaydet
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* YENİ MADDE EKLE */}
        <form
          onSubmit={maddeEkle}
          className="p-3.5 border-t border-stone-100 bg-stone-50 space-y-2"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Yeni madde ekle (Örn: Otobüs kaporası verildi)..."
              value={yeniMetin}
              onChange={(e) => setYeniMetin(e.target.value)}
              className="flex-1 h-9 px-3 rounded-xl border border-stone-300 bg-white text-xs font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
            />
            <button
              type="submit"
              disabled={!yeniMetin.trim()}
              className="touch-manipulation disabled:opacity-40 h-9 px-3.5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ekle</span>
            </button>
          </div>
          <input
            type="text"
            placeholder="İsteğe bağlı not / değer (Örn: 35 adet, Enver Bey'e teslim...)"
            value={yeniNot}
            onChange={(e) => setYeniNot(e.target.value)}
            className="w-full h-8 px-3 rounded-xl border border-stone-200 bg-white text-[11px] focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
          />
        </form>
      </div>
    </div>,
    document.body
  );
}