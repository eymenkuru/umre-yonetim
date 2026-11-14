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
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import PasaportTarayici from "./PasaportTarayici";
import TurSecici from "./TurSecici";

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
  const [altSekme, setAltSekme] = useState<"liste" | "manuel-ekle" | "pasaport-tara">(
    "liste"
  );
  const [arama, setArama] = useState("");
  const [turFiltreId, setTurFiltreId] = useState<string>("tumu");
  const [sadeceEksikler, setSadeceEksikler] = useState(varsayilanSadeceEksikler);
  const [kayitBasariliMesaj, setKayitBasariliMesaj] = useState<string>("");
  const [silinenSonUmreci, setSilinenSonUmreci] = useState<Umreci | null>(null);

  useEffect(() => {
    setSadeceEksikler(varsayilanSadeceEksikler);
    if (varsayilanSadeceEksikler) {
      setAltSekme("liste");
    }
  }, [varsayilanSadeceEksikler]);

  const [adSoyad, setAdSoyad] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [telefon, setTelefon] = useState("");
  const [seciliTurId, setSeciliTurId] = useState<number>(turlar[0]?.id ?? 1);
  const [odaTipi, setOdaTipi] = useState<"2 Kişilik" | "3 Kişilik" | "4 Kişilik">(
    "2 Kişilik"
  );
  const [pasaportNo, setPasaportNo] = useState("");

  // Klavye Enter akışı için ref'ler
  const adRef = useRef<HTMLInputElement>(null);
  const telRef = useRef<HTMLInputElement>(null);
  const tcRef = useRef<HTMLInputElement>(null);
  const pasaportRef = useRef<HTMLInputElement>(null);

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Umreci | null>(null);

  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");

  const aktifTur = turlar.find((t) => t.id === Number(seciliTurId)) || turlar[0];
  const otomatikFiyat = aktifTur
    ? odaTipi === "2 Kişilik"
      ? aktifTur.fiyat2Li
      : odaTipi === "3 Kişilik"
      ? aktifTur.fiyat3Lu
      : aktifTur.fiyat4Lu
    : 1450;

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
    const guncelFiyat = ilgiliTur
      ? editForm.odaTipi === "2 Kişilik"
        ? ilgiliTur.fiyat2Li
        : editForm.odaTipi === "3 Kişilik"
        ? ilgiliTur.fiyat3Lu
        : ilgiliTur.fiyat4Lu
      : editForm.toplamTutar;

    onUmreciGuncelle({
      ...editForm,
      adSoyad: editForm.adSoyad.toUpperCase(),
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

  const filtrelenmisListe = umreciler.filter((u) => {
    const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
    const aramaUyumu =
      u.adSoyad.toLowerCase().includes(arama.toLowerCase()) ||
      turAdi.toLowerCase().includes(arama.toLowerCase()) ||
      u.pasaportNo.toLowerCase().includes(arama.toLowerCase()) ||
      u.tcNo.toLowerCase().includes(arama.toLowerCase());
    const turUyumu = turFiltreId === "tumu" ? true : u.turId === Number(turFiltreId);
    const eksikUyumu = sadeceEksikler
      ? !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
      : true;
    return aramaUyumu && turUyumu && eksikUyumu;
  });

  return (
    <div className="space-y-6 animate-ns-enter">
      {/* KÖŞE TOAST BİLDİRİMİ */}
      {kayitBasariliMesaj && (
        <div className="animate-ns-toast fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="flex-1">{kayitBasariliMesaj}</span>
          <button
            type="button"
            onClick={() => setAltSekme("liste")}
            className="underline font-bold text-[#DFB468] shrink-0"
          >
            Listeye Git →
          </button>
        </div>
      )}

      {/* GERİ AL (UNDO) BİLDİRİMİ */}
      {silinenSonUmreci && (
        <div className="animate-ns-toast fixed bottom-24 left-4 z-50 bg-[#141416] text-stone-200 border border-[#DFB468] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs md:text-sm font-medium">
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

      {/* ÜST ODAKLI ALT-SEKME ÇUBUĞU */}
      <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAltSekme("liste")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "liste"
                ? "bg-[#141416] text-[#DFB468] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Users className="w-4 h-4" />
            Kayıtlı Umreci Listesi ({umreciler.length})
          </button>

          <button
            type="button"
            onClick={() => setAltSekme("manuel-ekle")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "manuel-ekle"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            + Tekli Manuel Kayıt
          </button>

          <button
            type="button"
            onClick={() => setAltSekme("pasaport-tara")}
            className={`touch-manipulation flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold transition ${
              altSekme === "pasaport-tara"
                ? "bg-gradient-to-r from-[#DFB468] to-[#C59B52] text-[#111113] shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ScanLine className="w-4 h-4" />
            Kamera İle Pasaport Tara (OCR)
          </button>
        </div>
      </div>

      {/* 1. SEKME: KAYITLI UMRECİ LİSTESİ */}
      {altSekme === "liste" && (
        <div key="umreci-liste" className="space-y-4 animate-ns-enter">
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs flex flex-wrap gap-3 justify-between items-center">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="İsim, TC, pasaport veya tur ara..."
                  value={arama}
                  onChange={(e) => setArama(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-[#C59B52]"
                />
              </div>

              <div className="w-full sm:w-64">
                <TurSecici
                  turlar={turlar}
                  umreciler={umreciler}
                  seciliDeger={turFiltreId}
                  onDegistir={(val) => setTurFiltreId(val)}
                  tumunuGoster={true}
                  tumuEtiketi={`Tüm Kafileler (${umreciler.length})`}
                  compact={true}
                />
              </div>
            </div>

            <label className="touch-manipulation flex items-center gap-2 text-xs md:text-sm font-medium text-stone-700 cursor-pointer bg-stone-50 hover:bg-stone-100 px-3.5 h-10 rounded-xl border border-stone-200 transition shrink-0">
              <input
                type="checkbox"
                checked={sadeceEksikler}
                onChange={(e) => setSadeceEksikler(e.target.checked)}
                className="accent-[#141416] w-4 h-4"
              />
              Sadece Eksik Evraklılar
            </label>
          </div>

          {/* MOBİL KART GÖRÜNÜMÜ (SADECE TELEFONLARDA GÖRÜNÜR: md:hidden) */}
          <div className="md:hidden space-y-3">
            {filtrelenmisListe.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center text-stone-400 text-sm">
                Bu filtreye uygun kayıtlı umreci bulunamadı.
              </div>
            ) : (
              filtrelenmisListe.map((u) => {
                const turBilgisi = turlar.find((t) => t.id === u.turId);
                const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);

                return (
                  <div
                    key={u.id}
                    className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-stone-800 text-sm truncate">
                          {u.adSoyad}
                        </p>
                        <p className="text-xs text-stone-500 truncate mt-0.5">
                          {turBilgisi?.ad || "Tanımsız Tur"} • {u.odaTipi}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-xs text-stone-800 block">
                          {u.odenenTutar} / {u.toplamTutar} $
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            kalan > 0 ? "text-red-600" : "text-emerald-600"
                          }`}
                        >
                          {kalan > 0 ? `Kalan: ${kalan}$` : "Ödendi ✓"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onPasaportToggle(u.id)}
                        className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          u.pasaportTeslim
                            ? "bg-[#FBF6EC] text-[#8C662E] border-[#E6C78A]"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {u.pasaportTeslim
                          ? `Pasaport ✓ ${u.pasaportNo ? `(${u.pasaportNo})` : ""}`
                          : "Pasaport Eksik"}
                      </button>

                      <button
                        type="button"
                        onClick={() => onVizeDegistir(u.id)}
                        className={`touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          u.vizeDurumu === "Onaylandı"
                            ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                            : "bg-stone-100 text-stone-700 border-stone-200"
                        }`}
                      >
                        Vize: {u.vizeDurumu}
                      </button>
                    </div>

                    {odemeGirilenId === u.id ? (
                      <div className="flex items-center gap-1.5 pt-2 border-t border-stone-100">
                        <input
                          type="number"
                          placeholder="+/- Tutar ($)"
                          autoFocus
                          value={girilenOdemeTutari}
                          onChange={(e) => setGirilenOdemeTutari(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") odemeOnayla(u.id);
                          }}
                          className="flex-1 h-9 border border-[#DFB468] rounded-xl px-3 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => odemeOnayla(u.id)}
                          className="h-9 bg-[#141416] text-[#DFB468] px-3.5 rounded-xl text-xs font-bold"
                        >
                          Onayla
                        </button>
                        <button
                          type="button"
                          onClick={() => setOdemeGirilenId(null)}
                          className="p-2 text-stone-400"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => {
                            setOdemeGirilenId(u.id);
                            setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                          }}
                          className="touch-manipulation inline-flex items-center gap-1 bg-[#FBF6EC] text-[#8C662E] border border-[#E6C78A] px-3 py-1.5 rounded-xl text-xs font-semibold"
                        >
                          <DollarSign className="w-3.5 h-3.5" /> Ödeme Gir
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDuzenlenenId(u.id);
                              setEditForm({ ...u });
                              setAltSekme("liste");
                            }}
                            className="touch-manipulation p-2 rounded-xl border border-stone-200 text-stone-600"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => umreciSilVeGeriAlHazirla(u)}
                            className="touch-manipulation p-2 rounded-xl border border-red-200 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* MASAÜSTÜ TABLO GÖRÜNÜMÜ (md:block) */}
          <div className="hidden md:block bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left text-sm">
                <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-500 text-xs whitespace-nowrap">
                  <tr>
                    <th className="p-4 font-medium">Yolcu & İletişim</th>
                    <th className="p-4 font-medium">Kafile & Oda</th>
                    <th className="p-4 font-medium">Pasaport Durumu</th>
                    <th className="p-4 font-medium">Vize Durumu</th>
                    <th className="p-4 font-medium">Ödeme & Kalan Bakiye</th>
                    <th className="p-4 font-medium text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filtrelenmisListe.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-stone-400">
                        Bu filtreye uygun kayıtlı umreci bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filtrelenmisListe.map((u) => {
                      const turBilgisi = turlar.find((t) => t.id === u.turId);
                      const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                      const duzenleniyorMu = duzenlenenId === u.id && editForm;

                      if (duzenleniyorMu) {
                        return (
                          <tr key={u.id} className="bg-[#FBF6EC]/70">
                            <td className="p-3 space-y-1.5">
                              <input
                                type="text"
                                value={editForm.adSoyad}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, adSoyad: e.target.value })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") duzenlemeKaydet();
                                }}
                                className="w-full border border-stone-300 rounded-lg px-2.5 py-1 text-xs font-bold uppercase bg-white"
                              />
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Telefon"
                                  value={editForm.telefon}
                                  onChange={(e) =>
                                    setEditForm({ ...editForm, telefon: e.target.value })
                                  }
                                  className="w-1/2 border border-stone-300 rounded-lg px-2 py-1 text-xs bg-white"
                                />
                                <input
                                  type="text"
                                  placeholder="TC No"
                                  maxLength={11}
                                  value={editForm.tcNo}
                                  onChange={(e) =>
                                    setEditForm({ ...editForm, tcNo: e.target.value })
                                  }
                                  className="w-1/2 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono bg-white"
                                />
                              </div>
                            </td>
                            <td className="p-3 space-y-1.5 min-w-[200px]">
                              <TurSecici
                                turlar={turlar}
                                seciliDeger={editForm.turId}
                                onDegistir={(val) =>
                                  setEditForm({
                                    ...editForm,
                                    turId: Number(val),
                                  })
                                }
                                compact={true}
                              />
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
                                className="w-full border border-stone-300 rounded-lg px-2 py-1 text-xs bg-white font-semibold"
                              >
                                <option value="2 Kişilik">2 Kişilik</option>
                                <option value="3 Kişilik">3 Kişilik</option>
                                <option value="4 Kişilik">4 Kişilik</option>
                              </select>
                            </td>
                            <td className="p-3">
                              <input
                                type="text"
                                placeholder="Pasaport No"
                                value={editForm.pasaportNo}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, pasaportNo: e.target.value })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") duzenlemeKaydet();
                                }}
                                className="w-28 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono uppercase bg-white"
                              />
                            </td>
                            <td className="p-3 text-xs text-stone-500 whitespace-nowrap">
                              {editForm.vizeDurumu}
                            </td>
                            <td className="p-3">
                              <label className="block text-[10px] text-stone-500">
                                Ödenen (Max {editForm.toplamTutar}$)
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
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") duzenlemeKaydet();
                                }}
                                className="w-24 border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold bg-white"
                              />
                            </td>
                            <td className="p-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={duzenlemeKaydet}
                                className="touch-manipulation inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" /> Kaydet
                              </button>
                              <button
                                onClick={() => {
                                  setDuzenlenenId(null);
                                  setEditForm(null);
                                }}
                                className="touch-manipulation inline-flex items-center bg-stone-200 hover:bg-stone-300 text-stone-700 p-1.5 rounded-lg text-xs"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={u.id} className="hover:bg-stone-50 transition-colors">
                          <td className="p-4 whitespace-nowrap">
                            <div className="font-semibold text-stone-800">{u.adSoyad}</div>
                            <div className="text-xs text-stone-500 flex items-center gap-2 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {u.telefon || "Tel yok"}
                              </span>
                              {u.tcNo && (
                                <span className="font-mono text-stone-400">
                                  TC: {u.tcNo}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <div
                              title={turBilgisi?.ad || "Tanımsız Tur"}
                              className="text-stone-700 font-medium max-w-[210px] truncate"
                            >
                              {turBilgisi?.ad || "Tanımsız Tur"}
                            </div>
                            <div className="text-xs text-stone-500 whitespace-nowrap">
                              {u.odaTipi} Oda
                            </div>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <button
                              onClick={() => onPasaportToggle(u.id)}
                              className={`touch-manipulation inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                                u.pasaportTeslim
                                  ? "bg-[#FBF6EC] text-[#8C662E] border border-[#E6C78A]"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}
                            >
                              {u.pasaportTeslim ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Teslim{" "}
                                  {u.pasaportNo && `(${u.pasaportNo})`}
                                </>
                              ) : (
                                <>
                                  <FileWarning className="w-3.5 h-3.5" /> Bekleniyor
                                </>
                              )}
                            </button>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <button
                              onClick={() => onVizeDegistir(u.id)}
                              className={`touch-manipulation inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                                u.vizeDurumu === "Onaylandı"
                                  ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                                  : u.vizeDurumu === "Bekliyor"
                                  ? "bg-[#FBF6EC] text-[#8C662E] border-[#DFB468]"
                                  : "bg-stone-100 text-stone-600 border-stone-200"
                              }`}
                            >
                              <Clock className="w-3 h-3" /> {u.vizeDurumu}
                            </button>
                          </td>

                          <td className="p-4 whitespace-nowrap">
                            {odemeGirilenId === u.id ? (
                              <div className="flex items-center gap-1">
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
                                  className="w-24 border border-[#DFB468] rounded-lg px-2 py-1 text-xs font-bold"
                                />
                                <button
                                  onClick={() => odemeOnayla(u.id)}
                                  className="touch-manipulation bg-[#141416] text-[#DFB468] px-2.5 py-1 rounded-lg text-xs font-bold"
                                >
                                  Uygula
                                </button>
                                <button
                                  onClick={() => setOdemeGirilenId(null)}
                                  className="text-stone-400 hover:text-stone-600 p-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-stone-800 text-xs">
                                    {u.odenenTutar} / {u.toplamTutar} $
                                  </span>
                                  <button
                                    onClick={() => {
                                      setOdemeGirilenId(u.id);
                                      setGirilenOdemeTutari(kalan > 0 ? String(kalan) : "");
                                    }}
                                    title="Ödeme eklemek için pozitif, düşürmek için eksi (-) değer girin"
                                    className="touch-manipulation inline-flex items-center gap-0.5 bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-2 py-0.5 rounded text-[11px] font-semibold transition"
                                  >
                                    <DollarSign className="w-3 h-3" /> Ödeme / Düzelt
                                  </button>
                                </div>
                                <div className="text-[11px]">
                                  {kalan > 0 ? (
                                    <span className="text-red-600 font-medium">
                                      Kalan: {kalan} $
                                    </span>
                                  ) : (
                                    <span className="text-emerald-600 font-semibold">
                                      ✓ Tamamı Ödendi
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setDuzenlenenId(u.id);
                                setEditForm({ ...u });
                              }}
                              className="touch-manipulation inline-flex items-center gap-1 bg-white border border-stone-300 hover:bg-stone-100 text-stone-700 px-2.5 py-1.5 rounded-lg text-xs font-medium transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Düzenle
                            </button>
                            <button
                              onClick={() => umreciSilVeGeriAlHazirla(u)}
                              className="touch-manipulation inline-flex items-center bg-white border border-red-200 hover:bg-red-50 text-red-600 p-1.5 rounded-lg text-xs transition"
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
        </div>
      )}

      {/* 2. SEKME: KLAVYE (ENTER) ODAKLI HIZLI MANUEL UMRECİ KAYDI */}
      {altSekme === "manuel-ekle" && (
        <form
          key="umreci-manuel"
          onSubmit={kayitEkle}
          className="animate-ns-enter bg-white p-6 md:p-8 rounded-2xl border border-stone-200 shadow-xs max-w-4xl mx-auto space-y-6"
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
              Hesaplanan Paket Tutarı: {otomatikFiyat} $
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
                        {secenek.tip} Oda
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
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setAltSekme("liste")}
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

      {/* 3. SEKME: KAMERA İLE PASAPORT TARAYICI (OCR) */}
      {altSekme === "pasaport-tara" && (
        <PasaportTarayici
          turlar={turlar}
          umreciler={umreciler}
          onTopluKaydet={(yeniler, guncellenecekler) => {
            onTopluUmreciEkle(yeniler, guncellenecekler);
            setAltSekme("liste");
          }}
        />
      )}
    </div>
  );
}