"use client";

// =====================================================================
// YanPanelHesapMakinesi
// ---------------------------------------------------------------------
// Sol yan panel > Hesap modu: hesap makinesi tuş takımı ve ekranı.
// (Hesaplama mantığı — hesapTusBas — page.tsx'te duruyor.)
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { Calculator } from "lucide-react";

export interface YanPanelHesapMakinesiProps {
  hesapOnceki: number | null;
  hesapIslem: string | null;
  hesapEkran: string;
  hesapTusBas: (tus: string) => void;
}

export default function YanPanelHesapMakinesi({
  hesapOnceki,
  hesapIslem,
  hesapEkran,
  hesapTusBas,
}: YanPanelHesapMakinesiProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
        <Calculator className="w-4 h-4" /> Hesap Makinesi
      </div>

      <div className="p-3.5 rounded-2xl bg-[#101014] border border-zinc-800 text-right space-y-1">
        <div className="text-[11px] text-stone-500 h-4 font-mono truncate">
          {hesapOnceki !== null && hesapIslem
            ? `${hesapOnceki} ${hesapIslem}`
            : ""}
        </div>
        <div className="text-2xl font-bold text-white font-mono truncate">
          {hesapEkran}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[
          "C", "⌫", "÷", "×",
          "7", "8", "9", "-",
          "4", "5", "6", "+",
          "1", "2", "3", "=",
          "0", ".",
        ].map((tus) => {
          const islemMi = ["÷", "×", "-", "+"].includes(tus);
          const esittirMi = tus === "=";
          const temizleMi = tus === "C" || tus === "⌫";
          return (
            <button
              key={tus}
              type="button"
              onClick={() => hesapTusBas(tus)}
              className={`touch-manipulation h-11 rounded-xl font-bold text-sm transition active:scale-95 ${
                tus === "0" ? "col-span-2" : ""
              } ${
                esittirMi
                  ? "row-span-2 h-full bg-gradient-to-b from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] shadow-sm"
                  : islemMi
                  ? "bg-white/10 hover:bg-white/15 text-[var(--ns-accent,#DFB468)]"
                  : temizleMi
                  ? "bg-red-500/15 hover:bg-red-500/25 text-red-300"
                  : "bg-white/[0.06] hover:bg-white/[0.12] text-white"
              }`}
            >
              {tus}
            </button>
          );
        })}
      </div>
    </div>
  );
}
