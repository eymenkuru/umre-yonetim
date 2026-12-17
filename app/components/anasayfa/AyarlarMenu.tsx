"use client";

// =====================================================================
// AyarlarMenu
// ---------------------------------------------------------------------
// Ayarlar ana menüsü. Ayarlar konularına göre küçük sayfalara bölünmüştür
// ve 4 başlık altında toplanır (Görünüm, Kullanım, Veri, Yardım).
// Her satırın altında o sayfada TAM OLARAK hangi ayarların durduğu yazar.
//
// AYAR_SAYFALARI listesi hem bu menüde hem de alt sayfaların üstündeki
// başlıkta (AyarSayfaBasligi) kullanılır; ad / açıklama tek yerden gelir.
// =====================================================================

import React from "react";
import {
  Palette,
  LayoutGrid,
  Home,
  Coins,
  Lock,
  CloudUpload,
  Wrench,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import type { AyarlarAltSekme, NavigasyonDurumu } from "../../lib/anasayfaTipleri";

type AyarSayfaId = Exclude<AyarlarAltSekme, "menu" | "gorunum" | "operasyon" | "veri-bulut">;

interface AyarSayfasi {
  id: AyarSayfaId;
  grup: "Görünüm" | "Kullanım" | "Veri" | "Yardım";
  baslik: string;
  aciklama: string;
  Ikon: React.ComponentType<{ className?: string }>;
}

export const AYAR_SAYFALARI: AyarSayfasi[] = [
  {
    id: "tema",
    grup: "Görünüm",
    baslik: "Tema, Renk & Yazı Boyutu",
    aciklama: "Koyu tema, kurumsal vurgu rengi, yazı büyüklüğü ve geçiş efektleri",
    Ikon: Palette,
  },
  {
    id: "duzen",
    grup: "Görünüm",
    baslik: "Ekran Düzeni & Menüler",
    aciklama: "Ana sayfa (Özet) düzeni, sol yan panel, alt menü stili, + Yeni düğmesi ve tam ekran",
    Ikon: LayoutGrid,
  },
  {
    id: "acilis",
    grup: "Kullanım",
    baslik: "Açılış & Sekme Hafızası",
    aciklama: "Uygulama hangi sayfayla açılsın, sekmeler kaldığı yerden devam etsin mi",
    Ikon: Home,
  },
  {
    id: "doviz",
    grup: "Kullanım",
    baslik: "Döviz & Kurlar",
    aciklama: "Varsayılan para birimi, TL karşılığı ve canlı / sabit USD, SAR kurları",
    Ikon: Coins,
  },
  {
    id: "guvenlik",
    grup: "Kullanım",
    baslik: "Güvenlik Kilidi (PIN)",
    aciklama: "Açılışta 4 haneli şifre sorulsun; şifre koy, değiştir veya kaldır",
    Ikon: Lock,
  },
  {
    id: "yedek",
    grup: "Veri",
    baslik: "Yedekleme, Bulut & Güncelleme",
    aciklama: "Bulut eşitleme, sürüm kontrolü, yedek dosyası indir / yükle ve günlük otomatik yedekler",
    Ikon: CloudUpload,
  },
  {
    id: "gelismis",
    grup: "Veri",
    baslik: "Gelişmiş & Kurulum",
    aciklama: "İlk kurulum / devir sihirbazı ve test (geliştirici) özellikleri",
    Ikon: Wrench,
  },
  {
    id: "kilavuz",
    grup: "Yardım",
    baslik: "Kullanım Kılavuzu & İpuçları",
    aciklama: "Sekme sekme kullanım rehberi ve sıkça sorulan sorular",
    Ikon: BookOpen,
  },
];

const GRUPLAR = ["Görünüm", "Kullanım", "Veri", "Yardım"] as const;

/** Alt ayar sayfalarının üstünde duran kısa başlık: ne olduğunu hatırlatır */
export function AyarSayfaBasligi({ id }: { id: string }) {
  const sayfa = AYAR_SAYFALARI.find((s) => s.id === id);
  if (!sayfa) return null;
  const { Ikon } = sayfa;
  return (
    <div className="flex items-center gap-3 px-1 animate-ns-enter">
      <span className="w-9 h-9 rounded-xl bg-[var(--ns-accent-soft,rgba(223,180,104,0.18))] flex items-center justify-center shrink-0">
        <Ikon className="w-[18px] h-[18px] text-[var(--ns-accent-text,#9E7538)]" />
      </span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400 leading-none">
          Ayarlar · {sayfa.grup}
        </p>
        <h2 className="font-bold text-stone-900 text-sm md:text-base leading-tight mt-1">
          {sayfa.baslik}
        </h2>
      </div>
    </div>
  );
}

export interface AyarlarMenuProps {
  navigasyonKaydet: (kismi: Partial<NavigasyonDurumu>) => void;
  MEVCUT_SURUM: string;
}

export default function AyarlarMenu({
  navigasyonKaydet,
  MEVCUT_SURUM,
}: AyarlarMenuProps) {
  return (
    <div className="space-y-4 animate-ns-enter">
      {GRUPLAR.map((grup) => (
        <section key={grup} className="space-y-1.5">
          <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            {grup}
          </h3>
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs divide-y divide-stone-100 overflow-hidden">
            {AYAR_SAYFALARI.filter((s) => s.grup === grup).map(({ id, baslik, aciklama, Ikon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigasyonKaydet({ ayarlarAlt: id })}
                className="group touch-manipulation w-full py-3.5 px-4 md:py-4 md:px-5 flex items-center justify-between gap-4 hover:bg-stone-50 text-left transition"
              >
                <div className="flex items-center gap-3.5 md:gap-4 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[var(--ns-accent-soft,rgba(223,180,104,0.18))] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <Ikon className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)]" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-stone-800 text-sm md:text-[15px]">{baslik}</p>
                    <p className="text-xs text-stone-500 mt-0.5 leading-snug">{aciklama}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[var(--ns-accent-text,#9E7538)] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </section>
      ))}

      <div className="text-center text-[11px] text-stone-400 pt-1">
        Nurusiyah Panel v{MEVCUT_SURUM} • Nurusiyah Turizm Yönetim Sistemi
      </div>
    </div>
  );
}
