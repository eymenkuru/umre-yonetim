"use client";

// Çıktı > PDF > Yaka Kartı
// Seçili turun umrecileri için çift taraflı yaka kartı PDF'i üretir (A4'e 10 kart).
// Kart çizimi ve sayfa yerleşimi app/lib/yakaKarti.ts içinde; bu dosya yalnızca ekran.

import React, { useDeferredValue, useMemo, useState } from "react";
import {
  IdCard,
  Printer,
  Download,
  Crosshair,
  Scissors,
  Minus,
  Plus,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import type { Umreci } from "./TurHesaplayici";
import {
  yakaKartiSayfalari,
  svgDataUrl,
  svgSayfalariniJpegYap,
  SAYFA_BASINA_KART,
  type YakaKarti,
  type YakaKartiAyari,
} from "../lib/yakaKarti";
import { jpegSayfalarindanPdf } from "../lib/pdfOlustur";
import { dosyaIndir } from "../lib/dosyaIndir";
import { depoJsonOku } from "../lib/depo";
import { hataKaydet } from "../lib/hataKaydi";
import { OnizlemeModali } from "./BelgeOnizleme";

const AYAR_ANAHTARI = "nurusiyah_yaka_karti_ayar_v1";
// Ek görevliler (ör. Arabistan'daki görevli) her turda aynı olduğu için bu cihazda hatırlanır
const GOREVLI_ANAHTARI = "nurusiyah_yaka_karti_gorevliler_v1";

const ekGorevlileriOku = (): string[] => {
  const ham = depoJsonOku<unknown>(GOREVLI_ANAHTARI, []);
  return Array.isArray(ham) ? ham.slice(0, 50).map((x) => String(x ?? "")) : [];
};
const OFSET_SINIRI = 10;

interface Props {
  yolcular: Umreci[];
  /** Ana araçtaki tur seçici (aynı bileşen, aynı seçim) */
  turSecici: React.ReactNode;
  turBasligi: string;
  dosyaAdi: string;
  onDosyaAdiDegistir: (ad: string) => void;
  onBildirim: (mesaj: string) => void;
}

const sayiyaCevir = (ham: string): number => {
  const n = Number(String(ham).replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  return Math.max(-OFSET_SINIRI, Math.min(OFSET_SINIRI, Math.round(n * 10) / 10));
};

const ayarOku = (): YakaKartiAyari => {
  const ham = depoJsonOku<Partial<YakaKartiAyari>>(AYAR_ANAHTARI, {});
  return {
    kesimPayi: ham.kesimPayi === true,
    arkaOfsetX: sayiyaCevir(String(ham.arkaOfsetX ?? 0)),
    arkaOfsetY: sayiyaCevir(String(ham.arkaOfsetY ?? 0)),
  };
};

/** Diğer çıktılarla aynı ortam ayrımı (ListeYazdirmaAraci.pdfYazdir) */
const ortamBul = () => {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
  const electron = ua.includes("electron");
  const mobil =
    !electron &&
    (/android|iphone|ipad|ipod|mobile/.test(ua) ||
      Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })?.Capacitor?.isNativePlatform?.()
      ));
  return { electron, mobil };
};

/**
 * Tarayıcıda: diğer çıktılar gibi yazdırma önizlemesini açar.
 * Sayfalar uygulamadan tamamen ayrı, görünmez bir iframe'de yazdırılır; böylece önizlemeye
 * uygulama ekranı karışamaz (o an ekranda ne çizilirse çizilsin).
 * Her sayfa kenar boşluksuz tam A4 (210×297 mm) vektör görüntüdür; @page margin 0 olduğu için
 * kartlar milimetresi milimetresine yerinde kalır.
 */
const tarayicidaYazdir = async (svgler: string[], baslik: string) => {
  document.getElementById("ns-yaka-print-frame")?.remove();

  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(baslik)}</title><style>
    @page { size: A4 portrait; margin: 0; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .sayfa { width: 210mm; height: 297mm; overflow: hidden; break-after: page; page-break-after: always; }
    .sayfa:last-child { break-after: auto; page-break-after: auto; }
    img { display: block; width: 210mm; height: 297mm; }
  </style></head><body>${svgler
    .map((svg) => `<div class="sayfa"><img alt="" src="${svgDataUrl(svg)}"></div>`)
    .join("")}</body></html>`;

  const cerceve = document.createElement("iframe");
  cerceve.id = "ns-yaka-print-frame";
  cerceve.setAttribute("aria-hidden", "true");
  cerceve.tabIndex = -1;
  Object.assign(cerceve.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "0",
    height: "0",
    border: "0",
    opacity: "0",
    pointerEvents: "none",
  });
  const yuklendi = new Promise<void>((resolve) => {
    cerceve.onload = () => resolve();
  });
  cerceve.srcdoc = html;
  document.body.appendChild(cerceve);
  await yuklendi;

  const pencere = cerceve.contentWindow;
  const belge = cerceve.contentDocument;
  if (!pencere || !belge) throw new Error("Yazdırma çerçevesi açılamadı");
  // Önizleme boş açılmasın diye bütün sayfa görüntüleri hazır olana kadar beklenir
  await Promise.all(
    Array.from(belge.images).map((img) => img.decode().catch(() => undefined))
  );

  const oncekiBaslik = document.title;
  document.title = baslik;
  const bitti = () => {
    document.title = oncekiBaslik;
    // Çerçeve bir sonraki yazdırmaya kadar kalabilir; hemen silmek önizlemeyi yarıda kesebilir
    setTimeout(() => cerceve.remove(), 60000);
  };
  pencere.addEventListener("afterprint", bitti, { once: true });
  pencere.focus();
  pencere.print();
};

const buyukHarf = (s?: string) => (s || "").trim().toLocaleUpperCase("tr-TR");

const dosyaAdiTemizle = (ad: string) =>
  ad
    .trim()
    .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s-]/g, "")
    .replace(/\s+/g, " ");

/** Başlık üstte, kontrol altta; tüm kontroller aynı yükseklikte (h-9) */
function Alan({
  etiket,
  className = "",
  children,
}: {
  etiket: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="block text-[11px] font-semibold text-stone-500 mb-1 truncate">{etiket}</span>
      {children}
    </div>
  );
}

const KONTROL = "h-9 w-full rounded-xl border text-xs transition";

function Sayac({
  deger,
  onDegistir,
  enCok,
  etiket,
}: {
  deger: number;
  onDegistir: (n: number) => void;
  enCok: number;
  etiket: string;
}) {
  return (
    <div className={`${KONTROL} flex items-center bg-white border-stone-300 overflow-hidden`}>
      <button
        type="button"
        onClick={() => onDegistir(Math.max(0, deger - 1))}
        className="touch-manipulation h-full w-9 shrink-0 inline-flex items-center justify-center text-stone-600 hover:bg-stone-100 transition"
        aria-label={`${etiket} azalt`}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input
        type="number"
        min={0}
        max={enCok}
        value={deger}
        onChange={(e) =>
          onDegistir(Math.max(0, Math.min(enCok, Math.floor(Number(e.target.value) || 0))))
        }
        aria-label={etiket}
        className="flex-1 min-w-0 w-full h-full bg-transparent border-0 text-center text-xs font-bold text-stone-800 focus:outline-none"
      />
      <button
        type="button"
        onClick={() => onDegistir(Math.min(enCok, deger + 1))}
        className="touch-manipulation h-full w-9 shrink-0 inline-flex items-center justify-center text-stone-600 hover:bg-stone-100 transition"
        aria-label={`${etiket} artır`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function YakaKartiAraci({
  yolcular,
  turSecici,
  turBasligi,
  dosyaAdi,
  onDosyaAdiDegistir,
  onBildirim,
}: Props) {
  const [haricIdler, setHaricIdler] = useState<number[]>([]);
  const [gorevliAdlari, setGorevliAdlariState] = useState<string[]>(ekGorevlileriOku);
  const setGorevliAdlari = (guncelle: (onceki: string[]) => string[]) => {
    setGorevliAdlariState((onceki) => {
      const son = guncelle(onceki);
      try {
        localStorage.setItem(GOREVLI_ANAHTARI, JSON.stringify(son));
      } catch (hata) {
        hataKaydet("Yaka kartı görevli listesi kaydedilemedi", hata);
      }
      return son;
    });
  };
  const [bosSayisi, setBosSayisi] = useState(0);
  const [isimsizGorevliSayisi, setIsimsizGorevliSayisi] = useState(0);
  const [listeAcik, setListeAcik] = useState(false);
  const [detayAcik, setDetayAcik] = useState(false);
  const [calisiyor, setCalisiyor] = useState(false);
  const [buyukSayfa, setBuyukSayfa] = useState<number | null>(null);
  const [yazdirmaOnizlemeAcik, setYazdirmaOnizlemeAcik] = useState(false);
  const [ayar, setAyarState] = useState<YakaKartiAyari>(ayarOku);
  const [ofsetMetni, setOfsetMetni] = useState(() => ({
    x: String(ayar.arkaOfsetX),
    y: String(ayar.arkaOfsetY),
  }));

  const ayarDegistir = (yeni: Partial<YakaKartiAyari>) => {
    setAyarState((onceki) => {
      const son = { ...onceki, ...yeni };
      try {
        localStorage.setItem(AYAR_ANAHTARI, JSON.stringify(son));
      } catch (hata) {
        hataKaydet("Yaka kartı ayarı kaydedilemedi", hata);
      }
      return son;
    });
  };

  const ofsetYaz = (eksen: "x" | "y", ham: string) => {
    setOfsetMetni((o) => ({ ...o, [eksen]: ham }));
    ayarDegistir(eksen === "x" ? { arkaOfsetX: sayiyaCevir(ham) } : { arkaOfsetY: sayiyaCevir(ham) });
  };

  const secilenYolcular = useMemo(
    () => yolcular.filter((u) => !haricIdler.includes(u.id)),
    [yolcular, haricIdler]
  );

  // Hoca olarak işaretli kişiler otomatik olarak görevli kartı alır
  const hocaSayisi = secilenYolcular.filter((u) => u.hocaMi).length;

  // Sıra: görevli kartları (hocalar, ek görevliler, isimsiz) → boş umreci kartları
  // → hocaların kendi umreci kartları → diğer umreciler. Hocalar hem görevli hem umreci kartı alır.
  const kartlar: YakaKarti[] = useMemo(() => {
    const umreciKarti = (u: Umreci): YakaKarti => ({
      tur: "umreci",
      ad: buyukHarf(u.adSoyad),
      pasaport: buyukHarf(u.pasaportNo),
      tc: (u.tcNo || "").trim(),
    });
    const hocalar = secilenYolcular.filter((u) => u.hocaMi);
    return [
      ...hocalar.map((u): YakaKarti => ({ tur: "gorevli", ad: buyukHarf(u.adSoyad) })),
      ...gorevliAdlari.map((ad): YakaKarti => ({ tur: "gorevli", ad: buyukHarf(ad) })),
      ...Array.from({ length: isimsizGorevliSayisi }, (): YakaKarti => ({ tur: "gorevli", isimsiz: true })),
      ...Array.from({ length: bosSayisi }, (): YakaKarti => ({ tur: "bos" })),
      ...hocalar.map(umreciKarti),
      ...secilenYolcular.filter((u) => !u.hocaMi).map(umreciKarti),
    ];
  }, [secilenYolcular, gorevliAdlari, isimsizGorevliSayisi, bosSayisi]);

  // Önizleme ertelenmiş değerlerle çizilir: isim yazarken ya da sayı değiştirirken ekran takılmaz
  const ertelenmisKartlar = useDeferredValue(kartlar);
  const ertelenmisAyar = useDeferredValue(ayar);
  const onizlemeler = useMemo(
    () => yakaKartiSayfalari(ertelenmisKartlar, ertelenmisAyar).map(svgDataUrl),
    [ertelenmisKartlar, ertelenmisAyar]
  );
  const onizlemeGuncelleniyor = ertelenmisKartlar !== kartlar || ertelenmisAyar !== ayar;

  const sayfaSayisi = Math.ceil(kartlar.length / SAYFA_BASINA_KART);
  const onizlemeYaprak = onizlemeler.length / 2;
  const sonSayfadakiBos = sayfaSayisi * SAYFA_BASINA_KART - kartlar.length;

  const gorevliSayisiDegistir = (n: number) => {
    setGorevliAdlari((onceki) =>
      n <= onceki.length ? onceki.slice(0, n) : [...onceki, ...Array(n - onceki.length).fill("")]
    );
  };

  const pdfUret = async (test: boolean, yontem?: "kaydet" | "yazdir") => {
    if (calisiyor) return;
    const liste: YakaKarti[] = test
      ? Array.from({ length: SAYFA_BASINA_KART }, () => ({ tur: "test" as const }))
      : kartlar;
    if (liste.length === 0) {
      onBildirim("Basılacak kart yok.");
      return;
    }
    setCalisiyor(true);
    try {
      const svgler = yakaKartiSayfalari(liste, ayar);
      const adGovde = dosyaAdiTemizle(test ? "YAKA KARTI HIZALAMA TESTİ" : dosyaAdi) || "YAKA KARTLARI";
      const { electron, mobil } = ortamBul();
      const capacitorNative = Boolean(
        (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })?.Capacitor?.isNativePlatform?.()
      );
      const yazdirilsinMi =
        yontem === "yazdir" ? !capacitorNative : yontem === "kaydet" ? false : !electron && !mobil;
      if (yazdirilsinMi) {
        await tarayicidaYazdir(svgler, adGovde);
        return;
      }
      // Kenar boşluksuz PDF dosyası üretilir
      // (masaüstü uygulamasının kendi PDF yazıcısı 11 mm kenar boşluğu eklediği için hizayı bozardı)
      const jpegler = await svgSayfalariniJpegYap(svgler);
      const blob = jpegSayfalarindanPdf(jpegler);
      const ad = `${adGovde}.pdf`;
      await dosyaIndir(blob, ad);
      onBildirim(`"${ad}" PDF dosyası olarak kaydedildi.`);
    } catch (hata) {
      hataKaydet("Yaka kartı PDF'i oluşturulamadı", hata);
      onBildirim("PDF oluşturulamadı.");
    } finally {
      setCalisiyor(false);
    }
  };

  const tumuSecili = haricIdler.length === 0;

  return (
    <>
      {/* KONTROL KUTUSU — Yolcu Listesi / Oda Dağılımı ile aynı düzen */}
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="w-full sm:w-80 min-w-0">{turSecici}</div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="col-span-2 sm:order-2 flex items-center bg-stone-50 border border-stone-300 focus-within:border-[var(--ns-accent,#DFB468)] rounded-xl px-2.5 h-9 min-w-0 sm:w-56 transition">
              <input
                type="text"
                value={dosyaAdi}
                onChange={(e) => onDosyaAdiDegistir(e.target.value)}
                title="Çıktı dosya adını düzenleyin"
                placeholder="Dosya adı..."
                className="w-full min-w-0 bg-transparent text-xs font-semibold text-stone-800 focus:outline-none"
              />
              <span className="text-[11px] font-mono text-stone-400 shrink-0 ml-1">.pdf</span>
            </div>

            <button
              type="button"
              onClick={() => setDetayAcik((a) => !a)}
              className="sm:order-1 h-9 w-full sm:w-28 touch-manipulation inline-flex items-center justify-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 rounded-xl text-xs font-semibold transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              <span className="truncate">Detaylar</span>
              {detayAcik ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => setYazdirmaOnizlemeAcik(true)}
              disabled={calisiyor || kartlar.length === 0}
              className="sm:order-3 h-9 w-full sm:w-36 ns-grad-btn touch-manipulation inline-flex items-center justify-center gap-1.5 font-bold px-3.5 rounded-xl text-xs shadow-xs transition hover:opacity-90 disabled:opacity-60"
            >
              {calisiyor ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              ) : (
                <Printer className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{calisiyor ? "Hazırlanıyor..." : `Kart PDF (${kartlar.length})`}</span>
            </button>
          </div>
        </div>

        {detayAcik && (
          <div className="pt-3.5 border-t border-stone-100 space-y-3.5">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              <Alan etiket={hocaSayisi > 0 ? `Kişiler (${hocaSayisi} hoca: +görevli)` : "Kişiler"}>
                <button
                  type="button"
                  onClick={() => setListeAcik((a) => !a)}
                  className={`${KONTROL} touch-manipulation flex items-center justify-between gap-1.5 bg-white hover:bg-stone-50 border-stone-300 px-2.5 font-semibold text-stone-700`}
                >
                  <span className="truncate">
                    {secilenYolcular.length} / {yolcular.length} seçili
                  </span>
                  {listeAcik ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
                </button>
              </Alan>
              <Alan etiket="Ek görevli kartı">
                <Sayac etiket="Ek görevli kartı" deger={gorevliAdlari.length} onDegistir={gorevliSayisiDegistir} enCok={50} />
              </Alan>
              <Alan etiket="Sadece Görevli yazan kart">
                <Sayac etiket="Sadece Görevli yazan kart" deger={isimsizGorevliSayisi} onDegistir={setIsimsizGorevliSayisi} enCok={50} />
              </Alan>
              <Alan etiket="Boş umreci kartı">
                <Sayac etiket="Boş umreci kartı" deger={bosSayisi} onDegistir={setBosSayisi} enCok={100} />
              </Alan>
              <Alan etiket="Kesim payı">
                <button
                  type="button"
                  onClick={() => ayarDegistir({ kesimPayi: !ayar.kesimPayi })}
                  title="Açık: kartlar bitişik, kesim işaretli. Kapalı: kartlar aralıklı, çerçeveli."
                  className={`${KONTROL} touch-manipulation flex items-center justify-center gap-1.5 px-2.5 font-bold ${
                    ayar.kesimPayi
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                      : "bg-white text-stone-600 border-stone-300 hover:bg-stone-50"
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{ayar.kesimPayi ? "Açık (bitişik)" : "Kapalı (aralıklı)"}</span>
                </button>
              </Alan>
              <Alan etiket="Arka yüzü kaydır (mm)">
                <div className="flex gap-1.5">
                  {(["x", "y"] as const).map((eksen) => (
                    <label
                      key={eksen}
                      className={`${KONTROL} flex-1 min-w-0 flex items-center bg-white border-stone-300 overflow-hidden pl-2.5 focus-within:border-[var(--ns-accent,#DFB468)]`}
                    >
                      <span className="text-[11px] font-bold text-stone-400 shrink-0">{eksen === "x" ? "→" : "↓"}</span>
                      <input
                        type="number"
                        step={0.5}
                        min={-OFSET_SINIRI}
                        max={OFSET_SINIRI}
                        value={ofsetMetni[eksen]}
                        onChange={(e) => ofsetYaz(eksen, e.target.value)}
                        title={eksen === "x" ? "Sağa (+) / sola (−)" : "Aşağı (+) / yukarı (−)"}
                        aria-label={eksen === "x" ? "Arka yüzü sağa kaydır (mm)" : "Arka yüzü aşağı kaydır (mm)"}
                        className="flex-1 min-w-0 w-full h-full bg-transparent border-0 px-1.5 text-xs font-semibold text-stone-800 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </Alan>
            </div>


            {listeAcik && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setHaricIdler(tumuSecili ? yolcular.map((u) => u.id) : [])}
                  className="touch-manipulation inline-flex items-center gap-1.5 text-[11px] bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 hover:border-[#141416] px-3 py-1.5 rounded-xl font-bold shadow-2xs transition"
                >
                  {tumuSecili ? "Tümünü Kaldır" : "Tümünü Seç"}
                </button>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
                  {yolcular.map((u) => {
                    const secili = !haricIdler.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() =>
                          setHaricIdler((h) => (secili ? [...h, u.id] : h.filter((id) => id !== u.id)))
                        }
                        className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold text-left transition ${
                          secili
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                            : "bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        {secili ? (
                          <CheckSquare className="w-3.5 h-3.5 shrink-0 text-[var(--ns-accent,#DFB468)]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                        )}
                        <span className="truncate">{u.adSoyad}</span>
                        {u.hocaMi && (
                          <span className="ml-auto shrink-0 px-1.5 py-0.5 rounded-md bg-[var(--ns-accent,#DFB468)] text-[#141416] text-[9px] font-bold">
                            GÖREVLİ
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {gorevliAdlari.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {gorevliAdlari.map((ad, i) => (
                  <input
                    key={i}
                    type="text"
                    value={ad}
                    placeholder={`${i + 1}. ek görevli adı (boş olabilir)`}
                    onChange={(e) =>
                      setGorevliAdlari((l) => l.map((x, j) => (j === i ? e.target.value : x)))
                    }
                    className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] transition"
                  />
                ))}
              </div>
            )}


            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="flex items-start gap-1.5 text-[11px] leading-snug text-stone-500">
                <Info className="w-3.5 h-3.5 shrink-0 text-[var(--ns-accent-text,#9E7538)] mt-px" />
                <span>
                  <strong>Çift taraflı – uzun kenardan çevir</strong>, ölçek <strong>%100</strong> (sayfaya sığdır kapalı).
                  Testte kırmızı ve mavi artılar denk gelmezse farkı &quot;Arka yüzü kaydır&quot;a yazın.
                </span>
              </p>
              <button
                type="button"
                onClick={() => pdfUret(true)}
                disabled={calisiyor}
                title="Ön ve arka yüzün denk gelip gelmediğini denemek için 1 yapraklık test"
                className="touch-manipulation shrink-0 self-start sm:self-auto inline-flex items-center gap-1.5 text-[11px] bg-white hover:bg-[#141416] text-stone-700 hover:text-[var(--ns-accent,#DFB468)] border border-stone-200 hover:border-[#141416] px-3 py-1.5 rounded-xl font-bold shadow-2xs transition disabled:opacity-60"
              >
                <Crosshair className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                <span>Hizalama Testi</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ÖNİZLEME */}
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <IdCard className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
            <span className="truncate">Yaka Kartı Önizlemesi ({turBasligi})</span>
            {onizlemeGuncelleniyor && <Loader2 className="w-3.5 h-3.5 animate-spin text-stone-400" />}
          </span>
          <span className="text-xs text-stone-400">
            {kartlar.length} kart • {sayfaSayisi} yaprak
            {sonSayfadakiBos > 0 && ` • son yaprakta ${sonSayfadakiBos} yer boş`} • büyütmek için tıklayın
          </span>
        </div>

        {kartlar.length === 0 ? (
          <div className="text-center py-8 text-xs text-stone-400 border border-dashed border-stone-300 rounded-xl">
            Basılacak kart yok. Tur seçin ya da görevli / boş kart ekleyin.
          </div>
        ) : (
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-3 transition-opacity ${onizlemeGuncelleniyor ? "opacity-70" : ""}`}>
            {Array.from({ length: onizlemeYaprak * 2 }, (_, i) => {
              const etiket = `${Math.floor(i / 2) + 1}. yaprak · ${i % 2 ? "Arka" : "Ön"}`;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setBuyukSayfa(i)}
                  className="relative block text-left cursor-zoom-in"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Önizleme, PDF'e basılan SVG sayfanın kendisi (data URL); next/image burada gereksiz. */}
                  <img
                    src={onizlemeler[i]}
                    alt={etiket}
                    decoding="async"
                    className="block w-full h-auto border border-stone-200 rounded-md bg-white"
                  />
                  {/* Sayfa adı: önizlemeyi aşağı itmesin diye sayfanın üst boşluğunda, arka plansız (kartları kapatmaz) */}
                  <span className="pointer-events-none absolute top-1 right-2 text-[10px] leading-none font-bold text-stone-400">
                    {etiket}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <OnizlemeModali acik={buyukSayfa !== null} onKapat={() => setBuyukSayfa(null)}>
        {buyukSayfa !== null && onizlemeler[buyukSayfa] && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- Büyütülmüş önizleme (data URL SVG). */}
            <img
              src={onizlemeler[buyukSayfa]}
              alt="Büyük önizleme"
              className="w-full h-auto bg-white rounded-md shadow-xl"
            />
          </>
        )}
      </OnizlemeModali>

      {/* Kart PDF düğmesine basınca açılan yazdırma önizlemesi (Yolcu Listesi / Oda Dağılımı ile aynı) */}
      <OnizlemeModali
        acik={yazdirmaOnizlemeAcik}
        onKapat={() => setYazdirmaOnizlemeAcik(false)}
        eylemler={
          <>
            <button
              type="button"
              disabled={calisiyor}
              onClick={() => {
                setYazdirmaOnizlemeAcik(false);
                pdfUret(false, "yazdir");
              }}
              className="touch-manipulation h-9 sm:h-10 px-2.5 sm:px-4 shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-white text-stone-800 text-[11px] sm:text-xs font-bold shadow-lg hover:bg-stone-100 disabled:opacity-60"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" /> Yazdır
            </button>
            <button
              type="button"
              disabled={calisiyor}
              onClick={() => {
                setYazdirmaOnizlemeAcik(false);
                pdfUret(false, "kaydet");
              }}
              title={`${dosyaAdi || "YAKA KARTLARI"}.pdf`}
              className="touch-manipulation h-9 sm:h-10 px-3 sm:px-4 shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 rounded-full ns-grad-btn text-[11px] sm:text-xs font-bold shadow-lg disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">PDF Kaydet</span>
              <span className="hidden sm:inline">PDF Olarak Kaydet</span>
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: onizlemeYaprak * 2 }, (_, i) => {
            const etiket = `${Math.floor(i / 2) + 1}. yaprak · ${i % 2 ? "Arka" : "Ön"}`;
            return (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- Yazdırma önizlemesi (data URL SVG). */}
                <img
                  src={onizlemeler[i]}
                  alt={etiket}
                  className="block w-full h-auto border border-stone-200 rounded-md bg-white shadow-xs"
                />
                <span className="pointer-events-none absolute bottom-1.5 right-2 rounded-md bg-stone-900/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {etiket}
                </span>
              </div>
            );
          })}
        </div>
      </OnizlemeModali>
    </>
  );
}
