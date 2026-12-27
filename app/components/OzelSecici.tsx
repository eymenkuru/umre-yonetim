"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import YuzenMenu from "./YuzenMenu";

export interface SecenekOgesi {
  value: string;
  label: string;
  /** Verilirse bu seçeneğin üstüne küçük bir grup başlığı yazılır */
  grup?: string;
}

interface Props {
  secenekler: SecenekOgesi[];
  seciliDeger: string;
  onDegistir: (deger: string) => void;
  placeholder?: string;
  /** Değer boşken kutuda, boş seçeneğin adı yerine soluk yazılır (ör. "Tur ya da ay seçin") */
  bosYazi?: string;
  compact?: boolean;
  disabled?: boolean;
  sadeceYazi?: boolean;
  koyuBaslik?: boolean;
}

export default function OzelSecici({
  secenekler,
  seciliDeger,
  onDegistir,
  placeholder = "Seçiniz...",
  bosYazi,
  compact = false,
  disabled = false,
  sadeceYazi = false,
  koyuBaslik = false,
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

  const menuyuAcKapat = () => {
    if (disabled) return;
    setAcik((prev) => !prev);
  };

  const seciliOge = secenekler.find((s) => s.value === seciliDeger);

  const aktifSecimVar = seciliDeger !== "";

  return (
    <div ref={kapsayiciRef} className={sadeceYazi ? "relative inline-block" : "relative w-full"}>
      <button
        type="button"
        aria-expanded={acik}
        disabled={disabled}
        onClick={menuyuAcKapat}
        className={
          sadeceYazi
            ? `touch-manipulation inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-lg text-xs transition select-none cursor-pointer ${
                koyuBaslik
                  ? aktifSecimVar || acik
                    ? "bg-white/15 text-white font-bold"
                    : "text-[var(--ns-accent,#DFB468)] font-bold hover:bg-white/10 hover:text-white"
                  : aktifSecimVar || acik
                  ? "bg-stone-200/80 text-[var(--ns-accent-text,#9E7538)] font-bold"
                  : "text-stone-500 font-semibold hover:bg-stone-200/60 hover:text-stone-800"
              }`
            : `touch-manipulation w-full flex items-center justify-between gap-2 rounded-xl border text-left transition ${
                compact ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-xs md:text-sm"
              } ${
                disabled
                  ? "bg-stone-100 border-stone-300 text-stone-400 cursor-not-allowed"
                  : acik
                  ? "ns-kutu text-stone-900"
                  : "ns-kutu text-stone-800"
              }`
        }
      >
        <span
          className={
            sadeceYazi
              ? "whitespace-nowrap"
              : `font-semibold truncate ${bosYazi && !aktifSecimVar ? "text-stone-400" : ""}`
          }
        >
          {bosYazi && !aktifSecimVar ? bosYazi : seciliOge ? seciliOge.label : placeholder}
        </span>
        <ChevronDown
          className={`shrink-0 transition-transform duration-200 ${
            sadeceYazi
              ? `w-3.5 h-3.5 ${acik ? "rotate-180" : ""}`
              : `w-4 h-4 text-stone-400 ${
                  acik ? "rotate-180 text-[var(--ns-accent-text,#9E7538)]" : ""
                }`
          }`}
        />
      </button>

      {acik && (
        <YuzenMenu
          capaRef={kapsayiciRef}
          menuRef={menuRef}
          genislikEsitle={!sadeceYazi}
          minGenislik={sadeceYazi ? 185 : undefined}
          className="bg-white rounded-2xl border border-stone-200/90 shadow-xl py-1.5 animate-ns-pop font-normal normal-case"
        >
          {secenekler.map((sec) => {
            const secili = sec.value === seciliDeger;
            return (
              <React.Fragment key={sec.value}>
              {sec.grup && (
                <p className="px-3.5 pt-2.5 pb-1 mt-1 border-t border-stone-100 text-[10px] font-bold text-stone-400 select-none">
                  {sec.grup}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  onDegistir(sec.value);
                  setAcik(false);
                }}
                className={`touch-manipulation w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-left transition-colors ${
                  secili
                    ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#8C662E)] font-bold"
                    : "text-stone-700 hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.14))] hover:text-[var(--ns-accent-text,#8C662E)] font-medium"
                }`}
              >
                <span className="truncate">{sec.label}</span>
                {secili && (
                  <Check className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                )}
              </button>
              </React.Fragment>
            );
          })}
        </YuzenMenu>
      )}
    </div>
  );
}