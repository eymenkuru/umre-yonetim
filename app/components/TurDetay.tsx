"use client";

import React, { useState } from "react";
import {
  Users,
  BedDouble,
  Plane,
  Calendar,
  Phone,
  CheckCircle2,
  FileWarning,
  Clock,
  DollarSign,
  Trash2,
  Award,
  Wallet,
  Lock,
  Unlock,
  Shuffle,
  Check,
  AlertTriangle,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import OzelSecici from "./OzelSecici";

interface Props {
  tur: TurPaketi;
  turlar?: TurPaketi[];
  umreciler: Umreci[];
  onGeriDon: () => void;
  onTurSil?: (turId: number) => void;
  onUmreciEkle?: (yeni: Umreci) => void;
  onTopluUmreciEkle?: (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
  onUmreciGuncelle?: (guncel: Umreci) => void;
  onTopluPnrAta: (turId: number, pnrKodu: string) => void;
  onOdemeEkle: (umreciId: number, tutarUsd: number) => void;
  onUmreciSil: (id: number) => void;
  onPasaportToggle: (id: number) => void;
  onVizeDegistir: (id: number) => void;
}

interface OdaKarti {
  odaNo: number;
  tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  uyeler: Umreci[];
}

export default function TurDetay({
  tur,
  umreciler,
  onTurSil,
  onTopluPnrAta,
  onOdemeEkle,
  onUmreciSil,
  onPasaportToggle,
  onVizeDegistir,
}: Props) {
  const [altSekme, setAltSekme] = useState<
    "kayit" | "odalar" | "ucus" | "hoca-prim"
  >("kayit");
  const [odaFilterTip, setOdaFilterTip] = useState<
    "Tümü" | "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
  >("Tümü");
  const [silmeOnayiAcik, setSilmeOnayiAcik] = useState<boolean>(false);

  const [manuelOdalar, setManuelOdalar] = useState<OdaKarti[] | null>(null);
  const [kilitliOdalar, setKilitliOdalar] = useState<Record<number, boolean>>({});
  const [seciliOdaUyeler, setSeciliOdaUyeler] = useState<Record<number, boolean>>({});
  const [odaDuzenleModal, setOdaDuzenleModal] = useState<{
    odaNo: number;
    tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  } | null>(null);
  const [secilenYolcuId, setSecilenYolcuId] = useState<string>("");
  const [suruklenenUmreciId, setSuruklenenUmreciId] = useState<number | null>(null);
  const [hedefOdaNo, setHedefOdaNo] = useState<number | null>(null);

  const [topluPnr, setTopluPnr] = useState("");

  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");

  const [varsayilanPrimUsd, setVarsayilanPrimUsd] = useState<number>(
    Number(tur.hocaPrimUsd) || 50
  );
  const [odenenPrimler, setOdenenPrimler] = useState<Record<string, boolean>>({});
  const [primKasaMesaji, setPrimKasaMesaji] = useState<string>("");

  const turYolculari = umreciler.filter((u) => u.turId === tur.id);
  const toplamCiro = turYolculari.reduce((acc, u) => acc + u.toplamTutar, 0);
  const toplamTahsilat = turYolculari.reduce((acc, u) => acc + u.odenenTutar, 0);
  const dolulukOrani = Math.min(
    100,
    Math.round((turYolculari.length / Math.max(1, tur.kontenjan)) * 100)
  );

  const odemeOnayla = (id: number) => {
    const miktar = Number(girilenOdemeTutari);
    if (!isNaN(miktar) && miktar !== 0) {
      onOdemeEkle(id, miktar);
    }
    setOdemeGirilenId(null);
    setGirilenOdemeTutari("");
  };

  const otomatikOdaOlustur = (): OdaKarti[] => {
    const tipler: ("2 Kişilik" | "3 Kişilik" | "4 Kişilik")[] = [
      "2 Kişilik",
      "3 Kişilik",
      "4 Kişilik",
    ];
    const sonuc: OdaKarti[] = [];
    let odaNoSayaci = 1;

    tipler.forEach((tip) => {
      const kapasite = tip === "2 Kişilik" ? 2 : tip === "3 Kişilik" ? 3 : 4;
      const gruptakiler = turYolculari.filter((u) => u.odaTipi === tip);

      const soyadMap = new Map<string, Umreci[]>();
      gruptakiler.forEach((u) => {
        const parcalar = u.adSoyad.trim().split(/\s+/);
        const soyad =
          parcalar.length > 1
            ? parcalar[parcalar.length - 1].toLocaleUpperCase("tr-TR")
            : u.adSoyad.toLocaleUpperCase("tr-TR");
        const mevcut = soyadMap.get(soyad) || [];
        mevcut.push(u);
        soyadMap.set(soyad, mevcut);
      });

      const siraliYolcular: Umreci[] = [];
      Array.from(soyadMap.values())
        .sort((a, b) => b.length - a.length)
        .forEach((aile) => siraliYolcular.push(...aile));

      for (let i = 0; i < siraliYolcular.length; i += kapasite) {
        sonuc.push({
          odaNo: odaNoSayaci++,
          tip,
          uyeler: siraliYolcular.slice(i, i + kapasite),
        });
      }
    });

    return sonuc;
  };

  const guncelOdaListesi = (): OdaKarti[] => {
    if (!manuelOdalar) return otomatikOdaOlustur();
    const mevcutIdSet = new Set(turYolculari.map((u) => u.id));
    const atanmisIdSet = new Set<number>();

    const temizOdalar = manuelOdalar
      .map((oda) => {
        const guncelUyeler = oda.uyeler
          .filter((u) => mevcutIdSet.has(u.id))
          .map((u) => turYolculari.find((t) => t.id === u.id)!);
        guncelUyeler.forEach((u) => atanmisIdSet.add(u.id));
        return { ...oda, uyeler: guncelUyeler };
      })
      .filter((oda) => oda.uyeler.length > 0);

    const yeniGelenler = turYolculari.filter((u) => !atanmisIdSet.has(u.id));
    let sonrakiOdaNo =
      temizOdalar.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;

    yeniGelenler.forEach((yeni) => {
      const kapasite =
        yeni.odaTipi === "2 Kişilik" ? 2 : yeni.odaTipi === "3 Kişilik" ? 3 : 4;
      const uygunOda = temizOdalar.find(
        (o) =>
          o.tip === yeni.odaTipi &&
          o.uyeler.length < kapasite &&
          !kilitliOdalar[o.odaNo]
      );
      if (uygunOda) {
        uygunOda.uyeler.push(yeni);
      } else {
        temizOdalar.push({
          odaNo: sonrakiOdaNo++,
          tip: yeni.odaTipi,
          uyeler: [yeni],
        });
      }
    });

    return temizOdalar;
  };

  const odalar = guncelOdaListesi();
  const filtrelenmisOdalar =
    odaFilterTip === "Tümü" ? odalar : odalar.filter((o) => o.tip === odaFilterTip);

  const otomatikKaristirVeYerlestir = () => {
    const mevcut = guncelOdaListesi();
    const kilitliListe = mevcut.filter((o) => kilitliOdalar[o.odaNo]);
    const kilitliUyeIds = new Set<number>();
    kilitliListe.forEach((o) => o.uyeler.forEach((u) => kilitliUyeIds.add(u.id)));

    const acikYolcular = turYolculari.filter((u) => !kilitliUyeIds.has(u.id));
    const tipler: ("2 Kişilik" | "3 Kişilik" | "4 Kişilik")[] = [
      "2 Kişilik",
      "3 Kişilik",
      "4 Kişilik",
    ];
    const yeniAcikOdalar: OdaKarti[] = [];
    let odaNoSayaci =
      kilitliListe.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;

    tipler.forEach((tip) => {
      const kapasite = tip === "2 Kişilik" ? 2 : tip === "3 Kişilik" ? 3 : 4;
      const gruptakiler = acikYolcular.filter((u) => u.odaTipi === tip);

      const soyadMap = new Map<string, Umreci[]>();
      gruptakiler.forEach((u) => {
        const parcalar = u.adSoyad.trim().split(/\s+/);
        const soyad =
          parcalar.length > 1
            ? parcalar[parcalar.length - 1].toLocaleUpperCase("tr-TR")
            : u.adSoyad.toLocaleUpperCase("tr-TR");
        const mevcutAile = soyadMap.get(soyad) || [];
        mevcutAile.push(u);
        soyadMap.set(soyad, mevcutAile);
      });

      const siraliYolcular: Umreci[] = [];
      Array.from(soyadMap.values())
        .sort((a, b) => b.length - a.length)
        .forEach((aile) => siraliYolcular.push(...aile));

      for (let i = 0; i < siraliYolcular.length; i += kapasite) {
        yeniAcikOdalar.push({
          odaNo: odaNoSayaci++,
          tip,
          uyeler: siraliYolcular.slice(i, i + kapasite),
        });
      }
    });

    setManuelOdalar([...kilitliListe, ...yeniAcikOdalar]);
    setSeciliOdaUyeler({});
  };

  const seciliUyeleriYeniOdayaTasi = (
    hedefTip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
  ) => {
    const seciliIds = Object.keys(seciliOdaUyeler)
      .filter((k) => seciliOdaUyeler[Number(k)])
      .map(Number);
    if (seciliIds.length === 0) return;

    const mevcut = guncelOdaListesi();
    const secilenKisiler = turYolculari.filter((u) => seciliIds.includes(u.id));
    const kalanOdalar = mevcut
      .map((o) => ({
        ...o,
        uyeler: o.uyeler.filter((u) => !seciliIds.includes(u.id)),
      }))
      .filter((o) => o.uyeler.length > 0);

    const yeniOdaNo =
      kalanOdalar.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;

    setManuelOdalar([
      ...kalanOdalar,
      { odaNo: yeniOdaNo, tip: hedefTip, uyeler: secilenKisiler },
    ]);
    setKilitliOdalar((prev) => ({ ...prev, [yeniOdaNo]: true }));
    setSeciliOdaUyeler({});
  };

  const yolcuOdayaTasi = (umreciId: number, hedefOdaNumarasi: number) => {
    const kaynakOda = odalar.find((o) => o.uyeler.some((u) => u.id === umreciId));
    const hedefOda = odalar.find((o) => o.odaNo === hedefOdaNumarasi);
    const tasinanKisi = turYolculari.find((u) => u.id === umreciId);

    if (!kaynakOda || !hedefOda || !tasinanKisi) return;
    if (kaynakOda.odaNo === hedefOda.odaNo) return;

    const guncel = odalar
      .map((oda) => {
        if (oda.odaNo === kaynakOda.odaNo) {
          return {
            ...oda,
            uyeler: oda.uyeler.filter((u) => u.id !== umreciId),
          };
        }
        if (oda.odaNo === hedefOda.odaNo) {
          return { ...oda, uyeler: [...oda.uyeler, tasinanKisi] };
        }
        return oda;
      })
      .filter((oda) => oda.uyeler.length > 0);

    setManuelOdalar(guncel);
  };

  const bosYeniOdaAc = (tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik") => {
    const yeniOdaNo = odalar.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;
    setManuelOdalar([...odalar, { odaNo: yeniOdaNo, tip, uyeler: [] }]);
    setOdaDuzenleModal({ odaNo: yeniOdaNo, tip });
  };

  const hocaPrimRaporu = (() => {
    const gruplar = new Map<
      string,
      {
        hocaAdi: string;
        kendiKayitMi: boolean;
        yolcular: { yolcu: Umreci; primTutari: number }[];
        toplamPrim: number;
      }
    >();

    turYolculari.forEach((yolcu) => {
      const refAdi = (yolcu.referansHoca || "").trim();
      if (!refAdi) return;

      const anahtar = refAdi.toLowerCase();
      const eslesenHocaKaydi = turYolculari.find(
        (u) =>
          (u.hocaMi || u.referansKisiMi) &&
          u.adSoyad.trim().toLowerCase() === anahtar
      );

      let kisiPrim = varsayilanPrimUsd;
      if (yolcu.referansOzelPrimUsd !== undefined) {
        kisiPrim = Number(yolcu.referansOzelPrimUsd) || 0;
      } else if (eslesenHocaKaydi && eslesenHocaKaydi.hocaOzelPrimUsd !== undefined) {
        kisiPrim = Number(eslesenHocaKaydi.hocaOzelPrimUsd) || 0;
      }

      const mevcut = gruplar.get(anahtar) || {
        hocaAdi: eslesenHocaKaydi ? eslesenHocaKaydi.adSoyad : refAdi,
        kendiKayitMi: Boolean(eslesenHocaKaydi),
        yolcular: [],
        toplamPrim: 0,
      };

      mevcut.yolcular.push({ yolcu, primTutari: kisiPrim });
      mevcut.toplamPrim += kisiPrim;
      gruplar.set(anahtar, mevcut);
    });

    turYolculari
      .filter((u) => u.hocaMi || u.referansKisiMi)
      .forEach((hoca) => {
        const anahtar = hoca.adSoyad.trim().toLowerCase();
        if (!gruplar.has(anahtar)) {
          gruplar.set(anahtar, {
            hocaAdi: hoca.adSoyad,
            kendiKayitMi: true,
            yolcular: [],
            toplamPrim: 0,
          });
        }
      });

    return Array.from(gruplar.values()).sort((a, b) => b.toplamPrim - a.toplamPrim);
  })();

  const toplamDagıtılacakPrim = hocaPrimRaporu.reduce(
    (acc, h) => acc + h.toplamPrim,
    0
  );

  const primOdemesiniKasayaIsle = (
    hocaAdi: string,
    tutarUsd: number,
    kisiSayisi: number
  ) => {
    if (tutarUsd <= 0) return;
    const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const yeniGider = {
      id: Date.now(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip: "Gider",
      kategori: "Transfer & Rehberlik",
      aciklama: `${hocaAdi} Referans Primi (${kisiSayisi} Yolcu)`,
      tur: tur.ad,
      tutar: tutarUsd,
      doviz: "USD",
      yontem: "Nakit",
      arsivlendi: false,
    };
    localStorage.setItem(
      "nurusiyah_kasa_v2",
      JSON.stringify([yeniGider, ...mevcutKasa])
    );
    setOdenenPrimler((prev) => ({ ...prev, [hocaAdi]: true }));
    setPrimKasaMesaji(
      `${hocaAdi} için ${tutarUsd} $ prim ödemesi Kasa Gideri olarak işlendi.`
    );
    setTimeout(() => setPrimKasaMesaji(""), 4000);
  };

  return (
    <div className="space-y-6">
      {/* ÜST TUR ÖZET KARTI */}
      <div className="bg-[#141416] text-white p-5 sm:p-6 rounded-2xl border border-zinc-800 shadow-sm space-y-4">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-zinc-800 text-[var(--ns-accent,#DFB468)] text-[11px] font-bold tracking-wider uppercase">
                Aktif Kafile Detayı
              </span>
              {onTurSil && (
                <button
                  type="button"
                  onClick={() => setSilmeOnayiAcik((prev) => !prev)}
                  className="touch-manipulation inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/[0.06] hover:bg-red-500/20 text-stone-400 hover:text-red-300 border border-white/10 hover:border-red-500/40 text-[11px] font-semibold transition"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Turu Sil</span>
                </button>
              )}
            </div>

            <h2 className="text-xl md:text-2xl font-bold text-white uppercase">
              {tur.ad.toLocaleUpperCase("tr-TR")}
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-400 pt-0.5">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[var(--ns-accent,#DFB468)]" /> Gidiş:{" "}
                {tur.baslangicTarihi}
              </span>
              <span>
                {tur.mekkeGece}G Mekke + {tur.medineGece}G Medine
              </span>
              <span>
                Paket: 2&apos;li {tur.fiyat2Li}$ • 3&apos;lü {tur.fiyat3Lu}$ • 4&apos;lü{" "}
                {tur.fiyat4Lu}$
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center w-full sm:w-auto">
            <div className="bg-zinc-900/90 border border-zinc-800 px-4 py-2.5 rounded-xl">
              <p className="text-[11px] text-stone-400">Doluluk</p>
              <p className="text-base font-bold text-[var(--ns-accent,#DFB468)]">
                {turYolculari.length} / {tur.kontenjan}
              </p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 px-4 py-2.5 rounded-xl">
              <p className="text-[11px] text-stone-400">Tahsilat</p>
              <p className="text-base font-bold text-emerald-400">
                {toplamTahsilat.toLocaleString("tr-TR")}$
              </p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 px-4 py-2.5 rounded-xl">
              <p className="text-[11px] text-stone-400">Kalan</p>
              <p className="text-base font-bold text-stone-200">
                {(toplamCiro - toplamTahsilat).toLocaleString("tr-TR")}$
              </p>
            </div>
          </div>
        </div>

        {/* İKİ AŞAMALI ŞIK SİLME ONAY KUTUSU */}
        {silmeOnayiAcik && onTurSil && (
          <div className="p-3.5 rounded-xl bg-zinc-900/95 border border-red-500/40 flex flex-wrap items-center justify-between gap-3 animate-ns-pop">
            <div className="flex items-center gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="text-stone-200">
                <strong>{tur.ad}</strong> turunu silmek istediğinize emin misiniz?{" "}
                <span className="text-stone-400">(Silinenler arşivinden geri yüklenebilir)</span>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSilmeOnayiAcik(false)}
                className="touch-manipulation px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-stone-300 text-xs font-semibold transition"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  setSilmeOnayiAcik(false);
                  onTurSil(tur.id);
                }}
                className="touch-manipulation px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition"
              >
                Evet, Turu Sil
              </button>
            </div>
          </div>
        )}

        <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] h-full rounded-full transition-all"
            style={{ width: `${dolulukOrani}%` }}
          />
        </div>
      </div>

      {/* ALT SEKMELER */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            {
              id: "kayit",
              ad: `Yolcular (${turYolculari.length})`,
              ikon: Users,
            },
            {
              id: "odalar",
              ad: `Oda Yerleşimi (${odalar.length})`,
              ikon: BedDouble,
            },
            {
              id: "hoca-prim",
              ad: `Hoca & Prim (${hocaPrimRaporu.length})`,
              ikon: Award,
            },
            { id: "ucus", ad: "Uçuş & PNR", ikon: Plane },
          ] as const
        ).map((tab) => {
          const Ikon = tab.ikon;
          const secili = altSekme === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAltSekme(tab.id)}
              className={`touch-manipulation flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs font-semibold border transition ${
                secili
                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-xs"
                  : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"
              }`}
            >
              <Ikon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.ad}</span>
            </button>
          );
        })}
      </div>

      {altSekme === "kayit" && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-stone-50 border-b border-stone-200/80 flex justify-between items-center">
            <h3 className="font-bold text-stone-800 text-sm">
              Bu Tura Kayıtlı Yolcular ({turYolculari.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-stone-50/60 border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-3.5">Ad Soyad</th>
                  <th className="p-3.5">Oda</th>
                  <th className="p-3.5">Pasaport</th>
                  <th className="p-3.5">Vize</th>
                  <th className="p-3.5">Ödeme</th>
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {turYolculari.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-stone-400">
                      Bu tura henüz yolcu kaydedilmemiş.
                    </td>
                  </tr>
                ) : (
                  turYolculari.map((u) => {
                    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                    return (
                      <tr key={u.id} className="hover:bg-stone-50/80">
                        <td className="p-3.5">
                          <div className="font-bold text-stone-800 flex items-center gap-1.5 flex-wrap">
                            <span>{u.adSoyad}</span>
                            {u.hocaMi && (
                              <span className="px-1.5 py-0.5 rounded bg-[#141416] text-[var(--ns-accent,#DFB468)] text-[10px]">
                                Hoca
                              </span>
                            )}
                            {!u.hocaMi && u.referansKisiMi && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                                Referans
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500 flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {u.telefon || "-"}
                            </span>
                            {u.tcNo && <span>• TC: {u.tcNo}</span>}
                            {u.referansHoca && (
                              <span className="text-[var(--ns-accent-text,#9E7538)] font-semibold">
                                - Ref: {u.referansHoca}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="bg-stone-100 px-2.5 py-1 rounded-lg text-xs font-semibold text-stone-700">
                            {u.odaTipi}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => onPasaportToggle(u.id)}
                            className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                              u.pasaportTeslim
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }`}
                          >
                            {u.pasaportTeslim ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                                {u.pasaportNo || "Teslim"}
                              </>
                            ) : (
                              <>
                                <FileWarning className="w-3.5 h-3.5" /> Eksik
                              </>
                            )}
                          </button>
                        </td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => onVizeDegistir(u.id)}
                            className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                              u.vizeDurumu === "Onaylandı"
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                                : u.vizeDurumu === "Bekliyor"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-stone-100 text-stone-600 border-stone-200"
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" /> {u.vizeDurumu}
                          </button>
                        </td>
                        <td className="p-3.5">
                          {odemeGirilenId === u.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                placeholder="+/- $"
                                max={kalan}
                                min={-u.odenenTutar}
                                value={girilenOdemeTutari}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw === "" || raw === "-") {
                                    setGirilenOdemeTutari(raw);
                                    return;
                                  }
                                  const val = Number(raw);
                                  if (val > kalan) {
                                    setGirilenOdemeTutari(String(kalan));
                                  } else if (val < -u.odenenTutar) {
                                    setGirilenOdemeTutari(String(-u.odenenTutar));
                                  } else {
                                    setGirilenOdemeTutari(raw);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") odemeOnayla(u.id);
                                }}
                                className="w-20 border border-[var(--ns-accent,#DFB468)] rounded-lg px-2 py-1 text-xs font-bold"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => odemeOnayla(u.id)}
                                className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2 py-1 rounded-lg text-xs font-bold"
                              >
                                OK
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div>
                                <div className="font-bold text-stone-800 text-xs">
                                  {u.odenenTutar}$ / {u.toplamTutar}$
                                </div>
                                {kalan > 0 ? (
                                  <span className="text-[11px] text-red-600 font-semibold">
                                    Kalan: {kalan}$
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-emerald-600 font-semibold">
                                    Ödendi ✓
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setOdemeGirilenId(u.id);
                                  setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                                }}
                                className="p-1.5 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onUmreciSil(u.id)}
                            className="text-stone-400 hover:text-red-600 p-1.5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {altSekme === "odalar" && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-bold text-stone-800 text-base">
                Otel Oda Yerleşimi &amp; Akıllı Odalama
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Aynı soyadlı yolcular otomatik aynı odaya gruplanır; odaları kilitleyebilir
                veya sürükleyip düzenleyebilirsiniz.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={otomatikKaristirVeYerlestir}
                className="touch-manipulation inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition"
              >
                <Shuffle className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" /> Otomatik Dağıt
              </button>
              <button
                type="button"
                onClick={() => bosYeniOdaAc("2 Kişilik")}
                className="touch-manipulation px-3 py-1.5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
              >
                + Yeni Oda Aç
              </button>
              {(["Tümü", "2 Kişilik", "3 Kişilik", "4 Kişilik"] as const).map(
                (tip) => (
                  <button
                    key={tip}
                    type="button"
                    onClick={() => setOdaFilterTip(tip)}
                    className={`touch-manipulation px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      odaFilterTip === tip
                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {tip}
                  </button>
                )
              )}
            </div>
          </div>

          {Object.values(seciliOdaUyeler).some(Boolean) && (
            <div className="bg-[#141416] text-white p-3.5 rounded-2xl border border-[var(--ns-accent,#DFB468)] flex flex-wrap items-center justify-between gap-2 animate-ns-pop">
              <span className="text-xs font-bold text-[var(--ns-accent,#DFB468)]">
                {Object.values(seciliOdaUyeler).filter(Boolean).length} yolcu seçildi — Tek
                odada birleştir ve kilitle:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["2 Kişilik", "3 Kişilik", "4 Kişilik"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => seciliUyeleriYeniOdayaTasi(t)}
                    className="touch-manipulation px-3 py-1.5 rounded-xl bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-xs font-bold"
                  >
                    {t} Odaya Al
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSeciliOdaUyeler({})}
                  className="px-2.5 py-1.5 rounded-xl bg-zinc-800 text-stone-300 text-xs"
                >
                  İptal
                </button>
              </div>
            </div>
          )}

          {filtrelenmisOdalar.length === 0 ? (
            <div className="p-10 text-center text-stone-400 text-sm">
              Bu kategoride henüz oda yerleşimi bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtrelenmisOdalar.map((oda) => {
                const kapasite =
                  oda.tip === "2 Kişilik" ? 2 : oda.tip === "3 Kişilik" ? 3 : 4;
                const bosYatak = Math.max(0, kapasite - oda.uyeler.length);
                const uzerinde = hedefOdaNo === oda.odaNo;
                const kilitli = Boolean(kilitliOdalar[oda.odaNo]);

                return (
                  <div
                    key={oda.odaNo}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setHedefOdaNo(oda.odaNo);
                    }}
                    onDragLeave={() => setHedefOdaNo(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      const idStr = e.dataTransfer.getData("text/plain");
                      const tasinanId = Number(idStr) || suruklenenUmreciId;
                      if (tasinanId) {
                        yolcuOdayaTasi(tasinanId, oda.odaNo);
                      }
                      setSuruklenenUmreciId(null);
                      setHedefOdaNo(null);
                    }}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      uzerinde
                        ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] border-[var(--ns-accent,#DFB468)] ring-2 ring-[var(--ns-accent,#DFB468)]/40"
                        : kilitli
                        ? "bg-stone-50 border-[#141416]"
                        : "bg-stone-50 border-stone-200/90"
                    }`}
                  >
                    <div className="flex justify-between items-center border-b border-stone-200/80 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-stone-800 text-sm">
                          Oda #{oda.odaNo} • {oda.tip}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setKilitliOdalar((prev) => ({
                              ...prev,
                              [oda.odaNo]: !prev[oda.odaNo],
                            }))
                          }
                          title={kilitli ? "Oda Kilidini Aç" : "Odayı Sabitle / Kilitle"}
                          className={`p-1 rounded-lg transition ${
                            kilitli
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                              : "text-stone-400 hover:text-stone-700"
                          }`}
                        >
                          {kilitli ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          bosYatak === 0
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {bosYatak === 0 ? "Tam Dolu" : `${bosYatak} Boş Yatak`}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {oda.uyeler.map((uye, i) => {
                        const secili = Boolean(seciliOdaUyeler[uye.id]);
                        return (
                          <div
                            key={uye.id}
                            draggable
                            onDragStart={(e) => {
                              setSuruklenenUmreciId(uye.id);
                              e.dataTransfer.setData("text/plain", String(uye.id));
                            }}
                            onDragEnd={() => {
                              setSuruklenenUmreciId(null);
                              setHedefOdaNo(null);
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-grab active:cursor-grabbing transition ${
                              secili
                                ? "bg-[#141416] text-white border-[#141416]"
                                : "bg-white border-stone-200/70 hover:border-[var(--ns-accent,#DFB468)]"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setSeciliOdaUyeler((prev) => ({
                                    ...prev,
                                    [uye.id]: !prev[uye.id],
                                  }))
                                }
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  secili
                                    ? "bg-[var(--ns-accent,#DFB468)] border-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]"
                                    : "border-stone-300"
                                }`}
                              >
                                {secili && <Check className="w-3 h-3" />}
                              </button>
                              <span className="font-semibold truncate">
                                {i + 1}. {uye.adSoyad}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] shrink-0 ${
                                secili ? "text-[var(--ns-accent,#DFB468)]" : "text-stone-400"
                              }`}
                            >
                              {uye.odaTipi}
                            </span>
                          </div>
                        );
                      })}
                      {Array.from({ length: bosYatak }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSecilenYolcuId("");
                            setOdaDuzenleModal({ odaNo: oda.odaNo, tip: oda.tip });
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl border border-dashed border-stone-300 hover:border-[var(--ns-accent,#DFB468)] hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-xs text-stone-500 hover:text-[var(--ns-accent-text,#8C662E)] font-medium transition"
                        >
                          + Boş Yatak (Tıkla veya Yolcu Sürükle)
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {odaDuzenleModal && (
            <div
              onClick={() => setOdaDuzenleModal(null)}
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xl"
              >
                <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                  <h4 className="font-bold text-stone-800 text-sm">
                    Oda #{odaDuzenleModal.odaNo} ({odaDuzenleModal.tip}) — Yolcu Ekle
                  </h4>
                  <button
                    type="button"
                    onClick={() => setOdaDuzenleModal(null)}
                    className="text-xs text-stone-400 hover:text-stone-700"
                  >
                    Kapat ✕
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-stone-600">
                    Bu odaya yerleştirilecek yolcuyu seçin:
                  </label>
                  <OzelSecici
                    secenekler={[
                      { value: "", label: "Yolcu seçiniz..." },
                      ...turYolculari.map((y) => ({
                        value: String(y.id),
                        label: `${y.adSoyad} (${y.odaTipi})`,
                      })),
                    ]}
                    seciliDeger={secilenYolcuId}
                    onDegistir={(val) => setSecilenYolcuId(val)}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOdaDuzenleModal(null)}
                    className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600"
                  >
                    İptal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (secilenYolcuId) {
                        yolcuOdayaTasi(
                          Number(secilenYolcuId),
                          odaDuzenleModal.odaNo
                        );
                      }
                      setOdaDuzenleModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold"
                  >
                    Odaya Yerleştir
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {altSekme === "hoca-prim" && (
        <div className="space-y-5">
          {primKasaMesaji && (
            <div className="bg-[#141416] text-emerald-300 border border-emerald-700 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{primKasaMesaji}</span>
            </div>
          )}

          <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-stone-800 text-base flex items-center gap-2">
                <Award className="w-5 h-5 text-[var(--ns-accent-text,#B88B4A)]" /> Kafile Hocaları &amp; Referans
                Prim Hakedişi
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Yolcu kaydında özel prim girildiyse o tutar, girilmediyse aşağıdaki
                varsayılan kişi başı prim tutarı esas alınır.
              </p>
            </div>

            <div className="flex items-center gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500">
                  Varsayılan Prim ($ / Kişi)
                </label>
                <input
                  type="number"
                  min={0}
                  value={varsayilanPrimUsd}
                  onChange={(e) => setVarsayilanPrimUsd(Number(e.target.value))}
                  className="w-24 mt-1 border border-stone-300 rounded-lg px-2.5 py-1 text-sm font-bold bg-white"
                />
              </div>
              <div className="h-9 w-px bg-stone-200" />
              <div>
                <span className="block text-[11px] text-stone-500">Toplam Prim</span>
                <span className="text-base font-bold text-[var(--ns-accent-text,#9E7538)]">
                  {toplamDagıtılacakPrim.toLocaleString("tr-TR")} $
                </span>
              </div>
            </div>
          </div>

          {hocaPrimRaporu.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center text-stone-400 text-sm">
              Bu kafilede henüz <strong>Kafile Hocası</strong> işaretli bir kayıt veya
              referans hoca girilmiş yolcu bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hocaPrimRaporu.map((hoca) => {
                const odendiMi = Boolean(odenenPrimler[hoca.hocaAdi]);
                return (
                  <div
                    key={hoca.hocaAdi}
                    className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-800 text-base">
                            {hoca.hocaAdi}
                          </h4>
                          {hoca.kendiKayitMi && (
                            <span className="px-2 py-0.5 rounded-md bg-[#141416] text-[var(--ns-accent,#DFB468)] text-[10px] font-bold">
                              Kafile Hocası
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Getirdiği Yolcu Sayısı:{" "}
                          <strong>{hoca.yolcular.length} Kişi</strong>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-stone-400 block">
                          Toplam Hakediş
                        </span>
                        <span className="text-lg font-bold text-emerald-700">
                          {hoca.toplamPrim.toLocaleString("tr-TR")} $
                        </span>
                      </div>
                    </div>

                    {hoca.yolcular.length > 0 && (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {hoca.yolcular.map(({ yolcu, primTutari }, idx) => (
                          <div
                            key={yolcu.id}
                            className="flex items-center justify-between text-xs bg-stone-50 px-3 py-2 rounded-xl border border-stone-200/70"
                          >
                            <span className="font-semibold text-stone-700 truncate">
                              {idx + 1}. {yolcu.adSoyad} ({yolcu.odaTipi})
                            </span>
                            <span className="font-bold text-[var(--ns-accent-text,#9E7538)] shrink-0">
                              +{primTutari} $
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      {odendiMi ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4" /> Kasaya Gider İşlendi ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={hoca.toplamPrim <= 0}
                          onClick={() =>
                            primOdemesiniKasayaIsle(
                              hoca.hocaAdi,
                              hoca.toplamPrim,
                              hoca.yolcular.length
                            )
                          }
                          className="touch-manipulation inline-flex items-center gap-1.5 bg-[#141416] hover:bg-zinc-800 disabled:opacity-40 text-[var(--ns-accent,#DFB468)] px-4 py-2 rounded-xl text-xs font-bold transition"
                        >
                          <Wallet className="w-3.5 h-3.5" /> Primi Kasaya Gider Olarak İşle
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {altSekme === "ucus" && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-bold text-stone-800 text-base">
                Uçuş &amp; Grup PNR Yönetimi
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Tüm kafileye tek seferde grup PNR kodu atayabilir veya bireysel PNR
                durumlarını görebilirsiniz.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Grup PNR (Örn: TK892A)"
                value={topluPnr}
                onChange={(e) => setTopluPnr(e.target.value.toUpperCase())}
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs font-mono uppercase bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (topluPnr.trim()) {
                    onTopluPnrAta(tur.id, topluPnr);
                    setTopluPnr("");
                  }
                }}
                className="touch-manipulation bg-[#141416] text-[var(--ns-accent,#DFB468)] px-4 py-2 rounded-xl text-xs font-bold"
              >
                Tümüne Ata
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {turYolculari.map((u) => (
              <div
                key={u.id}
                className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 flex justify-between items-center text-xs"
              >
                <div>
                  <p className="font-bold text-stone-800">{u.adSoyad}</p>
                  <p className="text-stone-500 font-mono mt-0.5">
                    Pasaport: {u.pasaportNo || "Yok"}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#141416] text-[var(--ns-accent,#DFB468)] font-mono font-bold">
                  {u.pnrKodu || "PNR YOK"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}