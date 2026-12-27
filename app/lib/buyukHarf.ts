import type { ChangeEvent } from "react";

/**
 * İsim kutularının ortak kuralı: harf, yazıldığı anda kutuya büyük düşer (i → İ, ı → I).
 * Kutunun kendisi de burada güncellenir ve imleç yerinde tutulur; yalnızca state
 * büyütülseydi ismin ortasını düzeltirken imleç her harfte sona atlardı.
 * Telefonda klavye de büyük harfle açılsın diye kutuya autoCapitalize="characters" ver.
 * `dil`: pasaport numarası gibi kodlarda "en" ver ki i harfi İ değil I olsun.
 */
export function buyukYaz(e: ChangeEvent<HTMLInputElement>, dil: "tr-TR" | "en" = "tr-TR"): string {
  const kutu = e.target;
  const buyuk = kutu.value.toLocaleUpperCase(dil);
  if (buyuk !== kutu.value) {
    const { selectionStart, selectionEnd } = kutu;
    kutu.value = buyuk;
    kutu.setSelectionRange(selectionStart, selectionEnd);
  }
  return buyuk;
}
