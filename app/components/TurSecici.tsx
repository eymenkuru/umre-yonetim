"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Plane, Check, Calendar, Users, Search } from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";

interface Props {
  turlar: TurPaketi[];
  umreciler?: Umreci[];
  seciliDeger: string | number;
  onDegistir: (yeniDeger: string) => void;
  tumunuGoster?: boolean;
  tumuEtiketi?: string;
  genelIsletmeGoster?: boolean;
  genelIsletmeEtiketi?: string;
  placeholder?: string;
  compact?: boolean;
}

export default function TurSecici({
  turlar,
  umreciler = [],
  seciliDeger,
  onDegistir,
  tumunuGoster = false,
  tumuEtiketi = "Tüm Turlar / Kafileler",
  genelIsletmeGoster = false,
  genelIsletmeEtiketi = "Genel İşletme / Tur Bağımsız",
  placeholder = "Tur / Kafile Seçin...",
  compact = false,
}: Props) {
  const [acik, setAcik] = useState(false);
  const [arama, setArama] = useState("");
  const kapsayiciRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const disariTiklandi = (e: MouseEvent) => {
      if (kapsayiciRef.current && !kapsayiciRef.current.contains(e.target as Node)) {
        setAcik(false);
        setArama("");
      }
    };
    document.addEventListener("mousedown", disariTiklandi);
    return () => document.removeEventListener("mousedown", disariTiklandi);
  }, []);

  const degerStr = String(seciliDeger);

  const aktifSecimEtiketi = (() => {
    if (tumunuGoster && (degerStr === "tumu" || degerStr === "Tümü" || degerStr === "0")) {
      return tumuEtiketi;
    }
    if (genelIsletmeGoster && degerStr === "Genel İşletme / Ortak") {
      return genelIsletmeEtiketi;
    }
    const bulunan = turlar.find(
      (t) => String(t.id) === degerStr || t.ad === degerStr
    );
    if (bulunan) {
      return bulunan.ad;
    }
    return degerStr || placeholder;
  })();

  const aktifTurDetay = turlar.find(
    (t) => String(t.id) === degerStr || t.ad === degerStr
  );

  const filtrelenmisTurlar = turlar.filter((t) =>
    t.ad.toLowerCase().includes(arama.toLowerCase()) ||
    t.baslangicTarihi.includes(arama)
  );

  const secimYap = (val: string) => {
    onDegistir(val);
    setAcik(false);
    setArama("");
  };

  return (
    <div ref={kapsayiciRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setAcik((prev) => !prev)}
        className={`touch-manipulation w-full flex items-center justify-between gap-2.5 rounded-xl border text-left transition-all duration-150 ${
          compact ? "h-9 px-3 text-xs" : "h-11 px-3.5 text-sm"
        } ${
          acik
            ? "bg-white border-[#DFB468] ring-2 ring-[#DFB468]/25 shadow-sm"
            : "bg-stone-50/90 hover:bg-white border-stone-300/90 hover:border-[#C59B52]"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`rounded-lg flex items-center justify-center shrink-0 ${
              compact ? "w-5 h-5" : "w-6 h-6"
            } bg-[#141416] text-[#DFB468]`}
          >
            <Plane className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
          </div>
          <div className="truncate">
            <span className="font-semibold text-stone-800 block truncate">
              {aktifSecimEtiketi}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {aktifTurDetay && !compact && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 bg-stone-200/60 px-2 py-0.5 rounded-md">
              {aktifTurDetay.baslangicTarihi}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-stone-500 transition-transform duration-200 ${
              acik ? "rotate-180 text-[#9E7538]" : ""
            }`}
          />
        </div>
      </button>

      {acik && (
        <div className="animate-ns-pop absolute left-0 right-0 mt-1.5 z-50 min-w-[260px] rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden">
          {turlar.length > 4 && (
            <div className="p-2 border-b border-stone-100 bg-stone-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Tur adı veya tarih ara..."
                  value={arama}
                  onChange={(e) => setArama(e.target.value)}
                  className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg border border-stone-200 bg-white focus:outline-none focus:border-[#DFB468]"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
            {tumunuGoster && (
              <button
                type="button"
                onClick={() => secimYap("tumu")}
                className={`touch-manipulation w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  degerStr === "tumu" || degerStr === "Tümü"
                    ? "bg-[#141416] text-[#DFB468]"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                <span>{tumuEtiketi}</span>
                {(degerStr === "tumu" || degerStr === "Tümü") && (
                  <Check className="w-4 h-4 text-[#DFB468]" />
                )}
              </button>
            )}

            {filtrelenmisTurlar.map((t) => {
              const seciliMi = degerStr === String(t.id) || degerStr === t.ad;
              const kisiSayisi = umreciler.filter((u) => u.turId === t.id).length;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => secimYap(String(t.id))}
                  className={`touch-manipulation w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition ${
                    seciliMi
                      ? "bg-[#141416] text-white shadow-xs"
                      : "hover:bg-stone-100/90 text-stone-800"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold truncate ${
                        seciliMi ? "text-[#DFB468]" : "text-stone-800"
                      }`}
                    >
                      {t.ad}
                    </p>
                    <div
                      className={`flex items-center gap-2.5 text-[11px] mt-0.5 ${
                        seciliMi ? "text-stone-300" : "text-stone-500"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {t.baslangicTarihi}
                      </span>
                      <span>•</span>
                      <span>
                        {t.mekkeGece}G Mekke + {t.medineGece}G Medine
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {umreciler.length > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          seciliMi
                            ? "bg-zinc-800 text-[#DFB468]"
                            : "bg-stone-200/70 text-stone-700"
                        }`}
                      >
                        <Users className="w-3 h-3" /> {kisiSayisi}/{t.kontenjan}
                      </span>
                    )}
                    {seciliMi && <Check className="w-4 h-4 text-[#DFB468]" />}
                  </div>
                </button>
              );
            })}

            {genelIsletmeGoster && (
              <button
                type="button"
                onClick={() => secimYap("Genel İşletme / Ortak")}
                className={`touch-manipulation w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border-t border-stone-100 mt-1 transition ${
                  degerStr === "Genel İşletme / Ortak"
                    ? "bg-[#141416] text-[#DFB468]"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                <span>{genelIsletmeEtiketi}</span>
                {degerStr === "Genel İşletme / Ortak" && (
                  <Check className="w-4 h-4 text-[#DFB468]" />
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}