// =====================================================================
// GENEL YARDIMCI FONKSİYONLAR
// ---------------------------------------------------------------------
// Eskiden app/page.tsx dosyasının en üstündeydi; aynen taşındı.
// =====================================================================

// İki sürüm numarasını karşılaştırır: gelen > mevcut ise true.
// Örnek: yeniSurumVarMi("1.5.8", "1.5.9") → true
export const yeniSurumVarMi = (mevcut: string, gelen: string): boolean => {
  const a = String(mevcut || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const b = String(gelen || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (vb > va) return true;
    if (vb < va) return false;
  }
  return false;
};

// Arama için Türkçe karakterleri sadeleştirir: "Çağrı Şükür" → "cagri sukur"
export const trNormal = (metin: string): string =>
  (metin || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim();
