"use client";

import React, { useRef } from "react";
import { Calendar } from "lucide-react";

interface Props {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  placeholder?: string;
  eksikMi?: boolean;
  className?: string;
}

function isoToTr(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export default function OzelTarihSecici({
  value,
  onChange,
  placeholder = "GG.AA.YYYY",
  eksikMi = false,
  className = "",
}: Props) {
  const gizliInputRef = useRef<HTMLInputElement>(null);
  const [metin, setMetin] = React.useState<string>(() => isoToTr(value));

  // Dışarıdan gelen tarih (value) değişince kutudaki yazıyı güncelle.
  // Eskiden useEffect ile yapılıyordu (önce eski yazı çiziliyor, sonra
  // ikinci bir çizim oluyordu). Şimdi tek çizimde güncelleniyor.
  const [oncekiValue, setOncekiValue] = React.useState(value);
  if (value !== oncekiValue) {
    setOncekiValue(value);
    setMetin(isoToTr(value));
  }

  const handleMetinDegis = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rakamlar = e.target.value.replace(/\D/g, "").slice(0, 8);
    let formatli = rakamlar;
    if (rakamlar.length > 4) {
      formatli = `${rakamlar.slice(0, 2)}.${rakamlar.slice(2, 4)}.${rakamlar.slice(4)}`;
    } else if (rakamlar.length > 2) {
      formatli = `${rakamlar.slice(0, 2)}.${rakamlar.slice(2)}`;
    }
    setMetin(formatli);

    if (rakamlar.length === 0) {
      onChange("");
    } else if (rakamlar.length === 8) {
      const gun = Number(rakamlar.slice(0, 2));
      const ay = Number(rakamlar.slice(2, 4));
      const yil = Number(rakamlar.slice(4, 8));
      if (gun >= 1 && gun <= 31 && ay >= 1 && ay <= 12 && yil >= 1900 && yil <= 2100) {
        onChange(
          `${yil}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`
        );
      }
    }
  };

  const takvimiAc = () => {
    const el = gizliInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === "function") {
      try {
        el.showPicker();
      } catch {
        el.focus();
      }
    } else {
      el.focus();
      el.click();
    }
  };

  const yukseklikSinifi = /\bh-\d+/.test(className) ? "" : "h-8";

  return (
    <div
      className={`relative flex items-center w-full overflow-hidden rounded-xl border transition ${yukseklikSinifi} ${
        eksikMi
          ? "border-red-300 bg-red-50/40 focus-within:border-red-400"
          : "border-stone-300 bg-white focus-within:border-[var(--ns-accent,#DFB468)]"
      } ${className}`}
    >
      <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        value={metin}
        onChange={handleMetinDegis}
        className="w-full h-full bg-transparent pl-2.5 pr-7 text-[11px] font-semibold text-stone-800 placeholder:text-stone-400 focus:outline-none rounded-xl"
      />
      <button
        type="button"
        onClick={takvimiAc}
        tabIndex={-1}
        title="Takvimden Seç"
        className="absolute right-1.5 p-1 rounded-lg text-stone-400 hover:text-[var(--ns-accent-text,#9E7538)] hover:bg-stone-100 transition"
      >
        <Calendar className="w-3.5 h-3.5" />
      </button>
      <input
        ref={gizliInputRef}
        type="date"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
    </div>
  );
}