"use client";

// =====================================================================
// YÜZEN MENÜ (açılır listelerin ortak kabı)
// ---------------------------------------------------------------------
// Açılır liste, sayfanın içinde değil doğrudan <body>'ye çizilir ve
// butonun ekrandaki yerine sabitlenir. Böylece hangi kutunun içinde
// olursa olsun (taşmayı kesen kutular, üstte duran kartlar, pencereler)
// asla başka bir kutunun altında kalmaz ya da kesilmez.
// Sayfa kaydırılınca / pencere boyutu değişince konumunu günceller;
// altta yer yoksa yukarı doğru açılır.
// =====================================================================

import React, { useLayoutEffect } from "react";
import { createPortal } from "react-dom";

const ARALIK = 6;
const KENAR = 8;

export default function YuzenMenu({
  capaRef,
  menuRef,
  genislikEsitle = true,
  minGenislik,
  className = "",
  children,
}: {
  /** Menünün altına (ya da üstüne) açılacağı buton/kapsayıcı */
  capaRef: React.RefObject<HTMLElement | null>;
  /** Dışarı tıklama kontrolü için menünün kendisi */
  menuRef: React.RefObject<HTMLDivElement | null>;
  /** Menü butonla aynı genişlikte olsun */
  genislikEsitle?: boolean;
  minGenislik?: number;
  className?: string;
  children: React.ReactNode;
}) {
  useLayoutEffect(() => {
    const yerlestir = () => {
      const capa = capaRef.current;
      const menu = menuRef.current;
      if (!capa || !menu) return;
      const r = capa.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const genislik = Math.max(genislikEsitle ? r.width : 0, minGenislik ?? 0);
      if (genislik > 0) menu.style.width = `${genislik}px`;
      const menuGenislik = menu.offsetWidth || genislik;
      const left = Math.min(Math.max(KENAR, r.left), Math.max(KENAR, vw - menuGenislik - KENAR));
      menu.style.left = `${left}px`;

      const menuYukseklik = menu.scrollHeight;
      const altBosluk = vh - r.bottom - ARALIK - KENAR;
      const ustBosluk = r.top - ARALIK - KENAR;
      const yukari = altBosluk < Math.min(menuYukseklik, 240) && ustBosluk > altBosluk;
      const sigacak = Math.max(120, yukari ? ustBosluk : altBosluk);
      menu.style.maxHeight = `${Math.min(240, sigacak)}px`;
      if (yukari) {
        menu.style.top = "";
        menu.style.bottom = `${vh - r.top + ARALIK}px`;
      } else {
        menu.style.bottom = "";
        menu.style.top = `${r.bottom + ARALIK}px`;
      }
      menu.style.visibility = "visible";
    };
    yerlestir();
    window.addEventListener("resize", yerlestir);
    // capture: kaydırılan herhangi bir iç kutu da yakalanır
    window.addEventListener("scroll", yerlestir, true);
    return () => {
      window.removeEventListener("resize", yerlestir);
      window.removeEventListener("scroll", yerlestir, true);
    };
  }, [capaRef, menuRef, genislikEsitle, minGenislik]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={menuRef}
      style={{ position: "fixed", visibility: "hidden" }}
      className={`z-[1200] overflow-y-auto ${className}`}
    >
      {children}
    </div>,
    document.body
  );
}
