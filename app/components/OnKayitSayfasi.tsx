"use client";

import React, { useEffect, useRef, useState } from "react";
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
  X,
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
  donemAdi,
  gelecekAylar,
  onKayitAcikMi,
} from "../lib/onKayit";
import { buyukYaz } from "../lib/buyukHarf";
import { sayfaIstegiDinle } from "../lib/aramaHedefi";

interface Props {
  kayitlar: OnKayit[];
  turlar: TurPaketi[];
  onDegistir: (yeniListe: OnKayit[]) => void;
  onKaydaCevir: (kayit: OnKayit) => void;
  bekleyenSayisi: number;
  acik: boolean;
  onKapat: () => void;
}

const DURUMLAR: { id: OnKayitDurumu; ad: string; renk: string }[] = [
  { id: "aranacak", ad: "Bilgi aldı", renk: "#5B8FB9" },
  { id: "dusunuyor", ad: "Düşünüyor", renk: "#A09A92" },
  { id: "kayit", ad: "Kayıt oldu", renk: "#3E9B76" },
  { id: "vazgecti", ad: "Vazgeçti", renk: "#C4696C" },
];

const BOS_FORM = { adSoyad: "", telefon: "", turId: "", kisi: 1, digerIsimler: [] as string[], not: "" };

const ETIKET = "block text-[11px] font-semibold text-stone-500 mb-1";
const KUTU =
  "w-full h-9 border border-stone-200 rounded-xl px-3 text-xs font-semibold bg-white text-stone-800 focus:outline-none focus:border-[var(--ns-accent,#DFB468)]";

// "Hangi tur" kutusunda aylar, tur numaralarıyla karışmasın diye bu ön ekle durur
const AY = "ay:";

const BASLIK = "text-sm font-semibold text-stone-800";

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
  bekleyenSayisi,
  acik,
  onKapat,
}: Props) {
  const [form, setForm] = useState(BOS_FORM);
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [acikId, setAcikId] = useState<number | null>(null);
  // "Kayıt oldu" seçilince yolcuların gerçekten kaydedilip kaydedilmediği sorulan satır
  const [kayitSoruId, setKayitSoruId] = useState<number | null>(null);
  const [kapananlarAcik, setKapananlarAcik] = useState(false);
  const adRef = useRef<HTMLInputElement>(null);

  // Aramadan seçilen kişi açık gelir; sonuçlanmışsa o bölüm de açılır
  useEffect(
    () =>
      sayfaIstegiDinle((istek) => {
        if (istek.sekme !== "on-kayit") return false;
        if (istek.umreciId !== undefined) setAcikId(istek.umreciId);
        if (istek.gizliyiGoster) setKapananlarAcik(true);
        return true;
      }),
    []
  );

  const kaydedilebilir = Boolean(form.adSoyad.trim() || form.telefon.trim());

  // Durumu değişen satır gözün önünden kaçmasın: pencere yeniden açılana kadar
  // bulunduğu bölümde kalır (true: bekleyenler, false: sonuçlananlar)
  const [yerindeKalan, setYerindeKalan] = useState<Record<number, boolean>>({});
  const [oncekiAcik, setOncekiAcik] = useState(acik);
  if (acik !== oncekiAcik) {
    setOncekiAcik(acik);
    if (acik) setYerindeKalan({});
  }
  const bekleyenlerdeMi = (k: OnKayit) => yerindeKalan[k.id] ?? onKayitAcikMi(k);

  const acikKayitlar = kayitlar.filter(bekleyenlerdeMi).sort((a, b) => b.id - a.id);
  const kapananlar = kayitlar.filter((k) => !bekleyenlerdeMi(k)).sort((a, b) => b.id - a.id);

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
      turId: form.turId && !form.turId.startsWith(AY) ? Number(form.turId) : null,
      donem: form.turId.startsWith(AY) ? form.turId.slice(AY.length) : null,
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
      turId: turlar.some((t) => t.id === k.turId)
        ? String(k.turId)
        : k.donem
        ? AY + k.donem
        : "",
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
    if (durum === k.durum) return;
    const eski = k.durum;
    setYerindeKalan((p) => ({ ...p, [k.id]: bekleyenlerdeMi(k) }));
    onDegistir(kayitlar.map((x) => (x.id === k.id ? { ...x, durum } : x)));
    if (durum === "vazgecti") {
      bildir(`${k.adSoyad || k.telefon} vazgeçti olarak işaretlendi.`, {
        eylem: { etiket: "Geri Al", onClick: () => durumuGeriAlRef.current(k.id, eski) },
      });
    }
  };

  // Bildirim ekrandayken liste değişmiş olabilir: geri alma güncel liste üzerinden yapılır
  const durumuGeriAlRef = useRef<(id: number, durum: OnKayitDurumu) => void>(() => {});
  useEffect(() => {
    durumuGeriAlRef.current = (id, durum) =>
      onDegistir(kayitlar.map((x) => (x.id === id ? { ...x, durum } : x)));
  });

  const sil = (k: OnKayit) => {
    onDegistir(kayitlar.filter((x) => x.id !== k.id));
    if (duzenlenenId === k.id) formuTemizle();
    bildir(`${k.adSoyad || k.telefon} ön kayıttan silindi.`, { tur: "silme" });
  };

  // Turu açılmış aylar listede yazmaz (o tur zaten üstte); düzenlenen kaydın ayı hep durur
  const seciliAy = form.turId.startsWith(AY) ? form.turId.slice(AY.length) : "";
  const turuOlanAylar = turlar.filter((t) => !turGecmisMi(t)).map((t) => (t.baslangicTarihi || "").slice(0, 7));
  const aylar = [...new Set([...gelecekAylar(), seciliAy])]
    .filter((a) => a && (a === seciliAy || !turuOlanAylar.includes(a)))
    .sort();

  const turSecenekleri = [
    { value: "", label: "Belli değil" },
    ...turlar
      .filter((t) => !turGecmisMi(t) || String(t.id) === form.turId)
      .map((t) => ({ value: String(t.id), label: t.ad })),
    ...aylar.map((a, i) => ({
      value: AY + a,
      label: donemAdi(a),
      grup: i === 0 ? "Turu henüz açılmadı" : undefined,
    })),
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
      <div key={k.id} data-ns-on-kayit={k.id}>
        <button
          type="button"
          data-soluk={bekleyenlerdeMi(k) && !onKayitAcikMi(k) ? "" : undefined}
          onClick={() => setAcikId(acik ? null : k.id)}
          aria-expanded={acik}
          className="touch-manipulation w-full px-4 sm:px-5 py-3 flex items-center gap-3 text-left hover:bg-stone-50 transition data-[soluk]:opacity-50"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-stone-900 truncate">
              {k.adSoyad || k.telefon}
            </span>
            <span className="block text-[11px] text-stone-500 truncate mt-0.5">
              {k.kisi} kişi
              {kaydedilen > 0 && kaydedilen < k.kisi && ` (${kaydedilen} kaydedildi)`} •{" "}
              {tur?.ad || (k.donem ? `${donemAdi(k.donem)}, tur açılmadı` : "Tur belli değil")}
              {k.not && !acik && ` • ${k.not}`}
            </span>
          </span>
          {!acik && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 shrink-0">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: durum.renk }} />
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
            <p className="ns-kopyalanir min-w-0 text-xs text-stone-600 leading-relaxed whitespace-pre-wrap break-words">
              {k.telefon && <strong className="text-stone-800">{k.telefon}</strong>}
              {k.telefon && " • "}
              {tarihYaz(k.tarih)} tarihinde aradı
              {Boolean(k.digerIsimler?.length) &&
                `\nYanındakiler: ${k.digerIsimler?.join(", ")}`}
              {k.not && `\n${k.not}`}
            </p>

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

            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex p-0.5 rounded-lg bg-stone-100 lg:shrink-0 self-stretch sm:self-start lg:self-auto">
              {DURUMLAR.map((d) => {
                const secili = d.id === k.durum;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() =>
                      d.id === "kayit" && !secili ? setKayitSoruId(k.id) : durumDegistir(k, d.id)
                    }
                    aria-pressed={secili}
                    style={
                      secili
                        ? { backgroundColor: `color-mix(in srgb, ${d.renk} 26%, transparent)` }
                        : undefined
                    }
                    className={`touch-manipulation flex-1 sm:flex-none h-7 px-1.5 sm:px-3 rounded-md text-[11px] font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors duration-200 ${
                      secili ? "text-stone-900" : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: d.renk }} />
                    {d.ad}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-1 items-center gap-1.5 lg:justify-end">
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
              <div className="ml-auto lg:ml-1 -mr-1.5 flex items-center gap-1 shrink-0">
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
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Üst çubuktaki Ön Kayıt düğmesinin çerçevesi: büyüyüp sayfanın çerçevesi olur */}
      <div
        role="dialog"
        aria-label="Ön Kayıt"
        className={`ns-ok-cerceve border border-stone-200 ${acik ? "bg-white shadow-2xl" : "bg-stone-50"}`}
      >
      {/* Düğmenin simgesi ve yazısı: çerçeveyle sola kayıp sayfanın başlığı olur */}
      <div data-ns-ara="on-kayit" className={`ns-ok-baslik font-semibold ${acik ? "text-stone-800" : "text-stone-600"}`}>
        <PhoneCall className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
        <span className="ns-ok-yazi text-xs">Ön Kayıt</span>
      </div>

      <div className="ns-ok-ic flex flex-col">
      {/* Başlık şeridinin tamamı kapatma düğmesidir */}
      <button
        type="button"
        onClick={onKapat}
        aria-label="Ön Kayıt'ı kapat"
        className="ns-ok-serit ns-ok-icerik touch-manipulation shrink-0 w-full flex items-center justify-end px-5 text-stone-400 hover:text-stone-700 cursor-pointer"
      >
        <span title="Ön Kayıt'ı kapat" className="inline-flex p-2 -m-2"><X className="w-5 h-5" /></span>
      </button>

      {/* Bilgisayarda solda form, sağda bekleyenler; telefonda alt alta */}
      <div className="ns-ok-icerik flex-1 min-h-0 overflow-y-auto overscroll-contain [scrollbar-gutter:auto] border-t border-stone-200 md:overflow-hidden md:flex">
      <form
        onSubmit={kaydet}
        className="px-4 sm:px-5 pt-4 pb-3.5 bg-stone-50/60 border-b border-stone-200 md:border-b-0 md:border-r md:w-[320px] lg:w-[360px] md:shrink-0 md:overflow-y-auto [scrollbar-gutter:auto]"
      >
        <h3 className={BASLIK}>{duzenlenenId !== null ? "Kaydı düzenle" : "Yeni ön kayıt"}</h3>
        <div className="mt-3.5 grid grid-cols-2 md:grid-cols-5 gap-x-3 gap-y-3">
          <div className="min-w-0 md:col-span-5">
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
          <div className="min-w-0 md:col-span-3">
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
          <div className="min-w-0 md:col-span-2">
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
          <div className="min-w-0 md:col-span-5">
            <span className={ETIKET}>Hangi tur ya da ay</span>
            <OzelSecici
              compact={true}
              secenekler={turSecenekleri}
              seciliDeger={form.turId}
              bosYazi="Tur ya da ay seçin"
              onDegistir={(v) => setForm({ ...form, turId: v })}
            />
          </div>
          {form.kisi > 1 && (
            <div className="col-span-2 md:col-span-5 animate-ns-enter">
              <span className={ETIKET}>Yanındakiler (isteğe bağlı)</span>
              {/* Kalabalık gruplarda form uzamasın diye kendi içinde kayar */}
              <div className="grid grid-cols-2 gap-2 max-h-[124px] overflow-y-auto [scrollbar-gutter:auto]">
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
          <div className="col-span-2 md:col-span-5 min-w-0">
            <label htmlFor="ok-not" className={ETIKET}>Not</label>
            <textarea
              id="ok-not"
              rows={3}
              placeholder="Eşiyle konuşup dönecek"
              value={form.not}
              onChange={(e) => setForm({ ...form, not: e.target.value })}
              className={`${KUTU.replace("h-9 ", "")} block py-2.5 leading-relaxed resize-none`}
            />
          </div>
          <div className="col-span-2 md:col-span-5 flex gap-2">
            {duzenlenenId !== null && (
              <button
                type="button"
                onClick={formuTemizle}
                className="touch-manipulation h-10 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-50"
              >
                Vazgeç
              </button>
            )}
            <button
              type="submit"
              disabled={!kaydedilebilir}
              className="ns-grad-btn touch-manipulation flex-1 h-10 px-5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              {duzenlenenId !== null ? "Güncelle" : "Kaydet"}
            </button>
          </div>
        </div>
      </form>

      <div className="md:flex-1 md:min-w-0 md:overflow-y-auto overscroll-contain [scrollbar-gutter:auto] md:flex md:flex-col">
      <div className="px-4 sm:px-5 pt-4 pb-2 flex items-center gap-2">
        <h3 className={BASLIK}>Bekleyenler</h3>
        {acikKayitlar.length > 0 && (
          <span className="min-w-5 h-5 px-1.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
            {kayitlar.filter(onKayitAcikMi).length}
          </span>
        )}
      </div>

      {acikKayitlar.length === 0 ? (
        <div className="md:flex-1 px-6 py-10 flex flex-col items-center justify-center text-center">
          <span className="w-16 h-16 rounded-full bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-[var(--ns-accent-text,#B88B4A)] flex items-center justify-center">
            <PhoneCall className="w-7 h-7" />
          </span>
          <p className="mt-4 text-base font-semibold text-stone-800">Bekleyen kimse yok</p>
          <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-stone-500">
            Arayıp bilgi alan kişiyi formdan ekleyin. Kaydı kesinleşene kadar burada durur.
          </p>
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
      </div>
      {bekleyenSayisi > 0 && (
        <span className="ns-ok-rozet absolute min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[10px] font-bold leading-none flex items-center justify-center">
          {bekleyenSayisi > 99 ? "99+" : bekleyenSayisi}
        </span>
      )}
    </>
  );
}
