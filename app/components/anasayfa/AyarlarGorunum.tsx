"use client";

// =====================================================================
// AyarlarGorunum
// ---------------------------------------------------------------------
// Ayarlar > Görünüm, Tema & Yazı Ölçeği sayfası.
// Koyu tema, vurgu rengi, genel bakış düzeni, yan panel, alt menü stili,
// Klasik/Yeni düzen, yazı boyutu, animasyon, tam ekran, varsayılana dön.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";
import { Bell, Moon, Sun, Palette, PanelLeft, Navigation, PlusCircle, Type, Maximize2 } from "lucide-react";
import { bildir } from "../BildirimKutusu";
import { bildirimStiliYaz, useBildirimStili } from "../../lib/bildirimStili";
import type { AyarBolumu, VurguRengi, GenelBakisStili, YanPanelModu, AltBarStili, YaziBoyutuSecenegi } from "../../lib/anasayfaTipleri";

export interface AyarlarGorunumProps {
  /** Sadece bu bölüm gösterilir (boşsa hepsi) */
  bolum?: AyarBolumu;
  koyuTema: boolean;
  temaDegistir: () => void;
  vurguRengiDegistir: (renk: VurguRengi) => void;
  vurguRengi: VurguRengi;
  genelBakisStiliDegistir: (stil: GenelBakisStili) => void;
  genelBakisStili: GenelBakisStili;
  yanPanelModuDegistir: (yeniMod: YanPanelModu) => void;
  yanPanelModu: YanPanelModu;
  altBarStiliDegistir: (yeniStil: AltBarStili) => void;
  altBarStili: AltBarStili;
  merkezEkleModu: boolean;
  merkezEkleModuDegistir: (yeniMod: boolean) => void;
  yaziBoyutuDegistir: (boyut: YaziBoyutuSecenegi) => void;
  yaziBoyutu: YaziBoyutuSecenegi;
  animasyonAktif: boolean;
  setAnimasyonAktif: React.Dispatch<React.SetStateAction<boolean>>;
  tamEkranDegistir: () => void;
  titresimVer: (kalip?: number | number[]) => void;
  setKoyuTema: React.Dispatch<React.SetStateAction<boolean>>;
  setVurguRengi: React.Dispatch<React.SetStateAction<VurguRengi>>;
  setYaziBoyutu: React.Dispatch<React.SetStateAction<YaziBoyutuSecenegi>>;
  setGenelBakisStili: React.Dispatch<React.SetStateAction<GenelBakisStili>>;
  setYanPanelModu: React.Dispatch<React.SetStateAction<YanPanelModu>>;
  setAltBarStili: React.Dispatch<React.SetStateAction<AltBarStili>>;
  setYedekMesaji: React.Dispatch<React.SetStateAction<string>>;
}

export default function AyarlarGorunum({
  koyuTema,
  temaDegistir,
  vurguRengiDegistir,
  vurguRengi,
  genelBakisStiliDegistir,
  genelBakisStili,
  yanPanelModuDegistir,
  yanPanelModu,
  altBarStiliDegistir,
  altBarStili,
  merkezEkleModu,
  merkezEkleModuDegistir,
  yaziBoyutuDegistir,
  yaziBoyutu,
  animasyonAktif,
  setAnimasyonAktif,
  tamEkranDegistir,
  titresimVer,
  setKoyuTema,
  setVurguRengi,
  setYaziBoyutu,
  setGenelBakisStili,
  setYanPanelModu,
  setAltBarStili,
  setYedekMesaji,
  bolum,
}: AyarlarGorunumProps) {
  const bildirimStili = useBildirimStili();
  const goster = (b: AyarBolumu) => !bolum || bolum === b;
  return (
    <div className="bg-white p-4 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4 animate-ns-enter">
      {goster("tema") && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {koyuTema ? (
              <Moon className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-bold text-stone-800 text-xs md:text-sm truncate">
                Koyu Tema (Obsidyen)
              </p>
              <p className="text-[11px] text-stone-500 truncate">
                Karanlık arayüz modu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={temaDegistir}
            className={`touch-manipulation px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
              koyuTema
                ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]"
                : "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
            }`}
          >
            {koyuTema ? "Aktif" : "Aç"}
          </button>
        </div>

        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2.5">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" />
            <span className="font-bold text-stone-800 text-xs md:text-sm">
              Kurumsal Vurgu Rengi
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {(
              [
                { id: "gold", ad: "Klasik Altın", hex: "#DFB468" },
                { id: "emerald", ad: "Zümrüt Vaha", hex: "#2A9D7C" },
                { id: "sapphire", ad: "Gece Mavisi", hex: "#4B7EA8" },
                { id: "crimson", ad: "Kızıl Vaha", hex: "#B85C5C" },
                { id: "monochrome", ad: "Siyah Beyaz", hex: "#71717A" },
                { id: "amethyst", ad: "Mor Kehribar", hex: "#8B5CF6" },
                { id: "turquoise", ad: "Safir Kubbe", hex: "#2E9AA6" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => vurguRengiDegistir(p.id)}
                className={`touch-manipulation flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition ${
                  vurguRengi === p.id
                    ? "bg-[#141416] text-[var(--ns-accent,#FFFFFF)] border-[#141416] shadow-xs"
                    : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                <span
                  style={{ backgroundColor: p.hex }}
                  className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                />
                <span className="truncate">{p.ad}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {goster("duzen") && (
      <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2.5">
        <p className="font-bold text-stone-800 text-xs md:text-sm">
          Genel Bakış Sayfa Düzeni
        </p>
        <p className="text-[11px] text-stone-500 -mt-1.5">Özet (ana sayfa) ekranındaki kartların nasıl dizileceği</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(
            [
              { id: "kompakt-kart", ad: "Büyük Kartlar" },
              { id: "vitrin", ad: "Hızlı Başlangıç" },
              { id: "minimal", ad: "Yönetici Özeti" },
              { id: "aksiyon", ad: "Görev Odaklı" },
              { id: "finans", ad: "Finans Kokpiti" },
              { id: "takvim-odakli", ad: "Uçuş Takvimi" },
            ] as const
          ).map((konsept) => (
            <button
              key={konsept.id}
              type="button"
              onClick={() => genelBakisStiliDegistir(konsept.id)}
              className={`touch-manipulation py-2 px-3 rounded-xl border text-left text-xs font-bold truncate transition ${
                genelBakisStili === konsept.id
                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                  : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
              }`}
            >
              {konsept.ad}
            </button>
          ))}
        </div>
      </div>
      )}

      {goster("duzen") && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
            <PanelLeft className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" /> Sol Yan Panel
          </div>
          <p className="text-[11px] text-stone-500 -mt-1">Geniş ekranda solda duran araç: döviz çevirici, hesap makinesi, notlar…</p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "doviz", ad: "Döviz" },
                { id: "hesap", ad: "Hesap Mak." },
                { id: "menu", ad: "Menü" },
                { id: "notlar", ad: "Notlar" },
                { id: "rehber", ad: "Rehber" },
                { id: "kapali", ad: "Gizle" },
              ] as const
            ).map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => yanPanelModuDegistir(mod.id)}
                className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                  yanPanelModu === mod.id
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                    : "bg-white text-stone-600 border-stone-200"
                }`}
              >
                {mod.ad}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
            <Navigation className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)]" /> Alt Menü Stili
          </div>
          <p className="text-[11px] text-stone-500 -mt-1">Alttaki sekme çubuğunun (Özet, Turlar…) görünüşü</p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "cam-kapsul", ad: "Cam" },
                { id: "yuzen-kapsul", ad: "Kapsül" },
                { id: "minimal-ada", ad: "Ada" },
                { id: "altin-serit", ad: "Çizgili" },
                { id: "klasik-serit", ad: "Tam Bar" },
              ] as const
            ).map((stil) => (
              <button
                key={stil.id}
                type="button"
                onClick={() => altBarStiliDegistir(stil.id)}
                className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                  altBarStili === stil.id
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                    : "bg-white text-stone-600 border-stone-200"
                }`}
              >
                {stil.ad}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {goster("duzen") && (
      <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-stone-800 text-xs md:text-sm flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
            Ekleme &amp; Menü Düzeni
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {merkezEkleModu
              ? 'Yeni Düzen: Ortada "+ Yeni" merkezi (Turlar ve Umreciler sadeleştirilmiş)'
              : "Klasik Düzen: 6 sekme (Eski görünüm)"}
          </p>
        </div>
        <div className="inline-flex bg-white p-1 rounded-xl border border-stone-200 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => merkezEkleModuDegistir(true)}
            className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              merkezEkleModu
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            Yeni (+ Orta)
          </button>
          <button
            type="button"
            onClick={() => merkezEkleModuDegistir(false)}
            className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              !merkezEkleModu
                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            Klasik (6&apos;lı)
          </button>
        </div>
      </div>
      )}

      {goster("tema") && (
        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-stone-800 text-xs md:text-sm flex items-center gap-1.5">
              <Type className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              Yazı Boyutu &amp; Geçiş Efektleri
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Tüm uygulamadaki yazıların büyüklüğü ve sayfa geçişlerindeki animasyonlar
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 bg-stone-200/70 p-0.5 rounded-lg">
              {(
                [
                  { id: "kucuk", ad: "Küçük" },
                  { id: "orta", ad: "Orta" },
                  { id: "buyuk", ad: "Büyük" },
                  { id: "rahat", ad: "Rahat" },
                ] as const
              ).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => yaziBoyutuDegistir(sec.id)}
                  className={`touch-manipulation px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    yaziBoyutu === sec.id
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                      : "text-stone-600"
                  }`}
                >
                  {sec.ad}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const yeni = !animasyonAktif;
                setAnimasyonAktif(yeni);
                localStorage.setItem("nurusiyah_animasyon", String(yeni));
              }}
              className={`touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                animasyonAktif
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-white text-stone-500 border-stone-200"
              }`}
            >
              Efekt: {animasyonAktif ? "Açık" : "Kapalı"}
            </button>
          </div>
        </div>
      )}

      {goster("tema") && (
        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-stone-800 text-xs md:text-sm flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              Bildirim Görünümü
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Altta çıkan yeşil ve kırmızı onay kutuları. Cam, eski saydam görünümdür.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-stone-200/70 p-0.5 rounded-lg">
            {(
              [
                { id: "sade", ad: "Sade" },
                { id: "cam", ad: "Cam" },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                aria-pressed={bildirimStili === sec.id}
                onClick={() => {
                  titresimVer(12);
                  bildirimStiliYaz(sec.id);
                  bildir(`${sec.ad} görünüm seçildi. Bildirimler böyle çıkacak.`);
                }}
                className={`touch-manipulation px-3 py-1 rounded-md text-[11px] font-bold transition ${
                  bildirimStili === sec.id
                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                    : "text-stone-600"
                }`}
              >
                {sec.ad}
              </button>
            ))}
          </div>
        </div>
      )}

      {goster("duzen") && (
        <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-bold text-stone-800 text-xs md:text-sm flex items-center gap-1.5">
              <Maximize2 className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              Tam Ekran
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Pencere çubuklarını gizleyip uygulamayı tüm ekrana yayar (tekrar basınca çıkar)
            </p>
          </div>
          <button
            type="button"
            onClick={tamEkranDegistir}
            className="touch-manipulation inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#141416] text-[var(--ns-accent,#DFB468)] shrink-0"
          >
            <Maximize2 className="w-3 h-3" /> Tam Ekran
          </button>
        </div>
      )}

      {goster("tema") && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-stone-400">
            Tema, renk, yazı boyutu, ana sayfa düzeni ve menü stilini ilk hâline getirir
          </p>
          <button
            type="button"
            onClick={() => {
              titresimVer(12);
              setKoyuTema(false);
              setVurguRengi("gold");
              setYaziBoyutu("orta");
              setGenelBakisStili("kompakt-kart");
              setYanPanelModu("doviz");
              setAltBarStili("cam-kapsul");
              setAnimasyonAktif(true);
              bildirimStiliYaz("sade");
              localStorage.setItem("nurusiyah_koyu_tema", "false");
              localStorage.setItem("nurusiyah_vurgu_rengi", "gold");
              localStorage.setItem("nurusiyah_yazi_boyutu", "orta");
              localStorage.setItem("nurusiyah_gb_stili", "kompakt-kart");
              localStorage.setItem("nurusiyah_yan_panel", "doviz");
              localStorage.setItem("nurusiyah_alt_bar_stili", "cam-kapsul");
              localStorage.setItem("nurusiyah_animasyon", "true");
              setYedekMesaji("Görünüm ayarları varsayılana döndürüldü.");
              setTimeout(() => setYedekMesaji(""), 3000);
            }}
            className="touch-manipulation px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition"
          >
            Görünümü Varsayılana Döndür
          </button>
        </div>
      )}
    </div>
  );
}
