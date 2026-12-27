"use client";

// =====================================================================
// YanPanelOtelRehberi
// ---------------------------------------------------------------------
// Sol yan panel > Otel modu: aktif turların Mekke/Medine otel rehberi.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { Building2 } from "lucide-react";
import { turGecmisMi, type TurPaketi, type Umreci } from "../TurHesaplayici";
import type { NavigasyonDurumu } from "../../lib/anasayfaTipleri";

export interface YanPanelOtelRehberiProps {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  navigasyonKaydet: (kismi: Partial<NavigasyonDurumu>) => void;
  setMenuAcik: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function YanPanelOtelRehberi({
  turlar,
  umreciler,
  navigasyonKaydet,
  setMenuAcik,
}: YanPanelOtelRehberiProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold text-[var(--ns-accent,#DFB468)]">
        <Building2 className="w-4 h-4" /> Kafile &amp; Otel Rehberi
      </div>
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {turlar.filter((t) => !turGecmisMi(t)).map((t) => {
          const kisi = umreciler.filter((u) => u.turId === t.id).length;
          return (
            <div
              key={t.id}
              onClick={() => {
                navigasyonKaydet({ sekme: "turlar", turDetayId: t.id });
                setMenuAcik(false);
              }}
              className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 space-y-1 cursor-pointer transition"
            >
              <p className="text-xs font-bold text-white truncate">{t.ad}</p>
              <p className="text-[11px] text-[var(--ns-accent,#DFB468)]">
                Gidiş: {t.baslangicTarihi} • {kisi}/{t.kontenjan} Kişi
              </p>
              <p className="text-[10px] text-stone-400 truncate">
                Mekke: <span className="ns-kopyalanir">{t.mekkeOtel || "Belirtilmedi"}</span>
              </p>
              <p className="text-[10px] text-stone-400 truncate">
                Medine: <span className="ns-kopyalanir">{t.medineOtel || "Belirtilmedi"}</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
