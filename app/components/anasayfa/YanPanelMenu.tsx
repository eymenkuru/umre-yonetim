"use client";

// =====================================================================
// YanPanelMenu
// ---------------------------------------------------------------------
// Sol yan panel > Menü modu: sekmeler arası hızlı geçiş listesi.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import type { MenuElemani } from "../../lib/anasayfaTipleri";

export interface YanPanelMenuProps {
  menuElemanlari: MenuElemani[];
  aktifSekme: string;
  sekmeyeGec: (yeniSekmeId: string) => void;
  setMenuAcik: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function YanPanelMenu({
  menuElemanlari,
  aktifSekme,
  sekmeyeGec,
  setMenuAcik,
}: YanPanelMenuProps) {
  return (
    <nav className="space-y-1.5">
      {menuElemanlari.map((item) => {
        const Ikon = item.ikon;
        const secili = aktifSekme === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              sekmeyeGec(item.id);
              setMenuAcik(false);
            }}
            className={`touch-manipulation group relative w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-200 ease-out ${
              secili
                ? "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-md translate-x-1"
                : "text-stone-300 hover:bg-white/[0.07] hover:text-[var(--ns-accent,#DFB468)] hover:translate-x-1.5"
            }`}
          >
            {!secili && (
              <span className="absolute left-1.5 w-1 h-0 group-hover:h-5 rounded-full bg-[var(--ns-accent,#DFB468)] transition-all duration-200" />
            )}
            <Ikon className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            <span>{item.ad}</span>
          </button>
        );
      })}
    </nav>
  );
}
