"use client";

// =====================================================================
// YanPanelNotlar
// ---------------------------------------------------------------------
// Sol yan panel > Not modu: Operasyon Not Defteri (ekle, işaretle, sil).
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { StickyNote, Check, Trash2 } from "lucide-react";
import type { OperasyonNotu } from "../../lib/anasayfaTipleri";

export interface YanPanelNotlarProps {
  operasyonNotuEkle: (e: React.FormEvent) => void;
  yeniNotMetni: string;
  setYeniNotMetni: React.Dispatch<React.SetStateAction<string>>;
  operasyonNotlari: OperasyonNotu[];
  operasyonNotuToggle: (id: number) => void;
  operasyonNotuSil: (id: number) => void;
}

export default function YanPanelNotlar({
  operasyonNotuEkle,
  yeniNotMetni,
  setYeniNotMetni,
  operasyonNotlari,
  operasyonNotuToggle,
  operasyonNotuSil,
}: YanPanelNotlarProps) {
  return (
    <div className="space-y-3 min-w-0">
      <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
        <StickyNote className="w-4 h-4 shrink-0" /> Operasyon Not Defteri
      </div>
      <form
        onSubmit={operasyonNotuEkle}
        className="flex items-center gap-1.5 w-full min-w-0"
      >
        <input
          type="text"
          placeholder="Hızlı not ekle..."
          value={yeniNotMetni}
          onChange={(e) => setYeniNotMetni(e.target.value)}
          style={{
            backgroundColor: "#1c1c23",
            color: "#f7f6f2",
            borderColor: "#32323e",
          }}
          className="flex-1 min-w-0 w-full h-9 px-3 rounded-xl border text-xs placeholder:text-stone-400 focus:outline-none"
        />
        <button
          type="submit"
          className="touch-manipulation h-9 w-9 rounded-xl bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-sm font-bold shrink-0 flex items-center justify-center transition hover:opacity-90"
        >
          +
        </button>
      </form>

      <div className="space-y-1.5 max-h-72 overflow-y-auto overflow-x-hidden">
        {operasyonNotlari.length === 0 ? (
          <p className="text-[11px] text-stone-400 text-center py-4">
            Henüz saha notu eklenmemiş.
          </p>
        ) : (
          operasyonNotlari.map((not) => (
            <div
              key={not.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs min-w-0"
            >
              <button
                type="button"
                onClick={() => operasyonNotuToggle(not.id)}
                className={`flex items-center gap-2 text-left flex-1 min-w-0 ${
                  not.tamamlandi ? "line-through text-stone-500" : "text-stone-100"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                    not.tamamlandi
                      ? "bg-emerald-500 border-emerald-500 text-black"
                      : "border-zinc-600"
                  }`}
                >
                  {not.tamamlandi && <Check className="w-3 h-3" />}
                </span>
                <span className="truncate">{not.metin}</span>
              </button>
              <button
                type="button"
                onClick={() => operasyonNotuSil(not.id)}
                className="text-stone-500 hover:text-red-400 p-0.5 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
