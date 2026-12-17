"use client";

// =====================================================================
// YanPanelDoviz
// ---------------------------------------------------------------------
// Sol yan panel > Döviz modu: anlık döviz çevirici (USD / SAR / TL)
// ve canlı kurları yenileme.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { ArrowLeftRight, RefreshCw } from "lucide-react";
import { trSayi2 } from "../../lib/bicim";

export interface YanPanelDovizProps {
  ceviriTutar: string;
  ceviriBirim: "USD" | "SAR" | "TRY";
  usdKur: number;
  sarKur: number;
  kurlariCek: () => Promise<void>;
  kurGuncelleniyor: boolean;
  setCeviriTutar: React.Dispatch<React.SetStateAction<string>>;
  setCeviriBirim: React.Dispatch<React.SetStateAction<"USD" | "SAR" | "TRY">>;
}

export default function YanPanelDoviz({
  ceviriTutar,
  ceviriBirim,
  usdKur,
  sarKur,
  kurlariCek,
  kurGuncelleniyor,
  setCeviriTutar,
  setCeviriBirim,
}: YanPanelDovizProps) {
  const miktar = Number(ceviriTutar) || 0;
  const tlDegeri =
    ceviriBirim === "USD"
      ? miktar * usdKur
      : ceviriBirim === "SAR"
      ? miktar * sarKur
      : miktar;
  const usdDegeri = usdKur > 0 ? tlDegeri / usdKur : 0;
  const sarDegeri = sarKur > 0 ? tlDegeri / sarKur : 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
          <ArrowLeftRight className="w-4 h-4" /> Anlık Döviz Çevirici
        </span>
        <button
          type="button"
          onClick={kurlariCek}
          title="Kurları Güncelle"
          className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-stone-300 transition"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${kurGuncelleniyor ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      <input
        type="number"
        placeholder="Tutar girin..."
        value={ceviriTutar}
        onChange={(e) => {
          const temiz = e.target.value.replace(/^0+(?=\d)/, "");
          setCeviriTutar(temiz);
        }}
        style={{
          backgroundColor: "#1c1c23",
          color: "#f7f6f2",
          borderColor: "#32323e",
        }}
        className="w-full h-10 px-3 rounded-xl border text-sm font-bold"
      />

      <div className="grid grid-cols-3 gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/10">
        {(
          [
            { id: "USD", etiket: "USD ($)" },
            { id: "SAR", etiket: "SAR" },
            { id: "TRY", etiket: "TRY (₺)" },
          ] as const
        ).map((birim) => {
          const secili = ceviriBirim === birim.id;
          return (
            <button
              key={birim.id}
              type="button"
              onClick={() => setCeviriBirim(birim.id)}
              className={`touch-manipulation py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                secili
                  ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-xs"
                  : "text-stone-300 hover:bg-white/[0.06]"
              }`}
            >
              {birim.etiket}
            </button>
          );
        })}
      </div>

      <div className="space-y-2 pt-1">
        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
          <span className="text-stone-400">Amerikan Doları:</span>
          <span className="font-bold text-sm text-white">
            {trSayi2(usdDegeri)} $
          </span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
          <span className="text-stone-400">Suudi Riyali:</span>
          <span className="font-bold text-sm text-[var(--ns-accent,#DFB468)]">
            {trSayi2(sarDegeri)} SAR
          </span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10 flex justify-between items-center text-xs">
          <span className="text-stone-400">Türk Lirası:</span>
          <span className="font-bold text-sm text-emerald-400">
            {trSayi2(tlDegeri)} ₺
          </span>
        </div>
      </div>
    </div>
  );
}
