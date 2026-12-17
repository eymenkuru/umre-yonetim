"use client";

// =====================================================================
// SAYFA KAPSAYICI (performans kalkanı)
// ---------------------------------------------------------------------
// Eskiden app/page.tsx içindeydi; aynen taşındı.
// Görünmeyen (arka plandaki) sekmelerin her değişiklikte boşuna yeniden
// çizilmesini engeller. Aktif sekme sadece "deps" listesindeki değerlerden
// biri değişince yeniden çizilir.
// =====================================================================

import React from "react";

function SayfaKapsayiciIcerik({
  children,
}: {
  aktif: boolean;
  deps: unknown[];
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

const SayfaKapsayici = React.memo(SayfaKapsayiciIcerik, (prev, next) => {
  if (!prev.aktif && !next.aktif) return true;
  if (prev.aktif !== next.aktif) return false;
  if (prev.deps.length !== next.deps.length) return false;
  for (let i = 0; i < prev.deps.length; i++) {
    if (!Object.is(prev.deps[i], next.deps[i])) return false;
  }
  return true;
});

export default SayfaKapsayici;
