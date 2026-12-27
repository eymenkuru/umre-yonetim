"use client";

import React, { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Edit3,
  MessageCircle,
  Minus,
  Phone,
  PhoneCall,
  Plus,
  UserPlus,
} from "lucide-react";
import { TurPaketi, turGecmisMi } from "./TurHesaplayici";
import OzelSecici from "./OzelSecici";
import SilDugmesi from "./SilDugmesi";
import { bildir } from "./BildirimKutusu";
import { yeniId } from "../lib/kimlik";
import {
  OnKayit,
  OnKayitDurumu,
  bugunIso,
  onKayitAcikMi,
} from "../lib/onKayit";
import { buyukYaz } from "../lib/buyukHarf";

interface Props {
  kayitlar: OnKayit[];
  turlar: TurPaketi[];
  onDegistir: (yeniListe: OnKayit[]) => void;
  onKaydaCevir: (kayit: OnKayit) => void;
  aranacakSayisi: number;
  onKapat: () => void;
}

const DURUMLAR: { id: OnKayitDurumu; ad: string; nokta: string }[] = [
  { id: "aranacak", ad: "Aranacak", nokta: "bg-[var(--ns-accent,#DFB468)]" },
  { id: "dusunuyor", ad: "Düşünüyor", nokta: "bg-stone-400" },
  { id: "kayit", ad: "Kayıt oldu", nokta: "bg-emerald-600" },
  { id: "vazgecti", ad: "Vazgeçti", nokta: "bg-red-600" },
];

const BOS_FORM = { adSoyad: "", telefon: "", turId: "", kisi: 1, digerIsimler: [] as string[], not: "" };

const ETIKET = "block text-[11px] font-semibold text-stone-500 mb-1";
const KUTU =
  "w-full h-9 border border-stone-200 rounded-xl px-3 text-xs font-semibold bg-white text-stone-800 focus:outline-none focus:border-[var(--ns-accent,#DFB468)]";

const tarihYaz = (iso: string) => iso.split("-").reverse().join(".");

const uluslararasiTel = (telefon: string) => {
  const t = telefon.replace(/\D/g, "").replace(/^00/, "");
  if (!t) return "";
  if (t.startsWith("0")) return "9" + t;
  return t.length === 10 ? "90" + t : t;
};

export default function OnKayitSayfasi({
  kayitlar,
  turlar,
  onDegistir,
  onKaydaCevir,
  aranacakSayisi,
  onKapat,
}: Props) {
  const [form, setForm] = useState(BOS_FORM);
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [acikId, setAcikId] = useState<number | null>(null);
  // "Kayıt oldu" seçilince yolcuların gerçekten kaydedilip kaydedilmediği sorulan satır
  const [kayitSoruId, setKayitSoruId] = useState<number | null>(null);
  const [kapananlarAcik, setKapananlarAcik] = useState(false);
  const adRef = useRef<HTMLInputElement>(null);

  const kaydedilebilir = Boolean(form.adSoyad.trim() || form.telefon.trim());

  const acikKayitlar = kayitlar
    .filter(onKayitAcikMi)
    .sort(
      (a, b) =>
        Number(b.durum === "aranacak") - Number(a.durum === "aranacak") || b.id - a.id
    );
  const kapananlar = kayitlar.filter((k) => !onKayitAcikMi(k)).sort((a, b) => b.id - a.id);

  const formuTemizle = () => {
    setForm(BOS_FORM);
    setDuzenlenenId(null);
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kaydedilebilir) return;
    const alanlar = {
      adSoyad: form.adSoyad.trim().toLocaleUpperCase("tr-TR"),
      telefon: form.telefon.trim(),
      turId: form.turId ? Number(form.turId) : null,
      kisi: form.kisi,
      not: form.not.trim(),
      digerIsimler: form.digerIsimler
        .slice(0, form.kisi - 1)
        .map((ad) => ad.trim().toLocaleUpperCase("tr-TR"))
        .filter(Boolean),
    };
    if (duzenlenenId !== null) {
      onDegistir(
        kayitlar.map((k) => {
          if (k.id !== duzenlenenId) return k;
          // Kişi sayısı, kaydedilenlere indirildiyse kayıt tamamlanmıştır
          const tamam = Boolean(k.kaydedilen) && Number(k.kaydedilen) >= alanlar.kisi;
          return { ...k, ...alanlar, durum: tamam ? ("kayit" as const) : k.durum };
        })
      );
    } else {
      onDegistir([{ id: yeniId(), durum: "aranacak", tarih: bugunIso(), ...alanlar }, ...kayitlar]);
    }
    bildir(`${alanlar.adSoyad || alanlar.telefon} ön kayda ${duzenlenenId ? "işlendi" : "eklendi"}.`);
    formuTemizle();
  };

  const duzenle = (k: OnKayit) => {
    setForm({
      adSoyad: k.adSoyad,
      telefon: k.telefon,
      turId: k.turId ? String(k.turId) : "",
      kisi: k.kisi,
      not: k.not,
      digerIsimler: k.digerIsimler || [],
    });
    setDuzenlenenId(k.id);
    adRef.current?.focus();
    adRef.current?.scrollIntoView({ block: "center" });
  };

  const durumDegistir = (k: OnKayit, durum: OnKayitDurumu) => {
    setKayitSoruId(null);
    onDegistir(kayitlar.map((x) => (x.id === k.id ? { ...x, durum } : x)));
  };

  const sil = (k: OnKayit) => {
    onDegistir(kayitlar.filter((x) => x.id !== k.id));
    if (duzenlenenId === k.id) formuTemizle();
    bildir(`${k.adSoyad || k.telefon} ön kayıttan silindi.`, { tur: "silme" });
  };

  const turSecenekleri = [
    { value: "", label: "Tur belli değil" },
    ...turlar
      .filter((t) => !turGecmisMi(t) || String(t.id) === form.turId)
      .map((t) => ({ value: String(t.id), label: t.ad })),
  ];

  const satir = (k: OnKayit) => {
    const acik = acikId === k.id;
    const durum = DURUMLAR.find((d) => d.id === k.durum) || DURUMLAR[0];
    const tur = turlar.find((t) => t.id === k.turId);
    const tel = uluslararasiTel(k.telefon);
    const kaydedilen = k.kaydedilen || 0;
    const kalan = Math.max(1, k.kisi - kaydedilen);
    const dugme =
      "touch-manipulation h-8 px-3 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition";


    return (
      <div key={k.id}>
        <button
          type="button"
          onClick={() => setAcikId(acik ? null : k.id)}
          aria-expanded={acik}
          className="touch-manipulation w-full px-4 sm:px-5 py-3 flex items-center gap-3 text-left hover:bg-stone-50 transition"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-stone-900 truncate">
              {k.adSoyad || k.telefon}
            </span>
            <span className="block text-[11px] text-stone-500 truncate mt-0.5">
              {k.kisi} kişi
              {kaydedilen > 0 && kaydedilen < k.kisi && ` (${kaydedilen} kaydedildi)`} •{" "}
              {tur?.ad || "Tur belli değil"}
              {k.not && !acik && ` • ${k.not}`}
            </span>
          </span>
          {!acik && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 shrink-0">
              <span className={`w-1.5 h-1.5 rounded-full ${durum.nokta}`} />
              {durum.ad}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${
              acik ? "rotate-180" : ""
            }`}
          />
        </button>

        {acik && (
          <div className="px-4 sm:px-5 pb-4 space-y-3 animate-ns-enter">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <p className="min-w-0 text-xs text-stone-600 leading-relaxed whitespace-pre-wrap break-words">
                {k.telefon && <strong className="text-stone-800">{k.telefon}</strong>}
                {k.telefon && " • "}
                {tarihYaz(k.tarih)} tarihinde aradı
                {Boolean(k.digerIsimler?.length) &&
                  `\nYanındakiler: ${k.digerIsimler?.join(", ")}`}
                {k.not && `\n${k.not}`}
              </p>
              <div className="flex gap-1 shrink-0 sm:-mr-2.5">
                {DURUMLAR.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      d.id === "kayit" && k.durum !== "kayit"
                        ? setKayitSoruId(k.id)
                        : durumDegistir(k, d.id)
                    }
                    aria-pressed={d.id === k.durum}
                    className={`touch-manipulation h-7 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                      d.id === k.durum
                        ? "ring-1 ring-inset ring-stone-400 text-stone-900"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    {d.id === k.durum && (
                      <span className={`w-1.5 h-1.5 rounded-full ${d.nokta}`} />
                    )}
                    {d.ad}
                  </button>
                ))}
              </div>
            </div>

            {kayitSoruId === k.id && k.durum !== "kayit" && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5 animate-ns-enter">
                <p className="text-xs font-semibold text-stone-700">
                  {kalan} kişi yolcu listesine eklensin mi?
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => durumDegistir(k, "kayit")}
                    className={`${dugme} bg-white border border-stone-200 text-stone-600 hover:bg-stone-100`}
                  >
                    Zaten ekli
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKayitSoruId(null);
                      onKaydaCevir(k);
                    }}
                    className={`${dugme} ns-grad-btn`}
                  >
                    Şimdi ekle
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {k.durum !== "kayit" && kayitSoruId !== k.id && (
                <button
                  type="button"
                  onClick={() => onKaydaCevir(k)}
                  className={`${dugme} ns-grad-btn`}
                >
                  <UserPlus className="w-3.5 h-3.5 hidden sm:block" />
                  {kaydedilen > 0 ? `Kalan ${kalan} Kişiyi Kaydet` : "Kayda Çevir"}
                </button>
              )}
              {tel && (
                <>
                  <a
                    href={`https://wa.me/${tel}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${dugme} bg-emerald-600 text-white hover:bg-emerald-700`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                  <a
                    href={`tel:+${tel}`}
                    aria-label="Ara"
                    className="touch-manipulation md:hidden w-8 h-8 rounded-lg bg-stone-100 text-stone-700 inline-flex items-center justify-center shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                </>
              )}
              <div className="ml-auto -mr-1.5 flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Düzenle"
                  onClick={() => duzenle(k)}
                  className="touch-manipulation p-1.5 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <SilDugmesi ad={k.adSoyad || k.telefon} onOnayla={() => sil(k)} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-label="Ön Kayıt"
      className="h-full bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col"
    >
      {/* Düğme, üst çubuktaki Ön Kayıt düğmesinin tam üstünde durur (ölçüler: .ns-ok-panel) */}
      <div className="shrink-0 flex items-center justify-between gap-3 pl-4 sm:pl-5 pr-4 md:pr-5 pt-[calc(var(--ok-ust)-1px)] pb-3">
        <h2 className="ns-ok-icerik text-lg md:text-xl font-semibold tracking-wide text-stone-800 truncate">
          Ön Kayıt
        </h2>
        <div className="w-[var(--ok-alan)] shrink-0">
          <button
            type="button"
            onClick={onKapat}
            title="Ön Kayıt'ı kapat"
            className="ns-ok-dugme ns-grad-btn touch-manipulation relative gap-2 text-xs rounded-xl font-bold flex items-center justify-center whitespace-nowrap shadow-xs"
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span className="ns-ok-yazi">Ön Kayıt</span>
            {aranacakSayisi > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white">
                {aranacakSayisi > 99 ? "99+" : aranacakSayisi}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="ns-ok-icerik flex-1 min-h-0 overflow-y-auto overscroll-contain [scrollbar-gutter:auto] md:overflow-hidden md:flex md:flex-col">
      <form onSubmit={kaydet} className="px-4 sm:px-5 pt-2 pb-4 border-b border-stone-200 md:shrink-0">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="min-w-0">
            <label htmlFor="ok-ad" className={ETIKET}>Ad soyad</label>
            <input
              id="ok-ad"
              placeholder="AHMET YILMAZ"
              ref={adRef}
              autoCapitalize="characters"
              value={form.adSoyad}
              onChange={(e) => setForm({ ...form, adSoyad: buyukYaz(e) })}
              className={KUTU}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="ok-tel" className={ETIKET}>Telefon</label>
            <input
              id="ok-tel"
              placeholder="05XX XXX XX XX"
              type="tel"
              inputMode="tel"
              value={form.telefon}
              onChange={(e) => setForm({ ...form, telefon: e.target.value })}
              className={KUTU}
            />
          </div>
          <div className="min-w-0">
            <span className={ETIKET}>Hangi tur</span>
            <OzelSecici
              compact={true}
              secenekler={turSecenekleri}
              seciliDeger={form.turId}
              onDegistir={(v) => setForm({ ...form, turId: v })}
            />
          </div>
          <div className="min-w-0">
            <span className={ETIKET}>Kaç kişi</span>
            <div className="ns-kutu h-9 flex items-center justify-between border rounded-xl px-1">
              <button
                type="button"
                aria-label="Kişi azalt"
                disabled={form.kisi <= 1}
                onClick={() => setForm({ ...form, kisi: form.kisi - 1 })}
                className="touch-manipulation w-7 h-7 rounded-lg flex items-center justify-center text-stone-600 hover:bg-stone-100 disabled:opacity-30"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-stone-900 tabular-nums">{form.kisi}</span>
              <button
                type="button"
                aria-label="Kişi artır"
                onClick={() => setForm({ ...form, kisi: form.kisi + 1 })}
                className="touch-manipulation w-7 h-7 rounded-lg flex items-center justify-center text-stone-600 hover:bg-stone-100"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          {form.kisi > 1 && (
            <div className="col-span-2 md:col-span-4 animate-ns-enter">
              <span className={ETIKET}>Yanındakiler (isteğe bağlı)</span>
              {/* Kalabalık gruplarda form uzamasın diye kendi içinde kayar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-2 max-h-[124px] overflow-y-auto [scrollbar-gutter:auto]">
                {Array.from({ length: form.kisi - 1 }, (_, i) => (
                  <input
                    key={i}
                    aria-label={`${i + 2}. kişinin adı`}
                    placeholder={`${i + 2}. KİŞİ`}
                    autoCapitalize="characters"
                    value={form.digerIsimler[i] || ""}
                    onChange={(e) => {
                      const yeni = Array.from(
                        { length: form.kisi - 1 },
                        (_, x) => form.digerIsimler[x] || ""
                      );
                      yeni[i] = buyukYaz(e);
                      setForm({ ...form, digerIsimler: yeni });
                    }}
                    className={KUTU}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="col-span-2 md:col-span-4 flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="ok-not" className={ETIKET}>Not</label>
            <input
              id="ok-not"
              placeholder="Eşiyle konuşup dönecek"
              value={form.not}
              onChange={(e) => setForm({ ...form, not: e.target.value })}
              className={KUTU}
            />
          </div>
            {duzenlenenId !== null && (
              <button
                type="button"
                onClick={formuTemizle}
                className="touch-manipulation h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-50"
              >
                Vazgeç
              </button>
            )}
            <button
              type="submit"
              disabled={!kaydedilebilir}
              className="ns-grad-btn touch-manipulation h-9 px-5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              {duzenlenenId !== null ? "Güncelle" : "Kaydet"}
            </button>
          </div>
        </div>
      </form>

      <div className="md:flex-1 md:min-h-0 md:overflow-y-auto overscroll-contain [scrollbar-gutter:auto]">

      {acikKayitlar.length === 0 ? (
        <div className="py-12 text-center text-stone-500">
          <PhoneCall className="w-7 h-7 mx-auto text-stone-300" />
          <p className="mt-3 text-sm font-semibold">Bekleyen ön kayıt yok</p>
          <p className="mt-1 text-xs">Arayan kişiyi yukarıdan ekleyin, burada görünsün.</p>
        </div>
      ) : (
        <div className="divide-y divide-stone-100">
          {acikKayitlar.map(satir)}
        </div>
      )}

      {kapananlar.length > 0 && (
        <div className="border-t border-stone-200">
          <button
            type="button"
            onClick={() => setKapananlarAcik((p) => !p)}
            aria-expanded={kapananlarAcik}
            className="touch-manipulation w-full px-4 sm:px-5 py-3 inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-800 transition"
          >
            Sonuçlananlar ({kapananlar.length})
            <ChevronDown
              className={`w-4 h-4 transition-transform ${kapananlarAcik ? "rotate-180" : ""}`}
            />
          </button>
          {kapananlarAcik && (
            <div className="border-t border-stone-100 divide-y divide-stone-100">
              {kapananlar.map(satir)}
            </div>
          )}
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
