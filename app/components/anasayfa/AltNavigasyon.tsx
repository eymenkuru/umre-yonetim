"use client";

// =====================================================================
// AltNavigasyon
// ---------------------------------------------------------------------
// Ekranın altındaki ana menü (Özet, Turlar, Umreciler, + Yeni, Çıktı, Kasa, Ayarlar).
// Ayarlar > Görünüm > Alt Menü Stili'ndeki 5 stilin hepsi burada çiziliyor:
// yuzen-kapsul, minimal-ada, klasik-serit, cam-kapsul, altin-serit.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { AltBarStili, MenuElemani } from "../../lib/anasayfaTipleri";

/** Göstergeyi verilen sayfa konumuna koyar; 1.5 = ikinci ile üçüncü sayfanın tam ortası */
export type AltGostergeYerlestir = (konum: number, animasyonlu: boolean) => void;

type Kutu = { x: number; y: number; en: number; boy: number; r: number };

// Seçili sekmenin arkasındaki gösterge, menü stiline göre (köşe: yuvarlaklık px)
const GOSTERGE: Record<AltBarStili, { sinif: string; kose: number }> = {
  "yuzen-kapsul": { sinif: "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))]", kose: 12 },
  "klasik-serit": { sinif: "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))]", kose: 12 },
  "cam-kapsul": { sinif: "bg-[var(--ns-accent,#DFB468)] shadow-xs", kose: 16 },
  "minimal-ada": {
    sinif: "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] shadow-xs",
    kose: 22,
  },
  "altin-serit": { sinif: "bg-[var(--ns-accent,#DFB468)]", kose: 1 },
};

export interface AltNavigasyonProps {
  gostergeRef: React.RefObject<AltGostergeYerlestir | null>;
  merkezEkleModu: boolean;
  sekmeyeGec: (yeniSekmeId: string) => void;
  animasyonAktif: boolean;
  koyuTema: boolean;
  altBarStili: AltBarStili;
  menuElemanlari: MenuElemani[];
  aktifSekme: string;
}

export default function AltNavigasyon({
  gostergeRef,
  merkezEkleModu,
  sekmeyeGec,
  animasyonAktif,
  koyuTema,
  altBarStili,
  menuElemanlari,
  aktifSekme,
}: AltNavigasyonProps) {
  const altGrid = merkezEkleModu
    ? "grid-cols-[1fr_1fr_1fr_auto_1fr_1fr_1fr]"
    : "grid-cols-6";
  const navMaxW = "max-w-xl";

  const kapRef = useRef<HTMLDivElement>(null);
  const isaretRef = useRef<HTMLSpanElement>(null);
  const kutularRef = useRef<Kutu[]>([]);
  const sonKonumRef = useRef(0);
  const sonAnimasyonRef = useRef(-1000);
  // Göstergenin üstüne oturduğu sekme (iki sekme arasındayken boş)
  const [vurgulu, setVurgulu] = useState(aktifSekme);

  const yerlestir = useCallback<AltGostergeYerlestir>(
    (konum, animasyonlu) => {
      const kap = kapRef.current;
      const isaret = isaretRef.current;
      if (!kap || !isaret) return;
      const dugmeler = Array.from(kap.querySelectorAll<HTMLElement>("[data-sekme]"));
      if (!dugmeler.length) return;

      // Kaydırma sürerken yeniden ölçülmez; sayfa yerine oturunca ölçülür
      if (Number.isInteger(konum) || kutularRef.current.length !== dugmeler.length) {
        const olc = (el: HTMLElement, r: number): Kutu => {
          let x = 0;
          let y = 0;
          let e: HTMLElement | null = el;
          while (e && e !== kap) {
            x += e.offsetLeft;
            y += e.offsetTop;
            e = e.offsetParent as HTMLElement | null;
          }
          return { x, y, en: el.offsetWidth, boy: el.offsetHeight, r };
        };
        const kutular = dugmeler.map((dugme) => {
          const parca = dugme.querySelector<HTMLElement>(".ns-altbar-arti, .ns-gosterge-yer");
          const arti = parca?.classList.contains("ns-altbar-arti");
          return olc(parca ?? dugme, arti ? 22 : GOSTERGE[altBarStili].kose);
        });
        if (altBarStili === "altin-serit") {
          // İnce çizgi artı düğmesine gelince daire olmaz, aynı hizada arkasından geçer
          kutular.forEach((k, i) => {
            if (dugmeler[i].dataset.sekme !== "yeni") return;
            const ornek = kutular[i === 0 ? 1 : 0];
            kutular[i] = { ...ornek, x: k.x + (k.en - ornek.en) / 2 };
          });
        }
        kutularRef.current = kutular;
      }

      const kutular = kutularRef.current;
      const k = Math.max(0, Math.min(kutular.length - 1, konum));
      sonKonumRef.current = k;
      if (animasyonlu) sonAnimasyonRef.current = performance.now();
      const a = kutular[Math.floor(k)];
      const b = kutular[Math.ceil(k)];
      const oran = k - Math.floor(k);
      const ara = (alan: keyof Kutu) => a[alan] + (b[alan] - a[alan]) * oran;

      isaret.style.transition = animasyonlu
        ? ["transform", "width", "height", "border-radius"]
            .map((o) => `${o} 280ms cubic-bezier(0.22, 1, 0.36, 1)`)
            .join(", ")
        : "none";
      isaret.style.width = `${ara("en")}px`;
      isaret.style.height = `${ara("boy")}px`;
      isaret.style.borderRadius = `${ara("r")}px`;
      isaret.style.transform = `translate3d(${ara("x")}px, ${ara("y")}px, 0)`;
      isaret.style.opacity = "1";
      // Yarı yoldayken hiçbiri seçili renkte olmaz: koyu yazı göstergenin dışında kaybolurdu
      const yakin = Math.round(k);
      setVurgulu(Math.abs(k - yakin) < 0.15 ? dugmeler[yakin].dataset.sekme ?? "" : "");
    },
    [altBarStili]
  );

  useImperativeHandle(gostergeRef, () => yerlestir, [yerlestir]);

  // Menünün boyu değişince (ekran döndü, yazı büyüdü, stil ya da düzen değişti) yerine oturt
  useEffect(() => {
    const kap = kapRef.current;
    if (!kap) return;
    const gozcu = new ResizeObserver(() => {
      kutularRef.current = [];
      yerlestir(sonKonumRef.current, performance.now() - sonAnimasyonRef.current < 320);
    });
    gozcu.observe(kap);
    return () => gozcu.disconnect();
  }, [yerlestir, merkezEkleModu]);

  const gosterge = (
    <span
      ref={isaretRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className={`ns-altbar-gosterge pointer-events-none absolute left-0 top-0 ${GOSTERGE[altBarStili].sinif}`}
    />
  );

  const ortaArtiButonu = (
    secili: boolean,
    _halkaSinifi?: string,
    yaziGoster = true
  ) => (
    <button
      key="yeni"
      data-sekme="yeni"
      type="button"
      title="Yeni Tur veya Yolcu Ekle"
      onClick={() => sekmeyeGec("yeni")}
      className="touch-manipulation relative flex flex-col items-center justify-center px-1 overflow-visible cursor-pointer"
    >
      <span
        className={`ns-altbar-arti ${
          yaziGoster ? "-mt-4" : "-mt-3"
        } w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border shadow-md ${
          animasyonAktif ? "transition-all duration-200" : ""
        } ${
          secili
            ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] border-[var(--ns-accent,#DFB468)] scale-105 shadow-lg"
            : koyuTema
            ? "bg-[#222228] text-stone-100 border-zinc-700 hover:border-[var(--ns-accent,#DFB468)] hover:text-[var(--ns-accent,#DFB468)]"
            : "bg-white text-stone-700 border-stone-200 hover:border-[var(--ns-accent,#DFB468)] hover:text-[var(--ns-accent-text,#9E7538)]"
        }`}
      >
        <Plus className="w-5 h-5 stroke-[2.4]" />
      </span>
      {yaziGoster && (
        <span
          className={`text-[10px] mt-0.5 leading-none ${
            secili
              ? koyuTema
                ? "font-bold text-[var(--ns-accent,#DFB468)]"
                : "font-bold text-[var(--ns-accent-text,#9E7538)]"
              : koyuTema
              ? "font-medium text-stone-400"
              : "font-medium text-stone-500"
          }`}
        >
          Yeni
        </span>
      )}
    </button>
  );

  if (altBarStili === "yuzen-kapsul") {
    return (
      <div
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
        className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
      >
        <nav
          className={`ns-altbar pointer-events-auto w-full ${navMaxW} rounded-2xl p-1.5 border shadow-xl overflow-visible ${
            koyuTema
              ? "bg-[#18181C] border-zinc-700/90"
              : "bg-white border-stone-200/90"
          }`}
        >
          <div ref={kapRef} className={`relative grid ${altGrid} gap-1 items-center`}>
            {gosterge}
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = vurgulu === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#18181C]" : "ring-4 ring-white"
                );
              }
              return (
                <button
                  key={item.id}
                  data-sekme={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation relative flex flex-col items-center justify-center py-2 px-1 rounded-xl ${
                    animasyonAktif ? "transition-all duration-200" : ""
                  } ${
                    secili
                      ? koyuTema
                        ? "text-[var(--ns-accent,#DFB468)]"
                        : "text-[var(--ns-accent-text,#9E7538)]"
                      : koyuTema
                      ? "text-stone-400 hover:text-stone-100"
                      : "text-stone-500 hover:text-stone-900"
                  }`}
                >
                  <Ikon className="w-4 h-4 md:w-5 md:h-5" />
                  <span
                    className={`text-[10px] mt-1 truncate max-w-full ${
                      secili ? "font-bold" : "font-medium"
                    }`}
                  >
                    {item.kisaAd}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  if (altBarStili === "minimal-ada") {
    return (
      <div
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 26px)" }}
        className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
      >
        <nav
          className={`ns-altbar pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full p-2 border shadow-2xl overflow-visible ${
            koyuTema
              ? "bg-[#141418] border-zinc-700/90"
              : "bg-white border-stone-200"
          }`}
        >
          <div ref={kapRef} className="relative inline-flex items-center gap-1 sm:gap-1.5">
          {gosterge}
          {menuElemanlari.map((item) => {
            const Ikon = item.ikon;
            const secili = vurgulu === item.id;
            const acik = aktifSekme === item.id; // adı yazan, geniş düğme
            if (item.id === "yeni") {
              return (
                <div key="yeni" className="px-0.5">
                  {ortaArtiButonu(
                    secili,
                    koyuTema ? "ring-4 ring-[#141418]" : "ring-4 ring-white"
                  )}
                </div>
              );
            }
            return (
              <button
                key={item.id}
                  data-sekme={item.id}
                type="button"
                onClick={() => sekmeyeGec(item.id)}
                className={`touch-manipulation relative flex items-center justify-center gap-1.5 h-10 rounded-full ${
                  animasyonAktif ? "transition-colors duration-200" : ""
                } ${acik ? "px-3.5 sm:px-4 font-bold" : "w-9 sm:w-10"} ${
                  secili
                    ? "text-[var(--ns-accent-fg,#111113)]"
                    : koyuTema
                    ? "text-stone-400 hover:text-stone-100"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <Ikon className="w-4 h-4 shrink-0" />
                {acik && (
                  <span className="text-xs whitespace-nowrap">{item.kisaAd}</span>
                )}
              </button>
            );
          })}
          </div>
        </nav>
      </div>
    );
  }

  if (altBarStili === "cam-kapsul") {
    return (
      <div
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
        className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
      >
        <nav
          className={`ns-altbar pointer-events-auto w-full ${navMaxW} rounded-3xl p-1.5 border shadow-xl md:backdrop-blur-md overflow-visible ${
            koyuTema
              ? "bg-[#18181C]/95 md:bg-[#18181C]/75 border-white/15"
              : "bg-white/95 md:bg-white/75 border-stone-300/70"
          }`}
        >
          <div ref={kapRef} className={`relative grid ${altGrid} gap-1 items-center`}>
            {gosterge}
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = vurgulu === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#18181C]/90" : "ring-4 ring-white/90"
                );
              }
              return (
                <button
                  key={item.id}
                  data-sekme={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl ${
                    animasyonAktif ? "transition-all duration-200" : ""
                  } ${
                    secili
                      ? "text-[var(--ns-accent-fg,#111113)] font-bold"
                      : koyuTema
                      ? "text-stone-300"
                      : "text-stone-600"
                  }`}
                >
                  <Ikon className="w-4 h-4" />
                  <span className="text-[10px] mt-1 truncate max-w-full">
                    {item.kisaAd}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  if (altBarStili === "altin-serit") {
    return (
      <div
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}
        className="fixed inset-x-0 z-40 px-3 pointer-events-none flex justify-center"
      >
        <nav
          className={`ns-altbar pointer-events-auto w-full ${navMaxW} rounded-2xl px-2 py-1.5 border shadow-xl overflow-visible ${
            koyuTema
              ? "bg-[#141416] border-zinc-800"
              : "bg-white border-stone-200"
          }`}
        >
          <div ref={kapRef} className={`relative grid ${altGrid} gap-1 items-center`}>
            {gosterge}
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = vurgulu === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
                );
              }
              return (
                <button
                  key={item.id}
                  data-sekme={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                    secili
                      ? "text-[var(--ns-accent-text,#9E7538)] font-bold"
                      : koyuTema
                      ? "text-stone-400"
                      : "text-stone-500"
                  }`}
                >
                  <span className="ns-gosterge-yer w-6 h-0.5 mb-1" />
                  <Ikon className="w-4 h-4" />
                  <span className="text-[10px] mt-0.5 truncate max-w-full">
                    {item.kisaAd}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }

  return (
    <nav
      style={{
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 18px)",
      }}
      className={`ns-altbar fixed bottom-0 inset-x-0 z-40 border-t px-2 pt-2 shadow-lg overflow-visible ${
        koyuTema
          ? "bg-[#141416] border-zinc-800"
          : "bg-white border-stone-200"
      }`}
    >
      <div ref={kapRef} className={`relative max-w-3xl mx-auto grid ${altGrid} gap-1 items-center`}>
        {gosterge}
        {menuElemanlari.map((item) => {
          const Ikon = item.ikon;
          const secili = vurgulu === item.id;
          if (item.id === "yeni") {
            return ortaArtiButonu(
              secili,
              koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
            );
          }
          return (
            <button
              key={item.id}
                  data-sekme={item.id}
              type="button"
              onClick={() => sekmeyeGec(item.id)}
              className={`touch-manipulation relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                secili
                  ? koyuTema
                    ? "text-[var(--ns-accent,#DFB468)]"
                    : "text-[var(--ns-accent-text,#9E7538)]"
                  : koyuTema
                  ? "text-stone-400 hover:text-stone-200"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              <Ikon className="w-5 h-5" />
              <span
                className={`text-[10px] mt-1 truncate max-w-full ${
                  secili ? "font-bold" : "font-medium"
                }`}
              >
                {item.kisaAd}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
