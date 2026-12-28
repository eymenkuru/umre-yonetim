"use client";


import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Users,
  Edit3,
  BedDouble,
  Plane,
  Phone,
  CheckCircle2,
  FileWarning,
  Clock,
  DollarSign,
  Trash2,
  Award,
  Lock,
  Unlock,
  Shuffle,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  BarChart3,
  Briefcase,
  ClipboardCheck,
} from "lucide-react";
import { TurPaketi, Umreci, TaksitKalemi } from "./TurHesaplayici";
import TurSecici from "./TurSecici";
import OzelSecici from "./OzelSecici";
import SilDugmesi from "./SilDugmesi";
import OzelTarihSecici from "./OzelTarihSecici";
import HizliOdaSecici from "./HizliOdaSecici";
import TurDuzenleModali from "./TurDuzenleModali";
import TurChecklistModali, { turChecklistOzet } from "./TurChecklistModali";
import type { Islem } from "./KasaYonetimi";
import { turListeFiyati } from "../lib/fiyatTahmini";
import { dovizCeviriciUret, turFinansHesapla } from "../lib/turFinansi";
import { useKasaKayitlari } from "../lib/kasaKayitlari";
import { dovizSembolu, kisaCinsiyet, trSayi } from "../lib/bicim";
import { yeniId } from "../lib/kimlik";
import { sayfaIstegiDinle } from "../lib/aramaHedefi";
import { hataKaydet } from "../lib/hataKaydi";
import { pasaportSureUyarisi } from "../lib/pasaportSuresi";
import PasaportBitisEtiketi from "./PasaportBitisEtiketi";

import BildirimKutusu from "./BildirimKutusu";
import { bildir } from "./BildirimKutusu";
import { buyukYaz } from "../lib/buyukHarf";
interface Props {
  tur: TurPaketi;
  turlar?: TurPaketi[];
  umreciler: Umreci[];
  varsayilanDoviz?: "USD" | "SAR" | "TL";
  usdKur?: number;
  sarKur?: number;
  usdSarKur: number;
  sarTrySabit: boolean;
  onGeriDon: () => void;
  onTurGuncelle?: (guncel: TurPaketi) => void;
  onTurSil?: (turId: number) => void;
  onUmreciEkle?: (yeni: Umreci) => void;
  onTopluUmreciEkle?: (
    yeniler: Umreci[],
    guncellenecekler: { id: number; pasaportNo: string; tcNo: string }[]
  ) => void;
  onUmreciGuncelle?: (guncel: Umreci) => void;
  onTopluPnrAta: (turId: number, pnrKodu: string) => void;
  onKasaGuncelle: (yeniKasa: Islem[]) => void;
  onOdemeEkle: (umreciId: number, tutarUsd: number) => void;
  onUmreciSil: (id: number) => void;
  onPasaportToggle: (id: number) => void;
  onVizeDegistir: (id: number) => void;
  onCantaToggle?: (id: number) => void;
  kayitliOdalar?: OdaKarti[];
  kayitliKilitliOdalar?: Record<number, boolean>;
  kayitliMedineOdalar?: OdaKarti[];
  kayitliMedineKilitliOdalar?: Record<number, boolean>;
  onOdalarDegistir?: (
    turId: number,
    yeniOdalar: OdaKarti[],
    yeniKilitler?: Record<number, boolean>,
    sehir?: "mekke" | "medine"
  ) => void;
}

export interface OdaKarti {
  odaNo: number;
  tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  uyeler: Umreci[];
}

const MUAFIYET_SECENEKLERI = [
  { id: "ucak", etiket: "Uçak" },
  { id: "otel", etiket: "Otel" },
  { id: "vize", etiket: "Vize" },
  { id: "canta", etiket: "Çanta" },
  { id: "yemek", etiket: "Yemek" },
] as const;

const yasTipiVarsayilanMuafiyet = (
  tip?: "Yetişkin" | "Çocuk" | "Bebek" | ""
): string[] => {
  if (tip === "Bebek") return ["otel", "canta", "yemek"];
  if (tip === "Çocuk") return ["otel", "canta"];
  return [];
};

export default function TurDetay({
  tur,
  turlar = [],
  umreciler,
  varsayilanDoviz = "USD",
  usdKur = 34.5,
  sarKur = 9.2,
  usdSarKur,
  sarTrySabit,
  onTurGuncelle,
  onTurSil,
  onUmreciGuncelle,
  onTopluPnrAta,
  onKasaGuncelle,
  onOdemeEkle,
  onUmreciSil,
  onPasaportToggle,
  onVizeDegistir,
  onCantaToggle,
  kayitliOdalar,
  kayitliKilitliOdalar,
  kayitliMedineOdalar,
  kayitliMedineKilitliOdalar,
  onOdalarDegistir,
}: Props) {
  const [altSekme, setAltSekme] = useState<
    "kayit" | "odalar" | "ucus" | "hoca-prim" | "detaylar"
  >("kayit");

  useEffect(() => {
    return sayfaIstegiDinle((istek) => {
      if (istek.sekme !== "turlar" || istek.turId !== tur.id) return false;
      const hedef = istek.alt;
      if (
        hedef === "kayit" ||
        hedef === "odalar" ||
        hedef === "ucus" ||
        hedef === "hoca-prim" ||
        hedef === "detaylar"
      ) {
        setAltSekme(hedef);
      }
      return true;
    });
  }, [tur.id]);
  const [odaFilterTip, setOdaFilterTip] = useState<
    "Tümü" | "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
  >("Tümü");
  const [turDuzenleAcik, setTurDuzenleAcik] = useState<boolean>(false);
  const [checklistAcik, setChecklistAcik] = useState<boolean>(false);

  const ggAaYyyyFormatla = (tarihStr?: string): string => {
    if (!tarihStr) return "";
    const isoMatch = tarihStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    const dmyMatch = tarihStr.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dmyMatch) {
      return `${dmyMatch[1].padStart(2, "0")}/${dmyMatch[2].padStart(2, "0")}/${dmyMatch[3]}`;
    }
    return tarihStr;
  };

  const donusTarihiStr = (() => {
    if (tur.donusTarihi) return ggAaYyyyFormatla(tur.donusTarihi);
    const m = (tur.baslangicTarihi || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "";
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime())) return "";
    d.setDate(
      d.getDate() + (Number(tur.mekkeGece) || 0) + (Number(tur.medineGece) || 0)
    );
    return `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}/${d.getFullYear()}`;
  })();

  const [odaSehir, setOdaSehir] = useState<"mekke" | "medine">("mekke");
  const odaStorageKey =
    odaSehir === "medine"
      ? `nurusiyah_odalar_v2_${tur.id}_medine`
      : `nurusiyah_odalar_v2_${tur.id}`;
  const kilitStorageKey =
    odaSehir === "medine"
      ? `nurusiyah_kilitli_odalar_v2_${tur.id}_medine`
      : `nurusiyah_kilitli_odalar_v2_${tur.id}`;
  const odalarKapsayiciRef = useRef<HTMLDivElement>(null);

  // useMemo: Kayıt yoksa her render'da yeni bir boş [] / {} üretilmesin diye.
  // Eskiden bu yüzden aşağıdaki eşitleme efekti HER render'da boşuna çalışıyordu.
  // Sonuç aynı; sadece gereksiz çalışma kalktı.
  const aktifDisOdalar = useMemo(
    () =>
      odaSehir === "medine"
        ? kayitliMedineOdalar ?? kayitliOdalar ?? []
        : kayitliOdalar ?? [],
    [odaSehir, kayitliMedineOdalar, kayitliOdalar]
  );
  const aktifDisKilitler = useMemo(
    () =>
      odaSehir === "medine"
        ? kayitliMedineKilitliOdalar ?? kayitliKilitliOdalar ?? {}
        : kayitliKilitliOdalar ?? {},
    [odaSehir, kayitliMedineKilitliOdalar, kayitliKilitliOdalar]
  );

  const [manuelOdalar, setManuelOdalar] = useState<OdaKarti[]>(() => {
    if (Array.isArray(aktifDisOdalar) && aktifDisOdalar.length > 0) {
      return aktifDisOdalar;
    }
    if (typeof window === "undefined") return [];
    try {
      const kayitli = localStorage.getItem(odaStorageKey);
      const parsed = kayitli ? JSON.parse(kayitli) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [kilitliOdalar, setKilitliOdalar] = useState<Record<number, boolean>>(() => {
    if (aktifDisKilitler && Object.keys(aktifDisKilitler).length > 0) {
      return aktifDisKilitler;
    }
    if (typeof window === "undefined") return {};
    try {
      const kayitli = localStorage.getItem(kilitStorageKey);
      const parsed = kayitli ? JSON.parse(kayitli) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  });

  const [seciliOdaUyeler, setSeciliOdaUyeler] = useState<Record<string, boolean>>({});
  const [odaDuzenleModal, setOdaDuzenleModal] = useState<{
    odaNo: number;
    tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
  } | null>(null);
  const [secilenYolcuId, setSecilenYolcuId] = useState<string>("");
  const [suruklenenUmreciId, setSuruklenenUmreciId] = useState<string | null>(null);
  const [hedefOdaNo, setHedefOdaNo] = useState<number | null>(null);
  const [odaUyariMesaji, setOdaUyariMesaji] = useState<string>("");
  const [havuzAcik, setHavuzAcik] = useState<boolean>(false);

  const aktifBaglam = `${tur.id}_${odaSehir}`;
  const disOdaJson = JSON.stringify(aktifDisOdalar);
  const disKilitJson = JSON.stringify(aktifDisKilitler);
  const sonDisOdaJsonRef = useRef<string>(disOdaJson);
  const sonDisKilitJsonRef = useRef<string>(disKilitJson);
  const aktifBaglamRef = useRef<string>(aktifBaglam);

  useEffect(() => {
    if (aktifBaglamRef.current !== aktifBaglam) {
      aktifBaglamRef.current = aktifBaglam;
      sonDisOdaJsonRef.current = disOdaJson;
      sonDisKilitJsonRef.current = disKilitJson;
      setManuelOdalar(aktifDisOdalar);
      setKilitliOdalar(aktifDisKilitler);
      setSeciliOdaUyeler({});
      setOdaDuzenleModal(null);
      return;
    }
    if (disOdaJson !== sonDisOdaJsonRef.current) {
      sonDisOdaJsonRef.current = disOdaJson;
      setManuelOdalar(aktifDisOdalar);
    }
    if (disKilitJson !== sonDisKilitJsonRef.current) {
      sonDisKilitJsonRef.current = disKilitJson;
      setKilitliOdalar(aktifDisKilitler);
    }
  }, [aktifBaglam, aktifDisOdalar, aktifDisKilitler, disOdaJson, disKilitJson]);

  const odalariKaydet = (
    yeniOdalar: OdaKarti[],
    yeniKilitler?: Record<number, boolean>
  ) => {
    const guncelKilitler = yeniKilitler ?? kilitliOdalar;
    sonDisOdaJsonRef.current = JSON.stringify(yeniOdalar);
    sonDisKilitJsonRef.current = JSON.stringify(guncelKilitler);
    setManuelOdalar(yeniOdalar);
    if (yeniKilitler !== undefined) {
      setKilitliOdalar(yeniKilitler);
    }
    try {
      localStorage.setItem(odaStorageKey, JSON.stringify(yeniOdalar));
      localStorage.setItem(kilitStorageKey, JSON.stringify(guncelKilitler));
      if (odaSehir === "mekke") {
        localStorage.setItem(
          `nurusiyah_odalar_v2_${tur.id}_medine`,
          JSON.stringify(yeniOdalar)
        );
        localStorage.setItem(
          `nurusiyah_kilitli_odalar_v2_${tur.id}_medine`,
          JSON.stringify(guncelKilitler)
        );
      }
    } catch (hata) {
      hataKaydet("Oda yerleşimi kaydedilemedi", hata);
    }
    onOdalarDegistir?.(tur.id, yeniOdalar, guncelKilitler, odaSehir);
  };

  useEffect(() => {
    if (!odaDuzenleModal) return;
    const geriDinle = (e: Event) => {
      e.preventDefault();
      setOdaDuzenleModal(null);
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOdaDuzenleModal(null);
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [odaDuzenleModal]);

  // Sürüklerken ekranın üst/alt kenarına gelince sayfayı otomatik kaydır
  useEffect(() => {
    if (suruklenenUmreciId === null) return;
    const onDragOverWindow = (e: DragEvent) => {
      const esik = 110;
      const hiz = 18;
      const scrollEl =
        (odalarKapsayiciRef.current?.closest(".overflow-y-auto") as HTMLElement | null) ||
        document.documentElement;

      if (e.clientY < esik) {
        scrollEl.scrollBy({ top: -hiz, behavior: "auto" });
      } else if (e.clientY > window.innerHeight - esik) {
        scrollEl.scrollBy({ top: hiz, behavior: "auto" });
      }
    };
    window.addEventListener("dragover", onDragOverWindow);
    return () => window.removeEventListener("dragover", onDragOverWindow);
  }, [suruklenenUmreciId]);

  const [topluPnr, setTopluPnr] = useState("");

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Umreci | null>(null);
  const [editDisReferansModu, setEditDisReferansModu] = useState<boolean>(false);

  useEffect(() => {
    if (duzenlenenId === null) return;
    const geriDinle = (e: Event) => {
      e.preventDefault();
      setDuzenlenenId(null);
      setEditForm(null);
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDuzenlenenId(null);
        setEditForm(null);
      }
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [duzenlenenId]);

  const paketFiyatiHesapla = (
    turObj: TurPaketi | undefined,
    secilenOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "",
    tip: "Yetişkin" | "Çocuk" | "Bebek" | "" | undefined,
    ucretsiz: boolean
  ) => {
    if (ucretsiz) return 0;
    if (!turObj) return 0;
    return turListeFiyati(turObj, secilenOda || undefined, tip);
  };

  const editFormTarifeDegistir = (
    yeniTurId: number,
    yeniOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | "",
    yeniTip: "Yetişkin" | "Çocuk" | "Bebek" | undefined
  ) => {
    if (!editForm) return;
    const eskiTur = turlar.find((t) => t.id === Number(editForm.turId)) || tur;
    const yeniTur = turlar.find((t) => t.id === Number(yeniTurId)) || tur;
    const eskiStandart = paketFiyatiHesapla(
      eskiTur,
      editForm.odaTipi,
      editForm.yolcuTipi,
      Boolean(editForm.ucretsizMi)
    );
    const yeniStandart = paketFiyatiHesapla(
      yeniTur,
      yeniOda,
      yeniTip,
      Boolean(editForm.ucretsizMi)
    );
    const mevcutTutar = Number(editForm.toplamTutar || 0);
    const yeniToplam = editForm.ucretsizMi
      ? 0
      : mevcutTutar === 0 || (eskiStandart > 0 && mevcutTutar === eskiStandart)
      ? yeniStandart
      : mevcutTutar;

    const tipDegisti = yeniTip !== editForm.yolcuTipi;
    const yeniMuaf = tipDegisti
      ? yasTipiVarsayilanMuafiyet(yeniTip)
      : editForm.muafGiderler || [];

    setEditForm({
      ...editForm,
      turId: yeniTurId,
      odaTipi: yeniOda,
      yolcuTipi: yeniTip,
      muafGiderler: yeniMuaf.length > 0 ? yeniMuaf : undefined,
      toplamTutar: yeniToplam,
    });
  };

  const hizliOdaDegistir = (
    u: Umreci,
    yeniOda: "2 Kişilik" | "3 Kişilik" | "4 Kişilik" | ""
  ) => {
    if (!onUmreciGuncelle) return;
    const ilgiliTur = turlar.find((t) => t.id === u.turId) || tur;
    const eskiStandart = paketFiyatiHesapla(
      ilgiliTur,
      u.odaTipi,
      u.yolcuTipi,
      Boolean(u.ucretsizMi)
    );
    const yeniStandart = paketFiyatiHesapla(
      ilgiliTur,
      yeniOda,
      u.yolcuTipi,
      Boolean(u.ucretsizMi)
    );
    const yeniToplam = u.ucretsizMi
      ? 0
      : u.toplamTutar === 0 || (eskiStandart > 0 && u.toplamTutar === eskiStandart)
      ? yeniStandart
      : u.toplamTutar;

    onUmreciGuncelle({
      ...u,
      odaTipi: yeniOda,
      toplamTutar: yeniToplam,
      odenenTutar:
        yeniToplam > 0 ? Math.min(yeniToplam, u.odenenTutar) : u.odenenTutar,
    });
  };

  const duzenlemeKaydet = () => {
    if (!editForm || !editForm.adSoyad.trim() || !onUmreciGuncelle) return;
    const guncelFiyat = editForm.ucretsizMi
      ? 0
      : Math.max(0, Number(editForm.toplamTutar || 0));

    const editRolSahibi = Boolean(editForm.hocaMi || editForm.referansKisiMi);
    const temizRef = editForm.hocaMi
      ? ""
      : (editForm.referansHoca || "").trim().toLocaleUpperCase("tr-TR");

    if (temizRef && editDisReferansModu && typeof window !== "undefined") {
      try {
        const mevcut = JSON.parse(
          localStorage.getItem("nurusiyah_sabit_temsilciler_v1") || "[]"
        );
        const guncel = Array.from(
          new Set([
            ...(Array.isArray(mevcut) ? mevcut : []),
            temizRef,
          ])
        );
        localStorage.setItem(
          "nurusiyah_sabit_temsilciler_v1",
          JSON.stringify(guncel)
        );
      } catch (hata) {
        hataKaydet("Sabit temsilci listesi güncellenemedi", hata);
      }
    }

    onUmreciGuncelle({
      ...editForm,
      adSoyad: editForm.adSoyad.toLocaleUpperCase("tr-TR"),
      hocaOzelPrimUsd: editRolSahibi ? editForm.hocaOzelPrimUsd : undefined,
      referansHoca: temizRef,
      referansOzelPrimUsd:
        editForm.hocaMi || !temizRef ? undefined : editForm.referansOzelPrimUsd,
      pasaportNo: editForm.pasaportNo.toUpperCase(),
      pasaportTeslim: editForm.pasaportNo.trim().length > 0 || editForm.pasaportTeslim,
      indirimUsd: 0,
      toplamTutar: guncelFiyat,
      odenenTutar:
        guncelFiyat > 0
          ? Math.min(guncelFiyat, Math.max(0, Number(editForm.odenenTutar)))
          : editForm.ucretsizMi
          ? 0
          : Math.max(0, Number(editForm.odenenTutar)),
    });
    bildir(`${editForm.adSoyad.trim()} bilgileri kaydedildi.`);
    setEditDisReferansModu(false);
    setDuzenlenenId(null);
    setEditForm(null);
  };

  const [odemeGirilenId, setOdemeGirilenId] = useState<number | null>(null);
  const [odemeModu, setOdemeModu] = useState<"tek-odeme" | "taksit">("tek-odeme");
  const [girilenOdemeTutari, setGirilenOdemeTutari] = useState<string>("");
  const [yeniTaksitSayisi, setYeniTaksitSayisi] = useState<number>(3);

  const [varsayilanPrimUsd, setVarsayilanPrimUsd] = useState<number>(
    tur.hocaPrimUsd !== undefined ? Number(tur.hocaPrimUsd) : 50
  );

  // Tur ya da turun hoca primi değişince varsayılan prim kutusunu güncelle.
  // Eskiden bu bir useEffect içindeydi: ekran önce eski değerle çiziliyor,
  // hemen ardından ikinci kez çiziliyordu. Şimdi aynı iş tek çizimde yapılıyor
  // (React'in önerdiği "önceki değeri hatırla" yöntemi).
  const [oncekiPrimKaynagi, setOncekiPrimKaynagi] = useState({
    turId: tur.id,
    hocaPrimUsd: tur.hocaPrimUsd,
  });
  if (
    oncekiPrimKaynagi.turId !== tur.id ||
    oncekiPrimKaynagi.hocaPrimUsd !== tur.hocaPrimUsd
  ) {
    setOncekiPrimKaynagi({ turId: tur.id, hocaPrimUsd: tur.hocaPrimUsd });
    setVarsayilanPrimUsd(
      tur.hocaPrimUsd !== undefined ? Number(tur.hocaPrimUsd) : 50
    );
  }
  const [odenenPrimler, setOdenenPrimler] = useState<Record<string, boolean>>({});
  const kasaKayitlari = useKasaKayitlari();
  const [primKasaMesaji, setPrimKasaMesaji] = useState<string>("");

  useEffect(() => {
    const kasaKontrolEt = () => {
      if (typeof window === "undefined") return;
      try {
        const mevcut = JSON.parse(
          localStorage.getItem("nurusiyah_kasa_v2") || "[]"
        );
        if (!Array.isArray(mevcut)) return;
        const hedefTurNorm = (tur.ad || "").trim().toLocaleLowerCase("tr-TR");
        const odenenMap: Record<string, boolean> = {};
        mevcut.forEach(
          (item: { tip?: string; tur?: string; aciklama?: string }) => {
            if (
              item?.tip === "Gider" &&
              (item.tur || "").trim().toLocaleLowerCase("tr-TR") ===
                hedefTurNorm &&
              (item.aciklama || "").includes("Referans Primi")
            ) {
              const ad = (item.aciklama || "")
                .split("Referans Primi")[0]
                .trim()
                .toLocaleUpperCase("tr-TR");
              if (ad) odenenMap[ad] = true;
            }
          }
        );
        setOdenenPrimler(odenenMap);
      } catch (hata) {
        hataKaydet("Tur kasa kayıtları okunamadı", hata);
      }
    };

    kasaKontrolEt();
    window.addEventListener("nurusiyah:kasa-guncellendi", kasaKontrolEt);
    window.addEventListener("nurusiyah:kasa-senkron", kasaKontrolEt);
    return () => {
      window.removeEventListener("nurusiyah:kasa-guncellendi", kasaKontrolEt);
      window.removeEventListener("nurusiyah:kasa-senkron", kasaKontrolEt);
    };
  }, [tur.ad]);

  const [siralama, setSiralama] = useState<{
    alan:
      | "adSoyad"
      | "soyad"
      | "cinsiyet"
      | "yolcuTipi"
      | "rol"
      | "referans"
      | "odaTipi"
      | "pasaport"
      | "vize"
      | "canta"
      | "odeme"
      | null;
    yon: "asc" | "desc";
  }>({ alan: null, yon: "asc" });

  const siralamaDegistir = (
    alan: "adSoyad" | "soyad" | "odaTipi" | "pasaport" | "vize" | "canta" | "odeme"
  ) => {
    setSiralama((prev) => {
      if (prev.alan !== alan) return { alan, yon: "asc" };
      if (prev.yon === "asc") return { alan, yon: "desc" };
      return { alan: null, yon: "asc" };
    });
  };

  const soyadGetir = (adSoyad: string) => {
    const parcalar = (adSoyad || "").trim().split(/\s+/);
    return parcalar.length > 1 ? parcalar[parcalar.length - 1] : parcalar[0] || "";
  };

  const kisaTarihGoster = (iso?: string) => {
    if (!iso) return "";
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
  };

  // Ortak fonksiyon: app/lib/bicim.ts → paraBicimle (kisaCinsiyet de oradan geliyor)
  // Kasa ile aynı kur yolu: iki sayfa her dövizde aynı sayıyı gösterir
  const paraGoster = (usdTutar: number, isaretli = false): string => {
    const tutar = Math.round(
      dovizCeviriciUret({ usdKur, sarKur, usdSarKur, sarTrySabit })(usdTutar, "USD", varsayilanDoviz)
    );
    return `${isaretli && tutar > 0 ? "+" : ""}${trSayi(tutar)} ${dovizSembolu(varsayilanDoviz)}`;
  };

  const turYolculari = umreciler.filter((u) => Number(u.turId) === Number(tur.id));
  const baySayisi = turYolculari.filter((u) => u.cinsiyet === "Erkek").length;
  const bayanSayisi = turYolculari.filter((u) => u.cinsiyet === "Kadın").length;
  const belirlenmemisSayisi = turYolculari.length - baySayisi - bayanSayisi;

  const siraliYolcular = (() => {
    if (!siralama.alan) return turYolculari;
    const carpan = siralama.yon === "asc" ? 1 : -1;
    const odaSirasi: Record<string, number> = {
      "2 Kişilik": 2,
      "3 Kişilik": 3,
      "4 Kişilik": 4,
    };
    const vizeSirasi: Record<string, number> = {
      Başvurulmadı: 0,
      Bekliyor: 1,
      Onaylandı: 2,
    };

    return [...turYolculari].sort((a, b) => {
      if (siralama.alan === "adSoyad") {
        return a.adSoyad.localeCompare(b.adSoyad, "tr-TR") * carpan;
      }
      if (siralama.alan === "soyad") {
        const soyadFark =
          soyadGetir(a.adSoyad).localeCompare(soyadGetir(b.adSoyad), "tr-TR") * carpan;
        if (soyadFark !== 0) return soyadFark;
        return a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "cinsiyet") {
        const cSira = (c?: string) => (c === "Kadın" ? 0 : c === "Erkek" ? 1 : 2);
        const fark = (cSira(a.cinsiyet) - cSira(b.cinsiyet)) * carpan;
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "yolcuTipi") {
        const ySira = (t?: string) => (t === "Bebek" ? 0 : t === "Çocuk" ? 1 : 2);
        const fark = ySira(a.yolcuTipi) - ySira(b.yolcuTipi);
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "rol") {
        const rSira = (u: Umreci) => (u.hocaMi ? 0 : u.referansKisiMi ? 1 : 2);
        const fark = rSira(a) - rSira(b);
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "referans") {
        const refA = a.referansHoca || "zzz";
        const refB = b.referansHoca || "zzz";
        const fark = refA.localeCompare(refB, "tr-TR");
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "odaTipi") {
        return ((odaSirasi[a.odaTipi] || 0) - (odaSirasi[b.odaTipi] || 0)) * carpan;
      }
      if (siralama.alan === "pasaport") {
        return (Number(a.pasaportTeslim) - Number(b.pasaportTeslim)) * carpan;
      }
      if (siralama.alan === "vize") {
        return ((vizeSirasi[a.vizeDurumu] ?? 0) - (vizeSirasi[b.vizeDurumu] ?? 0)) * carpan;
      }
      if (siralama.alan === "canta") {
        return (Number(Boolean(a.cantaTeslim)) - Number(Boolean(b.cantaTeslim))) * carpan;
      }
      if (siralama.alan === "odeme") {
        const kalanA = a.ucretsizMi ? -1 : Math.max(0, a.toplamTutar - a.odenenTutar);
        const kalanB = b.ucretsizMi ? -1 : Math.max(0, b.toplamTutar - b.odenenTutar);
        return (kalanA - kalanB) * carpan;
      }
      return 0;
    });
  })();
  // Kişi kişi: fiyatı girilmemiş birinin ödemesi başkasının borcunu azaltmaz
  const toplamKalan = turYolculari.reduce(
    (acc, u) => acc + (u.ucretsizMi ? 0 : Math.max(0, u.toplamTutar - u.odenenTutar)),
    0
  );
  const toplamTahsilat = turYolculari.reduce((acc, u) => acc + u.odenenTutar, 0);
  const [turBilgiAcik, setTurBilgiAcik] = useState(false);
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

  const taksitPlaniOlustur = (yolcu: Umreci) => {
    if (!onUmreciGuncelle) return;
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
          id: yeniId(),
          vadeTarihi: vade.toLocaleDateString("tr-TR"),
          tutar: idx === 0 ? taksitBasi + kusurat : taksitBasi,
          odendi: false,
        };
      }
    );

    onUmreciGuncelle({ ...yolcu, taksitPlani: plan });
    bildir(`${yolcu.adSoyad}: ${yeniTaksitSayisi} taksitlik ödeme planı oluşturuldu.`);
  };

  const taksitOde = (yolcu: Umreci, taksitId: number) => {
    if (!onUmreciGuncelle) return;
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
    bildir(`${yolcu.adSoyad}: ${trSayi(hedefTaksit.tutar)} USD taksit ödemesi alındı.`);
  };

  const taksitPlaniniKaldir = (yolcu: Umreci) => {
    if (!onUmreciGuncelle) return;
    onUmreciGuncelle({ ...yolcu, taksitPlani: [] });
  };

  const odaKapasitesi = (tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik"): number =>
    tip === "2 Kişilik" ? 2 : tip === "3 Kişilik" ? 3 : 4;

  const otomatikOdaOlustur = (): OdaKarti[] => {
    const tipler: ("2 Kişilik" | "3 Kişilik" | "4 Kişilik")[] = [
      "2 Kişilik",
      "3 Kişilik",
      "4 Kişilik",
    ];
    const sonuc: OdaKarti[] = [];
    let odaNoSayaci = 1;

    tipler.forEach((tip) => {
      const kapasite = odaKapasitesi(tip);
      const gruptakiler = turYolculari.filter((u) => u.odaTipi === tip);

      // Sadece aynı soyadlıları grupla; farklı soyadlılar asla aynı odaya karıştırılmaz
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

      Array.from(soyadMap.entries())
        .sort((a, b) =>
          b[1].length !== a[1].length
            ? b[1].length - a[1].length
            : a[0].localeCompare(b[0], "tr-TR")
        )
        .forEach(([, aile]) => {
          aile.sort((x, y) => x.adSoyad.localeCompare(y.adSoyad, "tr-TR"));
          for (let i = 0; i < aile.length; i += kapasite) {
            sonuc.push({
              odaNo: odaNoSayaci++,
              tip,
              uyeler: aile.slice(i, i + kapasite),
            });
          }
        });
    });

    return sonuc;
  };

  const guncelOdaListesi = (): OdaKarti[] => {
    const turYolcuMap = new Map(turYolculari.map((u) => [String(u.id), u]));
    return manuelOdalar
      .map((oda) => {
        const gorulenIds = new Set<string>();
        const guncelUyeler: Umreci[] = [];
        for (const u of oda.uyeler || []) {
          const uid = String(u.id);
          const gercek = turYolcuMap.get(uid);
          if (gercek && !gorulenIds.has(uid)) {
            gorulenIds.add(uid);
            guncelUyeler.push(gercek);
          }
        }
        return { ...oda, uyeler: guncelUyeler };
      })
      .filter((oda) => oda.uyeler.length > 0 || odaDuzenleModal?.odaNo === oda.odaNo);
  };

  const odalar = guncelOdaListesi();
  const yerlesmisIdSet = new Set<string>();
  odalar.forEach((o) => o.uyeler.forEach((u) => yerlesmisIdSet.add(String(u.id))));
  const yerlesmemisYolcular = turYolculari.filter(
    (u) => !yerlesmisIdSet.has(String(u.id))
  );

  const filtrelenmisOdalar =
    odaFilterTip === "Tümü" ? odalar : odalar.filter((o) => o.tip === odaFilterTip);

  const otomatikKaristirVeYerlestir = () => {
    const uretilen = otomatikOdaOlustur();
    if (uretilen.length === 0) {
      setOdaUyariMesaji(
        "Otomatik dağıtım için yolcuların oda tipi (2'li, 3'lü veya 4'lü) seçili olmalıdır. Aşağıdan yolcuları seçip manuel odaya alabilirsiniz."
      );
      setTimeout(() => setOdaUyariMesaji(""), 5000);
      return;
    }
    setOdaUyariMesaji("");
    setSeciliOdaUyeler({});
    odalariKaydet(uretilen, {});
    const yerlesen = uretilen.reduce((n, o) => n + o.uyeler.length, 0);
    bildir(`Otomatik dağıtım tamamlandı: ${uretilen.length} oda, ${yerlesen} yolcu yerleştirildi.`);
  };

  const seciliUyeleriYeniOdayaTasi = (
    hedefTip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
  ) => {
    const seciliIdSet = new Set(
      Object.keys(seciliOdaUyeler).filter((k) => seciliOdaUyeler[k])
    );
    if (seciliIdSet.size === 0) return;

    const maxKapasite = odaKapasitesi(hedefTip);
    if (seciliIdSet.size > maxKapasite) {
      alert(`${hedefTip} odaya en fazla ${maxKapasite} kişi yerleştirebilirsiniz.`);
      return;
    }

    const mevcut = guncelOdaListesi();
    const kilitliOdadakiSecili = mevcut.find(
      (o) =>
        kilitliOdalar[o.odaNo] &&
        o.uyeler.some((u) => seciliIdSet.has(String(u.id)))
    );
    if (kilitliOdadakiSecili) {
      setOdaUyariMesaji(
        `Oda #${kilitliOdadakiSecili.odaNo} kilitli olduğu için içindeki yolcu çıkarılamaz. Önce oda kilidini açın.`
      );
      setTimeout(() => setOdaUyariMesaji(""), 4000);
      return;
    }

    const secilenKisiler = turYolculari.filter((u) =>
      seciliIdSet.has(String(u.id))
    );
    if (secilenKisiler.length === 0) return;

    const kalanOdalar = mevcut
      .map((o) => ({
        ...o,
        uyeler: o.uyeler.filter((u) => !seciliIdSet.has(String(u.id))),
      }))
      .filter((o) => o.uyeler.length > 0);

    const yeniOdaNo =
      kalanOdalar.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;

    setOdaUyariMesaji("");
    odalariKaydet(
      [
        ...kalanOdalar,
        { odaNo: yeniOdaNo, tip: hedefTip, uyeler: secilenKisiler },
      ],
      { ...kilitliOdalar, [yeniOdaNo]: true }
    );
    secilenKisiler.forEach((k) => {
      if (!k.odaTipi) hizliOdaDegistir(k, hedefTip);
    });
    setSeciliOdaUyeler({});
  };

  const yolcuOdayaTasi = (
    umreciId: number | string,
    hedefOdaNumarasi: number,
    yedekTip?: "2 Kişilik" | "3 Kişilik" | "4 Kişilik"
  ) => {
    const hedefIdStr = String(umreciId);
    const kaynakOda = odalar.find((o) =>
      o.uyeler.some((u) => String(u.id) === hedefIdStr)
    );
    const hedefOda = odalar.find((o) => o.odaNo === hedefOdaNumarasi);
    const tasinanKisi = turYolculari.find((u) => String(u.id) === hedefIdStr);

    if (!tasinanKisi) return;
    if (kaynakOda && hedefOda && kaynakOda.odaNo === hedefOda.odaNo) return;

    if (kaynakOda && kilitliOdalar[kaynakOda.odaNo]) {
      setOdaUyariMesaji(
        `Oda #${kaynakOda.odaNo} kilitli olduğu için yolcu çıkarılamaz. Önce oda kilidini açın.`
      );
      setTimeout(() => setOdaUyariMesaji(""), 4000);
      return;
    }

    if (hedefOda && kilitliOdalar[hedefOda.odaNo]) {
      setOdaUyariMesaji(
        `Oda #${hedefOda.odaNo} kilitli olduğu için yolcu eklenemez. Önce oda kilidini açın.`
      );
      setTimeout(() => setOdaUyariMesaji(""), 4000);
      return;
    }

    if (!hedefOda) {
      if (!yedekTip) return;
      const kalanlar = odalar
        .map((oda) => ({
          ...oda,
          uyeler: oda.uyeler.filter((u) => String(u.id) !== hedefIdStr),
        }))
        .filter((oda) => oda.uyeler.length > 0);
      odalariKaydet([
        ...kalanlar,
        { odaNo: hedefOdaNumarasi, tip: yedekTip, uyeler: [tasinanKisi] },
      ]);
      if (!tasinanKisi.odaTipi) hizliOdaDegistir(tasinanKisi, yedekTip);
      return;
    }

    const maxKapasite = odaKapasitesi(hedefOda.tip);
    if (hedefOda.uyeler.length >= maxKapasite) {
      alert(
        `Oda #${hedefOda.odaNo} (${hedefOda.tip}) tamamen dolu! En fazla ${maxKapasite} kişi yerleştirilebilir.`
      );
      return;
    }

    const guncel = odalar
      .map((oda) => {
        if (kaynakOda && oda.odaNo === kaynakOda.odaNo) {
          return {
            ...oda,
            uyeler: oda.uyeler.filter((u) => String(u.id) !== hedefIdStr),
          };
        }
        if (oda.odaNo === hedefOda.odaNo) {
          return { ...oda, uyeler: [...oda.uyeler, tasinanKisi] };
        }
        return oda;
      })
      .filter((oda) => oda.uyeler.length > 0 || oda.odaNo === hedefOda.odaNo);

    odalariKaydet(guncel);
    if (!tasinanKisi.odaTipi) hizliOdaDegistir(tasinanKisi, hedefOda.tip);
  };

  const yolcuOdadanCikar = (umreciId: number | string) => {
    const hedefIdStr = String(umreciId);
    const kaynakOda = odalar.find((o) =>
      o.uyeler.some((u) => String(u.id) === hedefIdStr)
    );
    if (kaynakOda && kilitliOdalar[kaynakOda.odaNo]) {
      setOdaUyariMesaji(
        `Oda #${kaynakOda.odaNo} kilitli olduğu için yolcu çıkarılamaz. Önce oda kilidini açın.`
      );
      setTimeout(() => setOdaUyariMesaji(""), 4000);
      return;
    }

    const guncel = odalar
      .map((oda) => ({
        ...oda,
        uyeler: oda.uyeler.filter((u) => String(u.id) !== hedefIdStr),
      }))
      .filter((oda) => oda.uyeler.length > 0);
    odalariKaydet(guncel);
  };

  const bosYeniOdaAc = (tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik") => {
    const yeniOdaNo = odalar.reduce((max, o) => Math.max(max, o.odaNo), 0) + 1;
    setSecilenYolcuId("");
    odalariKaydet([...odalar, { odaNo: yeniOdaNo, tip, uyeler: [] }]);
    setOdaDuzenleModal({ odaNo: yeniOdaNo, tip });
  };

  const sabitTemsilciler = (() => {
    const varsayilan = ["ENVER SÜĞLÜN"];
    if (typeof window === "undefined") return varsayilan;
    try {
      const kayitli = JSON.parse(
        localStorage.getItem("nurusiyah_sabit_temsilciler_v1") || "[]"
      );
      const temiz = Array.isArray(kayitli)
        ? kayitli
            .map((s) => String(s || "").trim().toLocaleUpperCase("tr-TR"))
            .filter(Boolean)
        : [];
      return Array.from(new Set([...varsayilan, ...temiz]));
    } catch {
      return varsayilan;
    }
  })();

  const editReferansAdaylari = Array.from(
    new Set([
      ...sabitTemsilciler,
      ...umreciler
        .filter((u) => u.hocaMi || u.referansKisiMi)
        .map((u) => u.adSoyad.trim())
        .filter(Boolean),
    ])
  );

  const hocaPrimRaporu = (() => {
    const gruplar = new Map<
      string,
      {
        hocaAdi: string;
        rol: "hoca" | "referans" | "temsilci";
        primAlicisi?: string;
        ucretsizMi?: boolean;
        yolcular: { yolcu: Umreci; primTutari: number; kaynakRef?: string }[];
        toplamPrim: number;
      }
    >();

    const grupGetirVeyaAc = (ad: string) => {
      const anahtar = ad.trim().toLocaleLowerCase("tr-TR");
      const mevcut = gruplar.get(anahtar);
      if (mevcut) return mevcut;

      const eslesen = turYolculari.find(
        (u) =>
          (u.hocaMi || u.referansKisiMi) &&
          u.adSoyad.trim().toLocaleLowerCase("tr-TR") === anahtar
      );

      const rol: "hoca" | "referans" | "temsilci" = eslesen?.hocaMi
        ? "hoca"
        : eslesen?.referansKisiMi
        ? "referans"
        : "temsilci";

      const yeni = {
        hocaAdi: (eslesen ? eslesen.adSoyad : ad.trim()).toLocaleUpperCase("tr-TR"),
        rol,
        primAlicisi:
          eslesen?.referansKisiMi && (eslesen.referansHoca || "").trim()
            ? eslesen.referansHoca!.trim().toLocaleUpperCase("tr-TR")
            : undefined,
        ucretsizMi: Boolean(eslesen?.ucretsizMi),
        yolcular: [] as { yolcu: Umreci; primTutari: number; kaynakRef?: string }[],
        toplamPrim: 0,
      };
      gruplar.set(anahtar, yeni);
      return yeni;
    };

    // Önce turdaki hoca ve referans kişileri ekle
    turYolculari
      .filter((u) => u.hocaMi || u.referansKisiMi)
      .forEach((kisi) => {
        grupGetirVeyaAc(kisi.adSoyad);
      });

    // Yolcuların referanslarını ve prim yönlendirmelerini işle
    turYolculari.forEach((yolcu) => {
      if (yolcu.hocaMi || yolcu.referansKisiMi) return;
      const refAdi = (yolcu.referansHoca || "").trim();
      if (!refAdi) return;

      const anahtar = refAdi.toLocaleLowerCase("tr-TR");
      const eslesenKayit = turYolculari.find(
        (u) =>
          (u.hocaMi || u.referansKisiMi) &&
          u.adSoyad.trim().toLocaleLowerCase("tr-TR") === anahtar
      );

      let kisiPrim = varsayilanPrimUsd;
      if (yolcu.referansOzelPrimUsd !== undefined) {
        kisiPrim = Number(yolcu.referansOzelPrimUsd) || 0;
      } else if (eslesenKayit && eslesenKayit.hocaOzelPrimUsd !== undefined) {
        kisiPrim = Number(eslesenKayit.hocaOzelPrimUsd) || 0;
      }

      const yonlendirilenTemsilci =
        eslesenKayit?.referansKisiMi && (eslesenKayit.referansHoca || "").trim()
          ? eslesenKayit.referansHoca!.trim()
          : "";

      if (yonlendirilenTemsilci) {
        // Referans kişinin kartında yolcu görünür ama prim 0$ olarak işlenir
        const refGrup = grupGetirVeyaAc(refAdi);
        refGrup.yolcular.push({ yolcu, primTutari: 0 });

        // Prim asıl temsilciye (ör. Enver Süğlün) yazılır
        const temsilciGrup = grupGetirVeyaAc(yonlendirilenTemsilci);
        temsilciGrup.yolcular.push({
          yolcu,
          primTutari: kisiPrim,
          kaynakRef: refGrup.hocaAdi,
        });
        temsilciGrup.toplamPrim += kisiPrim;
      } else {
        const hedefGrup = grupGetirVeyaAc(refAdi);
        hedefGrup.yolcular.push({ yolcu, primTutari: kisiPrim });
        hedefGrup.toplamPrim += kisiPrim;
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
    const temizHoca = hocaAdi.trim().toLocaleUpperCase("tr-TR");
    let mevcutKasa: Islem[] = [];
    try {
      const parsed = JSON.parse(
        localStorage.getItem("nurusiyah_kasa_v2") || "[]"
      );
      if (Array.isArray(parsed)) mevcutKasa = parsed;
    } catch {
      mevcutKasa = [];
    }

    const hedefTurNorm = (tur.ad || "").trim().toLocaleLowerCase("tr-TR");
    const zatenVar = mevcutKasa.some((k) => {
      const item = k as { tip?: string; tur?: string; aciklama?: string };
      return (
        item?.tip === "Gider" &&
        (item.tur || "").trim().toLocaleLowerCase("tr-TR") === hedefTurNorm &&
        (item.aciklama || "")
          .toLocaleUpperCase("tr-TR")
          .startsWith(`${temizHoca} REFERANS PRİMİ`)
      );
    });

    if (zatenVar) {
      setOdenenPrimler((prev) => ({ ...prev, [temizHoca]: true }));
      setPrimKasaMesaji(`${temizHoca} primi zaten kasaya işlenmiş.`);
      setTimeout(() => setPrimKasaMesaji(""), 3500);
      return;
    }

    const yeniGider: Islem = {
      id: yeniId(),
      tarih: new Date().toLocaleDateString("tr-TR"),
      tip: "Gider",
      kategori: "Hoca & Referans Primleri",
      aciklama: temizHoca + " Referans Primi (" + kisiSayisi + " Yolcu)",
      tur: tur.ad,
      tutar: tutarUsd,
      doviz: "USD",
      yontem: "Nakit",
      kalemId: "hoca-prim",
      arsivlendi: false,
    };
    const guncelKasa = [yeniGider, ...mevcutKasa];
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(guncelKasa));
    window.dispatchEvent(
      new CustomEvent("nurusiyah:kasa-senkron", { detail: guncelKasa })
    );
    // Buluta da gönderilmezse 10 sn'de bir çekilen eski liste kaydı siler
    onKasaGuncelle(guncelKasa);
    setOdenenPrimler((prev) => ({ ...prev, [temizHoca]: true }));
    setPrimKasaMesaji(
      `${temizHoca} için ${trSayi(tutarUsd)} $ prim ödemesi Kasa Gideri olarak işlendi ✓`
    );
    setTimeout(() => setPrimKasaMesaji(""), 4000);
  };

return (
    <div className="space-y-3.5 animate-ns-enter">
      {turDuzenleAcik && onTurGuncelle && (
        <TurDuzenleModali
          tur={tur}
          umreciler={umreciler}
          usdKur={usdKur}
          sarKur={sarKur}
          onKaydet={(guncel) => onTurGuncelle(guncel)}
          onKapat={() => setTurDuzenleAcik(false)}
        />
      )}

      {checklistAcik && (
        <TurChecklistModali
          tur={tur}
          umreciler={umreciler}
          onTurGuncelle={onTurGuncelle}
          onKapat={() => setChecklistAcik(false)}
        />
      )}

      {duzenlenenId !== null &&
        editForm &&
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
                setEditDisReferansModu(false);
                setDuzenlenenId(null);
                setEditForm(null);
              }
            }}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ns-duzenle-modal w-full max-w-[720px] bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[96vh] sm:max-h-[94vh] animate-ns-pop"
            >
              {/* Başlık */}
              <div className="px-3.5 sm:px-4 py-2 sm:py-2.5 border-b border-stone-100 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                  Yolcu Düzenle — {editForm.adSoyad}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditDisReferansModu(false);
                    setDuzenlenenId(null);
                    setEditForm(null);
                  }}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

{/* İçerik */}
              <div className="px-3 sm:px-4 py-2 sm:py-3 overflow-y-auto space-y-2 sm:space-y-2.5 text-xs">
                {/* ÜST BÖLÜM: 3×3 HİZALI KİMLİK & PASAPORT */}
                <div className="space-y-1.5 sm:space-y-2">
                  {/* SATIR 1: AD SOYAD | PASAPORT NO | T.C. KİMLİK NO */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Ad Soyad *
                      </label>
                      <input
                        type="text"
                        placeholder="AHMET YILMAZ"
                        autoCapitalize="characters"
                        value={editForm.adSoyad}
                        onChange={(e) =>
                          setEditForm({ ...editForm, adSoyad: buyukYaz(e) })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Pasaport No
                      </label>
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="U12345678"
                        autoCapitalize="characters"
                        value={editForm.pasaportNo}
                        onChange={(e) =>
                          setEditForm({ ...editForm, pasaportNo: buyukYaz(e, "en") })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold uppercase bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        T.C. Kimlik No
                      </label>
                      <input
                        type="text"
                        maxLength={11}
                        placeholder="11 Haneli TC"
                        value={editForm.tcNo}
                        onChange={(e) =>
                          setEditForm({ ...editForm, tcNo: e.target.value })
                        }
                        className="w-full h-8 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs font-mono font-bold bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                      />
                    </div>
                  </div>

                  {/* SATIR 2: DOĞUM TARİHİ | PAS. VERİLİŞ | PAS. BİTİŞ */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Doğum Tarihi
                      </label>
                      <OzelTarihSecici
                        value={editForm.dogumTarihi || ""}
                        onChange={(val) =>
                          setEditForm({ ...editForm, dogumTarihi: val })
                        }
                        className="h-8"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Pas. Veriliş
                      </label>
                      <OzelTarihSecici
                        value={editForm.pasaportVerilisTarihi || ""}
                        onChange={(val) =>
                          setEditForm({ ...editForm, pasaportVerilisTarihi: val })
                        }
                        className="h-8"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        <PasaportBitisEtiketi bitis={editForm.pasaportGecerlilikTarihi} tur={turlar.find((t) => t.id === Number(editForm.turId))} />
                      </label>
                      <OzelTarihSecici
                        value={editForm.pasaportGecerlilikTarihi || ""}
                        onChange={(val) =>
                          setEditForm({
                            ...editForm,
                            pasaportGecerlilikTarihi: val,
                          })
                        }
                        className="h-8"
                      />
                    </div>
                  </div>

                  {/* SATIR 3: YAŞ KATEGORİSİ | CİNSİYET + UYRUK | ODA TİPİ */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Yaş Kategorisi
                      </label>
                      <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                        {(["Yetişkin", "Çocuk", "Bebek"] as const).map((tip) => (
                          <button
                            key={tip}
                            type="button"
                            onClick={() =>
                              editFormTarifeDegistir(
                                editForm.turId,
                                editForm.odaTipi,
                                editForm.yolcuTipi === tip ? undefined : tip
                              )
                            }
                            className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                              editForm.yolcuTipi === tip
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {tip}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1 sm:gap-1.5 items-end min-w-0">
                      <div className="col-span-2 min-w-0">
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Cinsiyet
                        </label>
                        <div className="ns-kutu grid grid-cols-2 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                          {(
                            [
                              { val: "Erkek", etiket: "Bay" },
                              { val: "Kadın", etiket: "Bayan" },
                            ] as const
                          ).map((c) => (
                            <button
                              key={c.val}
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  cinsiyet:
                                    editForm.cinsiyet === c.val ? undefined : c.val,
                                })
                              }
                              className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                                editForm.cinsiyet === c.val
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              {c.etiket}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="col-span-1 min-w-0">
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                          Uyruk
                        </label>
                        <input
                          type="text"
                          maxLength={3}
                          value={editForm.uyruk || "TR"}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              uyruk: e.target.value.toUpperCase(),
                            })
                          }
                          className="w-full h-8 border border-stone-300 bg-white rounded-xl px-1 text-[10.5px] sm:text-[11px] font-mono uppercase text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                        Oda Tipi
                      </label>
                      <div className="ns-kutu grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-8 items-center">
                        {(
                          [
                            { val: "2 Kişilik", etiket: "2'li" },
                            { val: "3 Kişilik", etiket: "3'lü" },
                            { val: "4 Kişilik", etiket: "4'lü" },
                          ] as const
                        ).map((oda) => (
                          <button
                            key={oda.val}
                            type="button"
                            onClick={() =>
                              editFormTarifeDegistir(
                                editForm.turId,
                                editForm.odaTipi === oda.val ? "" : oda.val,
                                editForm.yolcuTipi
                              )
                            }
                            className={`touch-manipulation h-6.5 px-0.5 sm:px-1 rounded-lg text-[9px] sm:text-[10px] font-bold transition cursor-pointer truncate ${
                              editForm.odaTipi === oda.val
                                ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-2xs"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {oda.etiket}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ALT BÖLÜM: 1-1 KAFİLE | 1-2 REFERANS | 1-3 TELEFON + 2'Lİ ROL/TUTAR + MUAFİYETLER */}
                {(() => {
                  const mevcutAdaylar = Array.from(
                    new Set([
                      ...editReferansAdaylari,
                      ...(!editDisReferansModu && (editForm.referansHoca || "").trim()
                        ? [(editForm.referansHoca || "").trim()]
                        : []),
                    ])
                  ).filter(
                    (h) =>
                      h.toLocaleLowerCase("tr-TR") !==
                      editForm.adSoyad.trim().toLocaleLowerCase("tr-TR")
                  );

                  const editTur =
                    turlar.find((t) => t.id === Number(editForm.turId)) || tur;
                  const listeFiyati = paketFiyatiHesapla(
                    editTur,
                    editForm.odaTipi,
                    editForm.yolcuTipi,
                    false
                  );

                  return (
                    <div className="space-y-2 pt-2 border-t border-stone-100">
                      {/* 1-1: KAFİLE / TUR | 1-2: REFERANS / TEMSİLCİ | 1-3: TELEFON */}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Kafile / Tur
                          </label>
                          <TurSecici
                            turlar={turlar.length > 0 ? turlar : [tur]}
                            seciliDeger={editForm.turId}
                            onDegistir={(val) =>
                              editFormTarifeDegistir(
                                Number(val),
                                editForm.odaTipi,
                                editForm.yolcuTipi
                              )
                            }
                            compact={true}
                          />
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            {editForm.referansKisiMi
                              ? "Prim Alıcısı / Temsilci"
                              : "Referans / Temsilci"}
                          </label>
                          <OzelSecici
                            compact={true}
                            disabled={Boolean(editForm.hocaMi)}
                            secenekler={[
                              {
                                value: "",
                                label: editForm.hocaMi
                                  ? "Kafile Hocası"
                                  : editForm.referansKisiMi
                                  ? "Primi Kendisi Alır"
                                  : "Referans Yok",
                              },
                              ...mevcutAdaylar.map((h) => ({ value: h, label: h })),
                              {
                                value: "__DIS_REFERANS__",
                                label: "+ Yeni Temsilci Ekle",
                              },
                            ]}
                            seciliDeger={
                              editForm.hocaMi
                                ? ""
                                : editDisReferansModu
                                ? "__DIS_REFERANS__"
                                : editForm.referansHoca || ""
                            }
                            onDegistir={(val) => {
                              if (val === "__DIS_REFERANS__") {
                                setEditDisReferansModu(true);
                                setEditForm({ ...editForm, referansHoca: "" });
                              } else {
                                setEditDisReferansModu(false);
                                setEditForm({ ...editForm, referansHoca: val });
                              }
                            }}
                          />
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Telefon
                          </label>
                          <input
                            type="text"
                            placeholder="05XX XXX XX XX"
                            value={editForm.telefon}
                            onChange={(e) =>
                              setEditForm({ ...editForm, telefon: e.target.value })
                            }
                            className="w-full h-9 border border-stone-300 rounded-xl px-2 sm:px-2.5 text-[11px] sm:text-xs bg-white focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                        </div>
                      </div>

                      {!editForm.hocaMi && editDisReferansModu && (
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                          <input
                            type="text"
                            autoFocus
                            placeholder="YENİ TEMSİLCİ ADI SOYADI..."
                            autoCapitalize="characters"
                            value={editForm.referansHoca || ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                referansHoca: buyukYaz(e),
                              })
                            }
                            className="col-span-2 h-8 border border-stone-300 rounded-xl px-2.5 bg-white text-[11px] sm:text-xs font-semibold uppercase focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder="Özel Prim ($)"
                            title="Bu yolcu için referans kişiye verilecek prim ($)"
                            value={editForm.referansOzelPrimUsd ?? ""}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                referansOzelPrimUsd:
                                  e.target.value === ""
                                    ? undefined
                                    : Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="h-8 border border-stone-300 rounded-xl px-2 bg-white text-[11px] sm:text-xs font-bold text-center focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                          />
                        </div>
                      )}

                      {/* 2. SATIR (3 EŞİT SÜTUN): GÖREV / ROL | ÜCRETSİZ | ANLAŞILAN TUTAR */}
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 items-end">
                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Görev / Rol
                          </label>
                          <div className="ns-kutu grid grid-cols-2 gap-0.5 sm:gap-1 p-0.5 rounded-xl border h-9 items-center">
                            <button
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  hocaMi: !editForm.hocaMi,
                                  referansKisiMi: !editForm.hocaMi
                                    ? false
                                    : editForm.referansKisiMi,
                                })
                              }
                              className={`touch-manipulation h-full px-1 sm:px-1.5 rounded-lg text-[9.5px] sm:text-[10.5px] font-bold transition cursor-pointer truncate ${
                                editForm.hocaMi
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              Kafile Hocası
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  referansKisiMi: !editForm.referansKisiMi,
                                  hocaMi: !editForm.referansKisiMi
                                    ? false
                                    : editForm.hocaMi,
                                })
                              }
                              className={`touch-manipulation h-full px-1 sm:px-1.5 rounded-lg text-[9.5px] sm:text-[10.5px] font-bold transition cursor-pointer truncate ${
                                editForm.referansKisiMi
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                  : "text-stone-600 hover:bg-stone-100"
                              }`}
                            >
                              Referans
                            </button>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none truncate">
                            Ücret Durumu
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm({
                                ...editForm,
                                ucretsizMi: !editForm.ucretsizMi,
                              })
                            }
                            className={`touch-manipulation w-full h-9 px-2 sm:px-3 rounded-xl border text-[10px] sm:text-[11px] font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer truncate ${
                              editForm.ucretsizMi
                                ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-2xs"
                                : "ns-kutu text-stone-600"
                            }`}
                          >
                            {editForm.ucretsizMi && (
                              <Check className="w-3 h-3 shrink-0" />
                            )}
                            <span className="truncate">Ücretsiz (0 $)</span>
                          </button>
                        </div>

                        <div className="min-w-0">
                          <label className="h-3 flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                            <span className="truncate">Anlaşılan Fiyat</span>
                            {!editForm.ucretsizMi &&
                              listeFiyati > 0 &&
                              editForm.toplamTutar !== listeFiyati && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditForm({
                                      ...editForm,
                                      toplamTutar: listeFiyati,
                                    })
                                  }
                                  title="Standart liste fiyatını uygula"
                                  className="px-1 py-[1px] rounded bg-[var(--ns-accent-soft,rgba(223,180,104,0.18))] text-[8.5px] sm:text-[9.5px] font-bold text-[var(--ns-accent-text,#9E7538)] hover:opacity-80 transition cursor-pointer shrink-0"
                                >
                                  {listeFiyati}$
                                </button>
                              )}
                          </label>
                          {editForm.ucretsizMi ? (
                            <div className="w-full h-9 px-2 rounded-xl border border-stone-300 bg-stone-50 flex items-center justify-center text-[11px] sm:text-xs font-bold text-stone-400 tabular-nums select-none truncate">
                              0 $ (Ücretsiz)
                            </div>
                          ) : (
                            <div className="ns-kutu w-full h-9 px-2 sm:px-2.5 rounded-xl border flex items-center transition-colors">
                              <input
                                type="number"
                                min={0}
                                placeholder={
                                  listeFiyati > 0 ? String(listeFiyati) : "0"
                                }
                                value={editForm.toplamTutar || ""}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    toplamTutar:
                                      e.target.value === ""
                                        ? 0
                                        : Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className="flex-1 min-w-0 h-full text-center font-bold text-[11px] sm:text-xs text-stone-900 bg-transparent focus:outline-none tabular-nums"
                              />
                              <span className="text-[10.5px] sm:text-[11px] font-bold text-stone-400 select-none shrink-0">
                                $
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 3. SATIR: MALİYET MUAFİYETLERİ */}
                      <div>
                        <label className="h-3 flex items-center text-[9.5px] sm:text-[10px] font-semibold text-stone-500 mb-1 leading-none">
                          Maliyet Muafiyetleri (Ödenmeyecek Giderler)
                        </label>
                        <div className="ns-kutu grid grid-cols-5 gap-1 p-0.5 rounded-xl border h-9 items-center">
                          {MUAFIYET_SECENEKLERI.map((m) => {
                            const secili = (editForm.muafGiderler || []).includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  const mevcut = editForm.muafGiderler || [];
                                  const guncel = secili
                                    ? mevcut.filter((x) => x !== m.id)
                                    : [...mevcut, m.id];
                                  setEditForm({
                                    ...editForm,
                                    muafGiderler: guncel.length > 0 ? guncel : undefined,
                                  });
                                }}
                                className={`touch-manipulation h-full px-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition cursor-pointer ${
                                  secili
                                    ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                                    : "text-stone-600 hover:bg-stone-100"
                                }`}
                              >
                                {m.etiket}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="px-4 py-2.5 border-t border-stone-100 bg-stone-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditDisReferansModu(false);
                    setDuzenlenenId(null);
                    setEditForm(null);
                  }}
                  className="h-9 px-4 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-bold hover:bg-stone-100 transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={duzenlemeKaydet}
                  className="h-9 px-5 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-zinc-800 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Değişiklikleri Kaydet
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ÜST TUR ÖZET KARTI */}
      <div data-ns-ara="tur-baslik" className="ns-tur-ust relative overflow-hidden bg-[#141416] text-white rounded-2xl border border-zinc-800 shadow-sm">
        <div className="px-5 py-5 sm:px-6 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 lg:gap-x-12 gap-y-5">
          <div className="min-w-0">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight leading-tight text-white uppercase break-words">
              {tur.ad.toLocaleUpperCase("tr-TR")}
            </h2>
            <p className="mt-1.5 text-xs text-stone-400 tabular-nums">
              {ggAaYyyyFormatla(tur.baslangicTarihi)}
              {donusTarihiStr && ` – ${donusTarihiStr}`}
            </p>
          </div>

          <div className="order-3 md:order-none col-span-2 md:col-span-1 grid grid-cols-3 md:flex md:gap-8 lg:gap-12 tabular-nums">
            {[
              {
                ad: "Doluluk",
                deger: `${turYolculari.length} / ${tur.kontenjan}`,
                renk: "text-[var(--ns-accent,#DFB468)]",
              },
              { ad: "Tahsilat", deger: paraGoster(toplamTahsilat), renk: "text-emerald-400" },
              { ad: "Kalan", deger: paraGoster(toplamKalan), renk: "text-white" },
            ].map((k) => (
              <div key={k.ad}>
                <p className="text-xs text-stone-400">{k.ad}</p>
                <p className={`mt-1 text-lg leading-tight font-bold whitespace-nowrap ${k.renk}`}>
                  {k.deger}
                </p>
              </div>
            ))}
          </div>

          <div className="-mr-2 sm:-mr-2.5 flex items-center self-start md:self-center">
            {(() => {
              const ozet = turChecklistOzet(tur, umreciler);
              return (
                <button
                  type="button"
                  title="Checklist"
                  aria-label={`Checklist, ${ozet.tamamlanan}/${ozet.toplam}`}
                  onClick={() => setChecklistAcik(true)}
                  className="touch-manipulation h-9 min-w-9 px-1.5 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-stone-300 transition hover:bg-white/10 hover:text-white tabular-nums"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  {ozet.tamamlanan}/{ozet.toplam}
                </button>
              );
            })()}
            {onTurGuncelle && (
              <button
                type="button"
                title="Turu Düzenle"
                aria-label="Turu Düzenle"
                onClick={() => setTurDuzenleAcik(true)}
                className="touch-manipulation h-9 min-w-9 px-1.5 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-stone-300 transition hover:bg-white/10 hover:text-white"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
            {onTurSil && (
              <SilDugmesi
                title="Turu Sil"
                soru={
                  <>
                    <strong>{tur.ad}</strong> silinsin mi?
                  </>
                }
                aciklama="Silinen turlardan geri yükleyebilirsiniz."
                onOnayla={() => onTurSil(tur.id)}
                className="touch-manipulation h-9 min-w-9 px-1.5 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-stone-300 transition hover:bg-red-500/20 hover:text-red-300"
              >
                <Trash2 className="w-4 h-4" />
              </SilDugmesi>
            )}
            <button
              type="button"
              title="Tur bilgileri"
              aria-label="Tur bilgileri"
              aria-expanded={turBilgiAcik}
              onClick={() => setTurBilgiAcik((p) => !p)}
              className="touch-manipulation h-9 min-w-9 px-1.5 sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-stone-300 transition hover:bg-white/10 hover:text-white"
            >
              <span className="hidden lg:inline">Bilgiler</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${turBilgiAcik ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        {turBilgiAcik && (
          <div className="mx-5 sm:mx-6 mb-6 pt-5 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-x-8 lg:gap-x-12 gap-y-6">
            {[
              {
                baslik: "Tarih",
                satirlar: [
                  { ad: "Gidiş", deger: ggAaYyyyFormatla(tur.baslangicTarihi) },
                  ...(donusTarihiStr ? [{ ad: "Dönüş", deger: donusTarihiStr }] : []),
                ],
              },
              {
                baslik: "Konaklama",
                satirlar: [
                  { ad: "Mekke", deger: `${tur.mekkeGece} gece` },
                  { ad: "Medine", deger: `${tur.medineGece} gece` },
                ],
              },
              {
                baslik: "Yolcular",
                satirlar: [
                  { ad: "Bay", deger: String(baySayisi) },
                  { ad: "Bayan", deger: String(bayanSayisi) },
                  ...(belirlenmemisSayisi > 0
                    ? [{ ad: "Belirlenmemiş", deger: String(belirlenmemisSayisi) }]
                    : []),
                ],
              },
              {
                baslik: "Paket fiyatı",
                satirlar: [
                  { ad: "2 kişilik", deger: tur.fiyat2Li > 0 ? paraGoster(tur.fiyat2Li) : "—" },
                  { ad: "3 kişilik", deger: tur.fiyat3Lu > 0 ? paraGoster(tur.fiyat3Lu) : "—" },
                  { ad: "4 kişilik", deger: tur.fiyat4Lu > 0 ? paraGoster(tur.fiyat4Lu) : "—" },
                ],
              },
            ].map((g) => (
              <div key={g.baslik} className="min-w-0 text-xs">
                <p className="font-semibold text-white">{g.baslik}</p>
                <dl className="mt-2 space-y-1.5 tabular-nums">
                  {g.satirlar.map((r) => (
                    <div key={r.ad} className="flex justify-between gap-3">
                      <dt className="text-stone-400">{r.ad}</dt>
                      <dd className="font-semibold text-stone-200 whitespace-nowrap">{r.deger}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}

        {/* Doluluk, kartın alt kenarında ince çizgi */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-zinc-800">
          <div
            className="h-full bg-[var(--ns-accent,#DFB468)] transition-all"
            style={{ width: `${dolulukOrani}%` }}
          />
        </div>
      </div>

      {/* ALT SEKMELER */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {(
          [
            {
              id: "kayit",
              ad: `Yolcular (${turYolculari.length})`,
              ikon: Users,
            },
            {
              id: "odalar",
              ad: `Odalar (${odalar.length})`,
              ikon: BedDouble,
            },
            {
              id: "hoca-prim",
              ad: `Hoca & Prim (${hocaPrimRaporu.length})`,
              ikon: Award,
            },
            { id: "ucus", ad: "Uçuş & PNR", ikon: Plane },
            {
              id: "detaylar",
              ad: "Detaylar",
              ikon: BarChart3,
            },
          ] as const
        ).map((tab, idx) => {
          const Ikon = tab.ikon;
          const secili = altSekme === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAltSekme(tab.id)}
              className={`touch-manipulation flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                idx === 4 ? "col-span-2 sm:col-span-1" : ""
              } ${
                secili
                  ? idx % 2 === 1
                    ? "ns-grad-btn border-transparent shadow-xs"
                    : "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416] shadow-xs"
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

            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full table-fixed min-w-[980px] text-left text-xs md:text-sm">
              <colgroup>
                <col />
                <col className="w-[112px]" />
                <col className="w-[132px]" />
                <col className="w-[138px]" />
                <col className="w-[104px]" />
                <col className="w-[256px]" />
                <col className="w-[84px]" />
              </colgroup>
              <thead className="bg-stone-50/60 border-b border-stone-200 text-stone-500 text-xs">
                <tr>
                  <th className="p-3.5">
                    <OzelSecici
                      sadeceYazi={true}
                      secenekler={[
                        { value: "", label: "Ad Soyad" },
                        { value: "ad-asc", label: "Ad (A → Z)" },
                        { value: "ad-desc", label: "Ad (Z → A)" },
                        { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
                        { value: "soyad-desc", label: "Soyad / Aile (Z → A)" },
                        { value: "cinsiyet-asc", label: "Cinsiyet (Kadın → Erkek)" },
                        { value: "cinsiyet-desc", label: "Cinsiyet (Erkek → Kadın)" },
                        { value: "yas-asc", label: "Yaş Grubu (Bebek/Çocuk Üstte)" },
                        { value: "rol-asc", label: "Rol (Hoca / Referans Üstte)" },
                        { value: "referans-asc", label: "Referansa Göre (A → Z)" },
                      ]}
                      seciliDeger={
                        siralama.alan === "adSoyad"
                          ? `ad-${siralama.yon}`
                          : siralama.alan === "soyad"
                          ? `soyad-${siralama.yon}`
                          : siralama.alan === "cinsiyet"
                          ? `cinsiyet-${siralama.yon}`
                          : siralama.alan === "yolcuTipi"
                          ? "yas-asc"
                          : siralama.alan === "rol"
                          ? "rol-asc"
                          : siralama.alan === "referans"
                          ? "referans-asc"
                          : ""
                      }
                      onDegistir={(v) => {
                        if (v === "ad-asc") setSiralama({ alan: "adSoyad", yon: "asc" });
                        else if (v === "ad-desc") setSiralama({ alan: "adSoyad", yon: "desc" });
                        else if (v === "soyad-asc") setSiralama({ alan: "soyad", yon: "asc" });
                        else if (v === "soyad-desc") setSiralama({ alan: "soyad", yon: "desc" });
                        else if (v === "cinsiyet-asc") setSiralama({ alan: "cinsiyet", yon: "asc" });
                        else if (v === "cinsiyet-desc") setSiralama({ alan: "cinsiyet", yon: "desc" });
                        else if (v === "yas-asc") setSiralama({ alan: "yolcuTipi", yon: "asc" });
                        else if (v === "rol-asc") setSiralama({ alan: "rol", yon: "asc" });
                        else if (v === "referans-asc") setSiralama({ alan: "referans", yon: "asc" });
                        else setSiralama({ alan: null, yon: "asc" });
                      }}
                    />
                  </th>
                  {(
                    [
                      { id: "odaTipi", etiket: "Oda" },
                      { id: "pasaport", etiket: "Pasaport" },
                      { id: "vize", etiket: "Vize" },
                      { id: "canta", etiket: "Çanta" },
                      { id: "odeme", etiket: "Ödeme" },
                    ] as const
                  ).map((sutun) => {
                    const aktif = siralama.alan === sutun.id;
                    return (
                      <th key={sutun.id} className="px-2.5 py-3.5">
                        <button
                          type="button"
                          onClick={() => siralamaDegistir(sutun.id)}
                          className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-lg font-semibold transition select-none cursor-pointer ${
                            aktif
                              ? "bg-stone-200/80 text-[var(--ns-accent-text,#9E7538)] font-bold"
                              : "hover:bg-stone-200/60 hover:text-stone-800"
                          }`}
                        >
                          <span>{sutun.etiket}</span>
                          {aktif &&
                            (siralama.yon === "asc" ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ))}
                        </button>
                      </th>
                    );
                  })}
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {siraliYolcular.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-stone-400">
                      Bu tura henüz yolcu kaydedilmemiş.
                    </td>
                  </tr>
                ) : (
                  siraliYolcular.map((u) => {
                    const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                    return (
                      <tr key={u.id} data-ns-umreci={u.id} className="hover:bg-stone-50/80">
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
                            {kisaCinsiyet(u.cinsiyet) && (
                              <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-semibold">
                                {kisaCinsiyet(u.cinsiyet)}
                              </span>
                            )}
                            {(u.muafGiderler || [])
                              .filter((m) => m !== "vize" && m !== "canta")
                              .map((m) => {
                                const etiket =
                                  MUAFIYET_SECENEKLERI.find((s) => s.id === m)
                                    ?.etiket || m;
                                return (
                                  <span
                                    key={m}
                                    className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/80 text-[10px] font-semibold"
                                  >
                                    {etiket} Muaf
                                  </span>
                                );
                              })}
                          </div>
                          <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                            {u.telefon && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3 text-stone-400" />{" "}
                <span className="ns-kopyalanir">{u.telefon}</span>
                              </span>
                            )}
                            {u.tcNo && <span className="font-mono">T.C.: <span className="ns-kopyalanir">{u.tcNo}</span></span>}
                            {u.referansHoca && (
                              <span className="text-[var(--ns-accent-text,#9E7538)] font-semibold">
                                Ref: {u.referansHoca.toLocaleUpperCase("tr-TR")}
                              </span>
                            )}
                          </div>
                          {(u.dogumTarihi || u.pasaportVerilisTarihi || u.pasaportGecerlilikTarihi) && (
                            <div className="text-[10.5px] text-stone-500 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                              {u.dogumTarihi && (
                                <span>
                                  Doğum: <strong className="font-mono font-semibold text-stone-700">{kisaTarihGoster(u.dogumTarihi)}</strong>
                                </span>
                              )}
                              {u.pasaportVerilisTarihi && (
                                <span>
                                  Veriliş: <strong className="font-mono font-semibold text-stone-700">{kisaTarihGoster(u.pasaportVerilisTarihi)}</strong>
                                </span>
                              )}
                              {u.pasaportGecerlilikTarihi &&
                                (() => {
                                  const uyari = pasaportSureUyarisi(u.pasaportGecerlilikTarihi, tur);
                                  return (
                                    <span className={uyari ? "font-semibold text-red-600" : undefined}>
                                      Bitiş:{" "}
                                      <strong
                                        className={`font-mono font-semibold ${uyari ? "text-red-600" : "text-stone-700"}`}
                                      >
                                        {kisaTarihGoster(u.pasaportGecerlilikTarihi)}
                                      </strong>
                                      {uyari && ` ${uyari}`}
                                    </span>
                                  );
                                })()}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          <HizliOdaSecici
                            deger={u.odaTipi}
                            onDegistir={(yeniOda) => hizliOdaDegistir(u, yeniOda)}
                          />
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onPasaportToggle(u.id)}
                            className={`touch-manipulation w-[112px] inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border ${
                              u.pasaportTeslim
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-stone-100 text-stone-600 border-stone-200"
                            }`}
                          >
                            {u.pasaportTeslim ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{u.pasaportNo || "Teslim"}</span>
                              </>
                            ) : (
                              <>
                                <FileWarning className="w-3.5 h-3.5 shrink-0" />
                                <span>Eksik</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          {(u.muafGiderler || []).includes("vize") ? (
                            <span
                              title="Vizeden muaf"
                              className="w-[118px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-200"
                            >
                              Muaf
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onVizeDegistir(u.id)}
                              className={
                                "touch-manipulation w-[118px] inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border " +
                                (u.vizeDurumu === "Onaylandı"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : u.vizeDurumu === "Bekliyor"
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : "bg-stone-100 text-stone-600 border-stone-200")
                              }
                            >
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{u.vizeDurumu}</span>
                            </button>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          {(u.muafGiderler || []).includes("canta") ? (
                            <span
                              title="Çantadan muaf"
                              className="w-[84px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border bg-slate-100 text-slate-600 border-slate-200"
                            >
                              Muaf
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onCantaToggle?.(u.id)}
                              className={
                                "touch-manipulation w-[84px] inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border transition " +
                                (u.cantaTeslim
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200/70")
                              }
                            >
                              <Briefcase className="w-3.5 h-3.5 shrink-0" />
                              <span>{u.cantaTeslim ? "Aldı" : "Almadı"}</span>
                            </button>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5">
                          {u.ucretsizMi ? (
                            <div className="w-full text-center text-[11px] font-bold text-stone-700 px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-200 whitespace-nowrap">
                              0 $ (Ücretsiz)
                            </div>
                          ) : odemeGirilenId === u.id ? (
                            <div className="w-full bg-stone-50 p-2 rounded-xl border border-[var(--ns-accent,#DFB468)] space-y-1.5">
                              <div className="flex items-center justify-between gap-1">
                                <div className="inline-flex bg-stone-200/80 p-0.5 rounded-lg text-[10px]">
                                  <button
                                    type="button"
                                    onClick={() => setOdemeModu("tek-odeme")}
                                    className={`px-2 py-0.5 rounded-md font-bold transition ${
                                      odemeModu === "tek-odeme"
                                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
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
                                        ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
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
                                    <span className="absolute left-2.5 top-1.5 text-xs font-bold text-[var(--ns-accent-text,#9E7538)]">
                                      $
                                    </span>
                                    <input
                                      type="number"
                                      placeholder="+/- Tutar"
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
                                      autoFocus
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => odemeOnayla(u.id)}
                                    className="h-8 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 rounded-lg text-xs font-bold"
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
                                              className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2 py-0.5 rounded font-bold"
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
                                        className="flex-1 h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2.5 rounded-xl font-bold"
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
                          ) : (() => {
                            const odemeYuzdesi =
                              u.toplamTutar > 0
                                ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
                                : 0;
                            const aktifTaksitSayisi = (u.taksitPlani || []).filter(
                              (t) => !t.odendi
                            ).length;

                            return (
                              <div className="ns-odeme-kutu w-full flex items-center justify-between gap-2.5 bg-stone-50/90 px-2.5 py-1.5 rounded-xl border border-stone-200/80">
                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="text-[11px] font-bold text-stone-800 whitespace-nowrap leading-none">
                                    {u.toplamTutar > 0 || u.odenenTutar > 0 ? (
                                      <>
                                        {paraGoster(u.odenenTutar)}
                                        {u.toplamTutar > 0 && (
                                          <span className="text-stone-400 font-normal">
                                            {" / "}{paraGoster(u.toplamTutar)}
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-stone-300 font-normal">—</span>
                                    )}
                                  </div>
                                  <div className="w-full h-1 bg-stone-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        u.toplamTutar > 0 && kalan === 0
                                          ? "bg-emerald-500"
                                          : "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)]"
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
                                  className="touch-manipulation inline-flex items-center justify-center gap-1 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-2 py-1.5 rounded-lg text-[10px] font-bold transition shrink-0"
                                >
                                  <DollarSign className="w-3 h-3" />
                                  <span>Ödeme</span>
                                  {aktifTaksitSayisi > 0 && (
                                    <span className="px-1 rounded bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[9px]">
                                      {aktifTaksitSayisi}T
                                    </span>
                                  )}
                                </button>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {onUmreciGuncelle && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditDisReferansModu(false);
                                  setDuzenlenenId(u.id);
                                  setEditForm({ ...u });
                                }}
                                title="Düzenle"
                                className="touch-manipulation p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 transition"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            <SilDugmesi ad={u.adSoyad} onOnayla={() => onUmreciSil(u.id)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
</tbody>
              </table>
            </div>

            {/* MOBİL: UMRECİLER İLE BİREBİR AYNI KAYDIRMASIZ KART GÖRÜNÜMÜ */}
            <div className="lg:hidden p-3 space-y-2.5 bg-stone-50/40">
              {/* MOBİL & YARI EKRAN SIRALAMA BAŞLIĞI (MASAÜSTÜYLE AYNI) */}
              <div className="-mx-3 -mt-3 mb-2 px-3.5 py-2 bg-stone-50/60 border-b border-stone-200 text-stone-500 text-xs flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <OzelSecici
                  sadeceYazi={true}
                  secenekler={[
                    { value: "", label: "Ad Soyad" },
                    { value: "ad-asc", label: "Ad (A → Z)" },
                    { value: "ad-desc", label: "Ad (Z → A)" },
                    { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
                    { value: "soyad-desc", label: "Soyad / Aile (Z → A)" },
                    { value: "cinsiyet-asc", label: "Cinsiyet (Kadın → Erkek)" },
                    { value: "cinsiyet-desc", label: "Cinsiyet (Erkek → Kadın)" },
                    { value: "yas-asc", label: "Yaş Grubu (Bebek/Çocuk)" },
                    { value: "rol-asc", label: "Rol (Hoca / Referans)" },
                    { value: "referans-asc", label: "Referansa Göre (A → Z)" },
                  ]}
                  seciliDeger={
                    siralama.alan === "adSoyad"
                      ? `ad-${siralama.yon}`
                      : siralama.alan === "soyad"
                      ? `soyad-${siralama.yon}`
                      : siralama.alan === "cinsiyet"
                      ? `cinsiyet-${siralama.yon}`
                      : siralama.alan === "yolcuTipi"
                      ? "yas-asc"
                      : siralama.alan === "rol"
                      ? "rol-asc"
                      : siralama.alan === "referans"
                      ? "referans-asc"
                      : ""
                  }
                  onDegistir={(v) => {
                    if (v === "ad-asc") setSiralama({ alan: "adSoyad", yon: "asc" });
                    else if (v === "ad-desc") setSiralama({ alan: "adSoyad", yon: "desc" });
                    else if (v === "soyad-asc") setSiralama({ alan: "soyad", yon: "asc" });
                    else if (v === "soyad-desc") setSiralama({ alan: "soyad", yon: "desc" });
                    else if (v === "cinsiyet-asc") setSiralama({ alan: "cinsiyet", yon: "asc" });
                    else if (v === "cinsiyet-desc") setSiralama({ alan: "cinsiyet", yon: "desc" });
                    else if (v === "yas-asc") setSiralama({ alan: "yolcuTipi", yon: "asc" });
                    else if (v === "rol-asc") setSiralama({ alan: "rol", yon: "asc" });
                    else if (v === "referans-asc") setSiralama({ alan: "referans", yon: "asc" });
                    else setSiralama({ alan: null, yon: "asc" });
                  }}
                />

                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: "odaTipi", etiket: "Oda" },
                      { id: "pasaport", etiket: "Pasaport" },
                      { id: "vize", etiket: "Vize" },
                      { id: "canta", etiket: "Çanta" },
                      { id: "odeme", etiket: "Ödeme" },
                    ] as const
                  ).map((sutun) => {
                    const aktif = siralama.alan === sutun.id;
                    return (
                      <button
                        key={sutun.id}
                        type="button"
                        onClick={() => siralamaDegistir(sutun.id)}
                        className={`touch-manipulation inline-flex items-center gap-1 px-1.5 py-1 rounded-lg font-semibold transition select-none cursor-pointer ${
                          aktif
                            ? "bg-stone-200/80 text-[var(--ns-accent-text,#9E7538)] font-bold"
                            : "hover:bg-stone-200/60 hover:text-stone-800"
                        }`}
                      >
                        <span>{sutun.etiket}</span>
                        {aktif &&
                          (siralama.yon === "asc" ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ))}
                      </button>
                    );
                  })}
                </div>
              </div>

              {siraliYolcular.map((u, idx) => {
                const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
                const odemeYuzdesi =
                  u.toplamTutar > 0
                    ? Math.min(100, Math.round((u.odenenTutar / u.toplamTutar) * 100))
                    : 0;
                const aktifTaksitSayisi = (u.taksitPlani || []).filter(
                  (t) => !t.odendi
                ).length;

                return (
                  <div
                    key={u.id}
                    data-ns-umreci={u.id}
                    className="bg-white p-3.5 rounded-2xl border border-stone-200/90 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-stone-400">
                            {idx + 1}.
                          </span>
                          <span className="font-bold text-stone-900 text-sm leading-snug">
                            {u.adSoyad}
                          </span>
                          <HizliOdaSecici
                            deger={u.odaTipi}
                            compact={true}
                            onDegistir={(yeniOda) => hizliOdaDegistir(u, yeniOda)}
                          />
                          {u.hocaMi && (
                            <span className="px-1.5 py-0.5 rounded bg-[#141416] text-[var(--ns-accent,#DFB468)] text-[10px] font-bold">
                              Hoca
                            </span>
                          )}
                          {!u.hocaMi && u.referansKisiMi && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                              Referans
                            </span>
                          )}
                          {kisaCinsiyet(u.cinsiyet) && (
                            <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-semibold">
                              {kisaCinsiyet(u.cinsiyet)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500">
                          {u.telefon && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                              <span className="ns-kopyalanir">{u.telefon}</span>
                            </span>
                          )}
                          {u.tcNo && <span className="font-mono">T.C.: <span className="ns-kopyalanir">{u.tcNo}</span></span>}
                          {u.referansHoca && (
                            <span className="text-[var(--ns-accent-text,#9E7538)] font-semibold">
                              Ref: {u.referansHoca.toLocaleUpperCase("tr-TR")}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onUmreciGuncelle && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditDisReferansModu(false);
                              setDuzenlenenId(u.id);
                              setEditForm({ ...u });
                            }}
                            className="touch-manipulation p-1.5 rounded-lg border border-stone-200 text-stone-600"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <SilDugmesi
                          ad={u.adSoyad}
                          kenarlikli={true}
                          ikonBoyut="sm"
                          onOnayla={() => onUmreciSil(u.id)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPasaportToggle(u.id)}
                        className={`touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate ${
                          u.pasaportTeslim
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-stone-100 text-stone-600 border-stone-200"
                        }`}
                      >
                        {u.pasaportTeslim ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{u.pasaportNo || "Teslim"}</span>
                          </>
                        ) : (
                          <>
                            <FileWarning className="w-3 h-3 shrink-0" />
                            <span className="truncate">Pas. Eksik</span>
                          </>
                        )}
                      </button>

                      {(u.muafGiderler || []).includes("vize") ? (
                        <span className="flex items-center justify-center py-2 px-1.5 rounded-xl text-[10px] font-bold border bg-slate-100 text-slate-600 border-slate-200 truncate">
                          Vize Muaf
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onVizeDegistir(u.id)}
                          className={
                            "touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate " +
                            (u.vizeDurumu === "Onaylandı"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : u.vizeDurumu === "Bekliyor"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-stone-100 text-stone-600 border-stone-200")
                          }
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span className="truncate">{u.vizeDurumu}</span>
                        </button>
                      )}

                      {(u.muafGiderler || []).includes("canta") ? (
                        <span className="flex items-center justify-center py-2 px-1.5 rounded-xl text-[10px] font-bold border bg-slate-100 text-slate-600 border-slate-200 truncate">
                          Çanta Muaf
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCantaToggle?.(u.id)}
                          className={
                            "touch-manipulation flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold border transition truncate " +
                            (u.cantaTeslim
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-stone-50 text-stone-500 border-stone-200")
                          }
                        >
                          <Briefcase className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {u.cantaTeslim ? "Çanta ✓" : "Çanta Yok"}
                          </span>
                        </button>
                      )}
                    </div>

                    {(u.dogumTarihi ||
                      u.pasaportVerilisTarihi ||
                      u.pasaportGecerlilikTarihi) && (
                      <div className="grid grid-cols-3 gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200/70 text-[10px] text-stone-500">
                        <div className="truncate">
                          <span className="block text-[9px] text-stone-400">Doğum</span>
                          <strong className="font-mono font-semibold text-stone-700">
                            {kisaTarihGoster(u.dogumTarihi) || "—"}
                          </strong>
                        </div>
                        <div className="truncate">
                          <span className="block text-[9px] text-stone-400">
                            Pas. Veriliş
                          </span>
                          <strong className="font-mono font-semibold text-stone-700">
                            {kisaTarihGoster(u.pasaportVerilisTarihi) || "—"}
                          </strong>
                        </div>
                        <div className="truncate">
                          <span className="block text-[9px] text-stone-400 truncate">
<PasaportBitisEtiketi bitis={u.pasaportGecerlilikTarihi} tur={tur} />
</span>
                          <strong className="font-mono font-semibold text-stone-700">
                            {kisaTarihGoster(u.pasaportGecerlilikTarihi) || "—"}
                          </strong>
                        </div>
                      </div>
                    )}

                    {u.ucretsizMi ? (
                      <div className="w-full text-center text-xs font-bold text-stone-700 py-2 rounded-xl bg-stone-50 border border-stone-200">
                        0 $ (Ücretsiz / Görevli)
                      </div>
                    ) : odemeGirilenId === u.id ? (
                      <div className="bg-stone-50 p-2.5 rounded-xl border border-[var(--ns-accent,#DFB468)] space-y-2">
                        <div className="flex items-center justify-between gap-1">
                          <div className="inline-flex bg-stone-200/80 p-0.5 rounded-lg text-[10px]">
                            <button
                              type="button"
                              onClick={() => setOdemeModu("tek-odeme")}
                              className={`px-2.5 py-1 rounded-md font-bold transition ${
                                odemeModu === "tek-odeme"
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                  : "text-stone-600"
                              }`}
                            >
                              Ödeme Gir
                            </button>
                            <button
                              type="button"
                              onClick={() => setOdemeModu("taksit")}
                              className={`px-2.5 py-1 rounded-md font-bold transition ${
                                odemeModu === "taksit"
                                  ? "bg-[#141416] text-[var(--ns-accent,#DFB468)]"
                                  : "text-stone-600"
                              }`}
                            >
                              Taksit
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOdemeGirilenId(null)}
                            className="text-stone-400 hover:text-stone-700 p-1"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {odemeModu === "tek-odeme" ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              placeholder="+/- Tutar ($)"
                              max={kalan}
                              min={-u.odenenTutar}
                              value={girilenOdemeTutari}
                              onChange={(e) => setGirilenOdemeTutari(e.target.value)}
                              className="flex-1 h-9 px-3 border border-stone-300 bg-white rounded-lg text-xs font-bold focus:outline-none focus:border-[var(--ns-accent,#DFB468)]"
                            />
                            <button
                              type="button"
                              onClick={() => odemeOnayla(u.id)}
                              className="h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-4 rounded-lg text-xs font-bold"
                            >
                              Onayla
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5 text-xs">
                            {(u.taksitPlani || []).length > 0 ? (
                              <>
                                {(u.taksitPlani || []).map((tk, tIdx) => (
                                  <div
                                    key={tk.id}
                                    className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-stone-200"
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
                                        className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-2.5 py-1 rounded font-bold text-[11px]"
                                      >
                                        Öde
                                      </button>
                                    )}
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() => taksitPlaniniKaldir(u)}
                                  className="text-[11px] text-red-500 hover:underline"
                                >
                                  Taksit Planını Sil
                                </button>
                              </>
                            ) : kalan > 0 ? (
                              <div className="flex items-center gap-2">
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
                                  className="flex-1 h-9 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 rounded-xl font-bold text-xs"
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
                      <div className="flex items-center justify-between gap-3 bg-stone-50/80 px-3 py-2 rounded-xl border border-stone-200/80">
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-stone-800">
                              {u.toplamTutar > 0 ? (
                                <>
                                  {paraGoster(u.odenenTutar)} / {paraGoster(u.toplamTutar)}
                                </>
                              ) : u.odenenTutar > 0 ? (
                                paraGoster(u.odenenTutar)
                              ) : (
                                <span className="text-stone-300 font-normal">—</span>
                              )}
                            </span>
                            <span
                              className={
                                u.toplamTutar > 0 && kalan === 0
                                  ? "text-emerald-600"
                                  : "text-stone-500"
                              }
                            >
                              {!(u.toplamTutar > 0)
                                ? u.odenenTutar > 0 ? "Fiyat yok" : ""
                                : kalan === 0
                                ? "Ödendi ✓"
                                : `Kalan: ${paraGoster(kalan)}`}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                u.toplamTutar > 0 && kalan === 0
                                  ? "bg-emerald-500"
                                  : "bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)]"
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
                          className="touch-manipulation inline-flex items-center justify-center gap-1 bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 py-2 rounded-xl text-[11px] font-bold shrink-0"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>Ödeme</span>
                          {aktifTaksitSayisi > 0 && (
                            <span className="px-1 rounded bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[9px]">
                              {aktifTaksitSayisi}T
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
        </div>
      )}

      {altSekme === "odalar" && (() => {
        const havuzGoster =
          havuzAcik || (odalar.length === 0 && yerlesmemisYolcular.length > 0);
        const mekkeSayi = (odaSehir === "mekke" ? odalar : kayitliOdalar ?? []).filter(
          (o) => (o.uyeler || []).length > 0
        ).length;
        const medineSayi = (
          odaSehir === "medine" ? odalar : kayitliMedineOdalar ?? kayitliOdalar ?? []
        ).filter((o) => (o.uyeler || []).length > 0).length;

        return (
        <div
          ref={odalarKapsayiciRef}
          className="bg-white p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5"
        >
          {/* TEK KOMPAKT KONTROL ŞERİDİ: ŞEHİR + AKSİYONLAR + FİLTRE */}
          <div data-ns-ara="tur-odalar" className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
            <div className="flex items-center gap-1.5">
              <div className="bg-stone-100 p-0.5 rounded-xl border border-stone-200/80 grid grid-cols-2 gap-0.5 flex-1 sm:flex-none">
                <button
                  type="button"
                  onClick={() => setOdaSehir("mekke")}
                  title={tur.mekkeOtel ? `Mekke: ${tur.mekkeOtel}` : "Mekke Odalama"}
                  className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    odaSehir === "mekke"
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Mekke ({mekkeSayi})
                </button>
                <button
                  type="button"
                  onClick={() => setOdaSehir("medine")}
                  title={tur.medineOtel ? `Medine: ${tur.medineOtel}` : "Medine Odalama"}
                  className={`touch-manipulation px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    odaSehir === "medine"
                      ? "ns-grad-btn shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Medine ({medineSayi})
                </button>
              </div>

              <button
                type="button"
                onClick={otomatikKaristirVeYerlestir}
                title="Oda tipine göre otomatik dağıt"
                className="touch-manipulation inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)]" />
                <span className="hidden sm:inline">Otomatik</span>
              </button>

              <button
                type="button"
                onClick={() => bosYeniOdaAc("2 Kişilik")}
                className="touch-manipulation px-2.5 py-2 rounded-xl bg-[#141416] text-[var(--ns-accent,#DFB468)] text-xs font-bold whitespace-nowrap shrink-0"
              >
                + Oda
              </button>
            </div>

            <div className="grid grid-cols-4 sm:flex items-center gap-1">
              {(
                [
                  { val: "Tümü", etiket: "Tümü" },
                  { val: "2 Kişilik", etiket: "2'li" },
                  { val: "3 Kişilik", etiket: "3'lü" },
                  { val: "4 Kişilik", etiket: "4'lü" },
                ] as const
              ).map((tip) => (
                <button
                  key={tip.val}
                  type="button"
                  onClick={() => setOdaFilterTip(tip.val)}
                  className={`touch-manipulation px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition text-center ${
                    odaFilterTip === tip.val
                      ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                      : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {tip.etiket}
                </button>
              ))}
            </div>
          </div>

          {odaUyariMesaji && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              {odaUyariMesaji}
            </div>
          )}

          {/* KOMPAKT AÇILIR/KAPANIR YERLEŞTİRİLMEMİŞ YOLCULAR HAVUZU */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const idStr = e.dataTransfer.getData("text/plain") || suruklenenUmreciId;
              if (idStr) yolcuOdadanCikar(idStr);
              setSuruklenenUmreciId(null);
              setHedefOdaNo(null);
            }}
            className="rounded-xl border border-stone-200/90 bg-stone-50/70 overflow-hidden"
          >
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setHavuzAcik((p) => !p)}
                className="touch-manipulation flex items-center gap-2 text-xs font-bold text-stone-700 flex-1 min-w-0 text-left cursor-pointer"
              >
                {havuzGoster ? (
                  <ChevronUp className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                )}
                <span className="truncate">
                  {yerlesmemisYolcular.length === 0
                    ? "✓ Tüm yolcular yerleştirildi"
                    : `Yerleştirilmemiş Yolcular (${yerlesmemisYolcular.length})`}
                </span>
              </button>

              {odalar.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSeciliOdaUyeler({});
                    // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
                    odalariKaydet([], {});
                  }}
                  className="touch-manipulation px-2 py-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 text-[11px] font-semibold transition shrink-0"
                >
                  Odaları Boşalt
                </button>
              )}
            </div>

            {havuzGoster && yerlesmemisYolcular.length > 0 && (
              <div className="px-3 pb-3 pt-1 border-t border-stone-200/70 bg-white">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1 pt-2">
                  {yerlesmemisYolcular.map((u) => {
                    const uid = String(u.id);
                    const secili = Boolean(seciliOdaUyeler[uid]);
                    const kisaOda =
                      u.odaTipi === "2 Kişilik"
                        ? "2'li"
                        : u.odaTipi === "3 Kişilik"
                        ? "3'lü"
                        : u.odaTipi === "4 Kişilik"
                        ? "4'lü"
                        : "—";
                    return (
                      <div
                        key={uid}
                        draggable
                        onClick={() =>
                          setSeciliOdaUyeler((prev) => ({
                            ...prev,
                            [uid]: !prev[uid],
                          }))
                        }
                        onDragStart={(e) => {
                          setSuruklenenUmreciId(uid);
                          e.dataTransfer.setData("text/plain", uid);
                        }}
                        onDragEnd={() => {
                          setSuruklenenUmreciId(null);
                          setHedefOdaNo(null);
                        }}
                        className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] sm:text-xs cursor-pointer select-none transition min-w-0 ${
                          secili
                            ? "bg-[#141416] text-white border-[#141416]"
                            : "bg-white border-stone-200 hover:border-[var(--ns-accent,#DFB468)]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                              secili
                                ? "bg-[var(--ns-accent,#DFB468)] border-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]"
                                : "border-stone-300"
                            }`}
                          >
                            {secili && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span className="font-semibold truncate">{u.adSoyad}</span>
                        </div>
                        <span
                          className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            secili
                              ? "bg-white/10 text-[var(--ns-accent,#DFB468)]"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {kisaOda}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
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
                    // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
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
                      if (kilitli) return;
                      e.preventDefault();
                      setHedefOdaNo(oda.odaNo);
                    }}
                    onDragLeave={() => setHedefOdaNo(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (kilitli) {
                        setOdaUyariMesaji(
                          `Oda #${oda.odaNo} kilitli olduğu için yolcu eklenemez. Önce oda kilidini açın.`
                        );
                        setTimeout(() => setOdaUyariMesaji(""), 4000);
                        setSuruklenenUmreciId(null);
                        setHedefOdaNo(null);
                        return;
                      }
                      const idStr = e.dataTransfer.getData("text/plain") || suruklenenUmreciId;
                      if (idStr) {
                        // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
                        yolcuOdayaTasi(idStr, oda.odaNo);
                      }
                      setSuruklenenUmreciId(null);
                      setHedefOdaNo(null);
                    }}
                    className={`p-4 rounded-2xl border transition-all space-y-3 shadow-2xs ${
                      uzerinde
                        ? "bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] border-[var(--ns-accent,#DFB468)] ring-2 ring-[var(--ns-accent,#DFB468)]/40"
                        : kilitli
                        ? "bg-white border-[var(--ns-accent,#DFB468)]"
                        : "bg-white border-stone-200/90 hover:border-stone-300"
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
                            odalariKaydet(odalar, {
                              ...kilitliOdalar,
                              [oda.odaNo]: !kilitliOdalar[oda.odaNo],
                            })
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
                        const uyeId = String(uye.id);
                        const secili = Boolean(seciliOdaUyeler[uyeId]);
                        return (
                          <div
                            key={uyeId}
                            draggable={!kilitli}
                            onClick={() => {
                              if (kilitli) return;
                              setSeciliOdaUyeler((prev) => ({
                                ...prev,
                                [uyeId]: !prev[uyeId],
                              }));
                            }}
                            onDragStart={(e) => {
                              if (kilitli) {
                                e.preventDefault();
                                return;
                              }
                              setSuruklenenUmreciId(uyeId);
                              e.dataTransfer.setData("text/plain", uyeId);
                            }}
                            onDragEnd={() => {
                              setSuruklenenUmreciId(null);
                              setHedefOdaNo(null);
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs select-none transition ${
                              kilitli
                                ? "bg-stone-50 border-stone-200/70 opacity-85 cursor-not-allowed"
                                : secili
                                ? "bg-[#141416] text-white border-[#141416] cursor-pointer"
                                : "bg-white border-stone-200/70 hover:border-[var(--ns-accent,#DFB468)] cursor-pointer"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  secili
                                    ? "bg-[var(--ns-accent,#DFB468)] border-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)]"
                                    : "border-stone-300"
                                }`}
                              >
                                {secili && <Check className="w-3 h-3" />}
                              </span>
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
                          disabled={kilitli}
                          onClick={() => {
                            if (kilitli) return;
                            setSecilenYolcuId("");
                            setOdaDuzenleModal({ odaNo: oda.odaNo, tip: oda.tip });
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border border-dashed text-xs font-medium transition ${
                            kilitli
                              ? "border-stone-200 text-stone-400 bg-stone-50/60 cursor-not-allowed"
                              : "border-stone-300 hover:border-[var(--ns-accent,#DFB468)] hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] text-stone-500 hover:text-[var(--ns-accent-text,#8C662E)]"
                          }`}
                        >
                          {kilitli
                            ? "Boş Yatak (Oda Kilitli)"
                            : "+ Boş Yatak (Tıkla veya Yolcu Sürükle)"}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {odaDuzenleModal &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                onPointerDown={(e) => {
                  e.currentTarget.dataset.backdropDown =
                    e.target === e.currentTarget ? "1" : "0";
                }}
                onClick={(e) => {
                  const disardanBasildi =
                    e.currentTarget.dataset.backdropDown === "1";
                  e.currentTarget.dataset.backdropDown = "0";
                  if (
                    e.target === e.currentTarget &&
                    (disardanBasildi || e.detail === 0)
                  ) {
                    setOdaDuzenleModal(null);
                  }
                }}
                className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-2xl"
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
                      Oda Tipi:
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["2 Kişilik", "3 Kişilik", "4 Kişilik"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setOdaDuzenleModal({ ...odaDuzenleModal, tip: t });
                            const guncel = odalar.map((o) =>
                              o.odaNo === odaDuzenleModal.odaNo ? { ...o, tip: t } : o
                            );
                            odalariKaydet(guncel);
                          }}
                          className={`py-1.5 rounded-xl text-xs font-bold border transition ${
                            odaDuzenleModal.tip === t
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                              : "bg-stone-50 text-stone-600 border-stone-200"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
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
                          label: `${y.adSoyad} (${y.odaTipi || "Belirsiz"})`,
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
                            secilenYolcuId,
                            odaDuzenleModal.odaNo,
                            odaDuzenleModal.tip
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
              </div>,
              document.body
            )}
        </div>
        );
      })()}

      {altSekme === "hoca-prim" && (
        <div className="space-y-5">
          <BildirimKutusu satirIci mesaj={primKasaMesaji} />

          <div data-ns-ara="tur-prim" className="ns-prim-sayfasi bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
              <div>
                <h3 className="font-bold text-stone-800 text-sm">Hoca ve Referans Primleri</h3>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                  {paraGoster(toplamDagıtılacakPrim)}
                </p>
                <p className="mt-1 text-xs text-stone-500">Turun toplam primi</p>
              </div>
              <label className="block text-xs text-stone-500">
                <span className="block font-semibold text-stone-800">Yolcu başı prim ($)</span>
                <input
                  type="number"
                  min={0}
                  value={varsayilanPrimUsd}
                  onChange={(e) => {
                    const yeniPrim =
                      e.target.value === ""
                        ? 0
                        : Math.max(0, Number(e.target.value));
                    setVarsayilanPrimUsd(yeniPrim);
                    onTurGuncelle?.({ ...tur, hocaPrimUsd: yeniPrim });
                  }}
                  className="my-1.5 block w-28 h-9 border border-stone-300 rounded-xl px-3 text-sm font-bold text-stone-900 bg-white"
                />
                Özel prim girilenlerde kendi tutarı geçerli
              </label>
            </div>

            {hocaPrimRaporu.length === 0 ? (
              <p className="mt-5 pt-5 border-t border-stone-200 text-xs text-stone-500">
                Bu turda hoca ya da referans yok. Yolcuyu düzenlerken hoca olarak işaretleyince veya
                referansını yazınca burada görünür.
              </p>
            ) : (
              hocaPrimRaporu.map((hoca) => {
                const odendiMi = Boolean(odenenPrimler[hoca.hocaAdi]);
                const rolAdi =
                  hoca.rol === "hoca"
                    ? "Kafile hocası"
                    : hoca.rol === "referans"
                    ? "Referans"
                    : "Temsilci";
                return (
                  <section key={hoca.hocaAdi} className="mt-5 pt-5 border-t border-stone-200">
                    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                      <div className="min-w-0">
                        <h4 className="text-base font-bold text-stone-900 break-words">
                          {hoca.hocaAdi}
                        </h4>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {rolAdi}, {hoca.yolcular.length} yolcu
                          {hoca.primAlicisi && `, primi ${hoca.primAlicisi} alıyor`}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-lg font-bold text-stone-900 tabular-nums">
                          {paraGoster(hoca.toplamPrim)}
                        </span>
                        {odendiMi ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" /> Kasaya işlendi
                          </span>
                        ) : (
                          hoca.toplamPrim > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                primOdemesiniKasayaIsle(
                                  hoca.hocaAdi,
                                  hoca.toplamPrim,
                                  hoca.yolcular.length
                                )
                              }
                              className="touch-manipulation h-9 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] px-4 rounded-xl text-xs font-bold transition"
                            >
                              Kasaya İşle
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {hoca.yolcular.length > 0 && (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-1.5 text-xs">
                        {hoca.yolcular.map(({ yolcu, primTutari, kaynakRef }, sira) => (
                          <div key={yolcu.id} className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 break-words text-stone-600">
                              {sira + 1}. {yolcu.adSoyad}
                              <span className="font-normal text-stone-500"> ({yolcu.odaTipi || "oda yok"})</span>
                              {kaynakRef && (
                                <span className="text-stone-400"> ({kaynakRef} üzerinden)</span>
                              )}
                            </span>
                            <span className="shrink-0 font-semibold text-stone-800 tabular-nums">
                              {paraGoster(primTutari)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </div>
      )}

      {altSekme === "detaylar" && (() => {
        const sarToUsd = dovizCeviriciUret({ usdKur, sarKur, usdSarKur, sarTrySabit })(1, "SAR", "USD");
        const toplamOdaSar =
          (tur.mekkeGece || 0) * (tur.mekkeOdaGecelikSar || 0) +
          (tur.medineGece || 0) * (tur.medineOdaGecelikSar || 0);
        const toplamOdaUsd = toplamOdaSar * sarToUsd;
        const ekstraKalemler = tur.kilitliEkstraGiderler || [];
        const kisiBasiEkstraUsd = ekstraKalemler.reduce(
          (acc, k) => acc + Number(k.tutarUsd || 0),
          0
        );

        // Girilen küsurat ekranda kaybolmasın (45,5 $)
        const ekstraGoster = (usd: number) =>
          varsayilanDoviz && varsayilanDoviz !== "USD"
            ? paraGoster(usd)
            : `${usd.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} $`;

        const ekstraNorm = (s: string) =>
          (s || "")
            .replace(/[İIı]/g, "i")
            .replace(/[Ğğ]/g, "g")
            .replace(/[Üü]/g, "u")
            .replace(/[Şş]/g, "s")
            .replace(/[Öö]/g, "o")
            .replace(/[Çç]/g, "c")
            .toLowerCase();

        // Oda seçilmemişse otel payı 3 kişilik odaya göre tahmin edilir
        const kisiMaliyeti = (u: Umreci) => {
          const muaf = new Set(
            u.muafGiderler && u.muafGiderler.length > 0
              ? u.muafGiderler
              : yasTipiVarsayilanMuafiyet(u.yolcuTipi)
          );
          const bolen =
            u.odaTipi === "2 Kişilik" ? 2 : u.odaTipi === "4 Kişilik" ? 4 : 3;

          if (u.yolcuTipi === "Bebek") {
            const bebekUcak = Math.max(0, (tur.maliyetBebek ?? 220) - 120);
            const ucakPay = muaf.has("ucak") ? 0 : bebekUcak;
            const vizePay = muaf.has("vize") ? 0 : 120;
            const otelPay = muaf.has("otel") ? 0 : toplamOdaUsd / bolen;
            return { ucak: ucakPay, otel: otelPay, ekstra: vizePay };
          }

          const ucakPay = muaf.has("ucak") ? 0 : tur.ucakBiletiUsd;
          const otelPay = muaf.has("otel") ? 0 : toplamOdaUsd / bolen;
          const ekstraPay = ekstraKalemler
            .filter((k) => {
              const n = ekstraNorm(k.ad);
              if (muaf.has("vize") && (n.includes("vize") || n.includes("sigorta")))
                return false;
              if (
                muaf.has("canta") &&
                (n.includes("canta") || n.includes("valiz") || n.includes("bagaj"))
              )
                return false;
              if (muaf.has("yemek") && n.includes("yemek")) return false;
              return true;
            })
            .reduce((acc, k) => acc + Number(k.tutarUsd || 0), 0);

          return { ucak: ucakPay, otel: otelPay, ekstra: ekstraPay };
        };
        const kisiBazMaliyet = (u: Umreci) => {
          const m = kisiMaliyeti(u);
          return m.ucak + m.otel + m.ekstra;
        };

        const belirsizler = turYolculari.filter(
          (u) => !u.ucretsizMi && !(Number(u.toplamTutar || 0) > 0)
        );
        // Sözleşme, maliyet ve kâr Kasa ile ortak hesaptan gelir (turun tamamı)
        const finans = turFinansHesapla(tur, {
          umreciler,
          islemler: kasaKayitlari.islemler,
          kalemAdetleri: kasaKayitlari.kalemAdetleri,
          tutariCevir: dovizCeviriciUret({ usdKur, sarKur, usdSarKur, sarTrySabit }),
        });
        const { ciro, beklenenSozlesme, hedeflenenButceKari: netKar, toplamAsimUsd } = finans;
        const odasiTahminiler = finans.odaTahmini
          ? turYolculari.filter((u) => !u.odaTipi && kisiMaliyeti(u).otel > 0)
          : [];

        const ucretsizler = turYolculari.filter((u) => u.ucretsizMi);
        const odeyenler = turYolculari.filter((u) => !u.ucretsizMi);
        const gercekIndirimBul = (u: Umreci) => {
          const liste = paketFiyatiHesapla(tur, u.odaTipi, u.yolcuTipi, false);
          if (liste > 0 && u.toplamTutar > 0 && u.toplamTutar < liste) {
            return liste - u.toplamTutar;
          }
          return Number(u.indirimUsd || 0);
        };
        const indirimliler = odeyenler.filter((u) => gercekIndirimBul(u) > 0);
        const cocuklar = turYolculari.filter((u) => u.yolcuTipi === "Çocuk");
        const bebekler = turYolculari.filter((u) => u.yolcuTipi === "Bebek");

        const ucretsizToplamMaliyet = ucretsizler.reduce(
          (acc, u) => acc + kisiBazMaliyet(u),
          0
        );
        const ucretsizKisiPayi =
          ucretsizler.length > 0 && odeyenler.length > 0
            ? ucretsizToplamMaliyet / odeyenler.length
            : 0;
        const primKisiPayi =
          toplamDagıtılacakPrim > 0 && odeyenler.length > 0
            ? toplamDagıtılacakPrim / odeyenler.length
            : 0;

        const toplamIndirimTutari = indirimliler.reduce(
          (acc, u) => acc + gercekIndirimBul(u),
          0
        );
        const kalemToplami = (tur: "ucak" | "otel" | "ekstra" | "prim") =>
          finans.siraliKarsilastirma
            .filter((k) => k.tur === tur)
            .reduce((acc, k) => acc + k.planlananUsd, 0);
        const maliyetKalemleri = [
          { ad: "Uçak", tutar: kalemToplami("ucak") },
          { ad: "Otel", tutar: kalemToplami("otel") },
          { ad: "Ekstra giderler", tutar: kalemToplami("ekstra") },
          { ad: "Hoca ve temsilci primi", tutar: kalemToplami("prim") },
        ];
        const toplamKafileMaliyeti = finans.planlananButceMaliyeti;
        const fiyatliSayisi = odeyenler.length - belirsizler.length;
        const fiyatVar = beklenenSozlesme > 0;
        const eksikMaliyetler = [
          !(tur.ucakBiletiUsd > 0) && "uçak bileti",
          tur.mekkeGece > 0 && !((tur.mekkeOdaGecelikSar || 0) > 0) && "Mekke oteli",
          tur.medineGece > 0 && !((tur.medineOdaGecelikSar || 0) > 0) && "Medine oteli",
        ].filter(Boolean);
        const hesapNotlari = [
          ciro.tahminiYolcu > 0 && {
            baslik: `${ciro.tahminiYolcu} yolcunun fiyatı eksik`,
            aciklama: "tahmin edildi",
          },
          ciro.tahminsizYolcu > 0 && {
            baslik: `${ciro.tahminsizYolcu} yolcunun fiyatı eksik`,
            aciklama: "tura oda fiyatlarını girince kâr hesaplanır",
          },
          odasiTahminiler.length > 0 && {
            baslik: `${odasiTahminiler.length} yolcunun odası eksik`,
            aciklama: "3 kişilik sayıldı",
          },
          eksikMaliyetler.length > 0 && {
            baslik: `Turun ${eksikMaliyetler.join(", ")} fiyatı eksik`,
            aciklama: "kâr olduğundan yüksek görünür",
          },
        ].filter((n) => n !== false);
        const karMarjiYuzde =
          netKar !== null && beklenenSozlesme > 0
            ? Math.round((netKar / beklenenSozlesme) * 100)
            : 0;
        const kisiBasiOrtalamaKar =
          netKar !== null && odeyenler.length > 0 ? Math.round(netKar / odeyenler.length) : 0;

        const pasaportTeslimSayi = turYolculari.filter((u) => u.pasaportTeslim).length;
        const vizeOnayliSayi = turYolculari.filter(
          (u) =>
            u.vizeDurumu === "Onaylandı" ||
            (u.muafGiderler || []).includes("vize")
        ).length;

        const odaOzetleri = (
          [
            { tip: "2 Kişilik" as const, bolen: 2, satis: tur.fiyat2Li },
            { tip: "3 Kişilik" as const, bolen: 3, satis: tur.fiyat3Lu },
            { tip: "4 Kişilik" as const, bolen: 4, satis: tur.fiyat4Lu },
          ]
        ).map((o) => {
          const gruptakiler = turYolculari.filter((u) => u.odaTipi === o.tip);
          const bazMaliyet = Math.round(
            tur.ucakBiletiUsd + toplamOdaUsd / o.bolen + kisiBasiEkstraUsd
          );
          // Satırlar tek tek yuvarlanır ki ekrandaki çıkarma tam tutsun
          const kesintiler = [
            { ad: "Uçak, otel ve ekstra", tutar: bazMaliyet },
            { ad: `Ücretsiz payı (${ucretsizler.length} kişi)`, tutar: Math.round(ucretsizKisiPayi) },
            { ad: "Hoca ve temsilci primi", tutar: Math.round(primKisiPayi) },
          ].filter((k, i) => i === 0 || k.tutar > 0);
          const normalKar = o.satis - kesintiler.reduce((acc, k) => acc + k.tutar, 0);
          return { ...o, kisiSayisi: gruptakiler.length, kesintiler, normalKar };
        });

        return (
          <div className="space-y-3 sm:space-y-4 animate-ns-enter">
            {/* 1. GENEL FİNANSAL ÖZET */}
            <div className="ns-tur-hesabi bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 lg:grid-cols-4">
              {[
                {
                  ad: ciro.tahminiYolcu > 0 ? "Beklenen sözleşme" : "Toplam sözleşme",
                  deger: fiyatVar ? paraGoster(beklenenSozlesme) : "—",
                  renk: fiyatVar ? "text-stone-900" : "text-stone-400",
                  satirlar: [
                    {
                      ad: `Fiyatı girilen (${fiyatliSayisi} yolcu)`,
                      deger: paraGoster(ciro.girilen),
                    },
                    ...(ciro.tahminiYolcu > 0
                      ? [
                          {
                            ad: `Tahmin edilen (${ciro.tahminiYolcu} yolcu)`,
                            deger: paraGoster(ciro.tahmini),
                          },
                        ]
                      : []),
                    { ad: "Ücretsiz", deger: `${ucretsizler.length} yolcu` },
                    ...(fiyatVar
                      ? [
                          {
                            ad: "Kişi başı ortalama",
                            deger: paraGoster(
                              beklenenSozlesme / Math.max(1, fiyatliSayisi + ciro.tahminiYolcu)
                            ),
                          },
                        ]
                      : []),
                  ],
                  yer: "pr-3 sm:pr-6",
                },
                {
                  ad: "Planlanan maliyet",
                  deger: turYolculari.length > 0 ? paraGoster(toplamKafileMaliyeti) : "—",
                  renk: turYolculari.length > 0 ? "text-stone-900" : "text-stone-400",
                  satirlar: maliyetKalemleri.map((k) => ({
                    ad: k.ad,
                    deger: paraGoster(k.tutar),
                  })),
                  yer: "border-l pl-3 sm:pl-6 lg:pr-6",
                },
                {
                  ad: "Öngörülen net kâr",
                  deger: netKar !== null && turYolculari.length > 0 ? paraGoster(netKar, true) : "—",
                  renk:
                    netKar === null || turYolculari.length === 0
                      ? "text-stone-400"
                      : netKar >= 0
                      ? "text-emerald-700"
                      : "text-red-600",
                  satirlar:
                    netKar !== null && fiyatVar
                      ? [
                          { ad: "Sözleşme", deger: paraGoster(beklenenSozlesme) },
                          { ad: "Maliyet", deger: `− ${paraGoster(toplamKafileMaliyeti)}` },
                          ...(toplamAsimUsd > 0
                            ? [{ ad: "Plan üstü gider", deger: `− ${paraGoster(toplamAsimUsd)}` }]
                            : []),
                          {
                            ad: "Kâr oranı",
                            deger: `${karMarjiYuzde < 0 ? "-" : ""}%${Math.abs(karMarjiYuzde)}`,
                          },
                          { ad: "Kişi başı kâr", deger: paraGoster(kisiBasiOrtalamaKar, true) },
                        ]
                      : [],
                  yer: "border-t pt-3.5 mt-3.5 pr-3 sm:pt-5 sm:mt-5 sm:pr-6 lg:border-t-0 lg:pt-0 lg:mt-0 lg:border-l lg:pl-6",
                },
                {
                  ad: "İndirim ve ücretsiz yükü",
                  deger: paraGoster(toplamIndirimTutari + ucretsizToplamMaliyet),
                  renk: "text-stone-900",
                  satirlar: [
                    { ad: "Yapılan indirim", deger: paraGoster(toplamIndirimTutari) },
                    { ad: "Ücretsiz yolcular", deger: paraGoster(ucretsizToplamMaliyet) },
                  ],
                  yer: "border-t border-l pt-3.5 mt-3.5 pl-3 sm:pt-5 sm:mt-5 sm:pl-6 lg:border-t-0 lg:pt-0 lg:mt-0",
                },
              ].map((k) => (
                <div key={k.ad} className={`min-w-0 border-stone-200 ${k.yer}`}>
                  <p className="text-xs font-semibold text-stone-800">{k.ad}</p>
                  <p className={`mt-1 sm:mt-1.5 text-lg sm:text-2xl font-bold tracking-tight tabular-nums ${k.renk}`}>
                    {k.deger}
                  </p>
                  <dl className="mt-2 sm:mt-3 space-y-1 sm:space-y-1.5 text-[11px] sm:text-xs leading-snug text-stone-500 tabular-nums">
                    {k.satirlar.map((r) => (
                      <div key={r.ad} className="flex justify-between gap-2 sm:gap-3">
                        <dt>{r.ad}</dt>
                        <dd className="font-semibold text-stone-800 whitespace-nowrap">{r.deger}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            {/* Eksik bilgi varken sayıların neyi kapsadığı */}
            {hesapNotlari.length > 0 && (
              <div className="ns-hesap-notu px-1 flex flex-wrap gap-x-6 gap-y-1 text-xs leading-relaxed text-stone-500">
                {hesapNotlari.map((n) => (
                  <p key={n.baslik}>
                    <span className="font-semibold text-stone-700">{n.baslik}</span>, {n.aciklama}
                  </p>
                ))}
              </div>
            )}

            {/* 2. ODA TİPİNE GÖRE MALİYET & KÂR */}
            <div className="ns-oda-kar bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
              <h3 className="font-bold text-stone-800 text-sm">Oda Tipine Göre Kişi Başı Kâr</h3>

              {/* Telefonda üç oda yan yana tek tabloda durur */}
              <table className="md:hidden mt-2.5 w-full text-[11px] tabular-nums">
                <thead>
                  <tr className="text-stone-800">
                    <td />
                    {odaOzetleri.map((o) => (
                      <th key={o.tip} className="pb-1.5 pl-2 text-right font-semibold whitespace-nowrap">
                        {o.tip}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-stone-500">
                  <tr>
                    <th className="py-1 text-left font-normal">Yolcu</th>
                    {odaOzetleri.map((o) => (
                      <td key={o.tip} className="py-1 pl-2 text-right">
                        {o.kisiSayisi > 0 ? o.kisiSayisi : "Yok"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="py-1 text-left font-normal">Satış fiyatı</th>
                    {odaOzetleri.map((o) => (
                      <td key={o.tip} className="py-1 pl-2 text-right font-semibold text-stone-800 whitespace-nowrap">
                        {o.satis > 0 ? paraGoster(o.satis) : "—"}
                      </td>
                    ))}
                  </tr>
                  {odaOzetleri[0].kesintiler.map((k, i) => (
                    <tr key={k.ad}>
                      <th className="py-1 text-left font-normal">{k.ad}</th>
                      {odaOzetleri.map((o) => (
                        <td key={o.tip} className="py-1 pl-2 text-right font-medium text-stone-600 whitespace-nowrap">
                          − {paraGoster(o.kesintiler[i].tutar)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t border-stone-200">
                    <th className="pt-2 text-left font-semibold text-stone-800">Kâr</th>
                    {odaOzetleri.map((o) => (
                      <td
                        key={o.tip}
                        className={`pt-2 pl-2 text-right text-xs min-[380px]:text-sm font-bold whitespace-nowrap ${
                          !(o.satis > 0)
                            ? "text-stone-400"
                            : o.normalKar >= 0
                            ? "text-emerald-700"
                            : "text-red-600"
                        }`}
                      >
                        {o.satis > 0 ? paraGoster(o.normalKar, true) : "—"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>

              <div className="mt-4 hidden md:grid md:grid-cols-3">
                {odaOzetleri.map((o, i) => (
                  <div
                    key={o.tip}
                    className={`flex flex-col ${
                      i === 0
                        ? "md:pr-6"
                        : `border-t md:border-t-0 md:border-l border-stone-200 pt-5 mt-5 md:pt-0 md:mt-0 ${
                            i === 1 ? "md:px-6" : "md:pl-6"
                          }`
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="font-semibold text-stone-800">{o.tip}</span>
                      <span className="text-stone-400">
                        {o.kisiSayisi > 0 ? `${o.kisiSayisi} yolcu` : "Yolcu yok"}
                      </span>
                    </div>
                    <span
                      className={`mt-1.5 text-2xl font-bold tracking-tight tabular-nums ${
                        !(o.satis > 0)
                          ? "text-stone-400"
                          : o.normalKar >= 0
                          ? "text-emerald-700"
                          : "text-red-600"
                      }`}
                    >
                      {o.satis > 0 ? paraGoster(o.normalKar, true) : "—"}
                    </span>
                    <dl className="mt-3 space-y-1.5 text-xs text-stone-500 tabular-nums">
                      <div className="flex justify-between gap-3">
                        <dt>Satış fiyatı</dt>
                        <dd className="font-semibold text-stone-800">
                          {o.satis > 0 ? paraGoster(o.satis) : "—"}
                        </dd>
                      </div>
                      {o.kesintiler.map((k) => (
                        <div key={k.ad} className="flex justify-between gap-3">
                          <dt>{k.ad}</dt>
                          <dd className="font-medium text-stone-600 whitespace-nowrap">
                            − {paraGoster(k.tutar)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. İNDİRİMLİ & ÜCRETSİZ YOLCULAR */}
            {(indirimliler.length > 0 || ucretsizler.length > 0) && (
              <div className="ns-ozel-yolcu bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-bold text-stone-800 text-sm">İndirimli ve Ücretsiz Yolcular</h3>
                  <span className="text-xs text-stone-400 whitespace-nowrap">
                    {indirimliler.length + ucretsizler.length} kişi
                  </span>
                </div>

                <div className="mt-3 tabular-nums">
                  <div className="grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem_4rem] md:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8rem] items-end gap-x-2 md:gap-x-4 pb-2 text-[11px] md:text-xs text-stone-500">
                    <span>Yolcu</span>
                    <span className="hidden md:block">Durum</span>
                    <span className="text-right">Satış</span>
                    <span className="text-right">Maliyet</span>
                    <span className="text-right">Net kâr / yük</span>
                  </div>
                  {[...indirimliler, ...ucretsizler].map((u) => {
                    const ucretsiz = Boolean(u.ucretsizMi);
                    const satis = ucretsiz ? 0 : u.toplamTutar;
                    const maliyet = Math.round(
                      kisiBazMaliyet(u) + (ucretsiz ? 0 : ucretsizKisiPayi + primKisiPayi)
                    );
                    const kar = satis - maliyet;
                    const durum = ucretsiz
                      ? "Ücretsiz (0 $)"
                      : `${paraGoster(gercekIndirimBul(u))} indirimli`;
                    return (
                      <div
                        key={u.id}
                        className="grid grid-cols-[minmax(0,1fr)_3.6rem_3.6rem_4rem] md:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8rem] items-center gap-x-2 md:gap-x-4 py-2 md:py-3 border-t border-stone-100 text-[11px] md:text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-xs md:text-sm font-semibold text-stone-800 break-words">{u.adSoyad}</p>
                          <p className="mt-0.5 text-stone-500">
                            {u.odaTipi || "Oda seçilmemiş"}
                            <span className="md:hidden">, {durum}</span>
                          </p>
                        </div>
                        <p className="hidden md:block text-stone-600">{durum}</p>
                        {[
                          { ad: "Satış", deger: paraGoster(satis), renk: "font-semibold text-stone-800" },
                          { ad: "Maliyet", deger: paraGoster(maliyet), renk: "font-semibold text-stone-800" },
                          {
                            ad: "Net kâr / yük",
                            deger: paraGoster(kar, true),
                            renk: `font-bold ${kar >= 0 ? "text-emerald-700" : "text-red-600"}`,
                          },
                        ].map((r) => (
                          <p key={r.ad} className={`text-right md:text-sm whitespace-nowrap ${r.renk}`}>
                            {r.deger}
                          </p>
                        ))}
                      </div>
                    );
                  })}
                  <p className="pt-3 border-t border-stone-100 text-xs leading-relaxed text-stone-500">
                    {indirimliler.length > 0 &&
                      "İndirimli yolcuların maliyetine ücretsiz yolcu payı ve prim payı dahildir. "}
                    {ucretsizler.length > 0 &&
                      "Ücretsiz yolcuların maliyeti ödeyenlere paylaştırıldı."}
                  </p>
                </div>
              </div>
            )}

            {/* 4. OPERASYON, OTELLER & EKSTRA GİDER KALEMLERİ */}
            <div className="ns-tur-ozeti grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
                <h3 className="font-bold text-stone-800 text-sm">Konaklama, Uçak ve Evrak</h3>

                <div className="mt-2.5 sm:mt-4 grid grid-cols-2">
                  {[
                    {
                      sehir: "Mekke",
                      gece: tur.mekkeGece,
                      otel: tur.mekkeOtel,
                      sar: tur.mekkeOdaGecelikSar,
                    },
                    {
                      sehir: "Medine",
                      gece: tur.medineGece,
                      otel: tur.medineOtel,
                      sar: tur.medineOdaGecelikSar,
                    },
                  ].map((o, i) => (
                    <div
                      key={o.sehir}
                      className={`min-w-0 ${i === 0 ? "pr-3 sm:pr-5" : "pl-3 sm:pl-5 border-l border-stone-200"}`}
                    >
                      <p className="text-xs text-stone-500">
                        {o.sehir}, {o.gece || 0} gece
                      </p>
                      <p
                        className={`mt-0.5 sm:mt-1 text-sm sm:text-base font-bold leading-snug break-words ${
                          o.otel ? "ns-kopyalanir text-stone-900" : "text-stone-400"
                        }`}
                      >
                        {o.otel || "Otel seçilmemiş"}
                      </p>
                      <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                        {o.sar > 0 ? `Oda geceliği ${o.sar} SAR` : "Gecelik fiyat girilmemiş"}
                      </p>
                    </div>
                  ))}
                </div>

                <dl className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-stone-200 grid grid-cols-2 sm:grid-cols-1 gap-x-6 gap-y-1.5 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                  {[
                    {
                      ad: "Uçak bileti",
                      deger: tur.ucakBiletiUsd > 0 ? paraGoster(tur.ucakBiletiUsd) : "—",
                    },
                    {
                      ad: "Teslim alınan pasaport",
                      deger: `${pasaportTeslimSayi} / ${turYolculari.length}`,
                    },
                    { ad: "Onaylanan vize", deger: `${vizeOnayliSayi} / ${turYolculari.length}` },
                    {
                      ad: "Çocuk ve bebek",
                      deger: `${cocuklar.length} çocuk, ${bebekler.length} bebek`,
                    },
                  ].map((r) => (
                    <div key={r.ad} className="flex justify-between gap-3">
                      <dt>{r.ad}</dt>
                      <dd className="font-semibold text-stone-800">{r.deger}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-bold text-stone-800 text-sm">Ekstra Giderler</h3>
                  <span className="text-xs text-stone-400">Kişi başı</span>
                </div>
                {ekstraKalemler.length === 0 ? (
                  <p className="mt-2 sm:mt-4 text-xs text-stone-500">Bu tura ekstra gider eklenmemiş.</p>
                ) : (
                  <>
                    <p className="mt-1 sm:mt-3 text-lg sm:text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                      {ekstraGoster(kisiBasiEkstraUsd)}
                    </p>
                    <dl className="mt-2 sm:mt-3 grid grid-cols-2 sm:grid-cols-1 gap-x-6 gap-y-1.5 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                      {ekstraKalemler.map((k) => (
                        <div key={k.id} className="flex justify-between gap-3">
                          <dt className="min-w-0 break-words">{k.ad}</dt>
                          <dd className="font-semibold text-stone-800 whitespace-nowrap">
                            {ekstraGoster(Number(k.tutarUsd || 0))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {altSekme === "ucus" && (() => {
        // Aynı PNR'daki yolcular tek başlıkta toplanır; PNR'sı olmayanlar en sonda
        const pnrGruplari = new Map<string, Umreci[]>();
        turYolculari.forEach((u) => {
          const kod = (u.pnrKodu || "").trim();
          pnrGruplari.set(kod, [...(pnrGruplari.get(kod) || []), u]);
        });
        const gruplar = [...pnrGruplari.entries()].sort(
          (a, b) => Number(!a[0]) - Number(!b[0]) || b[1].length - a[1].length
        );
        const pnrsiz = pnrGruplari.get("")?.length || 0;

        return (
          <div className="ns-ucus-sayfasi bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
              <div>
                <h3 className="font-bold text-stone-800 text-sm">Uçuş ve PNR</h3>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                  {turYolculari.length - pnrsiz} / {turYolculari.length}
                </p>
                <p className="mt-1 text-xs text-stone-500">PNR&apos;ı girilen yolcu</p>
              </div>
              <div className="text-xs text-stone-500">
                <label htmlFor="ns-grup-pnr" className="block font-semibold text-stone-800">
                  Grup PNR
                </label>
                <div className="my-1.5 flex items-center gap-2">
                  <input
                    id="ns-grup-pnr"
                    type="text"
                    placeholder="TK892A"
                    value={topluPnr}
                    onChange={(e) => setTopluPnr(e.target.value.toUpperCase())}
                    className="w-32 h-9 border border-stone-300 rounded-xl px-3 text-sm font-mono uppercase text-stone-900 bg-white"
                  />
                  <button
                    type="button"
                    disabled={!topluPnr.trim()}
                    onClick={() => {
                      if (topluPnr.trim()) {
                        onTopluPnrAta(tur.id, topluPnr);
                        setTopluPnr("");
                      }
                    }}
                    className="touch-manipulation h-9 bg-[#141416] hover:bg-zinc-800 disabled:opacity-40 text-[var(--ns-accent,#DFB468)] px-4 rounded-xl text-xs font-bold transition"
                  >
                    Herkese Yaz
                  </button>
                </div>
                Turdaki bütün yolcuların PNR&apos;ı bu olur
              </div>
            </div>

            {turYolculari.length === 0 && (
              <p className="mt-5 pt-5 border-t border-stone-200 text-xs text-stone-500">
                Bu turda henüz yolcu yok.
              </p>
            )}
            {gruplar.map(([kod, yolcular]) => (
              <section key={kod || "yok"} className="mt-5 pt-5 border-t border-stone-200">
                <div className="flex items-baseline justify-between gap-3">
                  <h4
                    className={
                      kod
                        ? "ns-kopyalanir text-base font-bold font-mono text-stone-900"
                        : "text-base font-bold text-stone-500"
                    }
                  >
                    {kod || "PNR girilmemiş"}
                  </h4>
                  <span className="text-xs text-stone-400 whitespace-nowrap">
                    {yolcular.length} yolcu
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-1.5 text-xs">
                  {yolcular.map((u) => (
                    <div key={u.id} className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 break-words text-stone-600">{u.adSoyad}</span>
                      {u.pasaportNo ? (
                        <span className="ns-kopyalanir shrink-0 font-mono font-semibold text-stone-800">
                          {u.pasaportNo}
                        </span>
                      ) : (
                        <span className="shrink-0 text-stone-400">Pasaport yok</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        );
      })()}
    </div>
  );
}
 
 