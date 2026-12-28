// =====================================================================
// ARAMA HEDEFİ
// ---------------------------------------------------------------------
// Aramadan (Ctrl+K) seçilen sonucun tam yerini açar ve işaretler.
//  1) sayfaIstegiGonder / sayfaIstegiDinle: "şu alt sekmeyi aç, filtreleri
//     temizle" isteğini yalnızca adresindeki sayfaya iletir.
//  2) hedefiGoster: hedefi bulur, SADECE dikey kaydırır ve
//     çevresine kısa süre ince bir çerçeve çizer.
// scrollIntoView burada bilerek kullanılmaz: sayfalar yan yana durduğu için
// yatay şeridi de kaydırıyor, ekran yarım yarım kalıyordu.
// =====================================================================

import { trNormal } from "./yardimcilar";

export interface SayfaIstegi {
  /** İsteğin adresi: "umreciler", "yeni", "turlar", "kasa", "yazdir" */
  sekme: string;
  alt?: string;
  turId?: number;
  umreciId?: number;
  /** Aranan kayıt geçmiş turda ya da arşivde; liste onu da göstersin */
  gizliyiGoster?: boolean;
}

const ISTEK_OLAYI = "ns:sayfa-istegi";
const ISTEK_OMRU_MS = 6000;
let bekleyen: { istek: SayfaIstegi; zaman: number } | null = null;

/** Sayfa açıksa istek hemen uygulanır, değilse açılana kadar bekler */
export function sayfaIstegiGonder(istek: SayfaIstegi) {
  bekleyen = { istek, zaman: Date.now() };
  window.dispatchEvent(new Event(ISTEK_OLAYI));
}

/** `uygula`, istek bu sayfaya aitse true döner; ait değilse istek bekler */
export function sayfaIstegiDinle(uygula: (istek: SayfaIstegi) => boolean): () => void {
  const bak = () => {
    if (!bekleyen) return;
    if (Date.now() - bekleyen.zaman > ISTEK_OMRU_MS) {
      bekleyen = null;
      return;
    }
    if (uygula(bekleyen.istek)) bekleyen = null;
  };
  bak();
  window.addEventListener(ISTEK_OLAYI, bak);
  return () => window.removeEventListener(ISTEK_OLAYI, bak);
}

/** Sayfanın kendisi arandıysa hedef, üstteki sayfa adıdır */
export const SAYFA_ADI = '[data-ns-ara="sayfa-adi"]';

const YOKLAMA_MS = 90;
const ARAMA_SURESI_MS = 4000;
const YEDEK_HEDEF_MS = 900;
const CERCEVE_MS = 2400;
const CERCEVE_PAYI = 3;
const ACILIS_BEKLEME_MS = 1500;

const gorunurMu = (el: HTMLElement) => {
  const k = el.getBoundingClientRect();
  return k.width > 0 && k.height > 0;
};

const hedefBul = (kok: ParentNode, hedef: string): HTMLElement | null => {
  if (hedef.startsWith("[")) {
    return Array.from(kok.querySelectorAll<HTMLElement>(hedef)).find(gorunurMu) ?? null;
  }
  const aranan = trNormal(hedef);
  const adaylar = Array.from(
    kok.querySelectorAll<HTMLElement>("button, h1, h2, h3, h4, p, span, label, th, div")
  )
    .map((el) => ({ el, metin: trNormal(el.textContent || "") }))
    .filter(({ el, metin }) => metin.length < 160 && metin.includes(aranan) && gorunurMu(el))
    .sort((a, b) => a.metin.length - b.metin.length);
  const yazi = adaylar[0]?.el;
  // Yazısı olmayan simge düğmeleri adını ipucunda taşır
  if (!yazi) {
    return (
      Array.from(kok.querySelectorAll<HTMLElement>("button[title]")).find(
        (b) => trNormal(b.title).includes(aranan) && gorunurMu(b)
      ) ?? null
    );
  }
  // Form alanında yalnızca o alan (adı ve giriş kutusu) işaretlenir, yanındakiler değil
  const etiket = yazi.closest<HTMLElement>("label") ?? yazi.querySelector<HTMLElement>("label");
  if (etiket) {
    const alan = etiket.parentElement;
    return alan && alan.offsetHeight < 190 && alan.querySelectorAll("label").length === 1 ? alan : etiket;
  }
  // Yazı tek başına değil, içinde durduğu düğme ya da küçük kutu işaretlenir
  const kutu = yazi.closest<HTMLElement>("button, tr, .rounded-xl, .rounded-2xl");
  if (kutu && kok.contains(kutu) && kutu.offsetHeight < 260) return kutu;
  // Kutusu yoksa yazıyla birlikte altındaki değer ya da giriş alanı da işaretlenir
  const grup = yazi.parentElement;
  return grup && kok.contains(grup) && grup.offsetHeight < 190 ? grup : yazi;
};

const kaydirmaKutusu = (el: HTMLElement): HTMLElement | null => {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
      return p;
    }
  }
  return null;
};

const hareketVar = () =>
  !document.querySelector(".ns-no-anim") &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sayı ve tutar değil, okunan bir ad mı ("Kasadaki Para" evet, "+400 USD" hayır) */
const adMi = (metin: string) => {
  const sade = metin.replace(/\b(USD|EUR|SAR|TL|TRY)\b/g, "");
  const harf = (sade.match(/\p{L}/gu) ?? []).length;
  return harf >= 2 && harf > (sade.match(/\d/g) ?? []).length;
};

/**
 * Kutusu olmayan yerde çerçevenin saracağı yazı: aranan yazının kendisi, yoksa bölümün başlığı.
 */
const asilYazi = (el: HTMLElement, hedef: string): Text[] => {
  const aranan = hedef.startsWith("[") ? "" : trNormal(hedef);
  const gezgin = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let secilen: Text | null = null;
  let enBuyuk = 0;
  while (gezgin.nextNode()) {
    const dugum = gezgin.currentNode as Text;
    const anne = dugum.parentElement;
    if (!anne || !dugum.data.trim() || anne.closest("select, textarea, style, script")) continue;
    if (yaziSatirlari(dugum).length === 0) continue;
    if (aranan && trNormal(dugum.data).includes(aranan)) return yaziParcalari(dugum);
    if (!adMi(dugum.data)) continue;
    const stil = getComputedStyle(anne);
    const buyukluk = parseFloat(stil.fontSize) + Number(stil.fontWeight) / 1000;
    if (buyukluk > enBuyuk + 0.01) {
      enBuyuk = buyukluk;
      secilen = dugum;
    }
  }
  return secilen ? yaziParcalari(secilen) : [];
};

/** "Excel" + "Aktar" gibi parça parça yazılmış ad tek yazı sayılır; yanındaki rozet ya da numara sayılmaz */
const yaziParcalari = (dugum: Text): Text[] => {
  const anne = dugum.parentElement;
  if (!anne) return [dugum];
  const stil = getComputedStyle(anne);
  const parcalar: Text[] = [];
  for (const c of Array.from(anne.childNodes)) {
    if (c instanceof Text) parcalar.push(c);
    else if (c instanceof HTMLSpanElement && c.childNodes.length === 1 && c.firstChild instanceof Text) {
      const s = getComputedStyle(c);
      if (s.display === "inline" && s.fontSize === stil.fontSize && s.color === stil.color) {
        parcalar.push(c.firstChild);
      }
    }
  }
  return parcalar.filter((p) => p.data.trim());
};

interface Satir {
  sol: number;
  ust: number;
  alt: number;
  en: number;
}

/** Yazının ekrandaki satırları; kısaltılmış (…) yazıda görünen kısmı kadar */
const yaziSatirlari = (dugum: Text): Satir[] => {
  const bas = dugum.data.length - dugum.data.trimStart().length;
  const aralik = document.createRange();
  aralik.setStart(dugum, bas);
  aralik.setEnd(dugum, Math.max(bas, dugum.data.trimEnd().length));
  let sol = 0;
  let sag = window.innerWidth;
  for (let p = dugum.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) {
    if (getComputedStyle(p).overflowX === "visible") continue;
    const k = p.getBoundingClientRect();
    sol = Math.max(sol, k.left);
    sag = Math.min(sag, k.right);
  }
  return Array.from(aralik.getClientRects())
    .map((k) => {
      const x = Math.max(sol, k.left);
      return { sol: x, ust: k.top, alt: k.bottom, en: Math.min(sag, k.right) - x };
    })
    .filter((k) => k.en > 3);
};

const KOSELER = [
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
] as const;

/** Ekranda kenarı görünen bir şey mi: düğme, giriş kutusu, kenarlıklı ya da zemini farklı kart */
const kutuMu = (el: HTMLElement) => {
  if (el.matches("button, input, select, textarea")) return true;
  const stil = getComputedStyle(el);
  const saydam = (renk: string) => renk === "transparent" || /, 0\)$/.test(renk);
  const kenarli = ["Top", "Right", "Bottom", "Left"].every(
    (y) =>
      parseFloat(stil.getPropertyValue(`border-${y.toLowerCase()}-width`)) > 0 &&
      !saydam(stil.getPropertyValue(`border-${y.toLowerCase()}-color`))
  );
  return kenarli || (parseFloat(stil.borderTopLeftRadius) > 0 && !saydam(stil.backgroundColor));
};

/** Çerçevenin oturacağı kutu; form alanında adı değil giriş kutusu, kutu yoksa null */
const cercevelenecekKutu = (el: HTMLElement, hedef: string): HTMLElement | null => {
  if (kutuMu(el)) {
    if (hedef.startsWith("[") || el.matches("button, input, select, textarea")) return el;
    // Kartın başlığı arandıysa kart, içindeki bir satır arandıysa yalnızca o yazı çerçevelenir
    const aranan = trNormal(hedef);
    const metin = trNormal(el.textContent || "");
    return metin.indexOf(aranan) <= 4 ? el : null;
  }
  if (el.tagName === "TR") return el;
  if (el.querySelectorAll("label").length === 1) {
    const giris = Array.from(
      el.querySelectorAll<HTMLElement>("input:not([type=checkbox]):not([type=radio]), select, textarea, button")
    ).filter(gorunurMu);
    // Kendi kenarı olmayan giriş, dışındaki kenarlı kutuyla birlikte sayılır
    if (giris.length > 0) {
      const dis = giris[0].parentElement;
      return dis && dis !== el && el.contains(dis) && kutuMu(dis) ? dis : giris.length === 1 ? giris[0] : null;
    }
  }
  return null;
};

/** Görünen kutunun ya da yazının çevresine ince çerçeve; sayfanın kendi öğelerine dokunmaz */
const cercevele = (el: HTMLElement, hedef: string) => {
  const kutu = cercevelenecekKutu(el, hedef);
  const yazi = kutu ? [] : asilYazi(el, hedef);
  const kaydiran = kaydirmaKutusu(el);
  const c = document.createElement("div");
  c.setAttribute("aria-hidden", "true");
  c.className = "ns-arama-cerceve";
  document.body.appendChild(c);

  // Köşeler kutunun kendi köşesiyle aynı merkezli olur; tablo satırı ve yazının sabit köşesi var
  if (kutu && kutu.tagName !== "TR") {
    const stil = getComputedStyle(kutu);
    const yarim = Math.min(kutu.offsetWidth, kutu.offsetHeight) / 2;
    c.style.borderRadius = KOSELER.map(
      (k) => `${Math.min(parseFloat(stil[k]) || 3, yarim) + CERCEVE_PAYI}px`
    ).join(" ");
  }

  const yerlestir = () => {
    let sol: number, ust: number, sag: number, alt: number;
    if (yazi[0]?.isConnected) {
      const s = yazi.flatMap(yaziSatirlari);
      if (s.length === 0) return;
      sol = Math.min(...s.map((x) => x.sol)) - 7;
      sag = Math.max(...s.map((x) => x.sol + x.en)) + 7;
      ust = Math.min(...s.map((x) => x.ust)) - 4;
      alt = Math.max(...s.map((x) => x.alt)) + 4;
    } else {
      const k = (kutu ?? el).getBoundingClientRect();
      // Tablo satırı kartı boydan boya kaplar; çerçevesi kartın içinde kalır
      const pay = kutu?.tagName === "TR" ? -4 : CERCEVE_PAYI;
      sol = k.left - pay;
      sag = k.right + pay;
      ust = k.top - pay;
      alt = k.bottom + pay;
    }
    // Tam piksele oturmayan çizgi bulanık ve eşitsiz görünür
    sol = Math.max(1, Math.round(sol));
    sag = Math.min(document.documentElement.clientWidth - 1, Math.round(sag));
    ust = Math.round(ust);
    alt = Math.round(alt);
    c.style.left = `${sol}px`;
    c.style.top = `${ust}px`;
    c.style.width = `${sag - sol}px`;
    c.style.height = `${alt - ust}px`;
    // Kaydırınca üst çubuğun üstüne çıkmaz
    const g = kaydiran?.getBoundingClientRect();
    c.style.clipPath = g
      ? `inset(${Math.max(0, g.top - ust)}px 0 ${Math.max(0, alt - g.bottom)}px 0)`
      : "";
  };
  const izle = () => {
    if (!c.isConnected) return;
    yerlestir();
    requestAnimationFrame(izle);
  };
  izle();
  const a = c.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
    { duration: CERCEVE_MS, easing: "ease-out", id: "ns-cerceve" }
  );
  a.onfinish = a.oncancel = () => c.remove();
};

/** Hedefin içinde durduğu bölüm hâlâ belirerek açılıyor mu */
const aciliyorMu = (el: HTMLElement) =>
  document.getAnimations().some((a) => {
    const etki = a.effect;
    if (a.playState !== "running" || !(etki instanceof KeyframeEffect)) return false;
    return Boolean(etki.target?.contains(el)) && etki.getComputedTiming().endTime !== Infinity;
  });

const ALT_MENU_PAYI = 110;

/** Hedefin, içinde kaydığı kutudaki yeri */
const yeri = (el: HTMLElement, kutu: HTMLElement) => {
  const k = kutu.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  return { alan: Math.max(120, k.height - ALT_MENU_PAYI), ust: e.top - k.top, boy: e.height };
};

const ekrandaMi = (el: HTMLElement) => {
  const kutu = kaydirmaKutusu(el);
  if (!kutu) return true;
  const { alan, ust, boy } = yeri(el, kutu);
  return ust >= 0 && ust + Math.min(boy, alan) <= alan + 1;
};

const ekranaGetir = (el: HTMLElement, yumusak: boolean) => {
  const kutu = kaydirmaKutusu(el);
  if (!kutu) return;
  const { alan, ust, boy } = yeri(el, kutu);
  const bosluk = Math.max(12, (alan - boy) / 2);
  kutu.scrollTo({
    top: kutu.scrollTop + ust - bosluk,
    behavior: yumusak && hareketVar() ? "smooth" : "auto",
  });
};

let durdur: (() => void) | null = null;

/** Arama yeniden açılınca önceki sonucun çerçevesi listenin üstünde kalmaz */
export function hedefiBirak() {
  durdur?.();
  document.querySelectorAll(".ns-arama-cerceve").forEach((c) => c.remove());
}

/**
 * Hedeflerin ilki aranır; kısa sürede çıkmazsa sıradakiler de denenir.
 * "[" ile başlayanlar CSS seçicidir, ötekiler ekrandaki yazıdır.
 */
export function hedefiGoster(kokBul: () => ParentNode | null | undefined, hedefler: string[]) {
  hedefiBirak();
  const baslangic = Date.now();
  let el: HTMLElement | null = null;
  let sonYer = "";
  let durgun = 0;
  let deneme = 0;
  let bulunma = 0;
  let bulunan = "";

  // Kullanıcı kaydırmaya başladıysa sayfayı artık elinden çekme
  let serbest = false;
  const birak = () => {
    serbest = true;
  };
  const bitir = () => {
    window.clearInterval(sayac);
    window.removeEventListener("wheel", birak);
    window.removeEventListener("touchstart", birak);
    if (durdur === bitir) durdur = null;
  };

  const ara = () => {
    const kok = kokBul();
    if (!kok) return;
    const adaylar = Date.now() - baslangic > YEDEK_HEDEF_MS ? hedefler : hedefler.slice(0, 1);
    for (const hedef of adaylar) {
      el = hedefBul(hedef === SAYFA_ADI ? document : kok, hedef);
      bulunan = hedef;
      if (el) break;
    }
    if (!el) return;
    // Kılavuz konusu kapalıysa açılır, başlığı gösterilir
    if (el instanceof HTMLDetailsElement) {
      el.open = true;
      el = el.querySelector<HTMLElement>("summary") ?? el;
    }
    durgun = 0;
    deneme = 0;
    bulunma = Date.now();
    if (!serbest && !ekrandaMi(el)) ekranaGetir(el, true);
  };

  const yokla = () => {
    if (!el || !el.isConnected || !gorunurMu(el)) {
      el = null;
      if (Date.now() - baslangic > ARAMA_SURESI_MS) bitir();
      else ara();
      return;
    }
    // Sayfa geçişi ve kaydırma bitip hedef yerinde durunca çerçeve çizilir
    const r = el.getBoundingClientRect();
    const yer = `${Math.round(r.left)},${Math.round(r.top)}`;
    durgun = yer === sonYer ? durgun + 1 : 0;
    sonYer = yer;
    if (durgun < 2) return;
    if (Date.now() - bulunma < ACILIS_BEKLEME_MS && aciliyorMu(el)) return;
    // Sayfa açılırken boyu değişmiş olabilir; hedef dışarıda kaldıysa bir daha getirilir
    if (!serbest && deneme < 3 && !ekrandaMi(el)) {
      deneme++;
      durgun = 0;
      ekranaGetir(el, false);
      return;
    }
    cercevele(el, bulunan);
    bitir();
  };

  const sayac = window.setInterval(yokla, YOKLAMA_MS);
  window.addEventListener("wheel", birak, { passive: true });
  window.addEventListener("touchstart", birak, { passive: true });
  durdur = bitir;
}
