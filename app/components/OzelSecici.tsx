"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SecenekOgesi {
  value: string;
  label: string;
}

interface Props {
  secenekler: SecenekOgesi[];
  seciliDeger: string;
  onDegistir: (deger: string) => void;
  placeholder?: string;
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
  compact = false,
  disabled = false,
  sadeceYazi = false,
  koyuBaslik = false,
}: Props) {
  const [acik, setAcik] = useState(false);
  const [yukariAc, setYukariAc] = useState(false);
  const kapsayiciRef = useRef<HTMLDivElement>(null);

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
      if (kapsayiciRef.current && !kapsayiciRef.current.contains(e.target as Node)) {
        setAcik(false);
      }
    };
    document.addEventListener("mousedown", disariTiklandi);
    return () => document.removeEventListener("mousedown", disariTiklandi);
  }, []);

  const menuyuAcKapat = () => {
    if (disabled) return;
    if (!acik && kapsayiciRef.current) {
      const rect = kapsayiciRef.current.getBoundingClientRect();
      const alttaKalanBosluk = window.innerHeight - rect.bottom;
      setYukariAc(alttaKalanBosluk < 240 && rect.top > 240);
    }
    setAcik((prev) => !prev);
  };

  const seciliOge = secenekler.find((s) => s.value === seciliDeger);

  const aktifSecimVar = seciliDeger !== "";

  return (
    <div ref={kapsayiciRef} className={sadeceYazi ? "relative inline-block" : "relative w-full"}>
      <button
        type="button"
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
                  ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed"
                  : acik
                  ? "bg-white border-[var(--ns-accent,#DFB468)] text-stone-900"
                  : "bg-white border-stone-200/90 hover:border-stone-300 text-stone-800 shadow-2xs"
              }`
        }
      >
        <span className={sadeceYazi ? "whitespace-nowrap" : "font-semibold truncate"}>
          {seciliOge ? seciliOge.label : placeholder}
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
        <div
          className={`absolute left-0 z-50 bg-white rounded-2xl border border-stone-200/90 shadow-xl py-1.5 max-h-60 overflow-y-auto animate-ns-pop font-normal normal-case ${
            sadeceYazi ? "min-w-[185px]" : "right-0"
          } ${yukariAc ? "bottom-full mb-1.5" : "top-full mt-1.5"}`}
        >
          {secenekler.map((sec) => {
            const secili = sec.value === seciliDeger;
            return (
              <button
                key={sec.value}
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
            );
          })}
        </div>
      )}
    </div>
  );
}