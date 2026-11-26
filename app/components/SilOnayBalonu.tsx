"use client";

import React, { useState } from "react";
import { Trash2, X } from "lucide-react";

interface Props {
  onOnayla: () => void;
  kenarlikli?: boolean;
  ikonBoyut?: "sm" | "md";
}

export default function SilOnayBalonu({
  onOnayla,
  kenarlikli = false,
  ikonBoyut = "md",
}: Props) {
  const [acik, setAcik] = useState(false);

  return (
    <div className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        onClick={() => setAcik(true)}
        title="Sil"
        className={`touch-manipulation p-1.5 rounded-lg text-stone-400 hover:text-red-600 transition ${
          kenarlikli ? "border border-stone-200 bg-white" : "hover:bg-red-50/60"
        }`}
      >
        <Trash2 className={ikonBoyut === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} />
      </button>

      {acik && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 z-40 flex items-center gap-1.5 bg-white border border-stone-200 shadow-lg rounded-xl pl-2.5 pr-1.5 py-1 whitespace-nowrap animate-ns-pop">
          <span className="text-[11px] font-bold text-stone-700">Silinsin mi?</span>
          <button
            type="button"
            onClick={() => {
              setAcik(false);
              onOnayla();
            }}
            className="touch-manipulation px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition"
          >
            Sil
          </button>
          <button
            type="button"
            onClick={() => setAcik(false)}
            title="Vazgeç"
            className="touch-manipulation p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}