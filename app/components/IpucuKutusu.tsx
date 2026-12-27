"use client";

// =====================================================================
// IpucuKutusu
// ---------------------------------------------------------------------
// Fareyle bir düğmenin üstünde beklenince ne yaptığını yazan küçük kutu.
// Tarayıcının kendi siyah kutusunun yerine geçer. Ayrıca bir şey yapmak
// gerekmez: `title` verilmiş her öğede kendiliğinden çalışır.
// Fare öğenin üstündeyken `title` geçici olarak kaldırılır ki tarayıcınınki
// de çıkmasın; fare ayrılınca geri konur. app/page.tsx'te bir kez yer alır.
// =====================================================================

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const BEKLEME = 650; // ms
const ARALIK = 8; // öğe ile kutu arası, px

export default function IpucuKutusu() {
  const [ipucu, setIpucu] = useState<{ metin: string; yer: DOMRect; fareX: number } | null>(null);
  const kutuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let hedef: Element | null = null;
    let metin = "";
    let fareX = 0;
    let sayac: ReturnType<typeof setTimeout> | undefined;

    const gizle = () => {
      clearTimeout(sayac);
      setIpucu(null);
    };
    const birak = () => {
      gizle();
      if (hedef && !hedef.hasAttribute("title")) hedef.setAttribute("title", metin);
      hedef = null;
    };
    const izle = (e: PointerEvent) => {
      fareX = e.clientX;
    };
    const uzerinde = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const el = e.target.closest("[title]:not(iframe)");
      const icteki = el && el !== hedef && (!hedef || hedef.contains(el));
      // Aynı öğenin içinde gezinme (kendi title'ı kaldırıldığı için üsttekini bulmuş olabilir)
      if (hedef?.contains(e.target) && !icteki) {
        if (el === hedef) {
          metin = hedef.getAttribute("title") || metin;
          hedef.removeAttribute("title");
        }
        return;
      }
      birak();
      const yazi = el?.getAttribute("title")?.trim();
      if (!el || !yazi) return;
      hedef = el;
      metin = yazi;
      el.removeAttribute("title");
      sayac = setTimeout(() => {
        if (el.isConnected) setIpucu({ metin: yazi, yer: el.getBoundingClientRect(), fareX });
      }, BEKLEME);
    };

    document.addEventListener("pointermove", izle, { passive: true });
    document.addEventListener("pointerover", uzerinde);
    document.documentElement.addEventListener("pointerleave", birak);
    window.addEventListener("pointerdown", gizle, true);
    window.addEventListener("keydown", gizle, true);
    window.addEventListener("scroll", gizle, true);
    return () => {
      birak();
      document.removeEventListener("pointermove", izle);
      document.removeEventListener("pointerover", uzerinde);
      document.documentElement.removeEventListener("pointerleave", birak);
      window.removeEventListener("pointerdown", gizle, true);
      window.removeEventListener("keydown", gizle, true);
      window.removeEventListener("scroll", gizle, true);
    };
  }, []);

  // Öğenin altında ortalanır (geniş öğede farenin hizasında); sığmazsa üstüne geçer, ekranın kenarından taşmaz
  useLayoutEffect(() => {
    const kutu = kutuRef.current;
    if (!kutu || !ipucu) return;
    const { yer, fareX } = ipucu;
    const orta = yer.width > 200 ? fareX : yer.left + yer.width / 2;
    const en = kutu.offsetWidth;
    const boy = kutu.offsetHeight;
    const sol = Math.max(8, Math.min(window.innerWidth - en - 8, orta - en / 2));
    const altaSigar = yer.bottom + ARALIK + boy <= window.innerHeight - 8;
    const ust = altaSigar ? yer.bottom + ARALIK : Math.max(8, yer.top - ARALIK - boy);
    kutu.style.left = `${sol}px`;
    kutu.style.top = `${ust}px`;
  }, [ipucu]);

  if (!ipucu) return null;
  return createPortal(
    <div ref={kutuRef} role="tooltip" className="ns-ipucu">
      {ipucu.metin}
    </div>,
    document.body
  );
}
