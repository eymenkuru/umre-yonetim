// Bulut çakışması birleştirme kuralı (sadece page.tsx -> bulutaYaz kullanır).
//
// Neden var?
// Bütün veri Supabase'de TEK satırda duruyor ve her kayıtta tamamı yazılıyor.
// İki cihaz arka arkaya yazarsa, sonra yazan öncekinin değişikliğini silerdi.
// Artık yazmadan önce "bulut hâlâ benim en son gördüğüm haliyle mi?" diye
// bakılıyor. Değilse (arada başka cihaz yazmışsa) bu fonksiyon üç hali
// karşılaştırıp birleştiriyor:
//   taban  = bu cihazın buluttan en son gördüğü veri
//   yerel  = bu cihazın şimdi yazmak istediği veri
//   bulut  = buluttaki güncel veri (başka cihazın yazdığı)
//
// Kural (her tur / yolcu / kasa kaydı için id'ye göre tek tek):
//   - Kaydı sadece bulut değiştirmiş  -> buluttaki hali alınır
//   - Kaydı sadece bu cihaz değiştirmiş -> bu cihazdaki hali alınır
//   - İkisi de değiştirmiş            -> bu cihazdaki (en son yapılan) hali alınır
//   - Silme de bir değişiklik sayılır (aynı kurallarla)
//   - Yeni eklenen kayıtlar her iki taraftan da korunur

type Kayit = Record<string, unknown>;

const esit = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Taban yoksa (bilinmiyorsa) hiçbir şey silinmez, iki taraf da korunur. */
function ucluSec(taban: unknown, yerel: unknown, bulut: unknown, tabanVar: boolean) {
  if (!tabanVar) return yerel !== undefined ? yerel : bulut;
  if (esit(yerel, taban)) return bulut;
  if (esit(bulut, taban)) return yerel;
  return yerel;
}

const idVar = (x: unknown) =>
  !!x && typeof x === "object" && ["number", "string"].includes(typeof (x as Kayit).id);

function idyeGoreBirlestir(
  taban: unknown,
  yerel: unknown,
  bulut: unknown,
  tabanVar: boolean
): unknown {
  const tabanDizi = Array.isArray(taban) ? taban : [];
  if (!Array.isArray(yerel) || !Array.isArray(bulut)) {
    return ucluSec(taban, yerel, bulut, tabanVar && Array.isArray(taban));
  }
  // id'si olmayan kayıt varsa güvenli kayıt kayıt birleştirme yapılamaz,
  // liste bütün olarak değerlendirilir.
  if (![...yerel, ...bulut, ...tabanDizi].every(idVar)) {
    return ucluSec(taban, yerel, bulut, tabanVar && Array.isArray(taban));
  }
  const harita = (d: unknown[]) =>
    new Map(d.map((x) => [String((x as Kayit).id), x] as const));
  const t = harita(tabanDizi);
  const y = harita(yerel);
  const b = harita(bulut);
  const listeTabanVar = tabanVar && Array.isArray(taban);

  const sonuc: unknown[] = [];
  const eklenen = new Set<string>();
  const ekle = (id: string) => {
    if (eklenen.has(id)) return;
    eklenen.add(id);
    const secilen = ucluSec(
      t.get(id),
      y.get(id),
      b.get(id),
      listeTabanVar
    );
    if (secilen !== undefined) sonuc.push(secilen);
  };
  // Sıra: bu cihazdaki sıra korunur, sadece bulutta olanlar sona eklenir.
  y.forEach((_, id) => ekle(id));
  b.forEach((_, id) => ekle(id));
  t.forEach((_, id) => ekle(id));
  return sonuc;
}

function anahtaraGoreBirlestir(
  taban: unknown,
  yerel: unknown,
  bulut: unknown,
  tabanVar: boolean
): unknown {
  const nesneMi = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x);
  if (!nesneMi(yerel) || !nesneMi(bulut)) {
    return ucluSec(taban, yerel, bulut, tabanVar);
  }
  const t = (nesneMi(taban) ? taban : {}) as Kayit;
  const y = yerel as Kayit;
  const b = bulut as Kayit;
  const sonuc: Kayit = {};
  new Set([...Object.keys(y), ...Object.keys(b), ...Object.keys(t)]).forEach((k) => {
    const secilen = ucluSec(t[k], y[k], b[k], tabanVar && nesneMi(taban));
    if (secilen !== undefined) sonuc[k] = secilen;
  });
  return sonuc;
}

const ID_LISTELERI = new Set(["turlar", "silinenTurlar", "umreciler", "kasa", "excelSablonlar", "onKayitlar"]);
const ANAHTARLI_NESNELER = new Set(["odalamaV2", "kilitliOdalarV2", "kalemAdetV1"]);

/**
 * Buluttaki `data` nesnesinin üç halini birleştirir.
 * `taban` null ise (bilinmiyorsa) hiçbir kayıt silinmez; iki tarafın kayıtları da korunur.
 */
export function bulutVerisiniBirlestir(
  taban: Kayit | null,
  yerel: Kayit,
  bulut: Kayit
): Kayit {
  const tabanVar = !!taban;
  const t = taban || {};
  const sonuc: Kayit = {};
  new Set([...Object.keys(yerel), ...Object.keys(bulut)]).forEach((k) => {
    let deger: unknown;
    if (ID_LISTELERI.has(k)) deger = idyeGoreBirlestir(t[k], yerel[k], bulut[k], tabanVar);
    else if (ANAHTARLI_NESNELER.has(k)) deger = anahtaraGoreBirlestir(t[k], yerel[k], bulut[k], tabanVar);
    else deger = ucluSec(t[k], yerel[k], bulut[k], tabanVar);
    if (deger !== undefined) sonuc[k] = deger;
  });
  return sonuc;
}
