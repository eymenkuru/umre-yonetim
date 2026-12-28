"use client";

// Üst çubuktaki aramanın sonuç listesi. Telefon ve bilgisayar aynı listeyi kullanır.
// Aranan şey adda değil başka bir bilgide bulunduysa altta o bilgi yazar (telefon, pasaport no…).

import React from "react";
import { X } from "lucide-react";
import type { EvrenselAramaOgesi } from "../../lib/anasayfaTipleri";
import { cevresiniKes, sadelestir } from "../../lib/aramaEslesme";

const vurgula = (metin: string, vurgu?: string[]): React.ReactNode => {
  if (!vurgu || vurgu.length === 0) return metin;
  const sade = sadelestir(metin);
  const isaretli = new Array<boolean>(metin.length).fill(false);
  for (const v of vurgu) {
    const yerler: number[] = [];
    for (let i = sade.indexOf(v); v && i !== -1; i = sade.indexOf(v, i + 1)) yerler.push(i);
    // Kelime başındaki eşleşme varsa kelime ortasındakiler boyanmaz
    const baslar = yerler.filter((i) => i === 0 || !/[a-z0-9]/.test(sade[i - 1]));
    for (const i of baslar.length > 0 ? baslar : v.length >= 3 ? yerler : []) {
      isaretli.fill(true, i, i + v.length);
    }
  }
  const parcalar: React.ReactNode[] = [];
  for (let i = 0; i < metin.length; ) {
    let j = i;
    while (j < metin.length && isaretli[j] === isaretli[i]) j++;
    const yazi = metin.slice(i, j);
    parcalar.push(
      isaretli[i] ? (
        <mark key={i} className="ns-ara-harf">
          {yazi}
        </mark>
      ) : (
        yazi
      )
    );
    i = j;
  }
  return parcalar;
};

interface Props {
  sonuclar: EvrenselAramaOgesi[];
  sorgu: string;
  secili?: number;
  onSec: (oge: EvrenselAramaOgesi) => void;
  /** Son arananlardan birini listeden çıkarır */
  onSonAramaSil: (id: string) => void;
}

export default function AramaSonuclari({ sonuclar, sorgu, secili = -1, onSec, onSonAramaSil }: Props) {
  if (sonuclar.length === 0) {
    return (
      <p className="text-center text-stone-400 py-8">
        &quot;{sorgu}&quot; ile eşleşen bir sonuç bulunamadı.
      </p>
    );
  }
  // Sonuçlar gruplar hâlinde, en uygun grup üstte gelir
  const gruplar = [...new Set(sonuclar.map((o) => o.grup))];

  return gruplar.map((grup) => {
    const ogeler = sonuclar.filter((o) => o.grup === grup);
    return (
      <div key={grup}>
        <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2 pb-0.5">
          {grup === "Son Arananlar" || grup === "Öneriler" ? grup : `${grup} (${ogeler.length})`}
        </p>
        {ogeler.map((oge) => {
          const bulunan = (oge.nedenler ?? []).filter((n) => n.deger);
          const seciliMi = secili >= 0 && sonuclar[secili]?.id === oge.id ? "is-active" : "";
          const icerik = (
            <>
              <div className="min-w-0 flex-1">
                <p className="ns-search-title font-bold truncate text-xs text-stone-800">
                  {oge.baslik}
                </p>
                <p className="ns-search-sub text-[10px] truncate mt-0.5 text-stone-500">
                  {bulunan.length > 0
                    ? bulunan.map((n, i) => (
                        <React.Fragment key={n.deger}>
                          {i > 0 && " • "}
                          {vurgula(cevresiniKes(n.deger, oge.vurgu ?? []), oge.vurgu)}
                        </React.Fragment>
                      ))
                    : oge.altBilgi}
                </p>
              </div>
              {oge.etiket && (
                <span className="ns-search-badge shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 text-stone-600">
                  {oge.etiket} →
                </span>
              )}
            </>
          );
          if (grup === "Son Arananlar") {
            return (
              <div key={oge.id} className={`ns-search-item flex items-center rounded-xl ${seciliMi}`}>
                <button
                  type="button"
                  onClick={() => onSec(oge)}
                  className="flex-1 min-w-0 flex items-center justify-between gap-2 p-2 pr-1 text-left text-stone-800"
                >
                  {icerik}
                </button>
                <button
                  type="button"
                  title="Son arananlardan sil"
                  aria-label={`${oge.baslik}: son arananlardan sil`}
                  // Yazı kutusu odağını kaybetmesin, telefonda klavye kapanmasın
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSonAramaSil(oge.id)}
                  className="touch-manipulation shrink-0 w-9 h-9 flex items-center justify-center text-stone-400 hover:text-stone-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }
          return (
            <button
              key={oge.id}
              type="button"
              onClick={() => onSec(oge)}
              className={`ns-search-item w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left text-stone-800 ${seciliMi}`}
            >
              {icerik}
            </button>
          );
        })}
      </div>
    );
  });
}
