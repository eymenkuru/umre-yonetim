"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Users,
  Plane,
  BedDouble,
  CheckCircle2,
  FileWarning,
  Clock,
  UserPlus,
  Edit3,
  Trash2,
  Check,
  X,
  DollarSign,
  Lock,
  Unlock,
  GripVertical,
  Plus,
  Sparkles,
  AlertCircle,
  Award,
} from "lucide-react";
import { TurPaketi, Umreci, TaksitKalemi } from "./TurHesaplayici";
import PasaportTarayici from "./PasaportTarayici";

interface OdaGrubu {
  id: string;
  turId: number;
  odaAdi: string;
  kapasite: 2 | 3 | 4;
  uyelerIds: number[];
  kilitli: boolean;
}

interface Props {
  tur: TurPaketi;
  turlar: TurPaketi[];
  umreciler: Umreci[];
  onGeriDon: () => void;
  onUmreciEkle: (yeni: Umreci) => void;
  onTopluUmreciEkle: (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
  onUmreciGuncelle: (guncel: Umreci) => void;
  onTopluPnrAta: (turId: number, pnrKodu: string) => void;
  onOdemeEkle: (umreciId: number, tutarUsd: number) => void;
  onUmreciSil: (id: number) => void;
  onPasaportToggle: (id: number) => void;
  onVizeDegistir: (id: number) => void;
}

export default function TurDetay({
  tur,
  turlar,
  umreciler,
  onGeriDon,
  onUmreciEkle,
  onTopluUmreciEkle,
  onUmreciGuncelle,
  onTopluPnrAta,
  onOdemeEkle,
  onUmreciSil,
  onPasaportToggle,
  onVizeDegistir,
}: Props) {
  const [altSekme, setAltSekme] = useState<
    "kayit" | "oda" | "ucak" | "hoca" | "ekle"
  >("kayit");

  const [adSoyad, setAdSoyad] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [telefon, setTelefon] = useState("");
  const [odaTipi, setOdaTipi] = useState<"2 Kişilik" | "3 Kişilik" | "4 Kişilik">("2 Kişilik");
  const [pasaportNo, setPasaportNo] = useState("");
  const [pnrKodu, setPnrKodu] = useState("");

  const [topluPnr, setTopluPnr] = useState("");

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Umreci | null>(null);

  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [odemeModu, setOdemeModu] = useState<"tek-odeme" | "taksit">("tek-odeme");
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");
  const [yeniTaksitSayisi, setYeniTaksitSayisi] = useState<number>(3);

  const [odalar, setOdalar] = useState<OdaGrubu[]>([]);
  const [odalarYuklendi, setOdalarYuklendi] = useState(false);
  const [suruklenenKisiId, setSuruklenenKisiId] = useState<number | null>(null);
  const [hedefOdaId, setHedefOdaId] = useState<string | null>(null);
  const [odaUyariMesaji, setOdaUyariMesaji] = useState<string>("");

  const turUmrecileri = umreciler.filter((u) => u.turId === tur.id);
  const odaTipiImzasi = turUmrecileri.map((u) => `${u.id}:${u.odaTipi}`).join("|");

  useEffect(() => {
    const kayitliOdalar = localStorage.getItem("nurusiyah_odalar_dnd_v2");
    if (kayitliOdalar) setOdalar(JSON.parse(kayitliOdalar));
    setOdalarYuklendi(true);
  }, []);

  const odalariKaydet = useCallback((yeniListe: OdaGrubu[]) => {
    setOdalar(yeniListe);
    localStorage.setItem("nurusiyah_odalar_dnd_v2", JSON.stringify(yeniListe));
  }, []);

  const odalariYenidenOlusturVeYerlestir = useCallback(
    (guncelYolcular: Umreci[]) => {
      setOdalar((mevcutOdalar) => {
        const digerTurOdalari = mevcutOdalar.filter((o) => o.turId !== tur.id);
        const kilitliOdalar = mevcutOdalar.filter((o) => o.turId === tur.id && o.kilitli);

        const gecerliIdSet = new Set(guncelYolcular.map((u) => u.id));
        const temizKilitliOdalar = kilitliOdalar.map((o) => ({
          ...o,
          uyelerIds: o.uyelerIds.filter((id) => {
            if (!gecerliIdSet.has(id)) return false;
            const u = guncelYolcular.find((y) => y.id === id);
            return u?.odaTipi === `${o.kapasite} Kişilik`;
          }),
        }));

        const kilitliKisiIdleri = new Set(temizKilitliOdalar.flatMap((o) => o.uyelerIds));
        const yerlesecekYolcular = guncelYolcular.filter((u) => !kilitliKisiIdleri.has(u.id));

        const yeniAcilanOdalar: OdaGrubu[] = [...temizKilitliOdalar];
        const kapasiteler: (2 | 3 | 4)[] = [2, 3, 4];

        kapasiteler.forEach((kap) => {
          const tipAdi = `${kap} Kişilik`;
          const buTiptekiYolcular = yerlesecekYolcular.filter((u) => u.odaTipi === tipAdi);
          const kilitliBuTipOdaSayisi = temizKilitliOdalar.filter((o) => o.kapasite === kap).length;
          const gerekenYeniOdaSayisi = Math.ceil(buTiptekiYolcular.length / kap);

          const olusanTipOdalari: OdaGrubu[] = [];
          for (let i = 0; i < gerekenYeniOdaSayisi; i++) {
            olusanTipOdalari.push({
              id: `oda-${tur.id}-${kap}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
              turId: tur.id,
              odaAdi: `${kap} Kişilik Oda #${kilitliBuTipOdaSayisi + i + 1}`,
              kapasite: kap,
              uyelerIds: [],
              kilitli: false,
            });
          }

          const soyadGruplari: Record<string, Umreci[]> = {};
          buTiptekiYolcular.forEach((yolcu) => {
            const parcalar = yolcu.adSoyad.trim().toUpperCase().split(/\s+/);
            const soyad = parcalar.length > 1 ? parcalar[parcalar.length - 1] : parcalar[0];
            if (!soyad) return;
            if (!soyadGruplari[soyad]) soyadGruplari[soyad] = [];
            soyadGruplari[soyad].push(yolcu);
          });

          Object.values(soyadGruplari).forEach((grup) => {
            if (grup.length < 2) return;

            let kalan = [...grup];
            while (kalan.length > 0) {
              let alinacakAdet = Math.min(kalan.length, kap);
              if (kalan.length > kap && kalan.length < kap * 2) {
                alinacakAdet = Math.ceil(kalan.length / 2);
              }

              const parca = kalan.slice(0, alinacakAdet);
              kalan = kalan.slice(alinacakAdet);

              const uygunOda = olusanTipOdalari.find(
                (o) => o.kapasite - o.uyelerIds.length >= parca.length
              );
              if (uygunOda) {
                uygunOda.uyelerIds.push(...parca.map((p) => p.id));
              }
            }
          });

          yeniAcilanOdalar.push(...olusanTipOdalari);
        });

        const sonuc = [...digerTurOdalari, ...yeniAcilanOdalar];
        localStorage.setItem("nurusiyah_odalar_dnd_v2", JSON.stringify(sonuc));
        return sonuc;
      });
    },
    [tur.id]
  );

  useEffect(() => {
    if (!odalarYuklendi) return;
    odalariYenidenOlusturVeYerlestir(turUmrecileri);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [odaTipiImzasi, odalarYuklendi]);

  const turOdalari = odalar.filter((o) => o.turId === tur.id);
  const atanmisKisiIdleri = new Set(turOdalari.flatMap((o) => o.uyelerIds));
  const odasizKalanlar = turUmrecileri.filter((u) => !atanmisKisiIdleri.has(u.id));
  const suruklenenYolcu =
    suruklenenKisiId !== null
      ? turUmrecileri.find((u) => u.id === suruklenenKisiId) || null
      : null;

  const handleDragStart = (kisiId: number, kaynakOda?: OdaGrubu) => {
    if (kaynakOda?.kilitli) return;
    setSuruklenenKisiId(kisiId);
    setOdaUyariMesaji("");
  };

  const handleDropToOda = (hedefOda: OdaGrubu) => {
    setHedefOdaId(null);
    if (suruklenenKisiId === null) return;
    const yolcu = turUmrecileri.find((u) => u.id === suruklenenKisiId);
    setSuruklenenKisiId(null);

    if (!yolcu) return;
    if (hedefOda.kilitli) return;
    if (hedefOda.uyelerIds.includes(yolcu.id)) return;

    const beklenenOdaTipi = `${hedefOda.kapasite} Kişilik`;
    if (yolcu.odaTipi !== beklenenOdaTipi) {
      setOdaUyariMesaji(
        `"${yolcu.adSoyad}" (${yolcu.odaTipi}) olarak kayıtlıdır; ${beklenenOdaTipi} odaya yerleştirilemez.`
      );
      setTimeout(() => setOdaUyariMesaji(""), 6000);
      return;
    }

    if (hedefOda.uyelerIds.length >= hedefOda.kapasite) {
      setOdaUyariMesaji(`${hedefOda.odaAdi} kapasitesi dolu.`);
      setTimeout(() => setOdaUyariMesaji(""), 4000);
      return;
    }

    const kaynakOda = turOdalari.find((o) => o.uyelerIds.includes(yolcu.id));
    if (kaynakOda?.kilitli) return;

    const guncelOdalar = odalar.map((oda) => {
      if (oda.turId !== tur.id) return oda;
      const temizUyeler = oda.uyelerIds.filter((id) => id !== yolcu.id);
      if (oda.id === hedefOda.id) {
        return { ...oda, uyelerIds: [...temizUyeler, yolcu.id] };
      }
      return { ...oda, uyelerIds: temizUyeler };
    });

    odalariKaydet(guncelOdalar);
  };

  const handleDropToHavuz = () => {
    if (suruklenenKisiId === null) return;
    const kaynakOda = turOdalari.find((o) => o.uyelerIds.includes(suruklenenKisiId));
    if (kaynakOda?.kilitli) return;

    const guncelOdalar = odalar.map((oda) =>
      oda.turId === tur.id
        ? { ...oda, uyelerIds: oda.uyelerIds.filter((id) => id !== suruklenenKisiId) }
        : oda
    );
    odalariKaydet(guncelOdalar);
    setSuruklenenKisiId(null);
  };

  const odadanCikarButonu = (oda: OdaGrubu, kisiId: number) => {
    if (oda.kilitli) return;
    const guncelOdalar = odalar.map((o) =>
      o.id === oda.id ? { ...o, uyelerIds: o.uyelerIds.filter((id) => id !== kisiId) } : o
    );
    odalariKaydet(guncelOdalar);
  };

  const odaKilitDegistir = (odaId: string) => {
    const guncelOdalar = odalar.map((o) =>
      o.id === odaId ? { ...o, kilitli: !o.kilitli } : o
    );
    odalariKaydet(guncelOdalar);
  };

  const ekstraOdaEkle = (kapasite: 2 | 3 | 4) => {
    const mevcutSayi = turOdalari.filter((o) => o.kapasite === kapasite).length;
    const yeni: OdaGrubu = {
      id: `oda-${tur.id}-${kapasite}-${Date.now()}`,
      turId: tur.id,
      odaAdi: `${kapasite} Kişilik Oda #${mevcutSayi + 1}`,
      kapasite,
      uyelerIds: [],
      kilitli: false,
    };
    odalariKaydet([...odalar, yeni]);
  };

  const bosOdayiSil = (oda: OdaGrubu) => {
    if (oda.kilitli || oda.uyelerIds.length > 0) return;
    odalariKaydet(odalar.filter((o) => o.id !== oda.id));
  };

  const seciliOdaFiyati =
    odaTipi === "2 Kişilik"
      ? tur.fiyat2Li
      : odaTipi === "3 Kişilik"
      ? tur.fiyat3Lu
      : tur.fiyat4Lu;

  const hizliEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSoyad.trim()) return;

    onUmreciEkle({
      id: Date.now(),
      adSoyad: adSoyad.toUpperCase(),
      tcNo,
      telefon,
      turId: tur.id,
      odaTipi,
      pasaportNo: pasaportNo.toUpperCase(),
      pasaportTeslim: pasaportNo.trim().length > 0,
      vizeDurumu: "Başvurulmadı",
      pnrKodu: pnrKodu.toUpperCase(),
      toplamTutar: seciliOdaFiyati,
      odenenTutar: 0,
    });

    setAdSoyad("");
    setTcNo("");
    setTelefon("");
    setPasaportNo("");
    setPnrKodu("");
    setAltSekme("kayit");
  };

  const duzenlemeKaydet = () => {
    if (!editForm || !editForm.adSoyad.trim()) return;
    const guncelFiyat =
      editForm.odaTipi === "2 Kişilik"
        ? tur.fiyat2Li
        : editForm.odaTipi === "3 Kişilik"
        ? tur.fiyat3Lu
        : tur.fiyat4Lu;

    onUmreciGuncelle({
      ...editForm,
      adSoyad: editForm.adSoyad.toUpperCase(),
      pasaportNo: editForm.pasaportNo.toUpperCase(),
      pnrKodu: editForm.pnrKodu.toUpperCase(),
      toplamTutar: guncelFiyat,
      odenenTutar: Math.min(guncelFiyat, Math.max(0, Number(editForm.odenenTutar))),
    });
    setDuzenlenenId(null);
    setEditForm(null);
  };

  const odemeOnayla = (id: number) => {
    const miktar = Number(girilenOdemeTutari);
    if (!isNaN(miktar) && miktar !== 0) {
      onOdemeEkle(id, miktar);
    }
    setOdemeGirilenId(null);
    setGirilenOdemeTutari("");
  };

  const taksitPlaniOlustur = (yolcu: Umreci) => {
    const kalan = Math.max(0, yolcu.toplamTutar - yolcu.odenenTutar);
    if (kalan <= 0 || yeniTaksitSayisi < 2) return;

    const taksitBasi = Math.floor(kalan / yeniTaksitSayisi);
    const kusurat = kalan - taksitBasi * yeniTaksitSayisi;
    const bugun = new Date();

    const plan: TaksitKalemi[] = Array.from({ length: yeniTaksitSayisi }).map(
      (_, idx) => {
        const vade = new Date(bugun);
        vade.setMonth(bugun.getMonth() + idx + 1);
        return {
          id: Date.now() + idx,
          vadeTarihi: vade.toLocaleDateString("tr-TR"),
          tutar: idx === 0 ? taksitBasi + kusurat : taksitBasi,
          odendi: false,
        };
      }
    );

    onUmreciGuncelle({
      ...yolcu,
      taksitPlani: plan,
    });
  };

  const taksitOde = (yolcu: Umreci, taksitId: number) => {
    const plan = yolcu.taksitPlani || [];
    const hedefTaksit = plan.find((t) => t.id === taksitId);
    if (!hedefTaksit || hedefTaksit.odendi) return;

    const guncelPlan = plan.map((t) =>
      t.id === taksitId ? { ...t, odendi: true } : t
    );

    onUmreciGuncelle({
      ...yolcu,
      odenenTutar: Math.min(yolcu.toplamTutar, yolcu.odenenTutar + hedefTaksit.tutar),
      taksitPlani: guncelPlan,
    });
    onOdemeEkle(yolcu.id, hedefTaksit.tutar);
  };

  const taksitPlaniniKaldir = (yolcu: Umreci) => {
    onUmreciGuncelle({
      ...yolcu,
      taksitPlani: [],
    });
  };

  const hocaDagilimi = Object.entries(
    turUmrecileri.reduce<Record<string, number>>((acc, u) => {
      const hoca = (u.referansHoca || "").trim();
      if (hoca) acc[hoca] = (acc[hoca] || 0) + 1;
      return acc;
    }, {})
  );

  const hocaOzelPrimGetir = (hocaAdi: string): number => {
    const hocaKaydi = umreciler.find(
      (u) => u.hocaMi && u.adSoyad.trim().toLowerCase() === hocaAdi.trim().toLowerCase()
    );
    if (hocaKaydi && hocaKaydi.hocaOzelPrimUsd !== undefined) {
      return hocaKaydi.hocaOzelPrimUsd;
    }
    return tur.hocaPrimUsd ?? 50;
  };

  const kasayaHocaPrimiIsle = (hocaAdi: string, toplamPrim: number) => {
    try {
      const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
      const yeniGider = {
        id: Date.now(),
        tarih: new Date().toLocaleDateString("tr-TR"),
        tip: "Gider" as const,
        kategori: "Transfer & Rehberlik",
        aciklama: `Kafile Hocası Primi: ${hocaAdi} (${tur.ad})`,
        tur: tur.ad,
        tutar: toplamPrim,
        doviz: "USD" as const,
        yontem: "Havale / EFT",
      };
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify([yeniGider, ...mevcutKasa]));
      alert(`"${hocaAdi}" için ${toplamPrim}$ hakediş prim gideri kasaya işlendi!`);
    } catch {
      // Sessiz gec
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#141416] text-white p-6 rounded-2xl border border-zinc-800 shadow-sm space-y-4">
        <button
          onClick={onGeriDon}
          className="inline-flex items-center gap-1.5 text-xs text-[#DFB468] hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Tüm Turlara Dön
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">{tur.ad}</h2>
            <p className="text-sm text-stone-400 mt-1">
              Gidiş: {tur.baslangicTarihi} • {tur.mekkeGece}G Mekke{" "}
              {tur.mekkeOtel ? `(${tur.mekkeOtel})` : ""} + {tur.medineGece}G Medine{" "}
              {tur.medineOtel ? `(${tur.medineOtel})` : ""}
            </p>
          </div>

          <div className="flex gap-3">
            <div className="bg-[#1D1D20] px-4 py-2.5 rounded-xl border border-zinc-800 text-center">
              <div className="text-[11px] text-stone-400">Kayıtlı / Kontenjan</div>
              <div className="text-lg font-bold text-white">
                {turUmrecileri.length} / {tur.kontenjan}
              </div>
            </div>
            <div className="bg-[#1D1D20] px-4 py-2.5 rounded-xl border border-zinc-800 text-center">
              <div className="text-[11px] text-stone-400">Boş Koltuk</div>
              <div className="text-lg font-bold text-[#DFB468]">
                {Math.max(0, tur.kontenjan - turUmrecileri.length)} Kişi
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MOBİLDE DÜZGÜN 2'Lİ IZGARA, MASAÜSTÜNDE YATAY SEKME DÜZENİ */}
      <div className="space-y-2 border-b border-stone-200 pb-3">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
          <button
            onClick={() => setAltSekme("kayit")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "kayit"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">Kayıt & Evrak ({turUmrecileri.length})</span>
          </button>
          <button
            onClick={() => setAltSekme("oda")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "oda"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            <BedDouble className="w-4 h-4 shrink-0" />
            <span className="truncate">Oda Yerleşimi ({turOdalari.length})</span>
          </button>
          <button
            onClick={() => setAltSekme("ucak")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "ucak"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            <Plane className="w-4 h-4 shrink-0" />
            <span className="truncate">Uçak & PNR</span>
          </button>
          <button
            onClick={() => setAltSekme("hoca")}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "hoca"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span className="truncate">Hoca & Prim ({hocaDagilimi.length})</span>
          </button>
          <button
            onClick={() => setAltSekme("ekle")}
            className={`col-span-2 sm:col-span-1 touch-manipulation flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold transition ${
              altSekme === "ekle"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-sm"
                : "bg-[#141416] text-[#DFB468] hover:bg-zinc-800"
            }`}
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>+ Pasaport / Yolcu Ekle</span>
          </button>
        </div>
      </div>

      {altSekme === "ekle" && (
        <div className="space-y-6">
          <PasaportTarayici
            turlar={turlar}
            umreciler={umreciler}
            varsayilanTurId={tur.id}
            onTopluKaydet={(yeniler, guncellenenler) => {
              onTopluUmreciEkle(yeniler, guncellenenler);
              setAltSekme("kayit");
            }}
          />

          <form
            onSubmit={hizliEkle}
            className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-3"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-stone-800 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#B88B4A]" /> Bu Tura Tekli Manuel Yolcu Kaydet
              </h3>
              <span className="text-xs font-bold bg-[#141416] text-[#DFB468] px-2.5 py-1 rounded-lg">
                Seçili Oda Paket Fiyatı: {seciliOdaFiyati} $
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
              <input
                type="text"
                placeholder="Ad Soyad *"
                value={adSoyad}
                onChange={(e) => setAdSoyad(e.target.value)}
                className="col-span-2 md:col-span-1 border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm uppercase focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                required
              />
              <input
                type="text"
                placeholder="TC Kimlik No"
                maxLength={11}
                value={tcNo}
                onChange={(e) => setTcNo(e.target.value)}
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
              />
              <input
                type="text"
                placeholder="Telefon"
                value={telefon}
                onChange={(e) => setTelefon(e.target.value)}
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 items-center">
              <select
                value={odaTipi}
                onChange={(e) =>
                  setOdaTipi(e.target.value as "2 Kişilik" | "3 Kişilik" | "4 Kişilik")
                }
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm bg-white font-medium focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
              >
                <option value="2 Kişilik">2 Kişilik Oda ({tur.fiyat2Li} $)</option>
                <option value="3 Kişilik">3 Kişilik Oda ({tur.fiyat3Lu} $)</option>
                <option value="4 Kişilik">4 Kişilik Oda ({tur.fiyat4Lu} $)</option>
              </select>
              <input
                type="text"
                placeholder="Pasaport No"
                value={pasaportNo}
                onChange={(e) => setPasaportNo(e.target.value)}
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono uppercase focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
              />
              <input
                type="text"
                placeholder="Uçuş PNR (TK892A)"
                value={pnrKodu}
                onChange={(e) => setPnrKodu(e.target.value)}
                className="border border-stone-300 rounded-xl px-3 py-2 text-xs sm:text-sm uppercase focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
              />
              <button
                type="submit"
                className="bg-[#141416] hover:bg-zinc-800 text-[#DFB468] font-semibold py-2 px-4 rounded-xl text-xs sm:text-sm transition"
              >
                + Kafileye Ekle
              </button>
            </div>
          </form>
        </div>
      )}

      {altSekme === "kayit" && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-4">#</th>
                  <th className="p-4">Ad Soyad & İletişim</th>
                  <th className="p-4">Oda Tipi</th>
                  <th className="p-4">Pasaport</th>
                  <th className="p-4">Vize</th>
                  <th className="p-4">Ödeme & Bakiye</th>
                  <th className="p-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {turUmrecileri.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-stone-400">
                      Bu tura henüz kayıtlı yolcu bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  turUmrecileri.map((u, idx) => {
                    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                    const odemeYuzdesi =
                      u.toplamTutar > 0
                        ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
                        : 100;
                    const aktifTaksitSayisi = (u.taksitPlani || []).filter(
                      (t) => !t.odendi
                    ).length;

                    if (duzenlenenId === u.id && editForm) {
                      return (
                        <tr key={u.id} className="bg-stone-50">
                          <td className="p-3 text-stone-400">{idx + 1}</td>
                          <td className="p-3 space-y-1">
                            <input
                              type="text"
                              value={editForm.adSoyad}
                              onChange={(e) =>
                                setEditForm({ ...editForm, adSoyad: e.target.value })
                              }
                              className="w-full border border-stone-300 rounded px-2 py-1 text-xs font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                            <input
                              type="text"
                              placeholder="Telefon"
                              value={editForm.telefon}
                              onChange={(e) =>
                                setEditForm({ ...editForm, telefon: e.target.value })
                              }
                              className="w-full border border-stone-300 rounded px-2 py-1 text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                          </td>
                          <td className="p-3">
                            <select
                              value={editForm.odaTipi}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  odaTipi: e.target.value as
                                    | "2 Kişilik"
                                    | "3 Kişilik"
                                    | "4 Kişilik",
                                })
                              }
                              className="border border-stone-300 rounded px-2 py-1 text-xs bg-white font-semibold"
                            >
                              <option value="2 Kişilik">2 Kişilik</option>
                              <option value="3 Kişilik">3 Kişilik</option>
                              <option value="4 Kişilik">4 Kişilik</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <input
                              type="text"
                              value={editForm.pasaportNo}
                              onChange={(e) =>
                                setEditForm({ ...editForm, pasaportNo: e.target.value })
                              }
                              className="w-28 border border-stone-300 rounded px-2 py-1 text-xs font-mono uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                          </td>
                          <td className="p-3 text-xs">{editForm.vizeDurumu}</td>
                          <td className="p-3">
                            <label className="block text-[10px] text-stone-500">
                              Max {editForm.toplamTutar}$
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={editForm.toplamTutar}
                              value={editForm.odenenTutar}
                              onChange={(e) => {
                                const val = Math.min(
                                  editForm.toplamTutar,
                                  Math.max(0, Number(e.target.value))
                                );
                                setEditForm({ ...editForm, odenenTutar: val });
                              }}
                              className="w-24 border border-stone-300 rounded px-2 py-1 text-xs font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                          </td>
                          <td className="p-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={duzenlemeKaydet}
                              className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-1 rounded text-xs font-semibold"
                            >
                              <Check className="w-3.5 h-3.5" /> Kaydet
                            </button>
                            <button
                              onClick={() => {
                                setDuzenlenenId(null);
                                setEditForm(null);
                              }}
                              className="inline-flex items-center bg-stone-200 text-stone-700 p-1 rounded text-xs"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={u.id} className="hover:bg-stone-50">
                        <td className="p-4 text-stone-400 font-medium">{idx + 1}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-stone-800">{u.adSoyad}</span>
                            {u.hocaMi && (
                              <span className="px-2 py-0.5 rounded-md bg-[#141416] text-[#DFB468] text-[10px] font-bold">
                                Kafile Hocası
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-500">
                            {u.telefon || "Tel yok"}
                            {u.referansHoca ? ` • Ref: ${u.referansHoca}` : ""}
                          </div>
                        </td>
                        <td className="p-4 text-stone-700 font-medium">{u.odaTipi}</td>
                        <td className="p-4">
                          <button
                            onClick={() => onPasaportToggle(u.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                              u.pasaportTeslim
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {u.pasaportTeslim ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Teslim ({u.pasaportNo || "Var"})
                              </>
                            ) : (
                              <>
                                <FileWarning className="w-3.5 h-3.5" /> Eksik
                              </>
                            )}
                          </button>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => onVizeDegistir(u.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                              u.vizeDurumu === "Onaylandı"
                                ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                                : u.vizeDurumu === "Bekliyor"
                                ? "bg-amber-50 text-amber-900 border-amber-300"
                                : "bg-stone-100 text-stone-600 border-stone-200"
                            }`}
                          >
                            <Clock className="w-3 h-3" /> {u.vizeDurumu}
                          </button>
                        </td>

                        <td className="p-4">
                          {u.ucretsizMi ? (
                            <span className="inline-block w-[196px] text-center text-xs font-bold text-stone-800 px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300">
                              0 $ (Ücretsiz)
                            </span>
                          ) : odemeGirilenId === u.id ? (
                            <div className="bg-stone-50 p-2 rounded-xl border border-[var(--ns-accent,#DFB468)] space-y-1.5 w-[230px]">
                              <div className="flex items-center justify-between gap-1">
                                <div className="inline-flex bg-stone-200/80 p-0.5 rounded-lg text-[10px]">
                                  <button
                                    type="button"
                                    onClick={() => setOdemeModu("tek-odeme")}
                                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                                      odemeModu === "tek-odeme"
                                        ? "bg-[#141416] text-[#DFB468]"
                                        : "text-stone-600"
                                    }`}
                                  >
                                    Ödeme Gir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setOdemeModu("taksit")}
                                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                                      odemeModu === "taksit"
                                        ? "bg-[#141416] text-[#DFB468]"
                                        : "text-stone-600"
                                    }`}
                                  >
                                    Taksit
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setOdemeGirilenId(null)}
                                  className="text-stone-400 hover:text-stone-700 p-0.5"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {odemeModu === "tek-odeme" ? (
                                <div className="flex items-center gap-1.5">
                                  <div className="relative flex-1">
                                    <span className="absolute left-2.5 top-1.5 text-xs font-bold text-[#9E7538]">
                                      $
                                    </span>
                                    <input
                                      type="number"
                                      placeholder="+/- Tutar"
                                      autoFocus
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
                                        if (e.key === "Escape") setOdemeGirilenId(null);
                                      }}
                                      className="w-full h-8 pl-6 pr-2 border border-stone-300 focus:border-[var(--ns-accent,#DFB468)] bg-white rounded-lg text-xs font-bold focus:outline-none"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => odemeOnayla(u.id)}
                                    className="h-8 bg-[#141416] text-[#DFB468] px-3 rounded-lg text-xs font-bold"
                                  >
                                    Onayla
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-1.5 text-[11px]">
                                  {(u.taksitPlani || []).length > 0 ? (
                                    <>
                                      {(u.taksitPlani || []).map((tk, tIdx) => (
                                        <div
                                          key={tk.id}
                                          className="flex items-center justify-between gap-2 bg-white px-2 py-1 rounded-lg border border-stone-200"
                                        >
                                          <span>
                                            {tIdx + 1}. ({tk.vadeTarihi}):{" "}
                                            <strong>{tk.tutar}$</strong>
                                          </span>
                                          {tk.odendi ? (
                                            <span className="text-emerald-600 font-bold">
                                              Ödendi ✓
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => taksitOde(u, tk.id)}
                                              className="bg-[#141416] text-[#DFB468] px-2 py-0.5 rounded font-bold"
                                            >
                                              Öde
                                            </button>
                                          )}
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() => taksitPlaniniKaldir(u)}
                                        className="text-[10px] text-red-500 hover:underline"
                                      >
                                        Taksit Planını Sil
                                      </button>
                                    </>
                                  ) : kalan > 0 ? (
                                    <div className="flex items-center gap-1.5">
                                      <select
                                        value={yeniTaksitSayisi}
                                        onChange={(e) =>
                                          setYeniTaksitSayisi(Number(e.target.value))
                                        }
                                        className="h-8 border border-stone-300 rounded-lg px-2 bg-white font-bold"
                                      >
                                        {[2, 3, 4, 5, 6].map((n) => (
                                          <option key={n} value={n}>
                                            {n} Taksit
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => taksitPlaniOlustur(u)}
                                        className="flex-1 h-8 bg-[#141416] text-[#DFB468] px-2.5 rounded-lg font-bold"
                                      >
                                        Böl ({kalan}$)
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-emerald-600 font-semibold block text-center py-1">
                                      ✓ Borç tamamlandı
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="w-[196px] inline-flex items-center justify-between gap-2 bg-stone-50/90 px-2.5 py-1.5 rounded-xl border border-stone-200/80">
                              <div className="flex-1 min-w-0 space-y-1 text-center">
                                <div className="text-[11px] font-bold text-stone-800 whitespace-nowrap leading-none">
                                  {u.odenenTutar}
                                  <span className="text-stone-400 font-normal">
                                    /{u.toplamTutar}$
                                  </span>
                                </div>

                                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      kalan === 0
                                        ? "bg-emerald-500"
                                        : "bg-gradient-to-r from-[#DFB468] to-[#C59B52]"
                                    }`}
                                    style={{ width: `${odemeYuzdesi}%` }}
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setOdemeGirilenId(u.id);
                                  setOdemeModu("tek-odeme");
                                  setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                                }}
                                className="touch-manipulation inline-flex items-center justify-center gap-1 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-2 py-1.5 rounded-lg text-[10px] font-bold shadow-2xs transition shrink-0"
                              >
                                <DollarSign className="w-3 h-3" />
                                <span>Ödeme</span>
                                {aktifTaksitSayisi > 0 && (
                                  <span className="px-1 rounded bg-[#DFB468] text-[#111113] text-[9px]">
                                    {aktifTaksitSayisi}T
                                  </span>
                                )}
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setDuzenlenenId(u.id);
                              setEditForm({ ...u });
                            }}
                            className="inline-flex items-center gap-1 bg-white border border-stone-300 hover:bg-stone-100 text-stone-700 px-2.5 py-1 rounded-lg text-xs font-medium"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Düzenle
                          </button>
                          <button
                            onClick={() => onUmreciSil(u.id)}
                            className="inline-flex items-center bg-white border border-red-200 hover:bg-red-50 text-red-600 p-1.5 rounded-lg text-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {altSekme === "ucak" && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-stone-700 font-bold">
              Havayolu Bildirim ve Bilet Kontrol Listesi
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Grup PNR (Örn: TK892A)"
                maxLength={8}
                value={topluPnr}
                onChange={(e) => setTopluPnr(e.target.value.toUpperCase())}
                className="border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-mono uppercase bg-white w-44 focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
              />
              <button
                type="button"
                onClick={() => {
                  if (!topluPnr.trim()) return;
                  onTopluPnrAta(tur.id, topluPnr.trim());
                  setTopluPnr("");
                }}
                className="bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                Tüm Kafileye Uygula
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-4">Sıra</th>
                  <th className="p-4">Yolcu Adı Soyadı</th>
                  <th className="p-4">TC Kimlik No</th>
                  <th className="p-4">Pasaport No</th>
                  <th className="p-4">Bilet / PNR Kodu (Yazılabilir)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {turUmrecileri.map((u, idx) => (
                  <tr key={u.id} className="hover:bg-stone-50">
                    <td className="p-4 text-stone-400">{idx + 1}</td>
                    <td className="p-4 font-semibold text-stone-800">{u.adSoyad}</td>
                    <td className="p-4 font-mono text-xs">{u.tcNo || "Girilmedi"}</td>
                    <td className="p-4 font-mono text-xs">{u.pasaportNo || "Eksik"}</td>
                    <td className="p-4">
                      <input
                        type="text"
                        placeholder="PNR Girin..."
                        maxLength={8}
                        value={u.pnrKodu}
                        onChange={(e) =>
                          onUmreciGuncelle({
                            ...u,
                            pnrKodu: e.target.value.toUpperCase(),
                          })
                        }
                        className="w-32 border border-stone-300 focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 rounded-lg px-2.5 py-1 font-mono text-xs font-bold uppercase bg-stone-50 focus:bg-white focus:outline-none transition"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {altSekme === "hoca" && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
          <div className="border-b border-stone-100 pb-3 flex flex-wrap justify-between items-center gap-2">
            <div>
              <h3 className="font-bold text-stone-800 text-base">
                Kafile Hocaları & Prim Hakediş Tablosu
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Yolcu kayıtlarında referans olarak belirtilen hocaların getirdiği toplam yolcu sayısı ve hakediş primleri.
              </p>
            </div>
            <span className="text-xs font-bold bg-[#141416] text-[#DFB468] px-3 py-1.5 rounded-xl">
              Varsayılan Tur Primi: {tur.hocaPrimUsd ?? 50} $ / Kişi
            </span>
          </div>

          {hocaDagilimi.length === 0 ? (
            <div className="p-10 text-center text-sm text-stone-400">
              Bu kafilenin yolcularında henüz &quot;Referans Hoca&quot; seçilmiş bir kayıt bulunmuyor.
            </div>
          ) : (
            <div className="space-y-3">
              {hocaDagilimi.map(([hocaAdi, kisiSayisi]) => {
                const birimPrim = hocaOzelPrimGetir(hocaAdi);
                const toplamPrim = kisiSayisi * birimPrim;
                return (
                  <div
                    key={hocaAdi}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <div>
                      <h4 className="font-bold text-stone-900 text-base">
                        {hocaAdi}
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Getirdiği Yolcu: <strong>{kisiSayisi} Kişi</strong> • Kişi Başı Prim:{" "}
                        <strong>{birimPrim}$</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold text-[#9E7538]">
                        Toplam Hakediş: {toplamPrim} $
                      </span>
                      <button
                        type="button"
                        onClick={() => kasayaHocaPrimiIsle(hocaAdi, toplamPrim)}
                        className="touch-manipulation bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs"
                      >
                        Kasaya Gider Olarak İşle →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {altSekme === "oda" && (
        <div className="space-y-6">
          {odaUyariMesaji && (
            <div className="bg-red-950 text-red-200 border border-red-700 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs md:text-sm font-medium shadow-sm">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <span>{odaUyariMesaji}</span>
              </div>
              <button
                type="button"
                onClick={() => setOdaUyariMesaji("")}
                className="text-red-300 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropToHavuz}
            className="bg-white p-5 rounded-2xl border-2 border-dashed border-[var(--ns-accent,#DFB468)] shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-stone-800">
                  Odaya Yerleşmeyi Bekleyen Yolcular ({odasizKalanlar.length} Kişi)
                </h3>
                <p className="text-xs text-stone-500">
                  Her yolcu yalnızca kayıtlı olduğu oda tipine (2&apos;li, 3&apos;lü veya 4&apos;lü) yerleştirilebilir.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => odalariYenidenOlusturVeYerlestir(turUmrecileri)}
                  className="inline-flex items-center gap-1.5 text-xs bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-3 py-1.5 rounded-lg font-semibold transition shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Odaları Yenile & Soyadına Göre Yerleştir
                </button>
                <button
                  type="button"
                  onClick={() => ekstraOdaEkle(2)}
                  className="inline-flex items-center gap-1 text-xs bg-stone-100 hover:bg-stone-200 text-stone-800 px-2.5 py-1.5 rounded-lg font-medium transition"
                >
                  <Plus className="w-3.5 h-3.5" /> +2&apos;li
                </button>
                <button
                  type="button"
                  onClick={() => ekstraOdaEkle(3)}
                  className="inline-flex items-center gap-1 text-xs bg-stone-100 hover:bg-stone-200 text-stone-800 px-2.5 py-1.5 rounded-lg font-medium transition"
                >
                  <Plus className="w-3.5 h-3.5" /> +3&apos;lü
                </button>
                <button
                  type="button"
                  onClick={() => ekstraOdaEkle(4)}
                  className="inline-flex items-center gap-1 text-xs bg-stone-100 hover:bg-stone-200 text-stone-800 px-2.5 py-1.5 rounded-lg font-medium transition"
                >
                  <Plus className="w-3.5 h-3.5" /> +4&apos;lü
                </button>
              </div>
            </div>

            {odasizKalanlar.length === 0 ? (
              <div className="py-3 text-center text-xs text-emerald-700 bg-emerald-50/70 rounded-xl font-medium">
                ✓ Tüm yolcular odalara yerleştirildi!
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {odasizKalanlar.map((kisi) => (
                  <div
                    key={kisi.id}
                    draggable
                    onDragStart={() => handleDragStart(kisi.id)}
                    onDragEnd={() => {
                      setSuruklenenKisiId(null);
                      setHedefOdaId(null);
                    }}
                    className="cursor-grab active:cursor-grabbing select-none bg-[#141416] hover:bg-zinc-800 text-white border border-zinc-700 hover:border-[#DFB468] px-3.5 py-2.5 rounded-xl shadow-xs flex items-center gap-2 transition"
                  >
                    <GripVertical className="w-4 h-4 text-[#DFB468] shrink-0" />
                    <div>
                      <div className="text-xs font-bold tracking-wide text-white">
                        {kisi.adSoyad}
                      </div>
                      <div className="text-[10px] text-[#DFB468]">{kisi.odaTipi} Tercihli</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {turOdalari.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center text-sm text-stone-400">
              Bu tura henüz yolcu kaydedilmediği için oda açılmadı.
            </div>
          ) : (
            <div className="space-y-6">
              {([2, 3, 4] as const).map((kapasite) => {
                const grupOdalari = turOdalari.filter((o) => o.kapasite === kapasite);
                if (grupOdalari.length === 0) return null;

                const uyumluMu =
                  !suruklenenYolcu || suruklenenYolcu.odaTipi === `${kapasite} Kişilik`;

                return (
                  <div
                    key={kapasite}
                    className={`space-y-3 transition-opacity ${
                      !uyumluMu ? "opacity-45" : "opacity-100"
                    }`}
                  >
                    <h4 className="text-sm font-bold text-stone-700 flex items-center gap-2">
                      <BedDouble className="w-4 h-4 text-[#B88B4A]" /> {kapasite} Kişilik Odalar (
                      {grupOdalari.length} Oda)
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {grupOdalari.map((oda, odaIndex) => {
                        const odaUyeleri = oda.uyelerIds
                          .map((id) => turUmrecileri.find((u) => u.id === id))
                          .filter(Boolean) as Umreci[];
                        const doluMu = odaUyeleri.length >= oda.kapasite;
                        const bosYatakSayisi = oda.kapasite - odaUyeleri.length;
                        const uzerineSurukleniyor =
                          hedefOdaId === oda.id && !oda.kilitli && !doluMu && uyumluMu;

                        return (
                          <div
                            key={oda.id}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (!oda.kilitli && !doluMu && uyumluMu) setHedefOdaId(oda.id);
                            }}
                            onDragLeave={() => setHedefOdaId(null)}
                            onDrop={() => handleDropToOda(oda)}
                            className={`p-4 rounded-2xl border-2 transition flex flex-col justify-between min-h-[210px] ${
                              oda.kilitli
                                ? "bg-stone-100/90 border-stone-400"
                                : uzerineSurukleniyor
                                ? "bg-stone-50 border-[var(--ns-accent,#DFB468)] scale-[1.01] shadow-md"
                                : doluMu
                                ? "bg-white border-emerald-300 shadow-xs"
                                : "bg-white border-stone-200 shadow-xs"
                            }`}
                          >
                            <div>
                              <div className="flex justify-between items-center border-b border-stone-200/80 pb-2.5 mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-stone-800 text-sm">
                                    Oda #{odaIndex + 1}
                                  </span>
                                  <span className="text-[11px] text-stone-400">
                                    ({oda.kapasite} Kişilik)
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-xs px-2 py-0.5 rounded-md font-bold ${
                                      doluMu
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-[#141416] text-[#DFB468]"
                                    }`}
                                  >
                                    {odaUyeleri.length} / {oda.kapasite}
                                  </span>
                                  {!oda.kilitli && odaUyeleri.length === 0 && (
                                    <button
                                      type="button"
                                      onClick={() => bosOdayiSil(oda)}
                                      title="Boş Odayı Sil"
                                      className="text-stone-400 hover:text-red-600 p-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-2">
                                {odaUyeleri.map((uye) => (
                                  <div
                                    key={uye.id}
                                    draggable={!oda.kilitli}
                                    onDragStart={() => handleDragStart(uye.id, oda)}
                                    onDragEnd={() => {
                                      setSuruklenenKisiId(null);
                                      setHedefOdaId(null);
                                    }}
                                    className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs transition ${
                                      oda.kilitli
                                        ? "bg-stone-200/70 border-stone-300 text-stone-700 cursor-not-allowed"
                                        : "bg-[#141416] text-white border-zinc-700 cursor-grab active:cursor-grabbing"
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 truncate">
                                      {!oda.kilitli && (
                                        <GripVertical className="w-3.5 h-3.5 text-[#DFB468] shrink-0" />
                                      )}
                                      <span className="font-semibold truncate">{uye.adSoyad}</span>
                                    </div>
                                    {!oda.kilitli && (
                                      <button
                                        type="button"
                                        onClick={() => odadanCikarButonu(oda, uye.id)}
                                        title="Odadan Çıkar"
                                        className="text-stone-400 hover:text-red-400 p-0.5 shrink-0"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                ))}

                                {Array.from({ length: bosYatakSayisi }).map((_, bIdx) => (
                                  <div
                                    key={bIdx}
                                    className="border border-dashed border-stone-300 rounded-xl px-3 py-2 text-[11px] text-stone-400 text-center bg-stone-50/50"
                                  >
                                    {oda.kilitli
                                      ? "Boş Yatak (Kilitli)"
                                      : !uyumluMu
                                      ? `Sadece ${oda.kapasite} Kişilik Yolcu`
                                      : "+ Buraya Yolcu Sürükleyin"}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="pt-3 mt-3 border-t border-stone-200/70 flex justify-end">
                              <button
                                type="button"
                                onClick={() => odaKilitDegistir(oda.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  oda.kilitli
                                    ? "bg-stone-800 text-[#DFB468]"
                                    : "bg-stone-100 hover:bg-stone-200 text-stone-600"
                                }`}
                              >
                                {oda.kilitli ? (
                                  <>
                                    <Lock className="w-3.5 h-3.5" /> Kilitli (Kilidi Aç)
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="w-3.5 h-3.5" /> Odayı Kilitle
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}