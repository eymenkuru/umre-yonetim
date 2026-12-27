import { useSyncExternalStore } from "react";

// Onay / bildirim kutusunun görünümü. Ayarlar > Tema'dan seçilir, bu cihazda saklanır.
// "sade": uygulamanın kartlarıyla aynı dilde, düz zemin ve sakin animasyon
// "cam": v1.6.5'e kadarki saydam görünüm ve parıltılı animasyon
export type BildirimStili = "sade" | "cam";

const ANAHTAR = "nurusiyah_bildirim_stili";
const OLAY = "ns-bildirim-stili";

const oku = (): BildirimStili => (localStorage.getItem(ANAHTAR) === "cam" ? "cam" : "sade");

const abone = (degisti: () => void) => {
  window.addEventListener(OLAY, degisti);
  return () => window.removeEventListener(OLAY, degisti);
};

export const bildirimStiliYaz = (stil: BildirimStili) => {
  localStorage.setItem(ANAHTAR, stil);
  window.dispatchEvent(new Event(OLAY));
};

export const useBildirimStili = () =>
  useSyncExternalStore<BildirimStili>(abone, oku, () => "sade");
