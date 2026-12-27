"use client";

// Çıktı önizlemeleri için ortak parçalar:
// - HtmlBelgeOnizleme: PDF'e basılan HTML'in kendisini A4 genişliğinde, ayrı bir çerçevede (iframe) gösterir.
//   Böylece önizleme ile çıktı birebir aynı tasarımı kullanır.
// - OnizlemeModali: tıklayınca büyüyen önizleme penceresi. Doğrudan <body>'ye çizilir (portal);
//   sekmeler kaydırmalı bir kabın içinde olduğu için aksi halde pencere ekrana değil o kaba göre konumlanırdı.

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn, ZoomOut, Plus, Minus } from "lucide-react";

/** A4 genişliği (210 mm) 96 dpi'de piksel */
export const A4_PX = 794;
/** PDF çıktısındaki @page kenar boşluğu */
const KENAR_MM = 12;

/** Büyütme penceresindeki yakınlaştırma adımları (1 = ekrana sığdır) */
const YAKINLIK_ADIMLARI = [1, 1.5, 2, 3, 4];

export function OnizlemeModali({
  acik,
  onKapat,
  children,
  eylemler,
}: {
  acik: boolean;
  onKapat: () => void;
  children: React.ReactNode;
  /** Üst çubukta, yakınlaştırma düğmelerinin yanında gösterilecek düğmeler (örn. Yazdır / PDF Kaydet) */
  eylemler?: React.ReactNode;
}) {
  const [yakinlik, setYakinlik] = useState(1);
  const adim = YAKINLIK_ADIMLARI.indexOf(yakinlik);
  // Pencere her açıldığında ekrana sığdırılmış hâlden başlar
  const [oncekiAcik, setOncekiAcik] = useState(acik);
  if (oncekiAcik !== acik) {
    setOncekiAcik(acik);
    if (acik) setYakinlik(1);
  }

  useEffect(() => {
    if (!acik) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
    };
    window.addEventListener("keydown", tus);
    // Telefonun / tarayıcının / faresinin geri tuşu: arkadaki sayfa yerine önce önizleme kapansın.
    // Uygulamanın geri işleyicisi bu olayı gönderir; iptal edilirse sayfa değiştirmez.
    // Yakalama aşamasında dinlenir ki arkadaki açık listelerden (örn. Sütunlar) önce bu kapansın.
    const geri = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      onKapat();
    };
    window.addEventListener("ns:geri-kapat-liste", geri, true);
    const eskiTasma = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tus);
      window.removeEventListener("ns:geri-kapat-liste", geri, true);
      document.body.style.overflow = eskiTasma;
    };
  }, [acik, onKapat]);

  if (!acik || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[200] bg-black/75 overflow-auto overscroll-contain p-3 pt-16 md:px-6 md:pb-6"
      // Telefonda kamera çentiği / durum çubuğu altına kaçmasın
      style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 4rem)" }}
      onClick={onKapat}
      role="dialog"
      aria-modal="true"
    >
      {/* Üst çubuk: yakınlaştırma (telefonda tek sayfayı büyütebilmek için) + isteğe bağlı eylemler + kapat */}
      <div
        className="fixed top-3 inset-x-2.5 sm:inset-x-3 z-[201] flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full bg-white p-0.5 sm:p-1 shadow-lg shrink-0">
          <button
            type="button"
            disabled={adim <= 0}
            onClick={() => setYakinlik(YAKINLIK_ADIMLARI[Math.max(0, adim - 1)])}
            className="touch-manipulation h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-full text-stone-700 hover:bg-stone-100 disabled:opacity-30"
            aria-label="Uzaklaştır"
          >
            <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={() => setYakinlik(1)}
            title="Ekrana sığdır"
            className="touch-manipulation h-7 sm:h-8 min-w-10 sm:min-w-12 px-1 sm:px-1.5 inline-flex items-center justify-center gap-0.5 sm:gap-1 rounded-full text-[11px] font-bold text-stone-700 hover:bg-stone-100 tabular-nums"
          >
            {yakinlik === 1 ? <ZoomOut className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-stone-400" /> : null}
            %{Math.round(yakinlik * 100)}
          </button>
          <button
            type="button"
            disabled={adim >= YAKINLIK_ADIMLARI.length - 1}
            onClick={() => setYakinlik(YAKINLIK_ADIMLARI[Math.min(YAKINLIK_ADIMLARI.length - 1, adim + 1)])}
            className="touch-manipulation h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-full text-stone-700 hover:bg-stone-100 disabled:opacity-30"
            aria-label="Yakınlaştır"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 min-w-0 ml-auto">
          {eylemler}
          <button
            type="button"
            onClick={onKapat}
            className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 inline-flex items-center justify-center rounded-full bg-white text-stone-700 shadow-lg hover:bg-stone-100"
            aria-label="Kapat"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
      <div
        className="mx-auto"
        style={{ width: `min(100%, 1600px)` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Yakınlaştırınca içerik genişler; pencere yatay da kaydırılır */}
        <div style={{ width: `${yakinlik * 100}%` }}>{children}</div>
      </div>
    </div>,
    document.body
  );
}

/** Önizleme alanına tıklanınca büyütme penceresini açan kapsayıcı */
export function BuyutulebilirAlan({
  children,
  buyuk,
  className = "",
}: {
  children: React.ReactNode;
  /** Pencerede gösterilecek içerik (verilmezse aynı içerik) */
  buyuk?: React.ReactNode;
  className?: string;
}) {
  const [acik, setAcik] = useState(false);
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setAcik(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setAcik(true);
          }
        }}
        title="Büyütmek için tıklayın"
        className={`group relative cursor-pointer ${className}`}
      >
        {children}
        <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-[#141416]/80 px-2 py-1 text-[10px] font-bold text-[var(--ns-accent,#DFB468)] opacity-0 group-hover:opacity-100 transition">
          <ZoomIn className="w-3 h-3" />
          Büyüt
        </span>
      </div>
      <OnizlemeModali acik={acik} onKapat={() => setAcik(false)}>
        {buyuk ?? children}
      </OnizlemeModali>
    </>
  );
}

/** A4 yüksekliği (297 mm) 96 dpi'de piksel */
const A4_YUKSEKLIK_PX = (297 * 96) / 25.4;
/** Kenar boşluğu piksel */
const KENAR_PX = (KENAR_MM * 96) / 25.4;
/** Yan yana / alt alta sayfalar arası boşluk (ekran pikseli) */
const SAYFA_ARALIGI = 12;

/**
 * PDF HTML'ini önizleme için hazırlar. Belge, A4 sayfa ölçülerinde sütunlara bölünür
 * (her sütun bir sayfa; tarayıcı satırları ve başlıkları yazdırmadaki gibi böler).
 * `sayfa` kaçıncı sayfanın gösterileceğidir; çerçeve yalnızca o sayfayı görür.
 */
const onizlemeHtmli = (html: string, sayfa: number) => {
  const icGenislik = A4_PX - 2 * KENAR_PX;
  const ek = `<style>
    html { background: #ffffff; overflow: hidden; margin: 0; padding: 0; }
    body {
      box-sizing: border-box !important; margin: 0 !important; background: #ffffff !important;
      width: ${A4_PX}px !important; height: ${A4_YUKSEKLIK_PX}px !important;
      padding: ${KENAR_MM}mm !important;
      column-width: ${icGenislik}px; column-gap: ${2 * KENAR_PX}px; column-fill: auto;
      position: relative; left: ${-sayfa * A4_PX}px;
    }
    html.ns-tek body { height: auto !important; column-width: auto; columns: auto; }
  </style>`;
  return html.includes("</head>") ? html.replace("</head>", `${ek}</head>`) : ek + html;
};

/**
 * Sayfa sınırından taşan tabloları ikiye böler ve yeni parçaya başlık satırını ekler.
 * Yazdırmada tarayıcı başlığı her sayfada tekrarlar; sütunlu önizlemede tekrarlamadığı için bunu elle yaparız.
 */
const tablolariSayfalaraBol = (belge: Document, sayfa: number) => {
  const sutunu = (el: Element) => Math.floor((el.getBoundingClientRect().left + sayfa * A4_PX) / A4_PX);
  for (let tur = 0; tur < 100; tur++) {
    let bolundu = false;
    for (const tablo of Array.from(belge.querySelectorAll("table"))) {
      const govde = tablo.tBodies[0];
      if (!tablo.tHead || !govde) continue;
      const satirlar = Array.from(govde.rows).filter((r) => !r.hasAttribute("data-ns-bos"));
      if (satirlar.length < 2) continue;
      const ilkSutun = sutunu(satirlar[0]);
      const i = satirlar.findIndex((r) => sutunu(r) !== ilkSutun);
      if (i <= 0) continue;
      const yeniTablo = tablo.cloneNode(false) as HTMLTableElement;
      // Sütun genişlikleri sonraki sayfada da aynı kalsın
      const sutunlar = tablo.querySelector("colgroup");
      if (sutunlar) yeniTablo.appendChild(sutunlar.cloneNode(true));
      yeniTablo.appendChild(tablo.tHead.cloneNode(true));
      const yeniGovde = govde.cloneNode(false) as HTMLTableSectionElement;
      // Zebra çizgileri (tek/çift satır rengi) yazdırmadaki gibi kaldığı yerden devam etsin
      const oncekiSayi = Array.from(govde.rows).indexOf(satirlar[i]);
      if (oncekiSayi % 2 === 1) {
        const bos = belge.createElement("tr");
        bos.setAttribute("data-ns-bos", "");
        bos.style.display = "none";
        yeniGovde.appendChild(bos);
      }
      satirlar.slice(i).forEach((r) => yeniGovde.appendChild(r));
      yeniTablo.appendChild(yeniGovde);
      tablo.after(yeniTablo);
      bolundu = true;
      break;
    }
    if (!bolundu) return;
  }
};

/**
 * PDF'e basılan HTML'i A4 sayfalar halinde gösterir ve bulunduğu alana sığacak kadar ölçekler.
 * Tek sayfalık belge içerik boyunda; çok sayfalık belge geniş ekranda yan yana (ikişerli),
 * telefonda alt alta A4 sayfalar olarak çizilir.
 * İçerik etkileşimsizdir (tıklama dış kapsayıcıya gider).
 */
export function HtmlBelgeOnizleme({ html }: { html: string }) {
  const kapRef = useRef<HTMLDivElement>(null);
  const ilkRef = useRef<HTMLIFrameElement>(null);
  const [genislik, setGenislik] = useState(A4_PX);
  const [sayfaSayisi, setSayfaSayisi] = useState(1);
  const [tekYukseklik, setTekYukseklik] = useState(600);

  useEffect(() => {
    const el = kapRef.current;
    if (!el) return;
    const guncelle = () => setGenislik(el.clientWidth || A4_PX);
    guncelle();
    const ro = new ResizeObserver(guncelle);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const olc = () => {
    const belge = ilkRef.current?.contentDocument;
    if (!belge?.body) return;
    belge.documentElement.classList.remove("ns-tek");
    tablolariSayfalaraBol(belge, 0);
    // Taşan sütunlar (sayfalar) sağa doğru dizilir; toplam genişlik sayfa sayısını verir
    const n = Math.max(1, Math.ceil((belge.documentElement.scrollWidth - 1) / A4_PX));
    setSayfaSayisi(n);
    if (n === 1) {
      // Tek sayfa: boş kâğıt göstermemek için içerik boyunda kes
      belge.documentElement.classList.add("ns-tek");
      const h = Math.ceil(belge.body.getBoundingClientRect().height);
      if (h > 0) setTekYukseklik(h);
    }
  };
  const sayfaYuklenince = (e: React.SyntheticEvent<HTMLIFrameElement>, sayfa: number) => {
    const belge = e.currentTarget.contentDocument;
    if (belge?.body) tablolariSayfalaraBol(belge, sayfa);
  };
  const yuklenince = () => {
    olc();
    // Yazı tipleri geç yüklenirse ölçü değişebilir; bir kez daha ölç
    setTimeout(olc, 300);
  };

  // Çok sayfalı belge: geniş ekranda yan yana iki sayfa, telefonda/dar ekranda alt alta tek sayfa
  // (pencere genişliğine bakılır; büyütme penceresinde yakınlaştırınca düzen değişmesin diye)
  const [genisEkran, setGenisEkran] = useState(true);
  useEffect(() => {
    const bak = () => setGenisEkran(window.innerWidth >= 900);
    bak();
    window.addEventListener("resize", bak);
    return () => window.removeEventListener("resize", bak);
  }, []);
  const kolon = sayfaSayisi > 1 && genisEkran ? 2 : 1;
  const olcek = Math.max(0.1, (genislik - (kolon - 1) * SAYFA_ARALIGI) / (kolon * A4_PX));
  const sayfaYuksekligi = sayfaSayisi > 1 ? A4_YUKSEKLIK_PX : tekYukseklik;

  return (
    <div ref={kapRef} className="w-full">
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${kolon}, ${A4_PX * olcek}px)`, gap: SAYFA_ARALIGI }}
      >
        {Array.from({ length: sayfaSayisi }, (_, i) => (
          <div
            key={i}
            className="relative overflow-hidden bg-white border border-stone-200 rounded-md shadow-xs"
            style={{ width: A4_PX * olcek, height: sayfaYuksekligi * olcek }}
          >
            <iframe
              ref={i === 0 ? ilkRef : undefined}
              title={i === 0 ? "Belge önizlemesi" : `Belge önizlemesi sayfa ${i + 1}`}
              srcDoc={onizlemeHtmli(html, i)}
              onLoad={i === 0 ? yuklenince : (e) => sayfaYuklenince(e, i)}
              tabIndex={-1}
              className="absolute left-0 top-0 border-0 pointer-events-none"
              style={{
                width: A4_PX,
                height: sayfaYuksekligi,
                transform: `scale(${olcek})`,
                transformOrigin: "0 0",
              }}
            />
            {sayfaSayisi > 1 && (
              <span className="absolute bottom-1.5 right-2 rounded-md bg-stone-900/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {i + 1} / {sayfaSayisi}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
