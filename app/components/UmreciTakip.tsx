"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import PasaportTarayici from "./PasaportTarayici";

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
  const [arama, setArama] = useState("");
  const [sadeceEksikler, setSadeceEksikler] = useState(varsayilanSadeceEksikler);

  useEffect(() => {
    setSadeceEksikler(varsayilanSadeceEksikler);
  }, [varsayilanSadeceEksikler]);

  const [adSoyad, setAdSoyad] = useState("");
  const [tcNo, setTcNo] = useState("");
  const [telefon, setTelefon] = useState("");
  const [seciliTurId, setSeciliTurId] = useState<number>(turlar[0]?.id ?? 1);
  const [odaTipi, setOdaTipi] = useState<"2 Kişilik" | "3 Kişilik" | "4 Kişilik">("2 Kişilik");
  const [pasaportNo, setPasaportNo] = useState("");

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

  const kayitEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSoyad.trim() || !aktifTur) return;

    onUmreciEkle({
      id: Date.now(),
      adSoyad: adSoyad.toUpperCase(),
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
      u.pasaportNo.toLowerCase().includes(arama.toLowerCase());
    const eksikUyumu = sadeceEksikler
      ? !u.pasaportTeslim || u.vizeDurumu !== "Onaylandı"
      : true;
    return aramaUyumu && eksikUyumu;
  });

  return (
    <div className="space-y-6">
      <PasaportTarayici
        turlar={turlar}
        umreciler={umreciler}
        onTopluKaydet={onTopluUmreciEkle}
      />

      <form
        onSubmit={kayitEkle}
        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4"
      >
        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-stone-800 flex items-center gap-2 text-sm">
            <UserPlus className="w-4 h-4 text-[#B88B4A]" /> Tekli Manuel Umreci Kaydı
          </h3>
          <span className="text-xs font-semibold text-[#8C662E] bg-[#FBF6EC] border border-[#E6C78A] px-2.5 py-1 rounded-lg">
            Tur Paket Fiyatı: {otomatikFiyat} $
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Ad Soyad *"
            value={adSoyad}
            onChange={(e) => setAdSoyad(e.target.value)}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#C59B52]"
            required
          />
          <input
            type="text"
            placeholder="Telefon (İsteğe bağlı)"
            value={telefon}
            onChange={(e) => setTelefon(e.target.value)}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm"
          />
          <select
            value={seciliTurId}
            onChange={(e) => setSeciliTurId(Number(e.target.value))}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
          >
            {turlar.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ad}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <select
            value={odaTipi}
            onChange={(e) =>
              setOdaTipi(e.target.value as "2 Kişilik" | "3 Kişilik" | "4 Kişilik")
            }
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm bg-white"
          >
            <option value="2 Kişilik">2 Kişilik Oda</option>
            <option value="3 Kişilik">3 Kişilik Oda</option>
            <option value="4 Kişilik">4 Kişilik Oda</option>
          </select>
          <input
            type="text"
            placeholder="TC Kimlik No (Sonra girilebilir)"
            maxLength={11}
            value={tcNo}
            onChange={(e) => setTcNo(e.target.value)}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm font-mono"
          />
          <input
            type="text"
            placeholder="Pasaport No (Sonra girilebilir)"
            value={pasaportNo}
            onChange={(e) => setPasaportNo(e.target.value)}
            className="border border-stone-300 rounded-xl px-3 py-2 text-sm font-mono uppercase"
          />
          <button
            type="submit"
            className="bg-[#141416] hover:bg-zinc-800 text-[#DFB468] font-semibold py-2 px-4 rounded-xl text-sm transition"
          >
            + Listeye Ekle
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="İsim, pasaport veya tur ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-stone-200 rounded-xl text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer bg-white px-4 py-2 rounded-xl border border-stone-200">
          <input
            type="checkbox"
            checked={sadeceEksikler}
            onChange={(e) => setSadeceEksikler(e.target.checked)}
            className="accent-[#141416] w-4 h-4"
          />
          Sadece Pasaportu / Vizesi Eksik Olanlar
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100/70 border-b border-stone-200 text-stone-500 text-xs">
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
                  <td colSpan={6} className="p-8 text-center text-stone-400">
                    Kayıtlı umreci bulunamadı.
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
                        <td className="p-3 space-y-1.5">
                          <select
                            value={editForm.turId}
                            onChange={(e) =>
                              setEditForm({ ...editForm, turId: Number(e.target.value) })
                            }
                            className="w-full border border-stone-300 rounded-lg px-2 py-1 text-xs bg-white"
                          >
                            {turlar.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.ad}
                              </option>
                            ))}
                          </select>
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
                            className="w-full border border-stone-300 rounded-lg px-2 py-1 text-xs bg-white"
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
                            className="w-28 border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono uppercase bg-white"
                          />
                        </td>
                        <td className="p-3 text-xs text-stone-500">{editForm.vizeDurumu}</td>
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
                            className="w-24 border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold bg-white"
                          />
                        </td>
                        <td className="p-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={duzenlemeKaydet}
                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                          >
                            <Check className="w-3.5 h-3.5" /> Kaydet
                          </button>
                          <button
                            onClick={() => {
                              setDuzenlenenId(null);
                              setEditForm(null);
                            }}
                            className="inline-flex items-center bg-stone-200 hover:bg-stone-300 text-stone-700 p-1.5 rounded-lg text-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={u.id} className="hover:bg-stone-50">
                      <td className="p-4">
                        <div className="font-semibold text-stone-800">{u.adSoyad}</div>
                        <div className="text-xs text-stone-500 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {u.telefon || "Tel yok"}
                          </span>
                          {u.tcNo && <span className="font-mono text-stone-400">TC: {u.tcNo}</span>}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-stone-700 font-medium">
                          {turBilgisi?.ad || "Tanımsız Tur"}
                        </div>
                        <div className="text-xs text-stone-500">{u.odaTipi} Oda</div>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => onPasaportToggle(u.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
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
                      <td className="p-4">
                        <button
                          onClick={() => onVizeDegistir(u.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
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

                      <td className="p-4">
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
                              className="w-24 border border-[#DFB468] rounded-lg px-2 py-1 text-xs font-bold"
                            />
                            <button
                              onClick={() => odemeOnayla(u.id)}
                              className="bg-[#141416] text-[#DFB468] px-2.5 py-1 rounded-lg text-xs font-bold"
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
                                className="inline-flex items-center gap-0.5 bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-2 py-0.5 rounded text-[11px] font-semibold transition"
                              >
                                <DollarSign className="w-3 h-3" /> Ödeme / Düzelt
                              </button>
                            </div>
                            <div className="text-[11px]">
                              {kalan > 0 ? (
                                <span className="text-red-600 font-medium">Kalan: {kalan} $</span>
                              ) : (
                                <span className="text-emerald-600 font-semibold">✓ Tamamı Ödendi</span>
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
                          className="inline-flex items-center gap-1 bg-white border border-stone-300 hover:bg-stone-100 text-stone-700 px-2.5 py-1.5 rounded-lg text-xs font-medium transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Düzenle
                        </button>
                        <button
                          onClick={() => onUmreciSil(u.id)}
                          className="inline-flex items-center bg-white border border-red-200 hover:bg-red-50 text-red-600 p-1.5 rounded-lg text-xs transition"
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
  );
}