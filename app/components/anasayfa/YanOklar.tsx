"use client";

// =====================================================================
// YanOklar
// ---------------------------------------------------------------------
// Bilgisayarda sayfanın sağ ve sol boşluğunda duran küçük, silik oklar:
// önceki / sonraki sayfaya geçer (telefondaki kaydırmanın karşılığı).
// Yalnızca bilgisayarda çizilir (page.tsx > bilgisayarMi); dar pencerede gizlenir
// (globals.css > .ns-yan-ok).
// =====================================================================

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Hedef = { id: string; ad: string } | undefined;

export default function YanOklar({
  onceki,
  sonraki,
  onGit,
}: {
  onceki: Hedef;
  sonraki: Hedef;
  onGit: (id: string) => void;
}) {
  return (
    <>
      {onceki && (
        <button
          type="button"
          onClick={() => onGit(onceki.id)}
          title={onceki.ad}
          aria-label={`Önceki sayfa: ${onceki.ad}`}
          className="ns-yan-ok ns-yan-ok-sol"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {sonraki && (
        <button
          type="button"
          onClick={() => onGit(sonraki.id)}
          title={sonraki.ad}
          aria-label={`Sonraki sayfa: ${sonraki.ad}`}
          className="ns-yan-ok ns-yan-ok-sag"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </>
  );
}
