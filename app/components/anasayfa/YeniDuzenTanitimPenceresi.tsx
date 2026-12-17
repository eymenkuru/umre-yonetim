"use client";

// =====================================================================
// YeniDuzenTanitimPenceresi
// ---------------------------------------------------------------------
// İlk açılışta bir kez gösterilen 'Yeni Düzen / Klasik Düzen' seçim penceresi.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { PlusCircle } from "lucide-react";

export interface YeniDuzenTanitimPenceresiProps {
  yeniDuzenSecimiTamamla: (yeniKullan: boolean) => void;
}

export default function YeniDuzenTanitimPenceresi({
  yeniDuzenSecimiTamamla,
}: YeniDuzenTanitimPenceresiProps) {
  return (
    <div className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200 shadow-2xl p-6 space-y-4 animate-ns-pop">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#141416] text-[var(--ns-accent,#DFB468)] flex items-center justify-center shrink-0 shadow-xs">
            <PlusCircle className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="inline-block px-2 py-0.5 rounded-md bg-[var(--ns-accent-soft,rgba(223,180,104,0.2))] text-[var(--ns-accent-text,#9E7538)] text-[10px] font-extrabold uppercase tracking-wider mb-1">
              Yeni Özellik
            </span>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
              Ortada &quot;+ Yeni&quot; Merkezi Geldi
            </h3>
          </div>
        </div>

        <div className="text-xs sm:text-sm text-stone-600 space-y-2 leading-relaxed">
          <p>
            <strong>Yeni Tur Oluştur</strong> ve <strong>Yeni Yolcu Ekle</strong>{" "}
            işlemlerini alt menünün tam ortasındaki <strong>+ Yeni</strong>{" "}
            sekmesinde topladık.
          </p>
          <p>
            <strong>Turlar</strong> ve <strong>Umreciler</strong> ekranları
            artık daha sade; mevcut kayıtları toplu tamamlamak için Umreciler
            içinde <strong>Toplu Güncelle</strong> butonu yer alıyor.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => yeniDuzenSecimiTamamla(true)}
            className="touch-manipulation ns-grad-btn py-3 px-4 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            Yeni Düzeni Kullan
          </button>
          <button
            type="button"
            onClick={() => yeniDuzenSecimiTamamla(false)}
            className="touch-manipulation py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            Klasik Düzende Kal
          </button>
        </div>

        <p className="text-[11px] text-stone-400 text-center">
          Tercihinizi dilediğiniz zaman <strong>Ayarlar → Görünüm</strong>{" "}
          bölümünden değiştirebilirsiniz.
        </p>
      </div>
    </div>
  );
}
