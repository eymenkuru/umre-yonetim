"use client";

import React, { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { silmeSor, type SilmeSorusu } from "./BildirimKutusu";

interface Props extends Omit<SilmeSorusu, "onOnayla"> {
  onOnayla: () => void;
  kenarlikli?: boolean;
  ikonBoyut?: "sm" | "md";
  title?: string;
  disabled?: boolean;
  /** Yazılı düğme gerekiyorsa içerik ve görünüm buradan verilir; yoksa çöp ikonu çizilir */
  children?: React.ReactNode;
  className?: string;
}

/**
 * Uygulamadaki bütün "sormadan silmeyen" düğmeler. Basınca soru, bildirimlerin çıktığı
 * yerde (ekranın altında) sorulur; sorunun tasarımı BildirimKutusu.tsx'teki SilmeOnayi'nda.
 */
export default function SilDugmesi({
  onOnayla,
  kenarlikli = false,
  ikonBoyut = "md",
  title = "Sil",
  disabled,
  children,
  className,
  digerSecenek,
  ...soru
}: Props) {
  // Soru ekrandayken buluttan yeni veri gelebilir: silme, sorulduğu andaki değil
  // en güncel listeyle çalışsın diye fonksiyonlar buradan okunur.
  const guncel = useRef({ onOnayla, digerSecenek });
  useEffect(() => {
    guncel.current = { onOnayla, digerSecenek };
  });

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={() =>
        silmeSor({
          ...soru,
          onOnayla: () => guncel.current.onOnayla(),
          digerSecenek: digerSecenek && {
            etiket: digerSecenek.etiket,
            onClick: () => guncel.current.digerSecenek?.onClick(),
          },
        })
      }
      className={
        className ??
        `touch-manipulation shrink-0 p-1.5 rounded-lg text-stone-400 hover:text-red-600 transition ${
          kenarlikli ? "border border-stone-200 bg-white" : "hover:bg-red-50/60"
        }`
      }
    >
      {children ?? <Trash2 className={ikonBoyut === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} />}
    </button>
  );
}
