"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import YuzenMenu from "./YuzenMenu";
import { TurPaketi, Umreci, turGecmisMi } from "./TurHesaplayici";

interface Props {
  turlar: TurPaketi[];
  umreciler?: Umreci[];
  seciliDeger: string | number;
  onDegistir: (yeniDeger: string) => void;
  degerTipi?: "id" | "ad";
  tumunuGoster?: boolean;
  tumuEtiketi?: string;
  compact?: boolean;
}

export default function TurSecici({
  turlar,
  seciliDeger,
  onDegistir,
  degerTipi = "id",
  tumunuGoster = false,
  tumuEtiketi = "Tüm Kafileler",
  compact = false,
}: Props) {
  const [acik, setAcik] = useState(false);
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  // Menü <body>'ye çizildiği için dışarı tıklama kontrolünde ayrıca bakılır
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!acik) return;
    const dinle = (e: Event) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      setAcik(false);
    };
    window.addEventListener("ns:geri-kapat-liste", dinle);
    return () => window.removeEventListener("ns:geri-kapat-liste", dinle);
  }, [acik]);

  useEffect(() => {
    const disariTiklandi = (e: MouseEvent) => {
      const hedef = e.target as HTMLElement | null;
      if (hedef?.closest("[data-ns-geri-buton='true']")) return;
      if (menuRef.current?.contains(e.target as Node)) return;
      if (kapsayiciRef.current && !kapsayiciRef.current.contains(e.target as Node)) {
        setAcik(false);
      }
    };
    document.addEventListener("mousedown", disariTiklandi);
    return () => document.removeEventListener("mousedown", disariTiklandi);
  }, []);

  const seciliTur = turlar.find((t) =>
    degerTipi === "id"
      ? String(t.id) === String(seciliDeger)
      : t.ad === String(seciliDeger)
  );

  // Biten turlar listelenmez; yalnızca zaten seçili olan tur görünür kalır
  const listelenenTurlar = turlar.filter((t) => !turGecmisMi(t) || t === seciliTur);

  const gosterilenBaslik =
    tumunuGoster && String(seciliDeger) === "tumu"
      ? tumuEtiketi
      : seciliTur
      ? seciliTur.ad
      : "Tur Seçiniz...";

  return (
    <div ref={kapsayiciRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setAcik((prev) => !prev)}
        aria-expanded={acik}
        className={`touch-manipulation w-full flex items-center justify-between gap-2 rounded-xl border text-left transition ${
          compact ? "h-9 px-3 text-xs" : "h-11 px-3.5 text-xs md:text-sm"
        } ${
          acik
            ? "ns-kutu text-stone-900"
            : "ns-kutu text-stone-800"
        }`}
      >
        <span className="font-semibold truncate">{gosterilenBaslik}</span>
        <ChevronDown
          className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
            acik ? "rotate-180 text-[var(--ns-accent-text,#9E7538)]" : ""
          }`}
        />
      </button>

      {acik && (
        <YuzenMenu
          capaRef={kapsayiciRef}
          menuRef={menuRef}
          className="bg-white rounded-2xl border border-stone-200/90 shadow-xl py-1.5 animate-ns-pop"
        >
          {tumunuGoster && (
            <button
              type="button"
              onClick={() => {
                onDegistir("tumu");
                setAcik(false);
              }}
              className={`touch-manipulation w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-left transition-colors ${
                String(seciliDeger) === "tumu"
                  ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#8C662E)] font-bold"
                  : "text-stone-700 hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.14))] hover:text-[var(--ns-accent-text,#8C662E)] font-medium"
              }`}
            >
              <span className="truncate">{tumuEtiketi}</span>
              {String(seciliDeger) === "tumu" && (
                <Check className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              )}
            </button>
          )}

          {listelenenTurlar.map((t) => {
            const deger = degerTipi === "id" ? String(t.id) : t.ad;
            const secili = String(seciliDeger) === deger;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onDegistir(deger);
                  setAcik(false);
                }}
                className={`touch-manipulation w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-left transition ${
                  secili
                    ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#8C662E)] font-bold"
                    : "text-stone-700 hover:bg-stone-50 font-medium"
                }`}
              >
                <span className="truncate">{t.ad}</span>
                {secili && (
                  <Check className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                )}
              </button>
            );
          })}
        </YuzenMenu>
      )}
    </div>
  );
}