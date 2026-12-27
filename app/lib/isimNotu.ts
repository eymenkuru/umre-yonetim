// =====================================================================
// İSİMDEKİ NOTLARI AYIKLAMA
// ---------------------------------------------------------------------
// Excel listelerinde ada not yazılabiliyor: "AYBÜKE (7 YAŞ) YAZICI",
// "YİĞİT 12 YAZICI". Burası adı bu notlardan arındırır.
// =====================================================================

/** Parantez içini, sayıları ve yaş ifadelerini addan çıkarır; geriye bir şey kalmazsa adı olduğu gibi verir. */
export const isimNotunuAyikla = (ad: string): string => {
  const sade = (ad || "")
    .replace(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g, " ")
    .replace(/[()[\]{}]/g, " ")
    .replace(
      /\d+(?:[.,]\d+)?\s*(?:ya[şs](?:[ıiIİ]nda)?|ayl[ıiIİ]k|ay)?(?!\p{L})/giu,
      " "
    )
    .replace(/\d+/g, " ")
    .split(/\s+/)
    .map((k) => k.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, ""))
    .filter((k) => k && !/^(?:ya[şs](?:[ıiIİ]nda)?|ayl[ıiIİ]k)$/iu.test(k))
    .join(" ");
  return sade || (ad || "").trim();
};
