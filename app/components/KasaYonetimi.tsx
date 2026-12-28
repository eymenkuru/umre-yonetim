"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  PlusCircle,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Calendar,
  FileText,
  BarChart3,
  Archive,
  RotateCcw,
  Building2,
  Plane,
  Tag,
  Award,
  Minus,
  Plus,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  AlertTriangle,
  X,
} from "lucide-react";
import { TurPaketi, Umreci, turGecmisMi } from "./TurHesaplayici";
import OzelSecici from "./OzelSecici";
import {
  dovizCeviriciUret,
  kalemHedefAdetBul as hedefAdetBul,
  kalemToplamHesapla,
  metinNorm,
  turFinansHesapla as turFinansOrtak,
  turMaliyetKalemleriniGetir,
} from "../lib/turFinansi";
import type { TurMaliyetKalemi } from "../lib/turFinansi";
import { dovizSembolu, trSayi } from "../lib/bicim";
import { yeniId } from "../lib/kimlik";
import { KASA_DEGISTI } from "../lib/kasaKayitlari";
import { kasadaEksikTahsilatlar, tahsilatKaydiUret } from "../lib/kasaTahsilat";
import { hataKaydet } from "../lib/hataKaydi";
import { sayfaIstegiDinle } from "../lib/aramaHedefi";

import BildirimKutusu from "./BildirimKutusu";
import SilDugmesi from "./SilDugmesi";
export interface Islem {
  id: number;
  tarih: string;
  tip: "Gelir" | "Gider";
  kategori: string;
  aciklama: string;
  tur: string;
  tutar: number;
  doviz: "USD" | "SAR" | "TL";
  yontem: string;
  kalemId?: string;
  umreciId?: number;
  hedefAdet?: number;
  kasadanDusmedenKapandi?: boolean;
  arsivlendi?: boolean;
}

interface Props {
  turlar: TurPaketi[];
  umreciler?: Umreci[];
  varsayilanDoviz?: "USD" | "SAR" | "TL";
  usdKur?: number;
  sarKur?: number;
  usdSarKur?: number;
  sarTrySabit?: boolean;
  disAltSekme?: "rapor" | "hareketler" | "islem-ekle";
  onAltSekmeDegistir?: (sekme: "rapor" | "hareketler" | "islem-ekle") => void;
  onKasaGuncelle?: (guncelListe: Islem[]) => void;
  onKalemAdetGuncelle?: (guncel: Record<string, number>) => void;
}


export default function KasaYonetimi({
  turlar,
  umreciler = [],
  varsayilanDoviz = "USD",
  usdKur = 34.5,
  sarKur = 9.2,
  usdSarKur = 3.75,
  sarTrySabit = false,
  disAltSekme,
  onAltSekmeDegistir,
  onKasaGuncelle,
  onKalemAdetGuncelle,
}: Props) {
  const [yerelAltSekme, setYerelAltSekme] = useState<
    "rapor" | "hareketler" | "islem-ekle"
  >("rapor");
  const altSekme = disAltSekme ?? yerelAltSekme;

  const setAltSekme = (yeni: "rapor" | "hareketler" | "islem-ekle") => {
    setYerelAltSekme(yeni);
    if (onAltSekmeDegistir) onAltSekmeDegistir(yeni);
  };

  const [islemler, setIslemler] = useState<Islem[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const [arsivGoster, setArsivGoster] = useState(false);
  const [bildirim, setBildirim] = useState("");
  const [eksikTahsilatAcik, setEksikTahsilatAcik] = useState(false);
  const [acikFinansDetay, setAcikFinansDetay] = useState<
    Record<number, boolean>
  >({});
  const [gecmisTurlarAcik, setGecmisTurlarAcik] = useState(false);
  const [hareketTipFiltre, setHareketTipFiltre] = useState<
    "tumu" | "Gelir" | "Gider"
  >("tumu");
  const [duzenlenenIslem, setDuzenlenenIslem] = useState<Islem | null>(null);
  const [editTutarStr, setEditTutarStr] = useState<string>("");

  // Aramadan gelinen kayıt, açık kalmış bir filtrenin arkasında kalmasın
  useEffect(
    () =>
      sayfaIstegiDinle((istek) => {
        if (istek.sekme !== "kasa") return false;
        setHareketTipFiltre("tumu");
        if (istek.gizliyiGoster) setArsivGoster(true);
        return true;
      }),
    []
  );

  useEffect(() => {
    if (!duzenlenenIslem) return;
    const geriDinle = (e: Event) => {
      e.preventDefault();
      setDuzenlenenIslem(null);
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDuzenlenenIslem(null);
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [duzenlenenIslem]);

  const duzenlemeAc = (item: Islem) => {
    setDuzenlenenIslem({ ...item });
    setEditTutarStr(String(item.tutar));
  };

  const duzenlemeKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenlenenIslem || !duzenlenenIslem.aciklama.trim()) return;
    const temizTutar = Number(String(editTutarStr).replace(",", "."));
    if (isNaN(temizTutar) || temizTutar < 0) return;

    const guncel = islemler.map((item) =>
      item.id === duzenlenenIslem.id
        ? {
            ...duzenlenenIslem,
            aciklama: duzenlenenIslem.aciklama.trim(),
            kategori: duzenlenenIslem.kalemId
              ? duzenlenenIslem.kategori
              : duzenlenenIslem.yontem === "Tahsilat"
              ? "Umreci Tur Tahsilatı"
              : duzenlenenIslem.aciklama.trim(),
            tutar: temizTutar,
          }
        : item
    );
    kasaKaydetVeBildir(guncel);
    setDuzenlenenIslem(null);
    bildirimGoster("Kasa hareketi güncellendi ✓");
  };

  const kasaYolcuKaydiniKartlaEsitle = (
    eslesenIds: number[],
    hedefKartUsd: number,
    yolcuAdi: string,
    turAdi: string,
    umreciId?: number
  ) => {
    const idSet = new Set(eslesenIds);
    const ilkKayit = islemler.find((i) => idSet.has(i.id));
    if (!ilkKayit) return;
    const digerleri = islemler.filter((i) => !idSet.has(i.id));

    let guncel: Islem[];
    if (hedefKartUsd <= 0) {
      guncel = digerleri;
    } else {
      const duzeltilmis: Islem = {
        ...ilkKayit,
        tip: "Gelir",
        kategori: "Umreci Tur Tahsilatı",
        aciklama: yolcuAdi + " Tur Ödemesi",
        tur: turAdi,
        tutar: hedefKartUsd,
        doviz: "USD",
        yontem: "Tahsilat",
        umreciId: umreciId ?? ilkKayit.umreciId,
      };
      const ilkIdx = islemler.findIndex((i) => i.id === ilkKayit.id);
      const ekleIdx = Math.min(Math.max(0, ilkIdx), digerleri.length);
      guncel = [
        ...digerleri.slice(0, ekleIdx),
        duzeltilmis,
        ...digerleri.slice(ekleIdx),
      ];
    }

    kasaKaydetVeBildir(guncel);
    bildirimGoster(
      yolcuAdi +
        " kasa tahsilatı yolcu kartıyla (" +
        paraGoster(hedefKartUsd) + ") eşitlendi ✓"
    );
  };

  const [tip, setTip] = useState<"Gelir" | "Gider">("Gider");
  const [aciklama, setAciklama] = useState("");
  const [tur, setTur] = useState("");
  const [turSecimUyarisi, setTurSecimUyarisi] = useState(false);
  const [tutar, setTutar] = useState<string>("");
  const [doviz, setDoviz] = useState<"USD" | "SAR" | "TL">(varsayilanDoviz);
  const [yontem, setYontem] = useState("Nakit");

  const [seciliKalemId, setSeciliKalemId] = useState<string | null>(null);
  const [kalemAdetOverride, setKalemAdetOverride] = useState<
    Record<string, number>
  >(() => {
    if (typeof window === "undefined") return {};
    try {
      const kayitli = localStorage.getItem("nurusiyah_kalem_adet_v1");
      const parsed = kayitli ? JSON.parse(kayitli) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  });

  const onKasaGuncelleRef = useRef(onKasaGuncelle);
  const hazirTurAcilisRef = useRef<string | null>(null);
  const aciklamaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onKasaGuncelleRef.current = onKasaGuncelle;
  }, [onKasaGuncelle]);

  // Sadece "Gider İşle" kısayolundan gelindiyse turu doldur; kullanıcı yazarken asla sıfırlama
  useEffect(() => {
    if (altSekme === "islem-ekle" && hazirTurAcilisRef.current !== null) {
      const hazirTur = hazirTurAcilisRef.current;
      hazirTurAcilisRef.current = null;
      setTip("Gider");
      setTur(hazirTur);
      setSeciliKalemId(null);
      setAciklama("");
      setTutar("");
      setTurSecimUyarisi(false);
    }
  }, [altSekme]);

  useEffect(() => {
    const kayitli = localStorage.getItem("nurusiyah_kasa_v2");
    if (kayitli) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIslemler(JSON.parse(kayitli));
      } catch {
        setIslemler([]);
      }
    } else {
      setIslemler([]);
    }
    setYuklendi(true);

    const kasaDinle = (e: Event) => {
      const detay = (e as CustomEvent<Islem[]>).detail;
      if (Array.isArray(detay)) {
        setIslemler(detay);
        onKasaGuncelleRef.current?.(detay);
      } else {
        const guncel = localStorage.getItem("nurusiyah_kasa_v2");
        if (guncel) {
          try {
            const parsed = JSON.parse(guncel);
            if (Array.isArray(parsed)) {
              setIslemler(parsed);
              onKasaGuncelleRef.current?.(parsed);
            }
          } catch (hata) {
            hataKaydet("Başka pencereden gelen kasa kaydı okunamadı", hata);
          }
        }
      }
    };
    const kasaSenkronDinle = (e: Event) => {
      const detay = (e as CustomEvent<Islem[]>).detail;
      if (Array.isArray(detay)) {
        setIslemler(detay);
      } else {
        const guncel = localStorage.getItem("nurusiyah_kasa_v2");
        if (guncel) {
          try {
            const parsed = JSON.parse(guncel);
            if (Array.isArray(parsed)) setIslemler(parsed);
          } catch (hata) {
            hataKaydet("Kasa kaydı okunamadı", hata);
          }
        }
      }
    };

    const kalemAdetSenkronDinle = (e: Event) => {
      const detay = (e as CustomEvent<Record<string, number>>).detail;
      if (detay && typeof detay === "object") {
        setKalemAdetOverride(detay);
      }
    };

    window.addEventListener("nurusiyah:kasa-guncellendi", kasaDinle);
    window.addEventListener("nurusiyah:kasa-senkron", kasaSenkronDinle);
    window.addEventListener("nurusiyah:kalem-adet-senkron", kalemAdetSenkronDinle);
    return () => {
      window.removeEventListener("nurusiyah:kasa-guncellendi", kasaDinle);
      window.removeEventListener("nurusiyah:kasa-senkron", kasaSenkronDinle);
      window.removeEventListener(
        "nurusiyah:kalem-adet-senkron",
        kalemAdetSenkronDinle
      );
    };
  }, []);

  const bildirimGoster = (mesaj: string) => {
    setBildirim(mesaj);
    setTimeout(() => {
      setBildirim((mevcut) => (mevcut === mesaj ? "" : mevcut));
    }, 4000);
  };

  const kasaKaydetVeBildir = (yeniListe: Islem[]) => {
    setIslemler(yeniListe);
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
    window.dispatchEvent(new Event(KASA_DEGISTI));
    if (onKasaGuncelle) onKasaGuncelle(yeniListe);
  };

  const tutariCevir = dovizCeviriciUret({ usdKur, sarKur, usdSarKur, sarTrySabit });

  // Dolar tutarı, üst menüde seçili dövizle yazar
  const paraGoster = (usd: number): string =>
    `${trSayi(Math.round(tutariCevir(usd, "USD", varsayilanDoviz)))} ${dovizSembolu(varsayilanDoviz)}`;

  const seciliTurObj = turlar.find((t) => metinNorm(t.ad) === metinNorm(tur));

  const seciliTurKalemleri = turMaliyetKalemleriniGetir(seciliTurObj, umreciler);

  const kalemHedefAdetBul = (turObj: TurPaketi, kalem: TurMaliyetKalemi): number =>
    hedefAdetBul(turObj, kalem, islemler, kalemAdetOverride);

  const kalemOdenenBul = (
    kalem: TurMaliyetKalemi,
    turAdi: string
  ): number => {
    const hedefNorm = metinNorm(turAdi);
    const toplam = islemler
      .filter(
        (i) =>
          i.tip === "Gider" &&
          metinNorm(i.tur) === hedefNorm &&
          i.kategori !== "Ödeme İadesi" &&
          (i.kalemId ? i.kalemId === kalem.id : kalem.eslestir(i))
      )
      .reduce((acc, i) => acc + tutariCevir(i.tutar, i.doviz, kalem.doviz), 0);
    return Number(toplam.toFixed(2));
  };

  const kalemOncedenKapaliMi = (
    kalem: TurMaliyetKalemi,
    turAdi: string
  ): boolean => {
    const hedefNorm = metinNorm(turAdi);
    return islemler.some(
      (i) =>
        i.tip === "Gider" &&
        metinNorm(i.tur) === hedefNorm &&
        (i.kasadanDusmedenKapandi || (i.tutar === 0 && Boolean(i.kalemId))) &&
        (i.kalemId ? i.kalemId === kalem.id : kalem.eslestir(i))
    );
  };

  const kalemAciklamaUret = (kalem: TurMaliyetKalemi, adet: number): string => {
    if (kalem.hesapTipi === "oda") {
      return kalem.baslik + " (" + kalem.gece + " Gece × " + adet + " Oda)";
    }
    if (kalem.hesapTipi === "kisi") {
      return kalem.baslik + " (" + adet + " Kişi)";
    }
    return kalem.baslik;
  };

  const kalemUygula = (kalem: TurMaliyetKalemi, ozelAdet?: number) => {
    const adet =
      ozelAdet ??
      (seciliTurObj
        ? kalemHedefAdetBul(seciliTurObj, kalem)
        : kalem.varsayilanAdet);
    const beklenen = kalemToplamHesapla(kalem, adet);
    const odenen = seciliTurObj ? kalemOdenenBul(kalem, seciliTurObj.ad) : 0;
    const hamKalan = beklenen - odenen;
    const kalan = hamKalan <= 0.5 ? 0 : Number(hamKalan.toFixed(2));

    setSeciliKalemId(kalem.id);
    setTip("Gider");
    setDoviz(kalem.doviz);
    setAciklama(kalemAciklamaUret(kalem, adet));
    setTutar(String(kalan > 0 ? kalan : beklenen));
  };

  const kalemAdetDegistir = (kalem: TurMaliyetKalemi, yeniAdet: number) => {
    const temizAdet = Math.max(0, Math.round(yeniAdet || 0));
    if (seciliTurObj) {
      const anahtar = seciliTurObj.id + "_" + kalem.id;
      const guncel = { ...kalemAdetOverride, [anahtar]: temizAdet };
      setKalemAdetOverride(guncel);
      try {
        localStorage.setItem("nurusiyah_kalem_adet_v1", JSON.stringify(guncel));
      } catch (hata) {
        hataKaydet("Kalem adetleri kaydedilemedi", hata);
      }
      window.dispatchEvent(new Event(KASA_DEGISTI));
      onKalemAdetGuncelle?.(guncel);
    }
    kalemUygula(kalem, temizAdet);
  };

  const islemEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tur) {
      setTurSecimUyarisi(true);
      bildirimGoster(
        "Lütfen işlemin ait olduğu turu veya Genel İşletme'yi seçin."
      );
      return;
    }
    const tutarMetin = String(tutar).trim().replace(",", ".");
    const sayisalTutar = tutarMetin === "" ? NaN : Number(tutarMetin);
    const aktifKalem = seciliTurKalemleri.find((k) => k.id === seciliKalemId);
    const sifirlaKapat = Boolean(aktifKalem) && sayisalTutar === 0;

    if (
      !aciklama.trim() ||
      isNaN(sayisalTutar) ||
      sayisalTutar < 0 ||
      (sayisalTutar === 0 && !sifirlaKapat)
    ) {
      return;
    }

    const nihaiKategori = aktifKalem
      ? aktifKalem.kisaBaslik
      : aciklama.trim();

    const guncelHedefAdet =
      aktifKalem && seciliTurObj && aktifKalem.hesapTipi !== "sabit"
        ? kalemHedefAdetBul(seciliTurObj, aktifKalem)
        : undefined;

    const yeniIslem: Islem = {
      id: yeniId(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip,
      kategori: nihaiKategori,
      aciklama: aciklama.trim(),
      tur,
      tutar: sayisalTutar,
      doviz,
      yontem: sifirlaKapat ? "Önceden Ödendi" : yontem,
      kalemId: aktifKalem?.id,
      hedefAdet: guncelHedefAdet,
      kasadanDusmedenKapandi: sifirlaKapat || undefined,
      arsivlendi: false,
    };

    const guncel = [yeniIslem, ...islemler];
    kasaKaydetVeBildir(guncel);

    setAciklama("");
    setTutar("");
    setSeciliKalemId(null);
    setTurSecimUyarisi(false);
    bildirimGoster(
      sifirlaKapat
        ? '"' + yeniIslem.aciklama + '" önceden ödenmiş olarak kapatıldı ✓'
        : '"' + yeniIslem.aciklama + '" kasaya işlendi ✓'
    );
  };

  const listedenGizleArsivle = (id: number) => {
    const guncel = islemler.map((i) =>
      i.id === id ? { ...i, arsivlendi: true } : i
    );
    kasaKaydetVeBildir(guncel);
    bildirimGoster("Kayıt listeden gizlendi (Kasa bakiyesi korundu).");
  };

  const kasadanKaliciSil = (id: number) => {
    const guncel = islemler.filter((i) => i.id !== id);
    kasaKaydetVeBildir(guncel);
    bildirimGoster("Kayıt silindi ve tutar kasadan düşüldü.");
  };

  const tumGecmisiArsivle = () => {
    const guncel = islemler.map((i) => ({ ...i, arsivlendi: true }));
    kasaKaydetVeBildir(guncel);
    bildirimGoster("Geçmiş liste temizlendi. Net Kasa bakiyeniz korundu!");
  };

  const arsivdenGeriGetir = () => {
    const guncel = islemler.map((i) => ({ ...i, arsivlendi: false }));
    kasaKaydetVeBildir(guncel);
    setArsivGoster(false);
    bildirimGoster("Arşivlenen kayıtlar listeye geri yüklendi.");
  };

  const dovizSembol =
    varsayilanDoviz === "TL" ? "₺" : varsayilanDoviz === "SAR" ? "SAR" : "$";

  const paraSembolu = (d: "USD" | "SAR" | "TL") =>
    d === "TL" ? "₺" : d === "SAR" ? "SAR" : "$";

  const odemeIadesiMi = (i: Islem) =>
    i.tip === "Gider" && i.kategori === "Ödeme İadesi";

  const iadeToplamSecili = islemler
    .filter(odemeIadesiMi)
    .reduce((a, b) => a + tutariCevir(b.tutar, b.doviz, varsayilanDoviz), 0);

  const usdGelir = Math.round(
    islemler
      .filter((i) => i.tip === "Gelir")
      .reduce((a, b) => a + tutariCevir(b.tutar, b.doviz, varsayilanDoviz), 0) -
      iadeToplamSecili
  );
  const usdGider = Math.round(
    islemler
      .filter((i) => i.tip === "Gider" && !odemeIadesiMi(i))
      .reduce((a, b) => a + tutariCevir(b.tutar, b.doviz, varsayilanDoviz), 0)
  );
  const netUsd = usdGelir - usdGider;

  const gorunenIslemler = islemler.filter(
    (i) =>
      (arsivGoster ? true : !i.arsivlendi) &&
      (hareketTipFiltre === "tumu" ? true : i.tip === hareketTipFiltre)
  );
  const arsivliSayisi = islemler.filter((i) => i.arsivlendi).length;

  // 1. Tur Bağımsız (Genel İşletme) ve Tur İçi Manuel Ekstra Gelirler
  const bilinenTurAdlari = new Set(turlar.map((t) => metinNorm(t.ad)));
  const ekstraKasaHareketleri = islemler.filter((i) => {
    if (odemeIadesiMi(i)) return false;
    const bilinenTur = bilinenTurAdlari.has(metinNorm(i.tur));
    if (!bilinenTur) return true;
    return i.tip === "Gelir" && i.yontem !== "Tahsilat";
  });
  const ekstraGelirUsd = Math.round(
    ekstraKasaHareketleri
      .filter((i) => i.tip === "Gelir")
      .reduce((acc, i) => acc + tutariCevir(i.tutar, i.doviz, "USD"), 0)
  );
  const ekstraGiderUsd = Math.round(
    ekstraKasaHareketleri
      .filter((i) => i.tip === "Gider")
      .reduce((acc, i) => acc + tutariCevir(i.tutar, i.doviz, "USD"), 0)
  );
  const ekstraNetUsd = ekstraGelirUsd - ekstraGiderUsd;

  // 2. Hesap Hatası / Tutarsızlık Denetimi (Normalde hiç çıkmamalı)
  const tumTurlardanTahsilEdilenUsd = Math.round(
    turlar.reduce((acc, t) => {
      const yolcular = umreciler.filter((u) => u.turId === t.id);
      return acc + yolcular.reduce((s, u) => s + Number(u.odenenTutar || 0), 0);
    }, 0)
  );
  const kasaTahsilatNetUsd = Math.round(
    islemler
      .filter((i) => i.tip === "Gelir" && i.yontem === "Tahsilat")
      .reduce((a, b) => a + tutariCevir(b.tutar, b.doviz, "USD"), 0) -
      islemler
        .filter(odemeIadesiMi)
        .reduce((a, b) => a + tutariCevir(b.tutar, b.doviz, "USD"), 0)
  );
  const hesapHatasiFazlaUsd = kasaTahsilatNetUsd - tumTurlardanTahsilEdilenUsd;

  const hesapHataKayitlari: {
    id: string;
    anaIslem: Islem;
    eslesenIds: number[];
    turAdi: string;
    yolcuAdi: string;
    umreciId?: number;
    sebep: string;
    kartOdenenUsd: number;
    farkUsd: number;
    silinmisYolcuMu: boolean;
  }[] = [];

  turlar.forEach((t) => {
    const tNorm = metinNorm(t.ad);
    const yolcular = umreciler.filter((u) => u.turId === t.id);
    const turTahsilatKayitlari = islemler.filter(
      (i) =>
        metinNorm(i.tur) === tNorm &&
        ((i.tip === "Gelir" && i.yontem === "Tahsilat") || odemeIadesiMi(i))
    );

    const adCikar = (aciklamaMetin: string) =>
      (aciklamaMetin || "")
        .replace(/\s+Tur Ödemesi$/i, "")
        .replace(/\s+Ödeme Düzeltme \/ İade$/i, "")
        .trim();

    const kisiKasaMap = new Map<
      string,
      { ad: string; umreciId?: number; netUsd: number; islemler: Islem[] }
    >();

    turTahsilatKayitlari.forEach((i) => {
      const ad = adCikar(i.aciklama);
      const key =
        i.umreciId !== undefined ? "id-" + i.umreciId : "ad-" + metinNorm(ad);
      const mevcut = kisiKasaMap.get(key) || {
        ad,
        umreciId: i.umreciId,
        netUsd: 0,
        islemler: [],
      };
      const usdTutar = tutariCevir(i.tutar, i.doviz, "USD");
      mevcut.netUsd += i.tip === "Gelir" ? usdTutar : -usdTutar;
      mevcut.islemler.push(i);
      kisiKasaMap.set(key, mevcut);
    });

    kisiKasaMap.forEach((kayit, key) => {
      const eslesenYolcular =
        kayit.umreciId !== undefined
          ? yolcular.filter((u) => u.id === kayit.umreciId)
          : yolcular.filter((u) => metinNorm(u.adSoyad) === metinNorm(kayit.ad));

      const kartOdenen = Math.round(
        eslesenYolcular.reduce((acc, u) => acc + Number(u.odenenTutar || 0), 0)
      );
      const kasaNet = Math.round(kayit.netUsd);
      const fark = kasaNet - kartOdenen;

      if (eslesenYolcular.length === 0 && Math.abs(kasaNet) > 0) {
        hesapHataKayitlari.push({
          id: "hata-yetim-" + t.id + "-" + key,
          anaIslem: kayit.islemler[0],
          eslesenIds: kayit.islemler.map((x) => x.id),
          turAdi: t.ad,
          yolcuAdi: kayit.ad || kayit.islemler[0].aciklama,
          sebep:
            "Bu tahsilat kaydına ait yolcu turda bulunamadı (silinmiş veya başka tura taşınmış)",
          kartOdenenUsd: 0,
          farkUsd: kasaNet,
          silinmisYolcuMu: true,
        });
      } else if (Math.abs(fark) > 1) {
        hesapHataKayitlari.push({
          id: "hata-fark-" + t.id + "-" + key,
          anaIslem: kayit.islemler[0],
          eslesenIds: kayit.islemler.map((x) => x.id),
          turAdi: t.ad,
          yolcuAdi: eslesenYolcular[0]?.adSoyad || kayit.ad,
          umreciId: eslesenYolcular[0]?.id,
          sebep:
            "Kasada " +
            paraGoster(kasaNet) + " kayıtlı, yolcu kartında " +
            paraGoster(kartOdenen) + " görünüyor",
          kartOdenenUsd: kartOdenen,
          farkUsd: fark,
          silinmisYolcuMu: false,
        });
      }
    });
  });

  const hesapHatasiVarMi =
    hesapHataKayitlari.length > 0 || hesapHatasiFazlaUsd > 1;

  // Hesap ortak dosyada: tur Detaylar sayfası da aynısını kullanır
  const turFinansHesapla = (t: TurPaketi) =>
    turFinansOrtak(t, { umreciler, islemler, kalemAdetleri: kalemAdetOverride, tutariCevir });

  const aktifTurlar = turlar.filter((t) => !turGecmisMi(t));
  const gecmisTurlar = turlar
    .filter((t) => turGecmisMi(t))
    .sort((a, b) => (b.baslangicTarihi || "").localeCompare(a.baslangicTarihi || ""));

  // Yolcu kartında ödendi görünen ama kasaya hiç işlenmemiş ödemeler (ör. eski Excel aktarımları)
  const eksikTahsilatlar = kasadaEksikTahsilatlar(islemler, turlar, umreciler);
  const devirKaydiVar = islemler.some((i) => i.yontem === "Devir");

  const eksikTahsilatlariIsle = (grup: (typeof eksikTahsilatlar)[number]) => {
    const kayitlar = grup.yolcular.map((u) =>
      tahsilatKaydiUret(u, grup.tur.ad, Number(u.odenenTutar))
    );
    kasaKaydetVeBildir([...kayitlar, ...islemler]);
    bildirimGoster(
      kayitlar.length + " ödeme (" + paraGoster(grup.toplamUsd) + ") kasaya işlendi ✓"
    );
  };

  if (!yuklendi) return null;

  // Kasa hareketleri bilgisayarda tablo, telefonda kısa satır olarak yazılır; ikisi de bunları kullanır
  const hareketTutari = (item: Islem) =>
    item.tutar === 0
      ? "0 " + item.doviz + " (Önceden)"
      : (item.tip === "Gelir" ? "+" : "-") + trSayi(item.tutar) + " " + item.doviz;
  const hareketDugmeleri = (item: Islem) => (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => duzenlemeAc(item)}
        className="text-stone-400 hover:text-stone-800 transition p-1.5 rounded-lg hover:bg-stone-100"
        title="Kaydı Düzenle"
      >
        <Edit3 className="w-4 h-4" />
      </button>
      <SilDugmesi
        title="Kaydı Sil veya Gizle"
        soru={
          <>
            <strong>{item.aciklama}</strong> kasadan silinsin mi?
          </>
        }
        aciklama="Silince tutar kasadan düşer. Gizleyince yalnızca listeden kalkar."
        digerSecenek={{ etiket: "Gizle", onClick: () => listedenGizleArsivle(item.id) }}
        onOnayla={() => kasadanKaliciSil(item.id)}
        className="text-stone-400 hover:text-red-600 transition p-1.5 rounded-lg hover:bg-red-50"
      >
        <Trash2 className="w-4 h-4" />
      </SilDugmesi>
    </div>
  );

  return (
    <div className="space-y-4">
      {duzenlenenIslem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onPointerDown={(e) => {
              e.currentTarget.dataset.backdropDown =
                e.target === e.currentTarget ? "1" : "0";
            }}
            onClick={(e) => {
              const disardanBasildi = e.currentTarget.dataset.backdropDown === "1";
              e.currentTarget.dataset.backdropDown = "0";
              if (e.target === e.currentTarget && (disardanBasildi || e.detail === 0)) {
                setDuzenlenenIslem(null);
              }
            }}
            className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          >
            <form
              onSubmit={duzenlemeKaydet}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden animate-ns-pop"
            >
              <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-stone-900">
                  Kasa Hareketi Düzenle
                </span>
                <button
                  type="button"
                  onClick={() => setDuzenlenenIslem(null)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      İşlem Türü
                    </label>
                    <div className="grid grid-cols-2 gap-1 h-9">
                      <button
                        type="button"
                        onClick={() =>
                          setDuzenlenenIslem({
                            ...duzenlenenIslem,
                            tip: "Gider",
                          })
                        }
                        className={
                          "touch-manipulation rounded-xl font-bold border transition " +
                          (duzenlenenIslem.tip === "Gider"
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                            : "bg-stone-50 text-stone-600 border-stone-200")
                        }
                      >
                        - Gider
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDuzenlenenIslem({
                            ...duzenlenenIslem,
                            tip: "Gelir",
                          })
                        }
                        className={
                          "touch-manipulation rounded-xl font-bold border transition " +
                          (duzenlenenIslem.tip === "Gelir"
                            ? "bg-emerald-700 text-white border-emerald-700"
                            : "bg-stone-50 text-stone-600 border-stone-200")
                        }
                      >
                        + Gelir
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Tarih
                    </label>
                    <input
                      type="text"
                      value={duzenlenenIslem.tarih}
                      onChange={(e) =>
                        setDuzenlenenIslem({
                          ...duzenlenenIslem,
                          tarih: e.target.value,
                        })
                      }
                      className="w-full h-9 border border-stone-300 rounded-xl px-3 font-mono bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                    İlgili Tur / Kafile
                  </label>
                  <OzelSecici
                    compact={true}
                    secenekler={[
                      {
                        value: "Genel İşletme (Tur Bağımsız)",
                        label: "Genel İşletme (Tur Bağımsız)",
                      },
                      ...Array.from(
                        new Set([
                          ...aktifTurlar.map((t) => t.ad),
                          ...(duzenlenenIslem.tur ? [duzenlenenIslem.tur] : []),
                        ])
                      ).map((ad) => ({ value: ad, label: ad })),
                    ]}
                    seciliDeger={duzenlenenIslem.tur}
                    onDegistir={(val) =>
                      setDuzenlenenIslem({ ...duzenlenenIslem, tur: val })
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                    Açıklama
                  </label>
                  <input
                    type="text"
                    required
                    value={duzenlenenIslem.aciklama}
                    onChange={(e) =>
                      setDuzenlenenIslem({
                        ...duzenlenenIslem,
                        aciklama: e.target.value,
                      })
                    }
                    className="w-full h-9 border border-stone-300 rounded-xl px-3 font-semibold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                  />
                </div>

                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-5">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Tutar
                    </label>
                    <input
                      type="number"
                      step="any"
                      min={0}
                      required
                      value={editTutarStr}
                      onChange={(e) => setEditTutarStr(e.target.value)}
                      className="w-full h-9 border border-stone-300 rounded-xl px-3 font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Döviz
                    </label>
                    <OzelSecici
                      compact={true}
                      secenekler={[
                        { value: "USD", label: "USD" },
                        { value: "SAR", label: "SAR" },
                        { value: "TL", label: "TL" },
                      ]}
                      seciliDeger={duzenlenenIslem.doviz}
                      onDegistir={(val) =>
                        setDuzenlenenIslem({
                          ...duzenlenenIslem,
                          doviz: val as "USD" | "SAR" | "TL",
                        })
                      }
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                      Yöntem
                    </label>
                    <OzelSecici
                      compact={true}
                      secenekler={Array.from(
                        new Set([
                          "Nakit",
                          "Havale / EFT",
                          "Kredi Kartı",
                          "Tahsilat",
                          "Önceden Ödendi",
                          "Devir",
                          ...(duzenlenenIslem.yontem
                            ? [duzenlenenIslem.yontem]
                            : []),
                        ])
                      ).map((y) => ({ value: y, label: y }))}
                      seciliDeger={duzenlenenIslem.yontem}
                      onDegistir={(val) =>
                        setDuzenlenenIslem({ ...duzenlenenIslem, yontem: val })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDuzenlenenIslem(null)}
                  className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-zinc-800 transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  Kaydet
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      <BildirimKutusu
          mesaj={bildirim}
          eylem={
            altSekme === "islem-ekle"
              ? {
                  etiket: "Hareketler →",
                  onClick: () => {
                    setBildirim("");
                    setAltSekme("hareketler");
                  },
                }
              : undefined
          }
          onKapat={() => setBildirim("")}
        />

      {/* 3 ANA FİNANS ÖZET KARTI (FİİLİ KASA) */}
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <div className="bg-[#141416] text-white p-3 md:p-4 rounded-2xl border border-zinc-800 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-[var(--ns-accent,#DFB468)] font-semibold truncate">
              Kasadaki Para
            </p>
            <p className="text-sm md:text-xl font-bold text-white mt-0.5 truncate">
              {trSayi(netUsd)} {dovizSembol}
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent,#DFB468)] border border-[var(--ns-accent,#DFB468)]/30 rounded-xl shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 md:p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-stone-500 font-semibold truncate">
              Kasaya Giren
            </p>
            <p className="text-sm md:text-xl font-bold text-emerald-700 mt-0.5 truncate">
              +{trSayi(usdGelir)} {dovizSembol}
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 md:p-4 rounded-2xl border border-stone-200 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] md:text-xs text-stone-500 font-semibold truncate">
              Kasadan Çıkan
            </p>
            <p className="text-sm md:text-xl font-bold text-red-700 mt-0.5 truncate">
              -{trSayi(usdGider)} {dovizSembol}
            </p>
          </div>
          <div className="hidden sm:flex p-2 bg-red-50 text-red-700 border border-red-200 rounded-xl shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* TEK SATIRDA 3'LÜ SEKME SEÇİCİ */}
      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setAltSekme("rapor")}
          className={
            "touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition " +
            (altSekme === "rapor"
              ? "bg-[#141416] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <BarChart3
            className={
              "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 " +
              (altSekme === "rapor" ? "text-[var(--ns-accent,#DFB468)]" : "")
            }
          />
          <span className="truncate">Tur Finans</span>
        </button>

        <button
          type="button"
          onClick={() => setAltSekme("hareketler")}
          className={
            "touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition " +
            (altSekme === "hareketler"
              ? "ns-grad-btn shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Hareketler</span>
        </button>

        <button
          type="button"
          onClick={() => setAltSekme("islem-ekle")}
          className={
            "touch-manipulation flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] sm:text-xs md:text-sm font-bold transition " +
            (altSekme === "islem-ekle"
              ? "bg-[#141416] text-white shadow-xs"
              : "text-stone-600 hover:bg-stone-100")
          }
        >
          <PlusCircle
            className={
              "w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 " +
              (altSekme === "islem-ekle" ? "text-[var(--ns-accent,#DFB468)]" : "")
            }
          />
          <span className="truncate">+ İşlem Ekle</span>
        </button>
      </div>

      {altSekme === "rapor" && (
        <div className="space-y-4 md:space-y-5 animate-ns-enter">
          <div className="bg-white p-3 md:p-7 rounded-2xl border border-stone-200 shadow-sm space-y-3 md:space-y-5">
            <div className="md:border-b border-stone-100 px-1 md:px-0 md:pb-3">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5">
                <div className="min-w-0">
                  <h3 className="font-bold text-stone-900 text-sm md:text-lg">
                    Turların Gelir, Gider ve Kârı
                  </h3>
                </div>
                {eksikTahsilatlar.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEksikTahsilatAcik((p) => !p)}
                    aria-expanded={eksikTahsilatAcik}
                    className="touch-manipulation h-8 px-3 rounded-full border border-stone-200 bg-white hover:bg-stone-50 inline-flex items-center gap-2 text-[11px] font-semibold text-stone-600 transition"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--ns-accent,#DFB468)] shrink-0" />
                    {eksikTahsilatlar.reduce((acc, g) => acc + g.yolcular.length, 0)} ödeme kasaya
                    işlenmemiş
                    <ChevronDown
                      className={
                        "w-3.5 h-3.5 text-stone-400 shrink-0 transition-transform " +
                        (eksikTahsilatAcik ? "rotate-180" : "")
                      }
                    />
                  </button>
                )}
              </div>

              {eksikTahsilatlar.length > 0 && eksikTahsilatAcik && (
                <div className="mt-3 rounded-xl border border-stone-200 divide-y divide-stone-100 animate-ns-enter">
                  <p className="px-3.5 py-2.5 text-[11px] text-stone-500">
                    Yolcu kartında ödendi görünüyor, kasa hareketi yok.
                    {devirKaydiVar &&
                      " Devir bakiyesine dahilse işlemeyin, kasada iki kez sayılır."}
                  </p>
                  {eksikTahsilatlar.map((g) => (
                    <div
                      key={g.tur.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-900 truncate">
                          {g.tur.ad}
                          <span className="ml-2 font-semibold text-stone-500 tabular-nums">
                            {paraGoster(g.toplamUsd)}
                          </span>
                        </p>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          {g.yolcular.map((u) => u.adSoyad).join(", ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => eksikTahsilatlariIsle(g)}
                        className="touch-manipulation h-8 px-3 rounded-lg border border-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-text,#9E7538)] hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[11px] font-bold shrink-0 transition"
                      >
                        Kasaya İşle
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 items-start">
              {aktifTurlar.length === 0 && (
                <p className="md:col-span-2 text-xs text-stone-500 text-center py-6">
                  Devam eden veya yaklaşan tur bulunmuyor.
                </p>
              )}
              {aktifTurlar.map((t) => {
                const {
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
                  tahsilatYuzde,
                } = turFinansHesapla(t);
                const detayAcik = Boolean(acikFinansDetay[t.id]);

                return (
                  <div
                    key={t.id}
                    className="ns-kasa-tur px-3.5 py-3 md:p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs hover:border-[var(--ns-accent,#DFB468)] transition-colors"
                  >
                    <div className="pb-2.5 md:pb-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-bold text-stone-900 text-sm md:text-base truncate uppercase">
                          {t.ad.toLocaleUpperCase("tr-TR")}
                        </h4>
                        <p className="text-[11px] md:text-xs text-stone-500 mt-0.5">
                          {turYolculari.length} / {t.kontenjan}
                          <span className="hidden sm:inline"> Kayıtlı</span> Yolcu • Gidiş:{" "}
                          {(t.baslangicTarihi || "").split("-").reverse().join("/")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          hazirTurAcilisRef.current = t.ad;
                          setAltSekme("islem-ekle");
                        }}
                        className="touch-manipulation inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] text-[11px] font-bold shrink-0 transition"
                      >
                        <span>Gider İşle</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    {/* GRUP 1: GERÇEKLEŞEN (FİİLİ KASA) */}
                    <div className="py-2.5 md:py-4 border-t border-stone-200">
                      <div className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="font-semibold text-stone-800">
                          Şu Ana Kadar
                        </span>
                        {oncedenKapananUsd > 0 && (
                          <span className="text-stone-500 tabular-nums whitespace-nowrap">
                            +{paraGoster(oncedenKapananUsd)} önceden
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 md:mt-3 grid grid-cols-3">
                        {[
                          {
                            ad: "Tahsil Edilen",
                            deger: `${tahsilEdilen > 0 ? "+" : ""}${paraGoster(tahsilEdilen)}`,
                            renk: tahsilEdilen > 0 ? "text-emerald-700" : "text-stone-900",
                          },
                          {
                            ad: "Ödenen Gider",
                            deger: `${gercekKasaGideriUsd > 0 ? "-" : ""}${paraGoster(gercekKasaGideriUsd)}`,
                            renk: gercekKasaGideriUsd > 0 ? "text-red-600" : "text-stone-900",
                          },
                          {
                            ad: "Anlık Nakit",
                            deger: `${anlikNakitDurumu > 0 ? "+" : ""}${paraGoster(anlikNakitDurumu)}`,
                            renk:
                              anlikNakitDurumu > 0
                                ? "text-emerald-700"
                                : anlikNakitDurumu < 0
                                ? "text-red-600"
                                : "text-stone-900",
                          },
                        ].map((k, i) => (
                          <div
                            key={k.ad}
                            className={
                              "min-w-0 " +
                              (i === 0 ? "pr-2" : "pl-3 sm:pl-4 pr-1 border-l border-stone-200")
                            }
                          >
                            <p className="text-[11px] md:text-xs text-stone-500">{k.ad}</p>
                            <p
                              className={
                                "mt-0.5 md:mt-1 text-sm sm:text-base font-bold tracking-tight tabular-nums whitespace-nowrap " +
                                k.renk
                              }
                            >
                              {k.deger}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* GRUP 2: PLANLANAN & BEKLENEN */}
                    <div className="py-2.5 md:py-4 border-t border-stone-200">
                      <p className="text-xs font-semibold text-stone-800">
                        Tur Sonunda Beklenen
                      </p>
                      <div className="mt-1.5 md:mt-3 flex gap-4 sm:gap-6">
                        <div className="w-[38%] sm:w-[42%] shrink-0">
                          <p className="text-[11px] md:text-xs text-stone-500">Öngörülen Net Kâr</p>
                          <p
                            className={
                              "mt-0.5 md:mt-1 text-xl md:text-2xl font-bold tracking-tight tabular-nums whitespace-nowrap " +
                              (hedeflenenButceKari === null
                                ? "text-stone-400"
                                : hedeflenenButceKari >= 0
                                ? "text-emerald-700"
                                : "text-red-600")
                            }
                          >
                            {hedeflenenButceKari === null
                              ? "—"
                              : `${hedeflenenButceKari > 0 ? "+" : ""}${paraGoster(hedeflenenButceKari)}`}
                          </p>
                        </div>
                        <dl className="flex-1 min-w-0 space-y-1 md:space-y-1.5 text-[11px] md:text-xs text-stone-500 tabular-nums">
                          {[
                            {
                              ad: ciro.tahminiYolcu > 0 ? "Beklenen Sözleşme" : "Toplam Sözleşme",
                              deger: beklenenSozlesme > 0 ? beklenenSozlesme : null,
                            },
                            { ad: "Planlanan Maliyet", deger: planlananButceMaliyeti },
                            ...(toplamAsimUsd > 0
                              ? [{ ad: "Plan üstü gider", deger: toplamAsimUsd }]
                              : []),
                            { ad: "Kalan Alacak", deger: kalanAlacak },
                          ].map((r) => (
                            <div key={r.ad} className="flex justify-between gap-3">
                              <dt>{r.ad}</dt>
                              <dd className="font-semibold text-stone-800 whitespace-nowrap">
                                {r.deger === null ? "—" : `${paraGoster(r.deger)}`}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                        {(ciro.tahminiYolcu > 0 || ciro.tahminsizYolcu > 0) && (
                          <p className="ns-kasa-tahmin mt-2 md:mt-3 text-[11px] md:text-xs leading-relaxed text-stone-500">
                            {ciro.tahminiYolcu > 0 && (
                              <>
                                <span className="font-semibold text-stone-700">
                                  {ciro.tahminiYolcu} yolcunun fiyatı eksik
                                </span>
                                , tahmin edildi. Fiyatı girilen: {paraGoster(ciro.girilen)}.{" "}
                              </>
                            )}
                            {ciro.tahminsizYolcu > 0 && (
                              <>
                                <span className="font-semibold text-stone-700">
                                  {ciro.tahminsizYolcu} yolcunun fiyatı bilinmiyor
                                </span>
                                , tura oda fiyatlarını girince kâr hesaplanır.
                              </>
                            )}
                          </p>
                        )}
                    </div>

                    {/* PLANLANAN VE GİRİLEN GİDERLER */}
                    <div className="border-t border-stone-200">
                          <button
                            type="button"
                            onClick={() =>
                              setAcikFinansDetay((prev) => ({
                                ...prev,
                                [t.id]: !prev[t.id],
                              }))
                            }
                            aria-expanded={detayAcik}
                            className="touch-manipulation w-full py-2.5 md:py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-stone-800 block">
                                {toplamAsimUsd > 0 && toplamKalanUsd > 0
                                  ? "Aşan ve Kalan Giderler"
                                  : toplamAsimUsd > 0
                                  ? "Planlanan Bütçe Aşıldı"
                                  : toplamKalanUsd > 0
                                  ? "Kalan Ödemeler"
                                  : "Planlanan Tüm Maliyetler Ödendi"}
                              </span>
                              <span className="text-[11px] md:text-xs text-stone-500 block mt-0.5">
                                {toplamAsimUsd > 0 && toplamKalanUsd > 0
                                  ? "+" +
                                    paraGoster(toplamAsimUsd) + " aşım • " +
                                    paraGoster(toplamKalanUsd) + " ödenmedi (kalem detayı)"
                                  : toplamAsimUsd > 0
                                  ? "Planlanan " +
                                    paraGoster(planlananButceMaliyeti) + " yerine " +
                                    paraGoster(toplamKarsilananGiderUsd) + " işlendi (detayı gör)"
                                  : toplamKalanUsd > 0
                                  ? "Bütçeden " +
                                    paraGoster(toplamKarsilananGiderUsd) + " karşılandı (detayı gör)"
                                  : "Tüm kalemler planlanan tutarla eşleşti"}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={
                                  "font-bold text-sm tabular-nums whitespace-nowrap " +
                                  (toplamAsimUsd > 0
                                    ? "text-red-600"
                                    : toplamKalanUsd > 0
                                    ? "text-stone-800"
                                    : "text-emerald-700")
                                }
                              >
                                {toplamAsimUsd > 0
                                  ? "+" +
                                    paraGoster(toplamAsimUsd) + " aşım"
                                  : toplamKalanUsd > 0
                                  ? paraGoster(toplamKalanUsd) + " kaldı"
                                  : "Tamam ✓"}
                              </span>
                              {detayAcik ? (
                                <ChevronUp className="w-3.5 h-3.5 text-stone-400" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                              )}
                            </div>
                          </button>

                          {detayAcik && (
                            <div className="pb-3 divide-y divide-stone-100">
                              {siraliKarsilastirma.length === 0 ? (
                                <p className="text-xs text-stone-500 py-2">
                                  Henüz kıyaslanacak maliyet kalemi yok.
                                </p>
                              ) : (
                                siraliKarsilastirma.map((k) => (
                                  <div
                                    key={k.id}
                                    className="flex items-center justify-between gap-3 text-xs py-2"
                                  >
                                    <div className="min-w-0">
                                      <span className="font-semibold text-stone-800 block truncate">
                                        {k.ad}
                                        {k.planDisi && (
                                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[9.5px] font-bold">
                                            Plan Dışı
                                          </span>
                                        )}
                                      </span>
                                      <span className="mt-0.5 block text-xs text-stone-500 tabular-nums">
                                        Plan: {paraGoster(k.planlananUsd)} • Girilen:{" "}
                                        {paraGoster(k.odenenUsd)}
                                      </span>
                                    </div>

                                    <span
                                      className={
                                        "font-bold tabular-nums whitespace-nowrap shrink-0 " +
                                        (k.farkUsd > 0
                                          ? "text-red-600"
                                          : k.farkUsd < 0
                                          ? "text-stone-500"
                                          : "text-emerald-600")
                                      }
                                    >
                                      {k.farkUsd > 0
                                        ? "+" +
                                          paraGoster(k.farkUsd) + " aşım"
                                        : k.farkUsd < 0
                                        ? paraGoster(Math.abs(k.farkUsd)) + " kaldı"
                                        : k.oncedenKapali
                                        ? "Önceden ✓"
                                        : "Tamam ✓"}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                    </div>

                    <div className="pt-2.5 md:pt-4 md:pb-1 border-t border-stone-200 flex md:flex-wrap items-center md:justify-between gap-x-3 md:gap-y-2 text-[11px] md:text-xs">
                      <span className="text-stone-500 whitespace-nowrap">Tahsilat İlerlemesi</span>
                      <span className="order-3 md:order-none font-semibold text-stone-800 tabular-nums">
                        %{tahsilatYuzde}
                      </span>
                      <div className="flex-1 md:flex-none md:w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--ns-accent,#DFB468)] rounded-full transition-all duration-300"
                          style={{ width: tahsilatYuzde + "%" }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {gecmisTurlar.length > 0 && (
              <div className="border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => setGecmisTurlarAcik((p) => !p)}
                  aria-expanded={gecmisTurlarAcik}
                  className="touch-manipulation w-full flex items-center justify-between gap-2 py-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Archive className="w-3.5 h-3.5" />
                    Geçmiş Turlar ({gecmisTurlar.length})
                  </span>
                  {gecmisTurlarAcik ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {gecmisTurlarAcik && (
                  <div className="mt-2 rounded-xl border border-stone-200 divide-y divide-stone-200 overflow-hidden">
                    {gecmisTurlar.map((t) => {
                      const f = turFinansHesapla(t);
                      const netKar = f.tahsilEdilen - f.toplamKarsilananGiderUsd;
                      return (
                        <div
                          key={t.id}
                          className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-stone-800 truncate">{t.ad}</p>
                            <p className="text-[11px] text-stone-500">
                              {t.baslangicTarihi.split("-").reverse().join("/")} •{" "}
                              {f.turYolculari.length} yolcu
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500">
                            <span>
                              Tahsilat{" "}
                              <strong className="text-emerald-700">
                                {paraGoster(f.tahsilEdilen)}
                              </strong>
                            </span>
                            <span>
                              Gider{" "}
                              <strong className="text-red-600">
                                {paraGoster(f.toplamKarsilananGiderUsd)}
                              </strong>
                            </span>
                            {f.kalanAlacak > 0 && (
                              <span>
                                Alacak{" "}
                                <strong className="text-amber-700">
                                  {paraGoster(f.kalanAlacak)}
                                </strong>
                              </span>
                            )}
                            <span>
                              Net{" "}
                              <strong
                                className={netKar >= 0 ? "text-stone-900" : "text-red-600"}
                              >
                                {paraGoster(netKar)}
                              </strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* HESAPTA HATA / TUTARSIZLIK UYARISI (NORMALDE HİÇ GÖRÜNMEZ) */}
          {hesapHatasiVarMi && (
            <div className="bg-red-50/70 p-5 md:p-6 rounded-2xl border-2 border-red-300 shadow-sm space-y-3.5 animate-ns-pop">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-red-200/80 pb-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-600 block">
                      Hesap Tutarsızlığı Uyarısı
                    </span>
                    <h3 className="font-bold text-red-950 text-sm md:text-base">
                      Hesapta bir hata var — lütfen aşağıdakileri düzeltin
                    </h3>
                    <p className="text-xs text-red-800/90 mt-0.5">
                      Yolcu kartlarındaki tahsilat toplamı ile kasadaki tahsilat
                      kayıtları birbiriyle uyuşmuyor.
                    </p>
                  </div>
                </div>
                {hesapHatasiFazlaUsd > 1 && (
                  <span className="px-2.5 py-1 rounded-xl bg-red-600 text-white font-mono text-xs font-bold shrink-0">
                    +{paraGoster(hesapHatasiFazlaUsd)} Fazla
                  </span>
                )}
              </div>

              {hesapHataKayitlari.length === 0 ? (
                <div className="p-3 rounded-xl bg-white border border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs text-red-900">
                  <span>
                    Kasadaki toplam tahsilat, aktif turlardaki yolcu
                    tahsilatlarından{" "}
                    <strong>
                      {paraGoster(hesapHatasiFazlaUsd)}
                    </strong>{" "}
                    daha fazla görünüyor. Silinmiş bir tur veya arşivli tahsilat
                    kaydını kontrol edin.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHareketTipFiltre("Gelir");
                      setArsivGoster(true);
                      setAltSekme("hareketler");
                    }}
                    className="touch-manipulation px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] shrink-0"
                  >
                    Gelirleri İncele →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {hesapHataKayitlari.map((h) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl bg-white border border-red-200 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-stone-900 truncate">
                          {h.yolcuAdi}{" "}
                          <span className="text-[11px] font-mono text-red-600 ml-1">
                            ({h.farkUsd > 0 ? "+" : ""}
                            {paraGoster(h.farkUsd)} fark)
                          </span>
                        </p>
                        <p className="text-[11px] text-stone-600 mt-0.5">
                          {h.turAdi} — {h.sebep}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!h.silinmisYolcuMu && (
                          <button
                            type="button"
                            onClick={() =>
                              kasaYolcuKaydiniKartlaEsitle(
                                h.eslesenIds,
                                h.kartOdenenUsd,
                                h.yolcuAdi,
                                h.turAdi,
                                h.umreciId
                              )
                            }
                            className="touch-manipulation px-2.5 py-1.5 rounded-lg bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] text-[11px] font-bold transition"
                          >
                            Kartla Eşitle ({paraGoster(h.kartOdenenUsd)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => duzenlemeAc(h.anaIslem)}
                          className="touch-manipulation px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold transition"
                        >
                          Düzenle
                        </button>
                        {h.silinmisYolcuMu && (
                          <button
                            type="button"
                            onClick={() => {
                              const idSet = new Set(h.eslesenIds);
                              kasaKaydetVeBildir(
                                islemler.filter((i) => !idSet.has(i.id))
                              );
                              bildirimGoster("Hatalı kasa kaydı silindi ✓");
                            }}
                            className="touch-manipulation px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition"
                          >
                            Kasadan Sil
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GENEL İŞLETME & TUR DIŞI / EKSTRA KASA HAREKETLERİ */}
          {ekstraKasaHareketleri.length > 0 && (
            <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-sm space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <h3 className="font-bold text-stone-900 text-sm md:text-base mt-0.5">
                    Tur Dışı Gelir ve Giderler
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold">
                  {ekstraGelirUsd > 0 && (
                    <span className="text-emerald-700">
                      +{paraGoster(ekstraGelirUsd)}
                    </span>
                  )}
                  {ekstraGiderUsd > 0 && (
                    <span className="text-red-600">
                      -{paraGoster(ekstraGiderUsd)}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-lg bg-stone-100 text-stone-800">
                    Net: {ekstraNetUsd >= 0 ? "+" : ""}
                    {paraGoster(ekstraNetUsd)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                {ekstraKasaHareketleri.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-stone-50/80 border border-stone-200/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-800 truncate">
                        {item.aciklama}
                        {item.arsivlendi && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-stone-200 text-stone-600 text-[10px]">
                            Arşivli
                          </span>
                        )}
                      </p>
                      <p className="text-[10.5px] text-stone-500 truncate">
                        {item.tarih} • {item.tur || "Genel İşletme"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={
                          "font-bold font-mono mr-1 " +
                          (item.tip === "Gelir"
                            ? "text-emerald-700"
                            : "text-red-600")
                        }
                      >
                        {item.tip === "Gelir" ? "+" : "-"}
                        {trSayi(item.tutar)} {item.doviz}
                      </span>
                      <button
                        type="button"
                        onClick={() => duzenlemeAc(item)}
                        title="Düzenle"
                        className="touch-manipulation p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <SilDugmesi
                        title="Kaydı Sil veya Gizle"
                        soru={
                          <>
                            <strong>{item.aciklama}</strong> kasadan silinsin mi?
                          </>
                        }
                        aciklama="Silince tutar kasadan düşer. Gizleyince yalnızca listeden kalkar."
                        digerSecenek={{ etiket: "Gizle", onClick: () => listedenGizleArsivle(item.id) }}
                        onOnayla={() => kasadanKaliciSil(item.id)}
                        className="touch-manipulation p-1.5 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </SilDugmesi>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {altSekme === "islem-ekle" && (
        <form
          data-ns-ara="islem-ekle"
          onSubmit={islemEkle}
          className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-sm space-y-5 animate-ns-enter"
        >
          {/* ÜST SATIR: ÖNCE TUR SEÇİMİ + İŞLEM TÜRÜ */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-7">
              <label
                className={
                  "block text-[11px] font-semibold mb-1.5 leading-none " +
                  (turSecimUyarisi && !tur ? "text-red-600" : "text-stone-600")
                }
              >
                İlgili Kafile / Tur *
              </label>
              <div
                className={
                  turSecimUyarisi && !tur ? "rounded-xl ring-2 ring-red-400" : ""
                }
              >
                <OzelSecici
                  compact={true}
                  secenekler={[
                    { value: "", label: "İlgili Tur veya Genel İşletme Seçin" },
                    {
                      value: "Genel İşletme (Tur Bağımsız)",
                      label: "Genel İşletme (Tur Bağımsız)",
                    },
                    ...aktifTurlar.map((t) => ({ value: t.ad, label: t.ad })),
                  ]}
                  seciliDeger={tur}
                  onDegistir={(val) => {
                    setTur(val);
                    setSeciliKalemId(null);
                    if (val) setTurSecimUyarisi(false);
                  }}
                />
              </div>
            </div>

            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5 leading-none">
                İşlem Türü
              </label>
              <div className="grid grid-cols-2 gap-1.5 h-9">
                <button
                  type="button"
                  onClick={() => {
                    setTip("Gider");
                    setSeciliKalemId(null);
                  }}
                  className={
                    "touch-manipulation rounded-xl text-xs font-bold border transition " +
                    (tip === "Gider"
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                      : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100")
                  }
                >
                  - Gider Çıkışı
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTip("Gelir");
                    setSeciliKalemId(null);
                  }}
                  className={
                    "touch-manipulation rounded-xl text-xs font-bold border transition " +
                    (tip === "Gelir"
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100")
                  }
                >
                  + Gelir Girişi
                </button>
              </div>
            </div>
          </div>

          {/* SADE & MİNİMALİST TUR MALİYET KARTLARI */}
          {tip === "Gider" &&
            seciliTurObj &&
            seciliTurKalemleri.length > 0 &&
            (() => {
              const tamamlananKalem = seciliTurKalemleri.filter((kalem) => {
                if (kalemOncedenKapaliMi(kalem, seciliTurObj.ad)) return true;
                const adet = kalemHedefAdetBul(seciliTurObj, kalem);
                const beklenen = kalemToplamHesapla(kalem, adet);
                const odenen = kalemOdenenBul(kalem, seciliTurObj.ad);
                return beklenen > 0 && beklenen - odenen <= 0.5;
              }).length;

              const seciliKalem = seciliTurKalemleri.find(
                (k) => k.id === seciliKalemId
              );

              return (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        Tur Maliyetleri
                      </span>
                      <span className="text-[11px] font-semibold text-stone-400">
                        {tamamlananKalem}/{seciliTurKalemleri.length} ödendi
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSeciliKalemId(null);
                        setAciklama("");
                        setTutar("");
                        setDoviz(varsayilanDoviz);
                        setTimeout(() => aciklamaInputRef.current?.focus(), 20);
                      }}
                      className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold text-stone-500 hover:text-stone-900 px-2.5 py-1 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Özel Gider</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {seciliTurKalemleri.map((kalem) => {
                      const adet = kalemHedefAdetBul(seciliTurObj, kalem);
                      const beklenen = kalemToplamHesapla(kalem, adet);
                      const odenen = kalemOdenenBul(kalem, seciliTurObj.ad);
                      const oncedenKapali = kalemOncedenKapaliMi(
                        kalem,
                        seciliTurObj.ad
                      );
                      const hamKalan = beklenen - odenen;
                      const kalan =
                        oncedenKapali || hamKalan <= 0.5
                          ? 0
                          : Number(hamKalan.toFixed(2));
                      const tamOdendi =
                        oncedenKapali || (beklenen > 0 && kalan <= 0);
                      const kismiOdendi = !oncedenKapali && odenen > 0 && kalan > 0;
                      const secili = seciliKalemId === kalem.id;
                      const sembol = paraSembolu(kalem.doviz);

                      const Ikon =
                        kalem.ikonTipi === "otel"
                          ? Building2
                          : kalem.ikonTipi === "ucak"
                          ? Plane
                          : kalem.ikonTipi === "prim"
                          ? Award
                          : Tag;

                      const kisaDetay =
                        kalem.hesapTipi === "oda"
                          ? kalem.gece + "G × " + adet + " Oda"
                          : kalem.hesapTipi === "kisi"
                          ? adet +
                            " Kişi" +
                            (kalem.muafSayisi > 0
                              ? " • " + kalem.muafSayisi + " muaf"
                              : "")
                          : "Sabit tutar";

                      return (
                        <button
                          key={kalem.id}
                          type="button"
                          onClick={() => kalemUygula(kalem)}
                          className={
                            "touch-manipulation min-h-[82px] p-3 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 cursor-pointer " +
                            (secili
                              ? "bg-[#141416] text-white border-[#141416] shadow-sm"
                              : tamOdendi
                              ? "bg-emerald-50/45 border-emerald-200/80 text-stone-700 hover:bg-emerald-50/75"
                              : "bg-stone-50/70 border-stone-200/85 text-stone-800 hover:bg-white hover:border-stone-300")
                          }
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <Ikon
                                className={
                                  "w-3.5 h-3.5 shrink-0 " +
                                  (secili
                                    ? "text-[var(--ns-accent,#DFB468)]"
                                    : tamOdendi
                                    ? "text-emerald-600"
                                    : "text-stone-400")
                                }
                              />
                              <span className="text-xs font-bold truncate">
                                {kalem.kisaBaslik}
                              </span>
                            </span>

                            {tamOdendi ? (
                              <span
                                className={
                                  "w-4 h-4 rounded-full flex items-center justify-center shrink-0 " +
                                  (secili
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : "bg-emerald-100 text-emerald-700")
                                }
                              >
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            ) : kismiOdendi ? (
                              <span
                                title="Kısmi ödendi"
                                className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                              />
                            ) : null}
                          </div>

                          <div className="space-y-0.5">
                            <div
                              className={
                                "text-sm font-extrabold font-mono tabular-nums leading-tight " +
                                (secili
                                  ? "text-[var(--ns-accent,#DFB468)]"
                                  : tamOdendi
                                  ? "text-emerald-800"
                                  : "text-stone-900")
                              }
                            >
                              {trSayi(beklenen)} {sembol}
                            </div>

                            <div
                              className={
                                "text-[10.5px] font-medium truncate " +
                                (secili
                                  ? "text-stone-300"
                                  : kismiOdendi
                                  ? "text-amber-700 font-semibold"
                                  : tamOdendi
                                  ? "text-emerald-700"
                                  : "text-stone-400")
                              }
                            >
                              {oncedenKapali
                                ? "Önceden Ödendi ✓"
                                : tamOdendi
                                ? "Ödendi • " + kisaDetay
                                : kismiOdendi
                                ? "Kalan: " +
                                  trSayi(kalan) +
                                  " " +
                                  sembol
                                : kisaDetay}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* SEÇİLİ KARTIN TEK SATIRLIK CANLI HESAP & ADET ŞERİDİ */}
                  {seciliKalem &&
                    (() => {
                      const adet = kalemHedefAdetBul(seciliTurObj, seciliKalem);
                      const beklenen = kalemToplamHesapla(seciliKalem, adet);
                      const odenen = kalemOdenenBul(
                        seciliKalem,
                        seciliTurObj.ad
                      );
                      const hamKalan = beklenen - odenen;
                      const kalan =
                        kalemOncedenKapaliMi(seciliKalem, seciliTurObj.ad) ||
                        hamKalan <= 0.5
                          ? 0
                          : Number(hamKalan.toFixed(2));
                      const sembol = paraSembolu(seciliKalem.doviz);

                      return (
                        <div className="px-3.5 py-2.5 rounded-2xl bg-stone-50 border border-stone-200/90 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                            <span className="font-mono font-bold text-stone-800">
                              {seciliKalem.hesapTipi === "oda"
                                ? seciliKalem.gece +
                                  " Gece × " +
                                  seciliKalem.birimFiyat.toLocaleString(
                                    "tr-TR"
                                  ) +
                                  " " +
                                  sembol +
                                  " × " +
                                  adet +
                                  " Oda = " +
                                  trSayi(beklenen) +
                                  " " +
                                  sembol
                                : seciliKalem.hesapTipi === "kisi"
                                ? seciliKalem.birimFiyat.toLocaleString(
                                    "tr-TR"
                                  ) +
                                  " " +
                                  sembol +
                                  " × " +
                                  adet +
                                  " Kişi = " +
                                  trSayi(beklenen) +
                                  " " +
                                  sembol
                                : seciliKalem.baslik +
                                  " — " +
                                  trSayi(beklenen) +
                                  " " +
                                  sembol}
                            </span>

                            {odenen > 0 && (
                              <span className="text-[11px] text-stone-500">
                                (Ödenen:{" "}
                                <strong className="text-stone-700">
                                  {trSayi(odenen)} {sembol}
                                </strong>
                                , Kalan:{" "}
                                <strong
                                  className={
                                    kalan > 0
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                  }
                                >
                                  {trSayi(kalan)} {sembol}
                                </strong>
                                )
                              </span>
                            )}
                          </div>

                          {seciliKalem.hesapTipi !== "sabit" && (
                            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-stone-200 shrink-0">
                              <span className="text-[10px] font-bold text-stone-500 px-1.5">
                                {seciliKalem.adetEtiketi}:
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  kalemAdetDegistir(seciliKalem, adet - 1)
                                }
                                className="touch-manipulation w-6 h-6 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-700"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={adet}
                                onChange={(e) =>
                                  kalemAdetDegistir(
                                    seciliKalem,
                                    Number(e.target.value)
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") e.preventDefault();
                                }}
                                className="w-12 h-6 text-center font-mono font-bold text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  kalemAdetDegistir(seciliKalem, adet + 1)
                                }
                                className="touch-manipulation w-6 h-6 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-700"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                </div>
              );
            })()}

          {/* ALT FORM: SADECE AÇIKLAMA, TUTAR, DÖVİZ, YÖNTEM, KAYDET (KATEGORİ YOK) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-1">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5 leading-none">
                Açıklama *
              </label>
              <input
                ref={aciklamaInputRef}
                type="text"
                placeholder="Örn: Mekke Otel Ödemesi, Otobüs, Vize..."
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs font-semibold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                required
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5 leading-none">
                Tutar &amp; Döviz *
              </label>
              <div className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  type="number"
                  step="any"
                  min={0}
                  placeholder="0"
                  value={tutar}
                  onChange={(e) => setTutar(e.target.value)}
                  className="col-span-7 h-9 border border-stone-300 rounded-xl px-3 text-xs font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                  required
                />
                <div className="col-span-5">
                  <OzelSecici
                    compact={true}
                    secenekler={[
                      { value: "USD", label: "USD" },
                      { value: "SAR", label: "SAR" },
                      { value: "TL", label: "TL" },
                    ]}
                    seciliDeger={doviz}
                    onDegistir={(val) =>
                      setDoviz(val as "USD" | "SAR" | "TL")
                    }
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1.5 leading-none">
                Yöntem
              </label>
              <OzelSecici
                compact={true}
                secenekler={[
                  { value: "Nakit", label: "Nakit" },
                  { value: "Havale / EFT", label: "Havale / EFT" },
                  { value: "Kredi Kartı", label: "Kredi Kartı" },
                ]}
                seciliDeger={yontem}
                onDegistir={(val) => setYontem(val)}
              />
            </div>

            <div className="md:col-span-2">
              {(() => {
                const sifirKapatma =
                  Boolean(seciliKalemId) &&
                  String(tutar).trim() !== "" &&
                  Number(String(tutar).replace(",", ".")) === 0;
                return (
                  <button
                    type="submit"
                    className="w-full h-9 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] font-bold px-4 rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    {sifirKapatma ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Ödenmiş Say (0)</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-4 h-4 shrink-0" />
                        <span>Kasaya İşle</span>
                      </>
                    )}
                  </button>
                );
              })()}
            </div>
          </div>
        </form>
      )}

      {altSekme === "hareketler" && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden animate-ns-enter">
          <div className="p-4 border-b border-stone-100 bg-stone-50 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-stone-900 flex items-center gap-2 text-sm">
              <FileText className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />{" "}
              Kasa Hareketleri ({gorunenIslemler.length})
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-white p-0.5 rounded-lg border border-stone-200 text-[11px] font-bold">
                {(
                  [
                    { id: "tumu", ad: "Tümü" },
                    { id: "Gelir", ad: "Gelir" },
                    { id: "Gider", ad: "Gider" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHareketTipFiltre(f.id)}
                    className={
                      "touch-manipulation px-2.5 py-1 rounded-md transition " +
                      (hareketTipFiltre === f.id
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                        : "text-stone-600 hover:bg-stone-100")
                    }
                  >
                    {f.ad}
                  </button>
                ))}
              </div>

              {arsivliSayisi > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setArsivGoster((p) => !p)}
                    className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {arsivGoster
                      ? "Arşivi Gizle"
                      : "Arşivi Göster (" + arsivliSayisi + ")"}
                  </button>
                  {arsivGoster && (
                    <button
                      type="button"
                      onClick={arsivdenGeriGetir}
                      className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      Tümünü Geri Yükle
                    </button>
                  )}
                </>
              )}

              {gorunenIslemler.some((i) => !i.arsivlendi) && (
                <button
                  type="button"
                  onClick={tumGecmisiArsivle}
                  title="Kasa bakiyesini bozmadan ekrandaki geçmiş listesini temizler"
                  className="touch-manipulation inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)] hover:bg-zinc-800 transition"
                >
                  <Archive className="w-3 h-3" /> Geçmişi Temizle
                </button>
              )}
            </div>
          </div>

          {/* Telefonda yana kaydırmadan sığan satırlar */}
          <div className="md:hidden divide-y divide-stone-100">
            {gorunenIslemler.length === 0 && (
              <p className="p-8 text-center text-xs text-stone-400">
                Görüntülenecek kasa hareketi bulunmuyor.
              </p>
            )}
            {gorunenIslemler.map((item) => (
              <div
                key={item.id}
                data-ns-islem={item.id}
                className={
                  "pl-3.5 pr-2 py-2.5 flex items-center justify-between gap-2 text-[11px] text-stone-500 " +
                  (item.arsivlendi ? "opacity-60" : "")
                }
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-800 break-words">{item.aciklama}</p>
                  <p className="mt-0.5 break-words">
                    {item.tarih} • {item.tur} • {item.yontem}
                    {item.arsivlendi && " • Arşivli"}
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-1">
                  <span
                    className={
                      "text-xs font-bold whitespace-nowrap tabular-nums " +
                      (item.tutar === 0
                        ? "text-stone-400"
                        : item.tip === "Gelir"
                        ? "text-emerald-600"
                        : "text-red-600")
                    }
                  >
                    {hareketTutari(item)}
                  </span>
                  {hareketDugmeleri(item)}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-stone-50/70 border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-3.5">Tarih</th>
                  <th className="p-3.5">Açıklama</th>
                  <th className="p-3.5">İlgili Tur</th>
                  <th className="p-3.5">Yöntem</th>
                  <th className="p-3.5">Tutar</th>
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {gorunenIslemler.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-stone-400">
                      Görüntülenecek kasa hareketi bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  gorunenIslemler.map((item) => (
                    <tr
                      key={item.id}
                      data-ns-islem={item.id}
                      className={
                        "hover:bg-stone-50/80 transition " +
                        (item.arsivlendi ? "opacity-60" : "")
                      }
                    >
                      <td className="p-3.5 text-stone-500 text-[11px] sm:text-xs whitespace-nowrap">
                        <span className="flex items-center gap-1.5 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />{" "}
                          {item.tarih}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-stone-800 text-[11px] sm:text-xs">
                            {item.aciklama}
                          </span>
                          {item.arsivlendi && (
                            <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              Arşivli
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 text-[11px] sm:text-xs text-stone-500 font-medium max-w-[150px] truncate">
                        {item.tur}
                      </td>
                      <td className="p-3.5 text-xs">
                        <span className="bg-stone-100 px-2 py-0.5 rounded-md text-stone-600 font-medium text-[10px] sm:text-[11px]">
                          {item.yontem}
                        </span>
                      </td>
                      <td
                        className={
                          "p-3.5 font-bold whitespace-nowrap text-xs sm:text-sm " +
                          (item.tutar === 0
                            ? "text-stone-400"
                            : item.tip === "Gelir"
                            ? "text-emerald-600"
                            : "text-red-600")
                        }
                      >
                        {hareketTutari(item)}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        {hareketDugmeleri(item)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}