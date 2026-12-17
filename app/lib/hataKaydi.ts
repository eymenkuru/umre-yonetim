// =====================================================================
// SESSİZ HATA KAYDI
// ---------------------------------------------------------------------
// Kodda pek çok yerde `catch {}` vardı: bir şey ters gittiğinde hata
// tamamen yutuluyor, hiçbir iz kalmıyordu. Artık bu yerler hatayı
// geliştirici konsoluna (F12 / Electron DevTools / Android logcat)
// "[Nurusiyah]" etiketiyle yazıyor.
//
// Kullanıcı ekranında HİÇBİR ŞEY değişmez: pencere açılmaz, bildirim
// çıkmaz, akış durmaz. Sadece bir sorun olduğunda nereden geldiğini
// görebilmek için iz bırakır.
// =====================================================================

export const hataKaydet = (nerede: string, hata?: unknown): void => {
  try {
    console.warn(`[Nurusiyah] ${nerede}`, hata ?? "");
  } catch {
    // Konsol bile yoksa (çok nadir) yapacak bir şey yok.
  }
};
