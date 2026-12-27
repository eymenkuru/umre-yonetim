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

import React from "react";
import { Plus } from "lucide-react";
import type { AltBarStili, MenuElemani } from "../../lib/anasayfaTipleri";

export interface AltNavigasyonProps {
  merkezEkleModu: boolean;
  sekmeyeGec: (yeniSekmeId: string) => void;
  animasyonAktif: boolean;
  koyuTema: boolean;
  altBarStili: AltBarStili;
  menuElemanlari: MenuElemani[];
  aktifSekme: string;
}

export default function AltNavigasyon({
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

  const ortaArtiButonu = (
    secili: boolean,
    _halkaSinifi?: string,
    yaziGoster = true
  ) => (
    <button
      key="yeni"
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
          <div className={`grid ${altGrid} gap-1 items-center`}>
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#18181C]" : "ring-4 ring-white"
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-xl ${
                    animasyonAktif ? "transition-all duration-200" : ""
                  } ${
                    secili
                      ? koyuTema
                        ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent,#DFB468)]"
                        : "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]"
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
          {menuElemanlari.map((item) => {
            const Ikon = item.ikon;
            const secili = aktifSekme === item.id;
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
                type="button"
                onClick={() => sekmeyeGec(item.id)}
                className={`touch-manipulation flex items-center justify-center gap-1.5 h-10 rounded-full ${
                  animasyonAktif ? "transition-all duration-200" : ""
                } ${
                  secili
                    ? "px-3.5 sm:px-4 bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-xs"
                    : koyuTema
                    ? "w-9 sm:w-10 text-stone-400 hover:text-stone-100"
                    : "w-9 sm:w-10 text-stone-500 hover:text-stone-900"
                }`}
              >
                <Ikon className="w-4 h-4 shrink-0" />
                {secili && (
                  <span className="text-xs whitespace-nowrap">{item.kisaAd}</span>
                )}
              </button>
            );
          })}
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
          <div className={`grid ${altGrid} gap-1 items-center`}>
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#18181C]/90" : "ring-4 ring-white/90"
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => sekmeyeGec(item.id)}
                  className={`touch-manipulation flex flex-col items-center justify-center py-2 px-1 rounded-2xl ${
                    animasyonAktif ? "transition-all duration-200" : ""
                  } ${
                    secili
                      ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] font-bold shadow-xs"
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
          <div className={`grid ${altGrid} gap-1 items-center`}>
            {menuElemanlari.map((item) => {
              const Ikon = item.ikon;
              const secili = aktifSekme === item.id;
              if (item.id === "yeni") {
                return ortaArtiButonu(
                  secili,
                  koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
                );
              }
              return (
                <button
                  key={item.id}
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
                  {secili && (
                    <span className="w-6 h-0.5 rounded-full bg-[var(--ns-accent,#DFB468)] mb-1" />
                  )}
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
      <div className={`max-w-3xl mx-auto grid ${altGrid} gap-1 items-center`}>
        {menuElemanlari.map((item) => {
          const Ikon = item.ikon;
          const secili = aktifSekme === item.id;
          if (item.id === "yeni") {
            return ortaArtiButonu(
              secili,
              koyuTema ? "ring-4 ring-[#141416]" : "ring-4 ring-white"
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => sekmeyeGec(item.id)}
              className={`touch-manipulation flex flex-col items-center justify-center py-1.5 px-1 rounded-xl ${
                secili
                  ? koyuTema
                    ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent,#DFB468)]"
                    : "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#9E7538)]"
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
