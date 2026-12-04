"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, X } from "lucide-react";

export type OdaTipiSecenegi = "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "";

interface Props {
  deger: OdaTipiSecenegi;
  onDegistir: (yeni: OdaTipiSecenegi) => void;
  compact?: boolean;
  fiyatlar?: {
    fiyat2Li?: number;
    fiyat3Lu?: number;
    fiyat4Lu?: number;
  };
}

const ODA_SECENEKLERI: {
  val: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  etiket: string;
}[] = [
  { val: "2 Kişilik", etiket: "2 Kişilik" },
  { val: "3 Kişilik", etiket: "3 Kişilik" },
  { val: "4 Kişilik", etiket: "4 Kişilik" },
];

export default function HizliOdaSecici({
  deger,
  onDegistir,
  compact = false,
}: Props) {
  const [acik, setAcik] = useState(false);
  const [konum, setKonum] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const butonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const menuyuAcKapat = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (acik) {
      setAcik(false);
      return;
    }
    const rect = butonRef.current?.getBoundingClientRect();
    if (rect) {
      const menuGenislik = 132;
      const menuYukseklik = deger ? 142 : 110;
      const asagidaYerVar = window.innerHeight - rect.bottom > menuYukseklik + 12;
      const top = asagidaYerVar
        ? rect.bottom + 6
        : Math.max(8, rect.top - menuYukseklik - 6);
      const ortaliSol = rect.left + rect.width / 2 - menuGenislik / 2;
      const left = Math.min(
        Math.max(8, ortaliSol),
        window.innerWidth - menuGenislik - 8
      );
      setKonum({ top, left });
    }
    setAcik(true);
  };

  useEffect(() => {
    if (!acik) return;

    const disTiklama = (e: MouseEvent) => {
      const hedef = e.target as Node;
      if (
        butonRef.current?.contains(hedef) ||
        menuRef.current?.contains(hedef)
      ) {
        return;
      }
      setAcik(false);
    };

    const kapat = () => setAcik(false);
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAcik(false);
    };
    const geriDinle = (e: Event) => {
      e.preventDefault();
      setAcik(false);
    };

    document.addEventListener("mousedown", disTiklama);
    window.addEventListener("scroll", kapat, true);
    window.addEventListener("resize", kapat);
    window.addEventListener("keydown", tusDinle);
    window.addEventListener("ns:geri-kapat-liste", geriDinle);

    return () => {
      document.removeEventListener("mousedown", disTiklama);
      window.removeEventListener("scroll", kapat, true);
      window.removeEventListener("resize", kapat);
      window.removeEventListener("keydown", tusDinle);
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
    };
  }, [acik]);

  const seciliMi = Boolean(deger);

  return (
    <>
      <button
        ref={butonRef}
        type="button"
        onClick={menuyuAcKapat}
        title={seciliMi ? `Oda Tipi: ${deger} (Değiştir)` : "Oda tipi seç"}
        className={`group touch-manipulation inline-flex items-center gap-1 rounded-lg border-0 transition cursor-pointer select-none whitespace-nowrap ${
          compact ? "px-2 py-0.5 text-[10.5px]" : "px-2.5 py-1 text-xs"
        } ${
          acik
            ? "bg-stone-200/90 text-stone-900 font-semibold"
            : seciliMi
            ? "bg-stone-100/90 hover:bg-stone-200/85 text-stone-800 font-semibold"
            : "bg-stone-100/45 hover:bg-stone-200/70 text-stone-400 hover:text-stone-700 font-medium"
        }`}
      >
        <span>{seciliMi ? deger : "Oda seç"}</span>
        <ChevronDown
          className={`${compact ? "w-2.5 h-2.5" : "w-3 h-3"} shrink-0 transition-transform duration-150 ${
            acik
              ? "rotate-180 text-stone-700"
              : "text-stone-400 group-hover:text-stone-600"
          }`}
        />
      </button>

      {acik &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: konum.top, left: konum.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[1100] w-[132px] bg-white text-stone-700 rounded-xl border border-stone-200 shadow-lg p-1.5 space-y-0.5 animate-ns-pop"
          >
            {ODA_SECENEKLERI.map((opt) => {
              const aktif = deger === opt.val;
              return (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    onDegistir(aktif ? "" : opt.val);
                    setAcik(false);
                  }}
                  className={`touch-manipulation w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                    aktif
                      ? "bg-stone-100 text-stone-900 font-bold"
                      : "text-stone-600 hover:bg-stone-50 hover:text-stone-900 font-medium"
                  }`}
                >
                  <span>{opt.etiket}</span>
                  {aktif && (
                    <Check className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                  )}
                </button>
              );
            })}

            {seciliMi && (
              <div className="pt-1 mt-1 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => {
                    onDegistir("");
                    setAcik(false);
                  }}
                  className="touch-manipulation w-full flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-stone-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                >
                  <span>Temizle</span>
                  <X className="w-3 h-3 shrink-0" />
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}