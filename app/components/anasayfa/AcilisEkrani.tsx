"use client";

// =====================================================================
// AcilisEkrani
// ---------------------------------------------------------------------
// Uygulama açılırken gösterilen logo animasyonlu karşılama ekranı (splash).
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import Logo from "../Logo";
import type { VurguRengi } from "../../lib/anasayfaTipleri";

export interface AcilisEkraniProps {
  setAcilisGoster: React.Dispatch<React.SetStateAction<boolean>>;
  yuklendi: boolean;
  vurguRengi: VurguRengi;
  koyuArkaPlanLogoRengi: string;
}

export default function AcilisEkrani({
  setAcilisGoster,
  yuklendi,
  vurguRengi,
  koyuArkaPlanLogoRengi,
}: AcilisEkraniProps) {
  return (
    <>
      <div
        style={{ contain: "strict" }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) {
            setAcilisGoster(false);
          }
        }}
        className={`fixed inset-0 z-[100] bg-[#0B0B0D] flex flex-col items-center justify-center p-6 will-change-[opacity] transform-gpu ${
          yuklendi ? "ns-splash-backdrop-run" : ""
        }`}
      >
        <div
          style={{
            color:
              vurguRengi === "monochrome" ? "#FFFFFF" : koyuArkaPlanLogoRengi,
          }}
          className={`ns-splash-logo relative flex flex-col items-center justify-center ${
            yuklendi ? "ns-splash-logo-run" : ""
          }`}
        >
          <Logo className="w-72 h-48 sm:w-80 sm:h-52 md:w-96 md:h-64 relative z-10" />
        </div>
      </div>
    </>
  );
}
