// =====================================================================
// TUR FİNANS HESABI (tek kaynak)
// ---------------------------------------------------------------------
// Kasa > Tur Finans ile tur Detaylar sayfası sözleşme, maliyet ve net kârı
// buradan alır. Hesap değişecekse yalnızca burada değiştirilmeli.
// =====================================================================

import type { TurPaketi, Umreci } from "../components/TurHesaplayici";
import type { Islem } from "../components/KasaYonetimi";
import { beklenenCiroHesapla } from "./fiyatTahmini";
import { hataKaydet } from "./hataKaydi";

export type Doviz = "USD" | "SAR" | "TL";
export type DovizCevirici = (miktar: number, kaynak: Doviz, hedef: Doviz) => number;

export interface TurFinansGirdisi {
  umreciler: Umreci[];
  islemler: Islem[];
  /** Kasa'da elle değiştirilen kalem adetleri ("turId_kalemId" → adet) */
  kalemAdetleri: Record<string, number>;
  tutariCevir: DovizCevirici;
}

export interface TurMaliyetKalemi {
  id: string;
  baslik: string;
  kisaBaslik: string;
  doviz: "USD" | "SAR" | "TL";
  hesapTipi: "oda" | "kisi" | "sabit";
  gece?: number;
  birimFiyat: number;
  varsayilanAdet: number;
  muafSayisi: number;
  adetKaynakNotu?: string;
  adetEtiketi: string;
  ikonTipi: "otel" | "ucak" | "ekstra" | "prim";
  /** Oda sayısı yerleşimden değil, yolcuların oda tipinden hesaplandı */
  odaTahmini?: boolean;
  /** Bebek uçağı: asıl uçak kaleminin adedi elle büyütülmüşse bebekler onun içindedir */
  anaKalem?: TurMaliyetKalemi;
  eslestir: (islem: Islem) => boolean;
}

export const metinNorm = (s: string) =>
  (s || "")
    .replace(/[İIı]/g, "i")
    .replace(/[Ğğ]/g, "g")
    .replace(/[Üü]/g, "u")
    .replace(/[Şş]/g, "s")
    .replace(/[Öö]/g, "o")
    .replace(/[Çç]/g, "c")
    .toLowerCase()
    .trim();

export const yasTipiVarsayilanMuafiyet = (
  tip?: "Yetişkin" | "Çocuk" | "Bebek" | ""
): string[] => {
  if (tip === "Bebek") return ["otel", "canta", "yemek"];
  if (tip === "Çocuk") return ["otel", "canta"];
  return [];
};

const yolcuMuafSet = (u: Umreci): Set<string> =>
  new Set(
    u.muafGiderler && u.muafGiderler.length > 0
      ? u.muafGiderler
      : yasTipiVarsayilanMuafiyet(u.yolcuTipi)
  );

const ekstraMuafAnahtari = (ad: string): string | null => {
  const n = metinNorm(ad);
  if (n.includes("vize") || n.includes("sigorta")) return "vize";
  if (n.includes("canta") || n.includes("valiz") || n.includes("bagaj"))
    return "canta";
  if (n.includes("yemek")) return "yemek";
  if (n.includes("ucak") || n.includes("bilet")) return "ucak";
  if (n.includes("otel")) return "otel";
  return null;
};

const ekstraEslesirMi = (ekstraAd: string, islem: Islem): boolean => {
  const ekNorm = metinNorm(ekstraAd);
  const hedef = metinNorm(islem.aciklama + " " + islem.kategori);
  if (!ekNorm.includes("prim") && hedef.includes("prim")) return false;
  if (hedef.includes(ekNorm)) return true;
  if (ekNorm.includes("otobus")) return hedef.includes("otobus");
  if (ekNorm.includes("vize")) return hedef.includes("vize");
  if (ekNorm.includes("canta") || ekNorm.includes("bagaj")) {
    return (
      hedef.includes("canta") ||
      hedef.includes("bagaj") ||
      hedef.includes("valiz")
    );
  }
  if (ekNorm.includes("zemzem")) return hedef.includes("zemzem");
  if (ekNorm.includes("piknik")) return hedef.includes("piknik");
  if (ekNorm.includes("nur dag") || ekNorm.includes("nurdag")) {
    return hedef.includes("nur dag") || hedef.includes("nurdag");
  }
  if (ekNorm.includes("mekke") && ekNorm.includes("yemek")) {
    return hedef.includes("mekke") && hedef.includes("yemek");
  }
  if (ekNorm.includes("medine") && ekNorm.includes("yemek")) {
    return hedef.includes("medine") && hedef.includes("yemek");
  }
  if (
    ekNorm.includes("arabistan") ||
    ekNorm.includes("ulasim") ||
    ekNorm.includes("harem")
  ) {
    return (
      hedef.includes("arabistan") ||
      hedef.includes("ulasim") ||
      hedef.includes("harem")
    );
  }

  const kokler = ekNorm
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 4 &&
        ![
          "gider",
          "gideri",
          "odeme",
          "odemesi",
          "ucret",
          "ucreti",
          "toplam",
          "kisi",
          "seti",
        ].includes(w)
    );
  return kokler.length > 0 && kokler.some((k) => hedef.includes(k));
};

/** Uygulamadaki kurlara göre döviz çevirici üretir */
export const dovizCeviriciUret = ({
  usdKur,
  sarKur,
  usdSarKur,
  sarTrySabit,
}: {
  usdKur: number;
  sarKur: number;
  usdSarKur: number;
  sarTrySabit: boolean;
}): DovizCevirici => {
  return (
    miktar: number,
    kaynak: "USD" | "SAR" | "TL",
    hedef: "USD" | "SAR" | "TL"
  ): number => {
    if (kaynak === hedef) return miktar;
    if (!sarTrySabit && usdSarKur > 0) {
      if (kaynak === "SAR" && hedef === "USD") return miktar / usdSarKur;
      if (kaynak === "USD" && hedef === "SAR") return miktar * usdSarKur;
    }
    const tlDeger =
      kaynak === "USD"
        ? miktar * usdKur
        : kaynak === "SAR"
        ? miktar * sarKur
        : miktar;
    if (hedef === "TL") return tlDeger;
    if (hedef === "SAR") return sarKur > 0 ? tlDeger / sarKur : tlDeger;
    return usdKur > 0 ? tlDeger / usdKur : tlDeger;
  };
};

/** Yolcu için ödenecek hoca/referans primi (Hoca & Prim sayfasıyla aynı kural) */
const referansPrimiBul = (yolcu: Umreci, tur: TurPaketi, turYolculari: Umreci[]): number => {
  if (yolcu.hocaMi || yolcu.referansKisiMi) return 0;
  const ad = (yolcu.referansHoca || "").trim().toLocaleLowerCase("tr-TR");
  if (!ad) return 0;
  if (yolcu.referansOzelPrimUsd !== undefined) return Number(yolcu.referansOzelPrimUsd) || 0;
  const hoca = turYolculari.find(
    (u) =>
      (u.hocaMi || u.referansKisiMi) && u.adSoyad.trim().toLocaleLowerCase("tr-TR") === ad
  );
  if (hoca && hoca.hocaOzelPrimUsd !== undefined) return Number(hoca.hocaOzelPrimUsd) || 0;
  return tur.hocaPrimUsd !== undefined ? Number(tur.hocaPrimUsd) : 50;
};

const odaSayisiniTahminEt = (
  t: TurPaketi,
  yolcular: Umreci[],
  sehir: "mekke" | "medine"
): { adet: number; muafSayisi: number; kaynak: string; tahmini?: boolean } => {
  const yolcuMap = new Map(yolcular.map((u) => [String(u.id), u]));
  const otelMuafKisiler = yolcular.filter((u) => yolcuMuafSet(u).has("otel"));

  if (typeof window !== "undefined") {
    try {
      const key =
        sehir === "medine"
          ? "nurusiyah_odalar_v2_" + t.id + "_medine"
          : "nurusiyah_odalar_v2_" + t.id;
      const kayitli = localStorage.getItem(key);
      if (kayitli) {
        const parsed = JSON.parse(kayitli);
        if (Array.isArray(parsed)) {
          const doluOdalar = parsed.filter(
            (o: { uyeler?: { id?: number | string }[] }) =>
              Array.isArray(o?.uyeler) && o.uyeler.length > 0
          );
          if (doluOdalar.length > 0) {
            const ucretliOdalar = doluOdalar.filter(
              (o: { uyeler?: { id?: number | string }[] }) =>
                (o.uyeler || []).some((uye) => {
                  const gercek = yolcuMap.get(String(uye?.id));
                  return !gercek || !yolcuMuafSet(gercek).has("otel");
                })
            );
            const muafOda = doluOdalar.length - ucretliOdalar.length;
            return {
              adet: Math.max(1, ucretliOdalar.length),
              muafSayisi: muafOda,
              kaynak:
                muafOda > 0
                  ? doluOdalar.length + " odadan " + muafOda + " oda muaf"
                  : "Oda yerleşiminden",
            };
          }
        }
      }
    } catch (hata) {
      hataKaydet("Tur oda kaydı okunamadı (kasa hesabı)", hata);
    }
  }

  const ucretliYolcular = yolcular.filter(
    (u) => !yolcuMuafSet(u).has("otel")
  );
  if (ucretliYolcular.length > 0) {
    const tahmini = ucretliYolcular.reduce((acc, u) => {
      const bolen =
        u.odaTipi === "2 Kişilik" ? 2 : u.odaTipi === "4 Kişilik" ? 4 : 3;
      return acc + 1 / bolen;
    }, 0);
    return {
      adet: Math.max(1, Math.ceil(tahmini)),
      muafSayisi: otelMuafKisiler.length,
      kaynak:
        otelMuafKisiler.length > 0
          ? otelMuafKisiler.length + " kişi otelden muaf"
          : "Yolcu dağılımından",
      tahmini: true,
    };
  }

  return {
    adet: Math.max(1, Math.ceil((t.kontenjan || 3) / 3)),
    muafSayisi: 0,
    kaynak: "Kontenjandan tahmin",
  };
};

export const turMaliyetKalemleriniGetir = (
  t: TurPaketi | undefined,
  umreciler: Umreci[]
): TurMaliyetKalemi[] => {
  if (!t) return [];
  const yolcular = umreciler.filter((u) => u.turId === t.id);
  const toplamYolcu = yolcular.length;

  const ucretliKisiBul = (muafKey: string | null) => {
    if (toplamYolcu === 0) {
      return {
        adet: t.kontenjan || 0,
        muafSayisi: 0,
        kaynak: "Tur kontenjanı",
      };
    }
    if (!muafKey) {
      return {
        adet: toplamYolcu,
        muafSayisi: 0,
        kaynak: "Kayıtlı yolcu",
      };
    }
    const muafSayi = yolcular.filter((u) =>
      yolcuMuafSet(u).has(muafKey)
    ).length;
    const kalan = Math.max(0, toplamYolcu - muafSayi);
    return {
      adet: kalan,
      muafSayisi: muafSayi,
      kaynak:
        muafSayi > 0
          ? toplamYolcu + " yolcudan " + muafSayi + " muaf"
          : "Kayıtlı yolcu",
    };
  };

  const kalemler: TurMaliyetKalemi[] = [];

  if (t.mekkeGece > 0 && t.mekkeOdaGecelikSar > 0) {
    const mekkeOda = odaSayisiniTahminEt(t, yolcular, "mekke");
    kalemler.push({
      id: "mekke-otel",
      baslik: t.mekkeOtel
        ? "Mekke Otel (" + t.mekkeOtel + ")"
        : "Mekke Otel Ödemesi",
      kisaBaslik: "Mekke Otel",
      doviz: "SAR",
      hesapTipi: "oda",
      gece: t.mekkeGece,
      birimFiyat: t.mekkeOdaGecelikSar,
      varsayilanAdet: mekkeOda.adet,
      muafSayisi: mekkeOda.muafSayisi,
      adetKaynakNotu: mekkeOda.kaynak,
      odaTahmini: mekkeOda.tahmini,
      adetEtiketi: "Oda",
      ikonTipi: "otel",
      eslestir: (i) => {
        const metin = metinNorm(i.aciklama + " " + i.kategori);
        return (
          metin.includes("mekke") &&
          (metin.includes("otel") || metin.includes("gece"))
        );
      },
    });
  }

  if (t.medineGece > 0 && t.medineOdaGecelikSar > 0) {
    const medineOda = odaSayisiniTahminEt(t, yolcular, "medine");
    kalemler.push({
      id: "medine-otel",
      baslik: t.medineOtel
        ? "Medine Otel (" + t.medineOtel + ")"
        : "Medine Otel Ödemesi",
      kisaBaslik: "Medine Otel",
      doviz: "SAR",
      hesapTipi: "oda",
      gece: t.medineGece,
      birimFiyat: t.medineOdaGecelikSar,
      varsayilanAdet: medineOda.adet,
      muafSayisi: medineOda.muafSayisi,
      adetKaynakNotu: medineOda.kaynak,
      odaTahmini: medineOda.tahmini,
      adetEtiketi: "Oda",
      ikonTipi: "otel",
      eslestir: (i) => {
        const metin = metinNorm(i.aciklama + " " + i.kategori);
        return (
          metin.includes("medine") &&
          (metin.includes("otel") || metin.includes("gece"))
        );
      },
    });
  }

  if (t.ucakBiletiUsd > 0) {
    const ucakKisi = ucretliKisiBul("ucak");
    // Bebek tam bilet ödemez: uçak payı, bebek maliyetinden vize (120 $) çıkınca kalandır
    const bebekSayisi = yolcular.filter(
      (u) => u.yolcuTipi === "Bebek" && !yolcuMuafSet(u).has("ucak")
    ).length;
    const bebekUcakUsd = Math.max(0, (t.maliyetBebek ?? 220) - 120);
    const ucakKalemi: TurMaliyetKalemi = {
      id: "ucak-bileti",
      baslik: "Uçak Bileti",
      kisaBaslik: "Uçak Bileti",
      doviz: "USD",
      hesapTipi: "kisi",
      birimFiyat: t.ucakBiletiUsd,
      varsayilanAdet: ucakKisi.adet - bebekSayisi,
      muafSayisi: ucakKisi.muafSayisi,
      adetKaynakNotu: ucakKisi.kaynak,
      adetEtiketi: "Kişi",
      ikonTipi: "ucak",
      eslestir: (i) => {
        const metin = metinNorm(i.aciklama + " " + i.kategori);
        return metin.includes("ucak") || metin.includes("bilet");
      },
    };
    kalemler.push(ucakKalemi);
    if (bebekSayisi > 0 && bebekUcakUsd > 0) {
      kalemler.push({
        id: "ucak-bebek",
        baslik: "Bebek Uçak Bileti",
        kisaBaslik: "Bebek Uçak Bileti",
        doviz: "USD",
        hesapTipi: "kisi",
        birimFiyat: bebekUcakUsd,
        varsayilanAdet: bebekSayisi,
        muafSayisi: 0,
        adetKaynakNotu: "Kayıtlı bebek",
        adetEtiketi: "Bebek",
        ikonTipi: "ucak",
        anaKalem: ucakKalemi,
        eslestir: (i) => {
          const metin = metinNorm(i.aciklama + " " + i.kategori);
          return metin.includes("bebek") && (metin.includes("ucak") || metin.includes("bilet"));
        },
      });
    }
  }

  (t.kilitliEkstraGiderler || []).forEach((ek) => {
    const ekDoviz = ek.doviz || "USD";
    const ekTutar = Number(ek.orijinalTutar ?? ek.tutarUsd) || 0;
    if (ekTutar <= 0) return;
    const kafileToplamMi = ek.hesapTipi === "kafile-toplam";
    const muafKey = kafileToplamMi ? null : ekstraMuafAnahtari(ek.ad);
    const kisiBilgi = kafileToplamMi
      ? { adet: 1, muafSayisi: 0, kaynak: "Sabit toplam" }
      : ucretliKisiBul(muafKey);

    kalemler.push({
      id: "ekstra-" + ek.id,
      baslik: ek.ad,
      kisaBaslik: ek.ad,
      doviz: ekDoviz,
      hesapTipi: kafileToplamMi ? "sabit" : "kisi",
      birimFiyat: ekTutar,
      varsayilanAdet: kisiBilgi.adet,
      muafSayisi: kisiBilgi.muafSayisi,
      adetKaynakNotu: kisiBilgi.kaynak,
      adetEtiketi: kafileToplamMi ? "Toplam" : "Kişi",
      ikonTipi: "ekstra",
      eslestir: (i) => ekstraEslesirMi(ek.ad, i),
    });
  });

  const toplamPrim = yolcular.reduce(
    (acc, u) => acc + referansPrimiBul(u, t, yolcular),
    0
  );
  if (toplamPrim > 0) {
    kalemler.push({
      id: "hoca-prim",
      baslik: "Hoca & Referans Primleri",
      kisaBaslik: "Hoca & Referans Primleri",
      doviz: "USD",
      hesapTipi: "sabit",
      birimFiyat: toplamPrim,
      varsayilanAdet: 1,
      muafSayisi: 0,
      adetKaynakNotu: "Toplam hakediş",
      adetEtiketi: "Toplam",
      ikonTipi: "prim",
      eslestir: (i) => metinNorm(i.aciklama + " " + i.kategori).includes("prim"),
    });
  }

  return kalemler;
};

export const kalemHedefAdetBul = (
  turObj: TurPaketi,
  kalem: TurMaliyetKalemi,
  islemler: Islem[],
  kalemAdetleri: Record<string, number>
): number => {
  const anahtar = turObj.id + "_" + kalem.id;
  if (kalemAdetleri[anahtar] !== undefined) {
    return kalemAdetleri[anahtar];
  }
  const hedefNorm = metinNorm(turObj.ad);
  const kayitliIslem = islemler.find(
    (i) =>
      i.tip === "Gider" &&
      metinNorm(i.tur) === hedefNorm &&
      i.hedefAdet !== undefined &&
      (i.kalemId ? i.kalemId === kalem.id : kalem.eslestir(i))
  );
  if (kayitliIslem && kayitliIslem.hedefAdet !== undefined) {
    return kayitliIslem.hedefAdet;
  }
  if (
    kalem.anaKalem &&
    kalemHedefAdetBul(turObj, kalem.anaKalem, islemler, kalemAdetleri) >
      kalem.anaKalem.varsayilanAdet
  ) {
    return 0;
  }
  return kalem.varsayilanAdet;
};

export const kalemToplamHesapla = (kalem: TurMaliyetKalemi, adet: number): number => {
  if (kalem.hesapTipi === "oda") {
    return Number(((kalem.gece || 1) * kalem.birimFiyat * adet).toFixed(2));
  }
  if (kalem.hesapTipi === "kisi") {
    return Number((kalem.birimFiyat * adet).toFixed(2));
  }
  return Number(kalem.birimFiyat.toFixed(2));
};

// Bir turun gerçekleşen ve planlanan finans özeti (aktif kart + geçmiş tur satırı)
// Kasa ve tur Detaylar aynı sayıyı göstersin diye ikisi de yalnızca bunu kullanır.
export const turFinansHesapla = (
  t: TurPaketi,
  { umreciler, islemler, kalemAdetleri, tutariCevir }: TurFinansGirdisi
) => {
  const turYolculari = umreciler.filter((u) => u.turId === t.id);
  const ciro = beklenenCiroHesapla(t, turYolculari);
  const sozlesmeCiro = ciro.girilen;
  const tahsilEdilen = turYolculari.reduce(
    (a, b) => a + Number(b.odenenTutar || 0),
    0
  );
  // Kişi kişi: fiyatı girilmemiş birinin ödemesi başkasının borcunu azaltmaz
  const kalanAlacak = turYolculari.reduce(
    (a, b) =>
      a + (b.ucretsizMi ? 0 : Math.max(0, Number(b.toplamTutar || 0) - Number(b.odenenTutar || 0))),
    0
  );

  const hedefTurAdiNorm = metinNorm(t.ad);
  const turGiderIslemleri = islemler.filter(
    (i) =>
      i.tip === "Gider" &&
      metinNorm(i.tur) === hedefTurAdiNorm &&
      i.kategori !== "Ödeme İadesi"
  );
  const gercekKasaGideriUsd = Math.round(
    turGiderIslemleri.reduce(
      (a, b) => a + tutariCevir(b.tutar, b.doviz, "USD"),
      0
    )
  );

  const turKalemleri = turMaliyetKalemleriniGetir(t, umreciler);
  const eslesenIslemIds = new Set<number>();

  const kalemKarsilastirma: {
    id: string;
    ad: string;
    tur?: TurMaliyetKalemi["ikonTipi"];
    planlananUsd: number;
    odenenUsd: number;
    farkUsd: number;
    oncedenKapali?: boolean;
    planDisi?: boolean;
  }[] = [];

  if (turYolculari.length > 0) {
    turKalemleri.forEach((kalem) => {
      const eslesenler = turGiderIslemleri.filter(
        (i) =>
          !eslesenIslemIds.has(i.id) &&
          (i.kalemId ? i.kalemId === kalem.id : kalem.eslestir(i))
      );
      eslesenler.forEach((i) => eslesenIslemIds.add(i.id));

      const adet = kalemHedefAdetBul(t, kalem, islemler, kalemAdetleri);
      const beklenen = kalemToplamHesapla(kalem, adet);
      const planlananUsd = Math.round(
        tutariCevir(beklenen, kalem.doviz, "USD")
      );
      const oncedenKapali = eslesenler.some(
        (i) =>
          i.kasadanDusmedenKapandi ||
          (i.tutar === 0 && Boolean(i.kalemId))
      );
      const nakitOdenenUsd = Math.round(
        eslesenler.reduce(
          (acc, i) => acc + tutariCevir(i.tutar, i.doviz, "USD"),
          0
        )
      );
      const karsilananUsd = oncedenKapali
        ? Math.max(nakitOdenenUsd, planlananUsd)
        : nakitOdenenUsd;
      const hamFark = karsilananUsd - planlananUsd;
      const farkUsd = Math.abs(hamFark) <= 1 ? 0 : hamFark;

      kalemKarsilastirma.push({
        id: kalem.id,
        ad: kalem.kisaBaslik,
        tur: kalem.ikonTipi,
        planlananUsd,
        odenenUsd: karsilananUsd,
        farkUsd,
        oncedenKapali,
      });
    });
  }

  turGiderIslemleri.forEach((i) => {
    if (eslesenIslemIds.has(i.id)) return;
    const tutarUsd = Math.round(
      tutariCevir(i.tutar, i.doviz, "USD")
    );
    if (tutarUsd <= 0) return;
    kalemKarsilastirma.push({
      id: "ek-" + i.id,
      ad: i.aciklama || i.kategori || "Plan Dışı Gider",
      planlananUsd: 0,
      odenenUsd: tutarUsd,
      farkUsd: tutarUsd,
      planDisi: true,
    });
  });

  const siraliKarsilastirma = [...kalemKarsilastirma].sort(
    (a, b) => {
      const sira = (x: typeof a) =>
        x.farkUsd > 0 ? 0 : x.farkUsd < 0 ? 1 : 2;
      if (sira(a) !== sira(b)) return sira(a) - sira(b);
      return Math.abs(b.farkUsd) - Math.abs(a.farkUsd);
    }
  );

  const anlikNakitDurumu = tahsilEdilen - gercekKasaGideriUsd;
  const planlananButceMaliyeti = kalemKarsilastirma.reduce(
    (acc, k) => acc + k.planlananUsd,
    0
  );
  const toplamKarsilananGiderUsd = kalemKarsilastirma.reduce(
    (acc, k) => acc + k.odenenUsd,
    0
  );
  const oncedenKapananUsd = kalemKarsilastirma
    .filter((k) => k.oncedenKapali)
    .reduce((acc, k) => acc + k.odenenUsd, 0);
  const toplamAsimUsd = kalemKarsilastirma
    .filter((k) => k.farkUsd > 0)
    .reduce((acc, k) => acc + k.farkUsd, 0);
  const toplamKalanUsd = kalemKarsilastirma
    .filter((k) => k.farkUsd < 0)
    .reduce((acc, k) => acc + Math.abs(k.farkUsd), 0);
  // Maliyet bütün yolcuları kapsar; ciroya da fiyatı eksik olanlar tahminle katılır.
  // Hiç tahmin yapılamayan yolcu varsa kâr bilinmiyor sayılır (null).
  const beklenenSozlesme = ciro.girilen + ciro.tahmini;
  const hedeflenenButceKari =
    ciro.tahminsizYolcu > 0 ? null : beklenenSozlesme - planlananButceMaliyeti - toplamAsimUsd;

  const tahsilatYuzde =
    sozlesmeCiro > 0
      ? Math.min(
          100,
          Math.round((tahsilEdilen / sozlesmeCiro) * 100)
        )
      : 0;

  return {
    turYolculari,
    ciro,
    beklenenSozlesme,
    tahsilEdilen,
    kalanAlacak,
    gercekKasaGideriUsd,
    siraliKarsilastirma,
    anlikNakitDurumu,
    planlananButceMaliyeti,
    toplamKarsilananGiderUsd,
    oncedenKapananUsd,
    toplamAsimUsd,
    toplamKalanUsd,
    hedeflenenButceKari,
    odaTahmini: turKalemleri.some((k) => k.odaTahmini),
    tahsilatYuzde,
  };
};
