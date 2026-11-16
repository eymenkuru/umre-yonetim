"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  UserPlus,
  Search,
  CheckCircle2,
  Clock,
  FileWarning,
  Phone,
  Edit3,
  Trash2,
  Check,
  X,
  DollarSign,
  Users,
  ScanLine,
  CreditCard,
  BedDouble,
  RotateCcw,
  Tag,
  ChevronDown,
  ChevronUp,
  Plane,
} from "lucide-react";
import { TurPaketi, Umreci, TaksitKalemi } from "./TurHesaplayici";
import PasaportTarayici from "./PasaportTarayici";
import TurSecici from "./TurSecici";
import OzelSecici from "./OzelSecici";

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  varsayilanSadeceEksikler?: boolean;
  onUmreciEkle: (yeni: Umreci) => void;
  onTopluUmreciEkle: (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
  onUmreciGuncelle: (guncel: Umreci) => void;
  onOdemeEkle: (umreciId: number, tutarUsd: number) => void;
  onUmreciSil: (id: number) => void;
  onPasaportToggle: (id: number) => void;
  onVizeDegistir: (id: number) => void;
}

type DurumFiltresi = "tumu" | "eksik" | "borclu" | "tamam";

export default function UmreciTakip({
  turlar,
  umreciler,
  varsayilanSadeceEksikler = false,
  onUmreciEkle,
  onTopluUmreciEkle,
  onUmreciGuncelle,
  onOdemeEkle,
  onUmreciSil,
  onPasaportToggle,
  onVizeDegistir,
}: Props) {
  const [anaMod, setAnaMod] = useState<"liste" | "kayit-al">("liste");
  const [kayitYontemi, setKayitYontemi] = useState<"pasaport-tara" | "manuel-ekle">(
    "pasaport-tara"
  );

  const [arama, setArama] = useState("");
  const [turFiltreId, setTurFiltreId] = useState<string>("tumu");
  const [durumFiltresi, setDurumFiltresi] = useState<DurumFiltresi>(
    varsayilanSadeceEksikler ? "eksik" : "tumu"
  );
  const [kapaliTurlar, setKapaliTurlar] = useState<Record<number, boolean>>({});
  const [kayitBasariliMesaj, setKayitBasariliMesaj] = useState<string>("");
  const [silinenSonUmreci, setSilinenSonUmreci] = useState<Umreci | null>(null);

  useEffect(() => {
    if (varsayilanSadeceEksikler) {
      setAnaMod("liste");
      setDurumFiltresi("eksik");
    } else {
      setDurumFiltresi("tumu");
    }
  }, [varsayilanSadeceEksikler]);

  // Manuel Kayıt Form State'leri
  const [adSoyad, setAdSoyad] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [telefon, setTelefon] = useState("");
  const [seciliTurId, setSeciliTurId] = useState<number>(turlar[0]?.id ?? 1);
  const [odaTipi, setOdaTipi] = useState<"2 Kişilik" | "3 Kişilik" | "4 Kişilik">(
    "2 Kişilik"
  );
  const [pasaportNo, setPasaportNo] = useState("");

  // İsteğe Bağlı Özel Seçenekler
  const [ozelSeceneklerAcik, setOzelSeceneklerAcik] = useState<boolean>(false);
  const [yolcuTipi, setYolcuTipi] = useState<"Yetişkin" | "Çocuk" | "Bebek">(
    "Yetişkin"
  );
  const [hocaMi, setHocaMi] = useState<boolean>(false);
  const [ucretsizMi, setUcretsizMi] = useState<boolean>(false);
  const [indirimUsd, setIndirimUsd] = useState<number>(0);
  const [referansHoca, setReferansHoca] = useState<string>("");

  const adRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const tcRef = useRef<HTMLInputElement>(null);
  const pasaportRef = useRef<HTMLInputElement>(null);

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Umreci | null>(null);

  // Ödeme & Taksit Sekmesi State'leri
  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [odemeModu, setOdemeModu] = useState<"tek-odeme" | "taksit">("tek-odeme");
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");
  const [yeniTaksitSayisi, setYeniTaksitSayisi] = useState<number>(3);

  const aktifTur = turlar.find((t) => t.id === Number(seciliTurId)) || turlar[0];

  const paketFiyatiHesapla = (
    turObj: TurPaketi | undefined,
    secilenOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik",
    tip: "Yetişkin" | "Çocuk" | "Bebek",
    ucretsiz: boolean,
    indirim: number
  ) => {
    if (ucretsiz) return 0;
    if (!turObj) return 1450;
    let taban =
      secilenOda === "2 Kişilik"
        ? turObj.fiyat2Li
        : secilenOda === "3 Kişilik"
        ? turObj.fiyat3Lu
        : turObj.fiyat4Lu;
    if (tip === "Bebek") {
      taban = turObj.fiyatBebek ?? Math.round(turObj.fiyat4Lu * 0.45);
    } else if (tip === "Çocuk") {
      taban = turObj.fiyatCocuk ?? Math.round(turObj.fiyat4Lu * 0.75);
    }
    return Math.max(0, taban - Math.max(0, Number(indirim || 0)));
  };

  const otomatikFiyat = paketFiyatiHesapla(
    aktifTur,
    odaTipi,
    yolcuTipi,
    ucretsizMi,
    indirimUsd
  );

  const kayitliHocalar = Array.from(
    new Set(
      umreciler
        .filter((u) => u.hocaMi)
        .map((u) => u.adSoyad.trim())
        .filter(Boolean)
    )
  );

  const kayitEkle = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!adSoyad.trim() || !aktifTur) return;

    const yeniIsim = adSoyad.toUpperCase();
    onUmreciEkle({
      id: Date.now(),
      adSoyad: yeniIsim,
      tcNo,
      telefon,
      turId: aktifTur.id,
      odaTipi,
      yolcuTipi,
      hocaMi,
      ucretsizMi,
      indirimUsd: ucretsizMi ? 0 : Math.max(0, Number(indirimUsd || 0)),
      referansHoca: hocaMi ? "" : referansHoca.trim(),
      pasaportNo: pasaportNo.toUpperCase(),
      pasaportTeslim: pasaportNo.trim().length > 0,
      vizeDurumu: "Başvurulmadı",
      pnrKodu: "",
      toplamTutar: otomatikFiyat,
      odenenTutar: 0,
    });

    setAdSoyad("");
    setTcNo("");
    setTelefon("");
    setPasaportNo("");
    setYolcuTipi("Yetişkin");
    setHocaMi(false);
    setUcretsizMi(false);
    setIndirimUsd(0);
    setKayitBasariliMesaj(`${yeniIsim} başarıyla kafileye eklendi.`);
    setTimeout(() => setKayitBasariliMesaj(""), 3500);
    setTimeout(() => adRef.current?.focus(), 50);
  };

  const handleEnterGecis = (
    e: React.KeyboardEvent<HTMLInputElement>,
    sonrakiRef?: React.RefObject<HTMLInputElement | null>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (sonrakiRef?.current) {
        sonrakiRef.current.focus();
      } else {
        kayitEkle();
      }
    }
  };

  const umreciSilVeGeriAlHazirla = (yolcu: Umreci) => {
    setSilinenSonUmreci(yolcu);
    onUmreciSil(yolcu.id);
    setTimeout(() => {
      setSilinenSonUmreci((mevcut) => (mevcut?.id === yolcu.id ? null : mevcut));
    }, 6000);
  };

  const silineniGeriAl = () => {
    if (!silinenSonUmreci) return;
    onUmreciEkle(silinenSonUmreci);
    setSilinenSonUmreci(null);
    setKayitBasariliMesaj(`${silinenSonUmreci.adSoyad} geri yüklendi.`);
    setTimeout(() => setKayitBasariliMesaj(""), 3000);
  };

  const duzenlemeKaydet = () => {
    if (!editForm || !editForm.adSoyad.trim()) return;
    const ilgiliTur = turlar.find((t) => t.id === Number(editForm.turId));
    const guncelFiyat = paketFiyatiHesapla(
      ilgiliTur,
      editForm.odaTipi,
      editForm.yolcuTipi || "Yetişkin",
      Boolean(editForm.ucretsizMi),
      Number(editForm.indirimUsd || 0)
    );

    onUmreciGuncelle({
      ...editForm,
      adSoyad: editForm.adSoyad.toUpperCase(),
      referansHoca: editForm.hocaMi ? "" : editForm.referansHoca || "",
      pasaportNo: editForm.pasaportNo.toUpperCase(),
      pasaportTeslim: editForm.pasaportNo.trim().length > 0 || editForm.pasaportTeslim,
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

  const eksikSayisi = umreciler.filter(
    (u) => !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
  ).length;
  const borcluSayisi = umreciler.filter(
    (u) => !u.ucretsizMi && u.toplamTutar - u.odenenTutar > 0
  ).length;
  const tamamlananSayisi = umreciler.filter(
    (u) =>
      u.pasaportTeslim &&
      u.vizeDurumu === "Onaylandı" &&
      (u.ucretsizMi || u.toplamTutar - u.odenenTutar <= 0)
  ).length;

  const filtrelenmisListe = umreciler.filter((u) => {
    const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
    const q = arama.trim().toLowerCase();
    const aramaUyumu =
      !q ||
      u.adSoyad.toLowerCase().includes(q) ||
      turAdi.toLowerCase().includes(q) ||
      u.pasaportNo.toLowerCase().includes(q) ||
      u.tcNo.toLowerCase().includes(q) ||
      (u.telefon || "").includes(q) ||
      (u.referansHoca || "").toLowerCase().includes(q);

    const turUyumu = turFiltreId === "tumu" ? true : u.turId === Number(turFiltreId);

    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
    const evrakTamam = u.pasaportTeslim && u.vizeDurumu === "Onaylandı";

    const durumUyumu =
      durumFiltresi === "tumu"
        ? true
        : durumFiltresi === "eksik"
        ? !evrakTamam
        : durumFiltresi === "borclu"
        ? !u.ucretsizMi && kalan > 0
        : evrakTamam && (u.ucretsizMi || kalan <= 0);

    return aramaUyumu && turUyumu && durumUyumu;
  });

  const gruplanmisKafileler = (() => {
    const gruplar: { turId: number; turAdi: string; tarih: string; yolcular: Umreci[] }[] = [];

    turlar.forEach((tur) => {
      const kisiler = filtrelenmisListe.filter((u) => u.turId === tur.id);
      if (kisiler.length > 0 || Number(turFiltreId) === tur.id) {
        gruplar.push({
          turId: tur.id,
          turAdi: tur.ad,
          tarih: tur.baslangicTarihi,
          yolcular: kisiler,
        });
      }
    });

    const bilinenTurIds = new Set(turlar.map((t) => t.id));
    const digerleri = filtrelenmisListe.filter((u) => !bilinenTurIds.has(u.turId));
    if (digerleri.length > 0) {
      gruplar.push({
        turId: -1,
        turAdi: "Diğer / Arşiv Kafile Kayıtları",
        tarih: "-",
        yolcular: digerleri,
      });
    }

    return gruplar;
  })();

  const renderYolcuKarti = (u: Umreci, siraNo: number) => {
    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
    const odemeYuzdesi =
      u.toplamTutar > 0
        ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
        : 100;
    const aktifTaksitSayisi = (u.taksitPlani || []).filter((t) => !t.odendi).length;
    const duzenleniyorMu = duzenlenenId === u.id && editForm;

    if (duzenleniyorMu) {
      return (
        <div
          key={u.id}
          className="p-4 rounded-2xl bg-[#FBF6EC]/80 border-2 border-[#DFB468] space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#8C662E]">
              Yolcu Kaydını Düzenle (#{siraNo})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={duzenlemeKaydet}
                className="touch-manipulation inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" /> Kaydet
              </button>
              <button
                type="button"
                onClick={() => {
                  setDuzenlenenId(null);
                  setEditForm(null);
                }}
                className="touch-manipulation bg-stone-200 hover:bg-stone-300 text-stone-700 p-1.5 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                Ad Soyad
              </label>
              <input
                type="text"
                value={editForm.adSoyad}
                onChange={(e) =>
                  setEditForm({ ...editForm, adSoyad: e.target.value })
                }
                className="w-full h-9 border border-stone-300 rounded-xl px-2.5 font-bold uppercase bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                Telefon
              </label>
              <input
                type="text"
                value={editForm.telefon}
                onChange={(e) =>
                  setEditForm({ ...editForm, telefon: e.target.value })
                }
                className="w-full h-9 border border-stone-300 rounded-xl px-2.5 bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                T.C. Kimlik No
              </label>
              <input
                type="text"
                maxLength={11}
                value={editForm.tcNo}
                onChange={(e) =>
                  setEditForm({ ...editForm, tcNo: e.target.value })
                }
                className="w-full h-9 border border-stone-300 rounded-xl px-2.5 font-mono bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                Pasaport No
              </label>
              <input
                type="text"
                value={editForm.pasaportNo}
                onChange={(e) =>
                  setEditForm({ ...editForm, pasaportNo: e.target.value })
                }
                className="w-full h-9 border border-stone-300 rounded-xl px-2.5 font-mono uppercase bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                Kafile / Tur
              </label>
              <TurSecici
                turlar={turlar}
                seciliDeger={editForm.turId}
                onDegistir={(val) =>
                  setEditForm({ ...editForm, turId: Number(val) })
                }
                compact={true}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                  Oda Tipi
                </label>
                <OzelSecici
                  compact={true}
                  secenekler={[
                    { value: "2 Kişilik", label: "2 Kişilik" },
                    { value: "3 Kişilik", label: "3 Kişilik" },
                    { value: "4 Kişilik", label: "4 Kişilik" },
                  ]}
                  seciliDeger={editForm.odaTipi}
                  onDegistir={(val) =>
                    setEditForm({
                      ...editForm,
                      odaTipi: val as "2 Kişilik" | "3 Kişilik" | "4 Kişilik",
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                  Yaş Grubu
                </label>
                <OzelSecici
                  compact={true}
                  secenekler={[
                    { value: "Yetişkin", label: "Yetişkin" },
                    { value: "Çocuk", label: "Çocuk" },
                    { value: "Bebek", label: "Bebek" },
                  ]}
                  seciliDeger={editForm.yolcuTipi || "Yetişkin"}
                  onDegistir={(val) =>
                    setEditForm({
                      ...editForm,
                      yolcuTipi: val as "Yetişkin" | "Çocuk" | "Bebek",
                    })
                  }
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-stone-500 mb-1">
                Referans Hoca Seçimi
              </label>
              <OzelSecici
                compact={true}
                disabled={Boolean(editForm.hocaMi)}
                secenekler={[
                  { value: "", label: "Referans Yok" },
                  ...kayitliHocalar
                    .filter((h) => h !== editForm.adSoyad)
                    .map((h) => ({ value: h, label: h })),
                ]}
                seciliDeger={editForm.referansHoca || ""}
                onDegistir={(val) =>
                  setEditForm({ ...editForm, referansHoca: val })
                }
              />
            </div>

            <div className="flex flex-col justify-between gap-1">
              <label className="flex items-center gap-1.5 font-bold text-[#8C662E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.hocaMi)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, hocaMi: e.target.checked })
                  }
                />
                Kafile Hocası (Kafile Başı)
              </label>
              <label className="flex items-center gap-1.5 font-bold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.ucretsizMi)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, ucretsizMi: e.target.checked })
                  }
                />
                Ücretsiz / Görevli
              </label>
              {!editForm.ucretsizMi && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-stone-500">İndirim ($):</span>
                  <input
                    type="number"
                    min={0}
                    value={editForm.indirimUsd || 0}
                    onChange={(e) =>
                      setEditForm({ ...editForm, indirimUsd: Number(e.target.value) })
                    }
                    className="w-20 h-7 border border-stone-300 rounded-lg px-2 bg-white font-bold"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={u.id}
        className="p-3.5 md:p-4 rounded-2xl bg-white border border-stone-200/90 hover:border-[#DFB468] transition shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center"
      >
        {/* 1. BÖLÜM: SIRA, İSİM, ROZETLER, TELEFON & MOBİL AKSİYONLAR */}
        <div className="lg:col-span-4 flex items-start justify-between gap-2.5 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-7 h-7 rounded-lg bg-stone-100 text-stone-500 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
              {siraNo}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-stone-800 text-sm break-words leading-snug">
                  {u.adSoyad}
                </span>
                {u.hocaMi && (
                  <span className="px-2 py-0.5 rounded-md bg-[#141416] text-[#DFB468] text-[10px] font-bold shrink-0">
                    Kafile Hocası
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 text-[11px] font-semibold shrink-0">
                  {u.odaTipi}
                </span>
                {u.yolcuTipi === "Bebek" && (
                  <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 border border-pink-200 text-[10px] font-bold shrink-0">
                    Bebek
                  </span>
                )}
                {u.yolcuTipi === "Çocuk" && (
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold shrink-0">
                    Çocuk
                  </span>
                )}
                {u.ucretsizMi && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold shrink-0">
                    Ücretsiz / Görevli
                  </span>
                )}
                {(u.indirimUsd || 0) > 0 && !u.ucretsizMi && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                    -{u.indirimUsd}$
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-500">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-stone-400" />
                  {u.telefon || "Telefon yok"}
                </span>
                {u.tcNo && <span className="font-mono">TC: {u.tcNo}</span>}
                {u.referansHoca && (
                  <span className="text-[#9E7538] font-semibold">
                    Ref: {u.referansHoca}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDuzenlenenId(u.id);
                setEditForm({ ...u });
              }}
              title="Düzenle"
              className="touch-manipulation p-2 rounded-xl border border-stone-200 bg-stone-50 text-stone-600"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => umreciSilVeGeriAlHazirla(u)}
              title="Sil"
              className="touch-manipulation p-2 rounded-xl border border-red-200 bg-red-50/50 text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 2. BÖLÜM: PASAPORT & VİZE */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onPasaportToggle(u.id)}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition truncate ${
              u.pasaportTeslim
                ? "bg-[#FBF6EC] text-[#8C662E] border-[#E6C78A]"
                : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            {u.pasaportTeslim ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {u.pasaportNo ? u.pasaportNo : "Pasaport Var"}
                </span>
              </>
            ) : (
              <>
                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Pasaport Eksik</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onVizeDegistir(u.id)}
            className={`touch-manipulation flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition truncate ${
              u.vizeDurumu === "Onaylandı"
                ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                : u.vizeDurumu === "Bekliyor"
                ? "bg-[#FBF6EC] text-[#8C662E] border-[#DFB468]"
                : "bg-stone-100 text-stone-600 border-stone-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Vize: {u.vizeDurumu}</span>
          </button>
        </div>

        {/* 3. BÖLÜM: ÖDEME DURUMU & MASAÜSTÜ DÜZENLE/SİL */}
        <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-2">
          {u.ucretsizMi ? (
            <div className="flex-1 lg:flex-initial text-center text-xs font-bold text-[#9E7538] px-3 py-2 rounded-xl bg-[#FBF6EC] border border-[#E6C78A]">
              0 $ (Ücretsiz Katılım)
            </div>
          ) : odemeGirilenId === u.id ? (
            <div className="flex-1 bg-stone-50 p-2 rounded-xl border border-[#DFB468] space-y-1.5">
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
                      className="w-full h-8 pl-6 pr-2 border border-stone-300 focus:border-[#DFB468] bg-white rounded-lg text-xs font-bold focus:outline-none"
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
                            {tIdx + 1}. ({tk.vadeTarihi}): <strong>{tk.tutar}$</strong>
                          </span>
                          {tk.odendi ? (
                            <span className="text-emerald-600 font-bold">Ödendi ✓</span>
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
                      <div className="w-28">
                        <OzelSecici
                          compact={true}
                          secenekler={[2, 3, 4, 5, 6].map((n) => ({
                            value: String(n),
                            label: `${n} Taksit`,
                          }))}
                          seciliDeger={String(yeniTaksitSayisi)}
                          onDegistir={(val) => setYeniTaksitSayisi(Number(val))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => taksitPlaniOlustur(u)}
                        className="flex-1 h-9 bg-[#141416] text-[#DFB468] px-2.5 rounded-xl font-bold"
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
            <div className="flex-1 lg:flex-initial flex items-center justify-between gap-2.5 bg-stone-50/90 px-3 py-1.5 rounded-xl border border-stone-200/80 min-w-[205px]">
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-stone-800">
                    {u.odenenTutar}
                    <span className="text-stone-400 font-normal">/{u.toplamTutar}$</span>
                  </span>
                  {kalan === 0 && (
                    <span className="text-[10px] font-bold text-emerald-600">✓ Tamam</span>
                  )}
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
                className="touch-manipulation inline-flex items-center gap-1 bg-[#141416] hover:bg-zinc-800 text-[#DFB468] px-2.5 py-1.5 rounded-lg text-[11px] font-bold shadow-2xs transition shrink-0"
              >
                <DollarSign className="w-3 h-3" />
                <span>Ödeme</span>
                {aktifTaksitSayisi > 0 && (
                  <span className="ml-0.5 px-1 rounded bg-[#DFB468] text-[#111113] text-[9px]">
                    {aktifTaksitSayisi}T
                  </span>
                )}
              </button>
            </div>
          )}

          <div className="hidden lg:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDuzenlenenId(u.id);
                setEditForm({ ...u });
              }}
              title="Düzenle"
              className="touch-manipulation p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-600 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => umreciSilVeGeriAlHazirla(u)}
              title="Sil"
              className="touch-manipulation p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {kayitBasariliMesaj && (
        <div className="fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="flex-1">{kayitBasariliMesaj}</span>
          <button
            type="button"
            onClick={() => setAnaMod("liste")}
            className="underline font-bold text-[#DFB468] shrink-0"
          >
            Listeye Dön →
          </button>
        </div>
      )}

      {silinenSonUmreci && (
        <div className="fixed bottom-24 left-4 z-50 bg-[#141416] text-stone-200 border border-[#DFB468] px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-xs md:text-sm font-medium">
          <span>
            <strong>{silinenSonUmreci.adSoyad}</strong> silindi.
          </span>
          <button
            type="button"
            onClick={silineniGeriAl}
            className="inline-flex items-center gap-1 bg-[#DFB468] text-[#111113] px-3 py-1 rounded-xl text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Geri Al
          </button>
        </div>
      )}

      {/* 1. SEVİYE: NET 2 ANA MOD SEÇİCİ */}
      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setAnaMod("liste")}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            anaMod === "liste"
              ? "bg-[#141416] text-[#DFB468] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>Kayıtlı Umreciler ({umreciler.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setAnaMod("kayit-al")}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            anaMod === "kayit-al"
              ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          <span>+ Yeni Kayıt Al</span>
        </button>
      </div>

      {anaMod === "liste" && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 md:p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-6 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="İsim, TC, pasaport, telefon veya hoca ara..."
                  value={arama}
                  onChange={(e) => setArama(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-stone-50 border border-stone-200 rounded-xl text-xs md:text-sm focus:outline-none focus:border-[#C59B52]"
                />
              </div>

              <div className="md:col-span-6">
                <TurSecici
                  turlar={turlar}
                  umreciler={umreciler}
                  seciliDeger={turFiltreId}
                  onDegistir={(val) => setTurFiltreId(val)}
                  tumunuGoster={true}
                  tumuEtiketi={`Tüm Kafileler (${umreciler.length} Yolcu)`}
                  compact={true}
                />
              </div>
            </div>

            {/* YATAY KAYDIRMASIZ (TAŞMAYAN) 2x2 MOBİL / 4'LÜ MASAÜSTÜ DURUM FİLTRELERİ */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
              {(
                [
                  { id: "tumu", ad: "Tümü", sayi: umreciler.length },
                  { id: "eksik", ad: "Eksik Evrak", sayi: eksikSayisi },
                  { id: "borclu", ad: "Bakiyesi Kalan", sayi: borcluSayisi },
                  { id: "tamam", ad: "Tamamlanan", sayi: tamamlananSayisi },
                ] as const
              ).map((tab) => {
                const aktif = durumFiltresi === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDurumFiltresi(tab.id)}
                    className={`touch-manipulation flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition ${
                      aktif
                        ? "bg-[#141416] text-[#DFB468] border-[#141416] shadow-2xs"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <span className="truncate">{tab.ad}</span>
                    <span
                      className={`ml-1.5 px-1.5 py-0.5 rounded-md text-[10px] shrink-0 ${
                        aktif
                          ? "bg-[#DFB468]/20 text-[#DFB468]"
                          : "bg-white text-stone-500 border border-stone-200"
                      }`}
                    >
                      {tab.sayi}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {gruplanmisKafileler.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-stone-200 text-center text-stone-400 text-sm">
              Seçili kriterlere uygun kayıtlı yolcu bulunamadı.
            </div>
          ) : (
            <div className="space-y-4">
              {gruplanmisKafileler.map((grup) => {
                const kapali = Boolean(kapaliTurlar[grup.turId]);
                const grupEksikSayisi = grup.yolcular.filter(
                  (u) => !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
                ).length;
                const grupKalanAlacak = grup.yolcular.reduce(
                  (acc, u) =>
                    acc + (u.ucretsizMi ? 0 : Math.max(0, u.toplamTutar - u.odenenTutar)),
                  0
                );

                return (
                  <div
                    key={grup.turId}
                    className="bg-stone-50/70 rounded-2xl border border-stone-200/90 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setKapaliTurlar((prev) => ({
                          ...prev,
                          [grup.turId]: !prev[grup.turId],
                        }))
                      }
                      className="touch-manipulation w-full bg-white px-4 py-3.5 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-stone-50 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[#141416] text-[#DFB468] flex items-center justify-center shrink-0">
                          <Plane className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-stone-800 text-sm truncate">
                            {grup.turAdi}
                          </h3>
                          <p className="text-[11px] text-stone-500">
                            Gidiş: {grup.tarih} • {grup.yolcular.length} Yolcu Listeleniyor
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {grupEksikSayisi > 0 && (
                          <span className="px-2 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                            {grupEksikSayisi} Eksik
                          </span>
                        )}
                        <span className="px-2.5 py-1 rounded-lg bg-[#FBF6EC] text-[#8C662E] border border-[#E6C78A] text-[11px] font-bold">
                          Alacak: {grupKalanAlacak.toLocaleString("tr-TR")}$
                        </span>
                        {kapali ? (
                          <ChevronDown className="w-4 h-4 text-stone-400" />
                        ) : (
                          <ChevronUp className="w-4 h-4 text-stone-400" />
                        )}
                      </div>
                    </button>

                    {!kapali && (
                      <div className="p-3 space-y-2.5">
                        {grup.yolcular.length === 0 ? (
                          <p className="text-center text-xs text-stone-400 py-4">
                            Bu kafilede henüz yolcu kaydı yok.
                          </p>
                        ) : (
                          grup.yolcular.map((u, idx) => renderYolcuKarti(u, idx + 1))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {anaMod === "kayit-al" && (
        <div className="space-y-4">
          {/* MOBİLDE DE YAN YANA (2 SÜTUN) NET KAYIT YÖNTEMİ SEÇİCİ */}
          <div className="bg-stone-100/80 p-1.5 rounded-2xl border border-stone-200/90 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKayitYontemi("pasaport-tara")}
              className={`touch-manipulation p-3 sm:p-4 rounded-xl border-2 text-left transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${
                kayitYontemi === "pasaport-tara"
                  ? "bg-[#141416] text-white border-[#DFB468] shadow-sm"
                  : "bg-white text-stone-700 border-transparent hover:border-stone-300"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    kayitYontemi === "pasaport-tara"
                      ? "bg-[#DFB468] text-[#111113]"
                      : "bg-stone-100 text-[#9E7538]"
                  }`}
                >
                  <ScanLine className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs sm:text-sm font-bold leading-snug ${
                      kayitYontemi === "pasaport-tara" ? "text-[#DFB468]" : "text-stone-800"
                    }`}
                  >
                    Pasaport Tara (OCR)
                  </p>
                  <p
                    className={`text-[10px] sm:text-xs mt-0.5 line-clamp-2 ${
                      kayitYontemi === "pasaport-tara" ? "text-stone-300" : "text-stone-500"
                    }`}
                  >
                    Toplu fotoğraftan otomatik oku
                  </p>
                </div>
              </div>
              {kayitYontemi === "pasaport-tara" && (
                <ChevronDown className="w-4 h-4 text-[#DFB468] shrink-0 self-end sm:self-center" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setKayitYontemi("manuel-ekle")}
              className={`touch-manipulation p-3 sm:p-4 rounded-xl border-2 text-left transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 ${
                kayitYontemi === "manuel-ekle"
                  ? "bg-[#141416] text-white border-[#DFB468] shadow-sm"
                  : "bg-white text-stone-700 border-transparent hover:border-stone-300"
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    kayitYontemi === "manuel-ekle"
                      ? "bg-[#DFB468] text-[#111113]"
                      : "bg-stone-100 text-[#9E7538]"
                  }`}
                >
                  <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs sm:text-sm font-bold leading-snug ${
                      kayitYontemi === "manuel-ekle" ? "text-[#DFB468]" : "text-stone-800"
                    }`}
                  >
                    Manuel Yolcu Formu
                  </p>
                  <p
                    className={`text-[10px] sm:text-xs mt-0.5 line-clamp-2 ${
                      kayitYontemi === "manuel-ekle" ? "text-stone-300" : "text-stone-500"
                    }`}
                  >
                    Tekli kayıt, hoca veya indirim gir
                  </p>
                </div>
              </div>
              {kayitYontemi === "manuel-ekle" && (
                <ChevronDown className="w-4 h-4 text-[#DFB468] shrink-0 self-end sm:self-center" />
              )}
            </button>
          </div>

          {kayitYontemi === "pasaport-tara" ? (
            <PasaportTarayici
              turlar={turlar}
              umreciler={umreciler}
              onTopluKaydet={(yeniler, guncellenecekler) => {
                onTopluUmreciEkle(yeniler, guncellenecekler);
                setAnaMod("liste");
              }}
            />
          ) : (
            <form
              onSubmit={kayitEkle}
              className="bg-white p-5 md:p-7 rounded-2xl border border-stone-200 shadow-xs max-w-4xl mx-auto space-y-5"
            >
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
                    <UserPlus className="w-5 h-5 text-[#B88B4A]" /> Yeni Umreci Kayıt Formu
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Kutular arasında <strong>Enter</strong> tuşuyla hızlıca ilerleyip
                    kaydedebilirsiniz.
                  </p>
                </div>
                <div className="bg-[#141416] text-[#DFB468] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                  {ucretsizMi
                    ? "Ücretsiz / Görevli Katılım: 0 $"
                    : `Paket Tutarı: ${otomatikFiyat} $`}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  1. Yolcu Kimlik & İletişim Bilgileri
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Ad Soyad *
                    </label>
                    <input
                      ref={adRef}
                      type="text"
                      autoFocus
                      placeholder="Örn: AHMET YILMAZ"
                      value={adSoyad}
                      onChange={(e) => setAdSoyad(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e, telRef)}
                      className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-semibold uppercase focus:outline-none focus:border-[#C59B52]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Telefon Numarası
                    </label>
                    <input
                      ref={telRef}
                      type="text"
                      placeholder="05XX XXX XX XX (İsteğe bağlı)"
                      value={telefon}
                      onChange={(e) => setTelefon(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e, tcRef)}
                      className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm focus:outline-none focus:border-[#C59B52]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      T.C. Kimlik Numarası
                    </label>
                    <input
                      ref={tcRef}
                      type="text"
                      placeholder="11 Haneli TC No (Sonra girilebilir)"
                      maxLength={11}
                      value={tcNo}
                      onChange={(e) => setTcNo(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e, pasaportRef)}
                      className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-mono focus:outline-none focus:border-[#C59B52]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                      Pasaport Numarası
                    </label>
                    <input
                      ref={pasaportRef}
                      type="text"
                      placeholder="Örn: U12345678 (Enter ile kaydet)"
                      value={pasaportNo}
                      onChange={(e) => setPasaportNo(e.target.value)}
                      onKeyDown={(e) => handleEnterGecis(e)}
                      className="w-full h-11 border border-stone-300 rounded-xl px-3.5 text-sm font-mono uppercase focus:outline-none focus:border-[#C59B52]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-3 border-t border-stone-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  2. Kafile & Konaklama Oda Tercihi
                </h4>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Dahil Olacağı Tur / Kafile
                  </label>
                  <TurSecici
                    turlar={turlar}
                    umreciler={umreciler}
                    seciliDeger={seciliTurId}
                    onDegistir={(val) => setSeciliTurId(Number(val))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-2">
                    Oda Tipi Seçin
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        { tip: "2 Kişilik", fiyat: aktifTur?.fiyat2Li ?? 1450 },
                        { tip: "3 Kişilik", fiyat: aktifTur?.fiyat3Lu ?? 1350 },
                        { tip: "4 Kişilik", fiyat: aktifTur?.fiyat4Lu ?? 1300 },
                      ] as const
                    ).map((secenek) => {
                      const secili = odaTipi === secenek.tip;
                      return (
                        <button
                          key={secenek.tip}
                          type="button"
                          onClick={() => setOdaTipi(secenek.tip)}
                          className={`touch-manipulation p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                            secili
                              ? "bg-[#141416] text-[#DFB468] border-[#141416] shadow-xs"
                              : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs font-semibold">
                            <BedDouble className="w-4 h-4 shrink-0" />
                            {secenek.tip}
                          </span>
                          <span
                            className={`text-base font-bold mt-1 ${
                              secili ? "text-white" : "text-stone-900"
                            }`}
                          >
                            {secenek.fiyat} $
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setOzelSeceneklerAcik((p) => !p)}
                    className="touch-manipulation inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E7538] hover:underline"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    + Ek Seçenekler (Çocuk/Bebek, Kafile Hocası, Referans Hoca, İndirim)
                    {ozelSeceneklerAcik ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {ozelSeceneklerAcik && (
                    <div className="mt-3 p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                            Yolcu Yaş Kategorisi
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => (
                              <button
                                key={tip}
                                type="button"
                                onClick={() => setYolcuTipi(tip)}
                                className={`touch-manipulation py-2 px-2 rounded-xl text-xs font-bold border transition ${
                                  yolcuTipi === tip
                                    ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                                    : "bg-white text-stone-600 border-stone-200 hover:bg-stone-100"
                                }`}
                              >
                                {tip}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                            Referans Hoca Seçimi
                          </label>
                          <OzelSecici
                            disabled={hocaMi}
                            secenekler={[
                              {
                                value: "",
                                label:
                                  kayitliHocalar.length === 0
                                    ? "Sistemde kayıtlı hoca bulunmuyor"
                                    : "Referans Hoca Seçin (İsteğe Bağlı)",
                              },
                              ...kayitliHocalar.map((h) => ({ value: h, label: h })),
                            ]}
                            seciliDeger={referansHoca}
                            onDegistir={(val) => setReferansHoca(val)}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-200/80">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="touch-manipulation flex items-center gap-2 text-xs font-bold text-[#8C662E] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={hocaMi}
                              onChange={(e) => setHocaMi(e.target.checked)}
                              className="w-4 h-4 accent-[#141416]"
                            />
                            Kafile Hocası (Kafile Başı)
                          </label>

                          <label className="touch-manipulation flex items-center gap-2 text-xs font-bold text-stone-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={ucretsizMi}
                              onChange={(e) => setUcretsizMi(e.target.checked)}
                              className="w-4 h-4 accent-[#141416]"
                            />
                            Ücretsiz Katılım (0 $ Borç)
                          </label>
                        </div>

                        {!ucretsizMi && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-stone-600">
                              Özel İndirim ($):
                            </span>
                            <input
                              type="number"
                              min={0}
                              placeholder="0"
                              value={indirimUsd || ""}
                              onChange={(e) => setIndirimUsd(Number(e.target.value) || 0)}
                              className="w-28 h-9 border border-stone-300 rounded-xl px-3 bg-white text-xs font-bold"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setAnaMod("liste")}
                  className="touch-manipulation px-4 py-2.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 text-xs md:text-sm font-medium transition"
                >
                  Listeye Dön
                </button>
                <button
                  type="submit"
                  className="touch-manipulation bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold py-2.5 px-6 rounded-xl text-xs md:text-sm transition shadow-xs"
                >
                  + Umreciyi Sisteme Kaydet
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}