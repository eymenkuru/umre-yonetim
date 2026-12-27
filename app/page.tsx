"use client";


import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  Plane,
  Users,
  Wallet,
  Printer,
  Settings,
  Search,
  X,
  UserPlus,
  PlusCircle,
  ChevronLeft,
  StickyNote,
  ArrowLeftRight,
  Building2,
  Calculator,
  PhoneCall,
} from "lucide-react";
import TurHesaplayici, {
  TurPaketi,
  Umreci,
  turGecmisMi,
} from "./components/TurHesaplayici";
import TurDetay, { OdaKarti } from "./components/TurDetay";
import UmreciTakip from "./components/UmreciTakip";
import { pasaportTaramaAktifVeyaTaslakVarMi } from "./components/PasaportTarayici";
import KasaYonetimi, { Islem } from "./components/KasaYonetimi";
import ListeYazdirmaAraci, { type CiktiModu } from "./components/ListeYazdirmaAraci";
import OnKayitSayfasi from "./components/OnKayitSayfasi";
import Logo from "./components/Logo";
import GuncellemeModali, { GuncellemeBilgisi } from "./components/GuncellemeModali";
import { dosyaIndir } from "./lib/dosyaIndir";
import { trSayi } from "./lib/bicim";
import { kasaMetinNorm, tahsilatEsitle } from "./lib/kasaTahsilat";
import { yeniId } from "./lib/kimlik";
import {
  AktarilanOnKayit,
  ON_KAYIT_ANAHTARI,
  OnKayit,
  donemAdi,
  onKayitAcikMi,
  siradakiAd,
  turuBekleyenler,
} from "./lib/onKayit";
import { depoJsonOku, yerelOdalariOku, yerelOdalariYaz } from "./lib/depo";
import { hataKaydet } from "./lib/hataKaydi";
import { bulutVerisiniBirlestir } from "./lib/bulutBirlestir";
import {
  SUPABASE_URL,
  SUPABASE_KEY,
  VARSAYILAN_TURLAR,
  KLASIK_SEKME_SIRASI,
  YENI_SEKME_SIRASI,
  PANEL_GENISLIK,
} from "./lib/sabitler";
import type {
  AltBarStili,
  VurguRengi,
  YaziBoyutuSecenegi,
  GenelBakisStili,
  YanPanelModu,
  OperasyonNotu,
  OtomatikYedekNoktasi,
  NavigasyonDurumu,
  EvrenselAramaOgesi,
  MenuElemani,
  AyarlarAltSekme,
} from "./lib/anasayfaTipleri";
import { yeniSurumVarMi, trNormal } from "./lib/yardimcilar";
import SayfaKapsayici from "./components/anasayfa/SayfaKapsayici";
import AcilisEkrani from "./components/anasayfa/AcilisEkrani";
import YanPanelMenu from "./components/anasayfa/YanPanelMenu";
import YanPanelNotlar from "./components/anasayfa/YanPanelNotlar";
import YanPanelOtelRehberi from "./components/anasayfa/YanPanelOtelRehberi";
import YanPanelHesapMakinesi from "./components/anasayfa/YanPanelHesapMakinesi";
import YeniDuzenTanitimPenceresi from "./components/anasayfa/YeniDuzenTanitimPenceresi";
import AltNavigasyon, { type AltGostergeYerlestir } from "./components/anasayfa/AltNavigasyon";
import IpucuKutusu from "./components/IpucuKutusu";
import YanOklar from "./components/anasayfa/YanOklar";
import YanPanelDoviz from "./components/anasayfa/YanPanelDoviz";
import GenelBakisSayfasi from "./components/anasayfa/GenelBakisSayfasi";
import AyarlarMenu, { AyarSayfaBasligi } from "./components/anasayfa/AyarlarMenu";
import AyarlarGorunum from "./components/anasayfa/AyarlarGorunum";
import AyarlarOperasyon from "./components/anasayfa/AyarlarOperasyon";
import AyarlarVeriBulut from "./components/anasayfa/AyarlarVeriBulut";
import AyarlarKilavuz from "./components/anasayfa/AyarlarKilavuz";

import BildirimKutusu, { GenelBildirim, SilmeOnayi, bildir, silmeSor } from "./components/BildirimKutusu";
const MEVCUT_SURUM = "1.6.7";
const BEKLEYEN_KAYIT_ANAHTARI = "nurusiyah_bulut_bekleyen_v1";
const SURUM_KONTROL_URL =
  "https://raw.githubusercontent.com/eymenkuru/umre-yonetim/main/public/version.json";

export default function UmreYonetimApp() {
  const [acilisGoster, setAcilisGoster] = useState<boolean>(true);

  const [aktifSekme, setAktifSekme] = useState("genel-bakis");
  const [ayarlarAltSekme, setAyarlarAltSekme] = useState<AyarlarAltSekme>("menu");
  // Eski ayar sayfası adları (kayıtlı gezinme geçmişinden gelebilir) yeni sayfalara yönlendirilir
  const ayarSayfasi: Exclude<AyarlarAltSekme, "gorunum" | "operasyon" | "veri-bulut"> =
    ayarlarAltSekme === "gorunum"
      ? "tema"
      : ayarlarAltSekme === "operasyon"
      ? "acilis"
      : ayarlarAltSekme === "veri-bulut"
      ? "yedek"
      : ayarlarAltSekme;

  const [seciliTurDetayId, setSeciliTurDetayId] = useState<number | null>(null);
  const [turAltSekme, setTurAltSekme] = useState<
    "aktif" | "gecmis" | "yeni" | "arsiv"
  >("aktif");
  const [kasaAltSekme, setKasaAltSekme] = useState<"rapor" | "hareketler" | "islem-ekle">(
    "rapor"
  );
  const [umreciAnaMod, setUmreciAnaMod] = useState<"liste" | "kayit-al">("liste");
  const [yeniAltSekme, setYeniAltSekme] = useState<"tur" | "yolcu">("tur");
  const [merkezEkleModu, setMerkezEkleModu] = useState<boolean>(true);
  const [yeniDuzenPopupAcik, setYeniDuzenPopupAcik] = useState<boolean>(false);
  const [yazdirCiktiModu, setYazdirCiktiModu] = useState<CiktiModu>(
    "yolcu-listesi"
  );
  const [onKayitAcik, setOnKayitAcik] = useState<boolean>(false);
  const [umreciEksikFiltresi, setUmreciEksikFiltresi] = useState<boolean>(false);
  const [menuAcik, setMenuAcik] = useState<boolean>(false);
  const [yuklendi, setYuklendi] = useState<boolean>(false);
  const [ziyaretEdilenSekmeler, setZiyaretEdilenSekmeler] = useState<string[]>([
    "genel-bakis",
  ]);
  const bulutGecikmeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [navGecmis, setNavGecmis] = useState<{
    yigin: NavigasyonDurumu[];
    indeks: number;
  }>({
    yigin: [
      {
        sekme: "genel-bakis",
        turDetayId: null,
        turAlt: "aktif",
        kasaAlt: "rapor",
        umreciMod: "liste",
        yeniAlt: "tur",
        ayarlarAlt: "menu",
        eksikFiltre: false,
      },
    ],
    indeks: 0,
  });

  const sekmeSirasi = merkezEkleModu ? YENI_SEKME_SIRASI : KLASIK_SEKME_SIRASI;
  const sekmeIdx = (id: string) =>
    (sekmeSirasi as readonly string[]).indexOf(id);

  const gecmisIndeks = navGecmis.indeks;

  const [sekmeHafizasi, setSekmeHafizasi] = useState<{
    turlar: boolean;
    umreciler: boolean;
    yazdir: boolean;
    kasa: boolean;
    ayarlar: boolean;
  }>({
    turlar: false,
    umreciler: false,
    yazdir: false,
    kasa: false,
    ayarlar: true,
  });

  const sekmeHafizasiDegistir = (
    anahtar: "turlar" | "umreciler" | "yazdir" | "kasa" | "ayarlar"
  ) => {
    titresimVer(10);
    setSekmeHafizasi((prev) => {
      const guncel = { ...prev, [anahtar]: !prev[anahtar] };
      localStorage.setItem("nurusiyah_sekme_hafizasi_v1", JSON.stringify(guncel));
      return guncel;
    });
  };

  const pagerTrackRef = useRef<HTMLDivElement>(null);
  // Alt menüdeki sarı gösterge sayfayla birlikte kayar (AltNavigasyon doldurur)
  const altGostergeRef = useRef<AltGostergeYerlestir | null>(null);
  const kaymaBittiRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mobilAramaRef = useRef<HTMLDivElement>(null);
  // Klavye yön tuşları (masaüstü) her zaman en güncel sekmeyeGec fonksiyonunu
  // çağırsın diye burada tutulur. Aşağıda sekmeyeGec tanımlandıktan sonra
  // her render'da güncellenir. (Eskiden klavye dinleyicisi bazen eski
  // ayarlarla kalmış bir kopyayı çağırabiliyordu.)
  const sekmeyeGecRef = useRef<(yeniSekmeId: string) => void>(() => {});
  const kulpRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  const kulpBaslangicXRef = useRef<number | null>(null);
  const kulpHareketEttiRef = useRef<boolean>(false);
  const kulpGuncelXRef = useRef<number>(0);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const yatayKaydirmaKilitRef = useRef<boolean | null>(null);
  const pagerDeltaXRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  const [, setTemaHazir] = useState<boolean>(false);
  const [altBarStili, setAltBarStili] = useState<AltBarStili>("cam-kapsul");
  const [yanPanelModu, setYanPanelModu] = useState<YanPanelModu>("doviz");
  const [koyuTema, setKoyuTema] = useState<boolean>(false);
  const [vurguRengi, setVurguRengi] = useState<VurguRengi>("gold");
  const [animasyonAktif, setAnimasyonAktif] = useState<boolean>(true);
  const [titresimAktif, setTitresimAktif] = useState<boolean>(true);
  const [yaziBoyutu, setYaziBoyutu] = useState<YaziBoyutuSecenegi>("orta");
  const [genelBakisStili, setGenelBakisStili] = useState<GenelBakisStili>("kompakt-kart");
  const [kurModlari, setKurModlari] = useState<{
    usdTrySabit: boolean;
    sarTrySabit: boolean;
    usdSarSabit: boolean;
  }>(() => {
    if (typeof window === "undefined") {
      return { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    }
    try {
      const kayitli = localStorage.getItem("nurusiyah_kur_modlari_v2");
      return kayitli
        ? {
            usdTrySabit: false,
            sarTrySabit: false,
            usdSarSabit: false,
            ...JSON.parse(kayitli),
          }
        : { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    } catch {
      return { usdTrySabit: false, sarTrySabit: false, usdSarSabit: false };
    }
  });
  const [usdSarKur, setUsdSarKur] = useState<number>(() => {
    if (typeof window === "undefined") return 3.75;
    try {
      const sk = JSON.parse(localStorage.getItem("nurusiyah_sabit_kurlar_v2") || "{}");
      return sk.usdSarKur ? Number(sk.usdSarKur) : 3.75;
    } catch {
      return 3.75;
    }
  });
  const [acilisSekmesi, setAcilisSekmesi] = useState<string>("genel-bakis");
  const [varsayilanDoviz, setVarsayilanDoviz] = useState<"USD" | "SAR" | "TL">("USD");
  const [tlKarsiligiGoster, setTlKarsiligiGoster] = useState<boolean>(true);

  const [otomatikYedekler, setOtomatikYedekler] = useState<OtomatikYedekNoktasi[]>([]);
  const [devirSihirbaziAcik, setDevirSihirbaziAcik] = useState<boolean>(false);
  const [devirTamamlandi, setDevirTamamlandi] = useState<boolean>(false);
  const [devirKasaTutari, setDevirKasaTutari] = useState<string>("");
  const [devirYolcuOdemeleri, setDevirYolcuOdemeleri] = useState<Record<number, string>>({});

  const [operasyonNotlari, setOperasyonNotlari] = useState<OperasyonNotu[]>([]);
  const [yeniNotMetni, setYeniNotMetni] = useState<string>("");
  const [ceviriTutar, setCeviriTutar] = useState<string>("100");
  const [ceviriBirim, setCeviriBirim] = useState<"USD" | "SAR" | "TRY">("USD");
  const [hesapEkran, setHesapEkran] = useState<string>("0");
  const [hesapOnceki, setHesapOnceki] = useState<number | null>(null);
  const [hesapIslem, setHesapIslem] = useState<string | null>(null);
  const [hesapYeniGiris, setHesapYeniGiris] = useState<boolean>(false);

  const hesapTusBas = (tus: string) => {
    titresimVer(8);
    if (tus === "C") {
      setHesapEkran("0");
      setHesapOnceki(null);
      setHesapIslem(null);
      setHesapYeniGiris(false);
      return;
    }
    if (tus === "⌫") {
      if (hesapYeniGiris) return;
      setHesapEkran((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
      return;
    }
    if (["+", "-", "×", "÷"].includes(tus)) {
      const mevcut = Number(hesapEkran);
      if (hesapOnceki !== null && hesapIslem && !hesapYeniGiris) {
        const sonuc =
          hesapIslem === "+"
            ? hesapOnceki + mevcut
            : hesapIslem === "-"
            ? hesapOnceki - mevcut
            : hesapIslem === "×"
            ? hesapOnceki * mevcut
            : mevcut !== 0
            ? hesapOnceki / mevcut
            : 0;
        const formatli = String(Number(sonuc.toFixed(6)));
        setHesapEkran(formatli);
        setHesapOnceki(Number(formatli));
      } else {
        setHesapOnceki(mevcut);
      }
      setHesapIslem(tus);
      setHesapYeniGiris(true);
      return;
    }
    if (tus === "=") {
      if (hesapOnceki === null || !hesapIslem) return;
      const mevcut = Number(hesapEkran);
      const sonuc =
        hesapIslem === "+"
          ? hesapOnceki + mevcut
          : hesapIslem === "-"
          ? hesapOnceki - mevcut
          : hesapIslem === "×"
          ? hesapOnceki * mevcut
          : mevcut !== 0
          ? hesapOnceki / mevcut
          : 0;
      setHesapEkran(String(Number(sonuc.toFixed(6))));
      setHesapOnceki(null);
      setHesapIslem(null);
      setHesapYeniGiris(true);
      return;
    }
    if (tus === ".") {
      if (hesapYeniGiris) {
        setHesapEkran("0.");
        setHesapYeniGiris(false);
        return;
      }
      if (!hesapEkran.includes(".")) setHesapEkran(hesapEkran + ".");
      return;
    }
    if (hesapYeniGiris || hesapEkran === "0") {
      setHesapEkran(tus);
      setHesapYeniGiris(false);
    } else if (hesapEkran.length < 14) {
      setHesapEkran(hesapEkran + tus);
    }
  };

  const [testOzellikleri, setTestOzellikleri] = useState<boolean>(false);

  const testOzellikleriDegistir = () => {
    titresimVer(12);
    const yeni = !testOzellikleri;
    setTestOzellikleri(yeni);
    localStorage.setItem("nurusiyah_test_ozellikleri_v1", yeni ? "1" : "0");
    window.dispatchEvent(new Event("ns:test-modu-degisti"));
    setYedekMesaji(
      yeni
        ? "Test & geliştirici özellikleri açıldı."
        : "Test & geliştirici özellikleri kapatıldı."
    );
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const ornekDenemeYolculariEkle = (adet: number) => {
    const hedefTur = turlar[0];
    if (!hedefTur) return;
    const adHavuzu = [
      "AHMET",
      "MEHMET",
      "FATMA",
      "AYŞE",
      "MUSTAFA",
      "ZEYNEP",
      "HASAN",
      "HATİCE",
      "İBRAHİM",
      "EMİNE",
    ];
    const soyadHavuzu = ["YILMAZ", "KAYA", "DEMİR", "ŞAHİN", "ÇELİK"];
    const uretilenler: Umreci[] = Array.from({ length: adet }).map((_, i) => {
      const ad = adHavuzu[i % adHavuzu.length];
      const soyad = soyadHavuzu[Math.floor(i / 2) % soyadHavuzu.length];
      const kadinMi = ["FATMA", "AYŞE", "ZEYNEP", "HATİCE", "EMİNE"].includes(ad);
      const odaTipi: Umreci["odaTipi"] =
        i % 3 === 0 ? "2 Kişilik" : i % 3 === 1 ? "3 Kişilik" : "4 Kişilik";
      const tutar =
        odaTipi === "2 Kişilik"
          ? hedefTur.fiyat2Li
          : odaTipi === "3 Kişilik"
          ? hedefTur.fiyat3Lu
          : hedefTur.fiyat4Lu;

      return {
        id: yeniId(),
        adSoyad: `${ad} ${soyad} (TEST)`,
        tcNo: `10000000${String(100 + i).slice(-3)}`,
        telefon: `0532 000 ${String(1000 + i).slice(-4)}`,
        turId: hedefTur.id,
        odaTipi,
        yolcuTipi: "Yetişkin",
        hocaMi: false,
        referansKisiMi: false,
        ucretsizMi: false,
        indirimUsd: 0,
        referansHoca: "",
        pasaportNo: `U99${String(100000 + i).slice(-6)}`,
        dogumTarihi: "1985-05-15",
        cinsiyet: kadinMi ? "Kadın" : "Erkek",
        uyruk: "TR",
        pasaportVerilisTarihi: "2023-03-10",
        pasaportGecerlilikTarihi: "2033-03-10",
        pasaportTeslim: true,
        vizeDurumu: i % 2 === 0 ? "Onaylandı" : "Bekliyor",
        pnrKodu: "TESTPNR",
        toplamTutar: tutar,
        odenenTutar: i % 2 === 0 ? tutar : 0,
      };
    });

    setUmreciler((prev) => [...uretilenler, ...prev]);
    setYedekMesaji(`"${hedefTur.ad}" turuna ${adet} deneme yolcusu eklendi.`);
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const ornekDenemeYolculariniSil = () => {
    const kalanlar = umreciler.filter((u) => !u.adSoyad.endsWith("(TEST)"));
    const silinenSayi = umreciler.length - kalanlar.length;
    setUmreciler(kalanlar);
    setYedekMesaji(`${silinenSayi} test yolcusu temizlendi.`);
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const [kayitliPin, setKayitliPin] = useState<string>("");
  const [ekranKilitli, setEkranKilitli] = useState<boolean>(false);
  const [cikisUyarisiGoster, setCikisUyarisiGoster] = useState<boolean>(false);
  const sonGeriBasmaZamaniRef = useRef<number>(0);
  const cikisUyariZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geriIsleyiciRef = useRef<() => void>(() => {});
  const [pinGiris, setPinGiris] = useState<string>("");
  const [yeniPinInput, setYeniPinInput] = useState<string>("");

  const [hizliAramaAcik, setHizliAramaAcik] = useState<boolean>(false);
  // Arama kapanınca sonuçlar, kutu toplanana kadar (ns-arama-kutu süresi) çizili kalır
  const [aramaGovdesi, setAramaGovdesi] = useState<boolean>(false);
  if (hizliAramaAcik && !aramaGovdesi) setAramaGovdesi(true);
  useEffect(() => {
    if (hizliAramaAcik || !aramaGovdesi) return;
    const id = setTimeout(() => setAramaGovdesi(false), 420);
    return () => clearTimeout(id);
  }, [hizliAramaAcik, aramaGovdesi]);
  const [hizliAramaSorgu, setHizliAramaSorgu] = useState<string>("");
  const [seciliAramaIndeks, setSeciliAramaIndeks] = useState<number>(-1);
  const [kasaAramaListesi, setKasaAramaListesi] = useState<Islem[]>([]);

  const [yedekMesaji, setYedekMesaji] = useState<string>("");
  const [electronMu, setElectronMu] = useState<boolean>(false);
  // Bilgisayar: kurulu uygulama ya da fareli tarayıcı (tablet ve telefon değil)
  const [bilgisayarMi, setBilgisayarMi] = useState<boolean>(false);

  const [usdKur, setUsdKur] = useState<number>(34.5);
  const [sarKur, setSarKur] = useState<number>(9.2);
  const [kurGuncelleniyor, setKurGuncelleniyor] = useState<boolean>(false);

  const [turlar, setTurlar] = useState<TurPaketi[]>(VARSAYILAN_TURLAR);
  const [silinenTurlar, setSilinenTurlar] = useState<TurPaketi[]>([]);
  const [umreciler, setUmreciler] = useState<Umreci[]>([]);
  const [onKayitlar, setOnKayitlar] = useState<OnKayit[]>([]);
  // Yolcu formuna aktarılan, kaydı henüz tamamlanmamış ön kayıt
  const [aktarilanOnKayit, setAktarilanOnKayit] = useState<AktarilanOnKayit | null>(null);
  // Bulut ilk kez okunmadan yapılan ön kayıtlar, okuma gelince silinmesin diye işaretlenir
  const onKayitBekliyorRef = useRef<boolean>(false);

  const [bulutDurumu, setBulutDurumu] = useState<string>("Bağlanıyor...");
  const [sablonYenileKey, setSablonYenileKey] = useState<number>(0);
  const [odalamaHaritasi, setOdalamaHaritasi] = useState<
    Record<string, OdaKarti[]>
  >({});
  const [kilitliOdalarHaritasi, setKilitliOdalarHaritasi] = useState<
    Record<string, Record<number, boolean>>
  >({});
  const odalamaHaritasiRef = useRef<Record<string, OdaKarti[]>>({});
  const kilitliOdalarHaritasiRef = useRef<
    Record<string, Record<number, boolean>>
  >({});
  const [guncellemeBilgisi, setGuncellemeBilgisi] =
    useState<GuncellemeBilgisi | null>(null);
  const [guncellemeModaliAcik, setGuncellemeModaliAcik] = useState<boolean>(false);
  const [surumKontrolEdiliyor, setSurumKontrolEdiliyor] = useState<boolean>(false);
  const [ekranGenisligi, setEkranGenisligi] = useState<number>(1024);

  const bulutIlkOkumaTamamRef = useRef<boolean>(false);
  const uzaktanGuncelleniyorRef = useRef<boolean>(false);
  const sonKayitZamaniRef = useRef<number>(0);
  const kayitBekleyenOdalamaRef = useRef<boolean>(false);
  // --- Bulut çakışma / bekleyen kayıt koruması (v1.6.0) ---
  // bekleyenKayitRef: buluta gönderilemeyen (ya da gönderilmekte olan) bir değişiklik var mı?
  //   true iken otomatik okuma buluttaki veriyi EKRANA UYGULAMAZ, önce bu cihazdakini gönderir.
  // bulutTabanRef / bulutZamaniRef: bu cihazın buluttan en son gördüğü veri ve onun updated_at'i.
  //   Yazarken "bulut hâlâ bu zamanda mı?" diye bakılır; değilse araya başka cihaz girmiştir
  //   ve iki taraf lib/bulutBirlestir.ts ile birleştirilir.
  const bekleyenKayitRef = useRef<boolean>(false);
  const bulutTabanRef = useRef<Record<string, unknown> | null>(null);
  const bulutZamaniRef = useRef<string | null>(null);
  const yazmaKuyruguRef = useRef<Promise<void>>(Promise.resolve());
  const kuyruktakiYazmaRef = useRef<number>(0);
  const buluttanCekRef = useRef<(ilkAcilis?: boolean, zorla?: boolean) => Promise<void>>(
    async () => {}
  );
  const kurKayitZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const aktifHexRenk =
    vurguRengi === "emerald"
      ? "#2A9D7C"
      : vurguRengi === "sapphire"
      ? "#4B7EA8"
      : vurguRengi === "crimson"
      ? "#B85C5C"
      : vurguRengi === "monochrome"
      ? koyuTema
        ? "#E4E4E7"
        : "#3F3F46"
      : vurguRengi === "amethyst"
      ? "#8F79B8"
      : vurguRengi === "turquoise"
      ? "#2E9AA6"
      : "#DFB468";

  const koyuArkaPlanLogoRengi = aktifHexRenk;

  const uyumluLogoRengi =
    vurguRengi === "emerald"
      ? koyuTema
        ? "#34D399"
        : "#1F7A60"
      : vurguRengi === "sapphire"
      ? koyuTema
        ? "#60A5FA"
        : "#365E80"
      : vurguRengi === "crimson"
      ? koyuTema
        ? "#E08A8A"
        : "#964646"
      : vurguRengi === "monochrome"
      ? koyuTema
        ? "#E4E4E7"
        : "#27272A"
      : vurguRengi === "amethyst"
      ? koyuTema
        ? "#B4A2D6"
        : "#6F589C"
      : vurguRengi === "turquoise"
      ? koyuTema
        ? "#5EEAD4"
        : "#1E7882"
      : koyuTema
      ? "#DFB468"
      : "#C59B52";

  const suAnkiSekmeIndex = Math.max(
    0,
    (sekmeSirasi as readonly string[]).indexOf(aktifSekme)
  );

  // Mobil arama kutusu açılınca ekranın iki yanında eşit boşluk kalacak şekilde genişler.
  // Genişlik ve sağ kenar doğrudan stile yazılır; CSS geçişi (ns-arama-kutu) bunu yumuşak animasyonla yapar.
  useLayoutEffect(() => {
    const kutu = mobilAramaRef.current;
    if (!kutu) return;
    const sifirla = () => {
      kutu.style.width = "";
      kutu.style.right = "";
    };
    if (!hizliAramaAcik) {
      sifirla();
      return;
    }
    const yerlestir = () => {
      const kap = kutu.parentElement;
      if (!kap) return;
      const ekran = window.innerWidth;
      const KENAR = 12;
      const genislik = Math.min(ekran - 2 * KENAR, 520);
      const solKenar = (ekran - genislik) / 2;
      const kapSag = kap.getBoundingClientRect().right;
      kutu.style.width = `${genislik}px`;
      kutu.style.right = `${kapSag - (solKenar + genislik)}px`;
      kutu.style.setProperty("--arama-en", `${genislik - 2}px`);
    };
    yerlestir();
    window.addEventListener("resize", yerlestir);
    return () => window.removeEventListener("resize", yerlestir);
  }, [hizliAramaAcik]);

  const pagerPozisyonuUygula = useCallback(
    (deltaX: number, animasyonlu: boolean) => {
      const el = pagerTrackRef.current;
      if (!el) return;
      const efektKullan = animasyonlu && animasyonAktif;
      el.style.transition = efektKullan
        ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      // Sayfa kayarken yan oklar kartların altında kalır (globals.css > data-kayiyor)
      if (kaymaBittiRef.current) clearTimeout(kaymaBittiRef.current);
      if (efektKullan || deltaX !== 0) {
        el.dataset.kayiyor = "";
        if (deltaX === 0) {
          kaymaBittiRef.current = setTimeout(() => delete el.dataset.kayiyor, 340);
        }
      } else {
        delete el.dataset.kayiyor;
      }
      const hedefX = -suAnkiSekmeIndex * ekranGenisligi + deltaX;
      el.style.transform = `translate3d(${hedefX}px, 0, 0)`;
      altGostergeRef.current?.(suAnkiSekmeIndex - deltaX / ekranGenisligi, efektKullan);
    },
    [suAnkiSekmeIndex, ekranGenisligi, animasyonAktif]
  );

  const panelPozisyonuUygula = useCallback(
    (x: number, animasyonlu: boolean) => {
      const efektKullan = animasyonlu && animasyonAktif;
      const gecis = efektKullan
        ? "transform 320ms cubic-bezier(0.18, 0.89, 0.32, 1.08)"
        : "none";
      if (kulpRef.current) {
        kulpRef.current.style.transition = gecis;
        kulpRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      if (asideRef.current) {
        asideRef.current.style.transition = gecis;
        asideRef.current.style.transform = `translate3d(${x - PANEL_GENISLIK}px, 0, 0)`;
      }
    },
    [animasyonAktif]
  );

  const acilisGosterRef = useRef<boolean>(true);
  useEffect(() => {
    acilisGosterRef.current = acilisGoster;
  }, [acilisGoster]);

  useEffect(() => {
    pagerPozisyonuUygula(0, !acilisGosterRef.current);
  }, [pagerPozisyonuUygula]);

  useEffect(() => {
    panelPozisyonuUygula(
      menuAcik ? PANEL_GENISLIK : 0,
      !acilisGosterRef.current
    );
  }, [menuAcik, panelPozisyonuUygula]);

  useEffect(() => {
    const genislikGuncelle = () => {
      if (typeof window !== "undefined") {
        setEkranGenisligi(window.innerWidth);
      }
    };
    genislikGuncelle();
    window.addEventListener("resize", genislikGuncelle);
    return () => window.removeEventListener("resize", genislikGuncelle);
  }, []);

  useEffect(() => {
    if (!yuklendi || !acilisGoster) return;
    const yedekKapat = setTimeout(
      () => setAcilisGoster(false),
      animasyonAktif ? 1050 : 180
    );
    return () => clearTimeout(yedekKapat);
  }, [yuklendi, acilisGoster, animasyonAktif]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.style.fontSize =
        yaziBoyutu === "kucuk"
          ? "14.5px"
          : yaziBoyutu === "buyuk"
          ? "17.5px"
          : yaziBoyutu === "rahat"
          ? "18.5px"
          : "16px";
      root.classList.remove("ns-font-buyuk", "ns-font-rahat");
      if (yaziBoyutu === "buyuk") root.classList.add("ns-font-buyuk");
      if (yaziBoyutu === "rahat") root.classList.add("ns-font-rahat");
    }
  }, [yaziBoyutu]);

  const titresimVer = useCallback(
    (kalip: number | number[] = 18) => {
      if (!titresimAktif) return;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(kalip);
        } catch {
          // Titreşimi desteklemeyen cihaz/tarayıcılarda hata vermesi normaldir; bilerek sessiz bırakıldı.
        }
      }
    },
    [titresimAktif]
  );

  const durumuUygula = (hedef: NavigasyonDurumu) => {
    setAktifSekme(hedef.sekme);
    setSeciliTurDetayId(hedef.turDetayId);
    setTurAltSekme(hedef.turAlt);
    setKasaAltSekme(hedef.kasaAlt);
    setUmreciAnaMod(hedef.umreciMod);
    setYeniAltSekme(hedef.yeniAlt || "tur");
    setAyarlarAltSekme(hedef.ayarlarAlt);
    setUmreciEksikFiltresi(hedef.eksikFiltre);
    setOnKayitAcik(false); // Başka bir yere gidilince Ön Kayıt kapanır
    setZiyaretEdilenSekmeler((prev) =>
      prev.includes(hedef.sekme) ? prev : [...prev, hedef.sekme]
    );
  };

  const navigasyonKaydet = useCallback((kismi: Partial<NavigasyonDurumu>) => {
    setOnKayitAcik(false);
    setNavGecmis((prev) => {
      const mevcut = prev.yigin[prev.indeks] || {
        sekme: "genel-bakis",
        turDetayId: null,
        turAlt: "aktif" as const,
        kasaAlt: "rapor" as const,
        umreciMod: "liste" as const,
        yeniAlt: "tur" as const,
        ayarlarAlt: "menu" as const,
        eksikFiltre: false,
      };
      const yeniDurum: NavigasyonDurumu = {
        ...mevcut,
        ...kismi,
      };

      if (
        mevcut.sekme === yeniDurum.sekme &&
        mevcut.turDetayId === yeniDurum.turDetayId &&
        mevcut.turAlt === yeniDurum.turAlt &&
        mevcut.kasaAlt === yeniDurum.kasaAlt &&
        mevcut.umreciMod === yeniDurum.umreciMod &&
        mevcut.yeniAlt === yeniDurum.yeniAlt &&
        mevcut.ayarlarAlt === yeniDurum.ayarlarAlt &&
        mevcut.eksikFiltre === yeniDurum.eksikFiltre
      ) {
        return prev;
      }

      durumuUygula(yeniDurum);
      const kesilmis = prev.yigin.slice(0, prev.indeks + 1);
      const yeniYigin = [...kesilmis, yeniDurum].slice(-40);
      return {
        yigin: yeniYigin,
        indeks: yeniYigin.length - 1,
      };
    });
  }, []);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- This callback intentionally closes overlays as an event handler.
  const acikArayuzKapatildiMi = useCallback((): boolean => {
    if (hizliAramaAcik) {
      setHizliAramaAcik(false);
      titresimVer(10);
      return true;
    }
    if (menuAcik) {
      setMenuAcik(false);
      titresimVer(10);
      return true;
    }
    if (devirSihirbaziAcik) {
      setDevirSihirbaziAcik(false);
      titresimVer(10);
      return true;
    }
    if (typeof window !== "undefined") {
      const kapatmaOlayi = new CustomEvent("ns:geri-kapat-liste", {
        cancelable: true,
      });
      const listeKapandi = !window.dispatchEvent(kapatmaOlayi);
      if (listeKapandi) {
        titresimVer(10);
        return true;
      }
      const acikOverlay = document.querySelector<HTMLElement>(
        "[data-ns-modal-backdrop='true'], .fixed.inset-0.z-50, .fixed.inset-0.z-\\[999\\], .fixed.inset-0.z-\\[9999\\]"
      );
      if (acikOverlay) {
        acikOverlay.click();
        titresimVer(10);
        return true;
      }
    }
    // Ön Kayıt da Ara gibi yalnızca kapanır; geri geçmişinde yeri yoktur
    if (onKayitAcik) {
      setOnKayitAcik(false);
      titresimVer(10);
      return true;
    }
    return false;
  }, [hizliAramaAcik, menuAcik, devirSihirbaziAcik, onKayitAcik, titresimVer]);

  const geriGit = useCallback(() => {
    if (acikArayuzKapatildiMi()) return;

    setNavGecmis((prev) => {
      if (prev.indeks <= 0) return prev;
      titresimVer(12);

      const mevcut = prev.yigin[prev.indeks];
      const onceki = prev.yigin[prev.indeks - 1];

      if (
        mevcut &&
        mevcut.sekme === "ayarlar" &&
        mevcut.ayarlarAlt !== "menu" &&
        onceki &&
        onceki.sekme !== "ayarlar"
      ) {
        const menuDurumu: NavigasyonDurumu = { ...mevcut, ayarlarAlt: "menu" };
        durumuUygula(menuDurumu);
        const yeniYigin = [...prev.yigin.slice(0, prev.indeks), menuDurumu];
        return {
          yigin: yeniYigin,
          indeks: prev.indeks,
        };
      }

      const yeniIndeks = prev.indeks - 1;
      const hedef = prev.yigin[yeniIndeks];
      if (hedef) {
        durumuUygula(hedef);
      }
      return {
        yigin: prev.yigin,
        indeks: yeniIndeks,
      };
    });
  }, [acikArayuzKapatildiMi, titresimVer]);

  // Her render'da en güncel ekran durumunu ref içine yazar (Stale Closure imkansız hale gelir)
  // eslint-disable-next-line react-hooks/refs -- Native back listeners need the latest render's handler.
  geriIsleyiciRef.current = () => {
    if (!ekranKilitli) {
      if (acikArayuzKapatildiMi()) {
        setCikisUyarisiGoster(false);
        return;
      }

      if (gecmisIndeks > 0) {
        setCikisUyarisiGoster(false);
        geriGit();
        return;
      }

      if (aktifSekme === "turlar" && seciliTurDetayId !== null) {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ turDetayId: null });
        titresimVer(10);
        return;
      }

      if (aktifSekme === "ayarlar" && ayarlarAltSekme !== "menu") {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ ayarlarAlt: "menu" });
        titresimVer(10);
        return;
      }

      if (aktifSekme === "umreciler" && (umreciEksikFiltresi || umreciAnaMod !== "liste")) {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({ umreciMod: "liste", eksikFiltre: false });
        titresimVer(10);
        return;
      }

      if (aktifSekme !== acilisSekmesi && aktifSekme !== "genel-bakis") {
        setCikisUyarisiGoster(false);
        navigasyonKaydet({
          sekme: acilisSekmesi || "genel-bakis",
          turDetayId: null,
          ayarlarAlt: "menu",
          umreciMod: "liste",
          eksikFiltre: false,
        });
        titresimVer(10);
        return;
      }
    }

    const simdi = Date.now();
    if (simdi - sonGeriBasmaZamaniRef.current < 2000) {
      if (cikisUyariZamanlayiciRef.current) {
        clearTimeout(cikisUyariZamanlayiciRef.current);
      }
      setCikisUyarisiGoster(false);

      import("@capacitor/app")
        .then(({ App }) => {
          App.exitApp();
        })
        .catch(() => {
          if (typeof window !== "undefined") window.close();
        });
      return;
    }

    sonGeriBasmaZamaniRef.current = simdi;
    setCikisUyarisiGoster(true);
    titresimVer(15);

    if (cikisUyariZamanlayiciRef.current) {
      clearTimeout(cikisUyariZamanlayiciRef.current);
    }
    cikisUyariZamanlayiciRef.current = setTimeout(() => {
      setCikisUyarisiGoster(false);
    }, 2000);
  };

  useEffect(() => {
    let iptalEdildi = false;
    let capacitorListenerTemizle: (() => Promise<void>) | null = null;
    let webPopstateTemizle: (() => void) | null = null;

    const geriDinleyiciKur = async () => {
      try {
        const [{ Capacitor }, { App }] = await Promise.all([
          import("@capacitor/core"),
          import("@capacitor/app"),
        ]);

        if (iptalEdildi) return;

        if (Capacitor.isNativePlatform()) {
          const handle = await App.addListener("backButton", () => {
            geriIsleyiciRef.current();
          });

          if (iptalEdildi) {
            await handle.remove();
          } else {
            capacitorListenerTemizle = () => handle.remove();
          }
          return;
        }
      } catch (hata) {
        hataKaydet("Android geri tuşu dinleyicisi kurulamadı (web/Electron ortamında normaldir)", hata);
      }

      if (!iptalEdildi && typeof window !== "undefined") {
        window.history.pushState({ nsRoot: true }, "", window.location.href);
        const onPopState = () => {
          window.history.pushState({ nsRoot: true }, "", window.location.href);
          geriIsleyiciRef.current();
        };
        window.addEventListener("popstate", onPopState);
        webPopstateTemizle = () => window.removeEventListener("popstate", onPopState);
      }
    };

    geriDinleyiciKur();

    return () => {
      iptalEdildi = true;
      if (capacitorListenerTemizle) {
        capacitorListenerTemizle().catch(() => {});
      }
      if (webPopstateTemizle) {
        webPopstateTemizle();
      }
      if (cikisUyariZamanlayiciRef.current) {
        clearTimeout(cikisUyariZamanlayiciRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent.toLowerCase();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Browser-only hydration state.
      setElectronMu(ua.includes("electron"));
      setBilgisayarMi(
        !/android|iphone|ipad/.test(ua) &&
          (ua.includes("electron") ||
            window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      );

      const kayitliBoyut = localStorage.getItem("nurusiyah_yazi_boyutu") as YaziBoyutuSecenegi;
      if (
        kayitliBoyut === "kucuk" ||
        kayitliBoyut === "orta" ||
        kayitliBoyut === "buyuk" ||
        kayitliBoyut === "rahat"
      ) {
        setYaziBoyutu(kayitliBoyut);
      }

      const kayitliTema = localStorage.getItem("nurusiyah_koyu_tema");
      if (kayitliTema === "true") setKoyuTema(true);

      const kayitliVurgu = localStorage.getItem("nurusiyah_vurgu_rengi") as VurguRengi;
      if (
        kayitliVurgu === "gold" ||
        kayitliVurgu === "emerald" ||
        kayitliVurgu === "sapphire" ||
        kayitliVurgu === "crimson" ||
        kayitliVurgu === "monochrome" ||
        kayitliVurgu === "amethyst" ||
        kayitliVurgu === "turquoise"
      ) {
        setVurguRengi(kayitliVurgu);
      }

      const kayitliGbStil = localStorage.getItem("nurusiyah_gb_stili") as GenelBakisStili;
      if (
        kayitliGbStil === "vitrin" ||
        kayitliGbStil === "minimal" ||
        kayitliGbStil === "aksiyon" ||
        kayitliGbStil === "finans" ||
        kayitliGbStil === "kompakt-kart" ||
        kayitliGbStil === "takvim-odakli"
      ) {
        setGenelBakisStili(kayitliGbStil);
      }

      const kayitliYanPanel = localStorage.getItem("nurusiyah_yan_panel") as YanPanelModu;
      if (
        kayitliYanPanel === "kapali" ||
        kayitliYanPanel === "menu" ||
        kayitliYanPanel === "notlar" ||
        kayitliYanPanel === "doviz" ||
        kayitliYanPanel === "rehber" ||
        kayitliYanPanel === "hesap"
      ) {
        setYanPanelModu(kayitliYanPanel);
      }

      const kayitliNotlar = localStorage.getItem("nurusiyah_op_notlar");
      if (kayitliNotlar) {
        try {
          setOperasyonNotlari(JSON.parse(kayitliNotlar));
        } catch (hata) {
          hataKaydet("Operasyon notları okunamadı", hata);
        }
      }

      const kayitliOtoYedekler = localStorage.getItem("nurusiyah_oto_yedekler_v1");
      if (kayitliOtoYedekler) {
        try {
          setOtomatikYedekler(JSON.parse(kayitliOtoYedekler));
        } catch (hata) {
          hataKaydet("Otomatik yedek listesi okunamadı", hata);
        }
      }
      if (localStorage.getItem("nurusiyah_devir_tamamlandi_v1") === "true") {
        setDevirTamamlandi(true);
      }

      const kayitliAnim = localStorage.getItem("nurusiyah_animasyon");
      if (kayitliAnim === "false") setAnimasyonAktif(false);

      const kayitliTitresim = localStorage.getItem("nurusiyah_titresim");
      if (kayitliTitresim === "false") setTitresimAktif(false);

      const kayitliHafiza = localStorage.getItem("nurusiyah_sekme_hafizasi_v1");
      if (kayitliHafiza) {
        try {
          setSekmeHafizasi((prev) => ({ ...prev, ...JSON.parse(kayitliHafiza) }));
        } catch (hata) {
          hataKaydet("Sekme hafızası okunamadı", hata);
        }
      }

      const kayitliMerkezMod = localStorage.getItem("nurusiyah_merkez_ekle_modu_v1");
      const baslangicMerkezMod = kayitliMerkezMod !== "klasik";
      setMerkezEkleModu(baslangicMerkezMod);
      if (localStorage.getItem("nurusiyah_yeni_duzen_popup_v1") !== "1") {
        setYeniDuzenPopupAcik(true);
      }

      const kayitliAcilis = localStorage.getItem("nurusiyah_acilis_sekme");
      const gecerliAcilis =
        kayitliAcilis && (baslangicMerkezMod || kayitliAcilis !== "yeni")
          ? kayitliAcilis
          : null;
      if (gecerliAcilis) {
        setAcilisSekmesi(gecerliAcilis);
        setAktifSekme(gecerliAcilis);
        setZiyaretEdilenSekmeler((prev) =>
          prev.includes(gecerliAcilis) ? prev : [...prev, gecerliAcilis]
        );
        setNavGecmis({
          yigin: [
            {
              sekme: gecerliAcilis,
              turDetayId: null,
              turAlt: "aktif",
              kasaAlt: "rapor",
              umreciMod: "liste",
              yeniAlt: "tur",
              ayarlarAlt: "menu",
              eksikFiltre: false,
            },
          ],
          indeks: 0,
        });
      }

      const kayitliDoviz = localStorage.getItem("nurusiyah_varsayilan_doviz") as
        | "USD"
        | "SAR"
        | "TL";
      if (kayitliDoviz === "USD" || kayitliDoviz === "SAR" || kayitliDoviz === "TL") {
        setVarsayilanDoviz(kayitliDoviz);
      }

      const kayitliTlGoster = localStorage.getItem("nurusiyah_tl_goster");
      if (kayitliTlGoster === "false") setTlKarsiligiGoster(false);

      const kayitliStil = localStorage.getItem("nurusiyah_alt_bar_stili") as AltBarStili;
      if (
        kayitliStil === "yuzen-kapsul" ||
        kayitliStil === "minimal-ada" ||
        kayitliStil === "klasik-serit" ||
        kayitliStil === "cam-kapsul" ||
        kayitliStil === "altin-serit"
      ) {
        setAltBarStili(kayitliStil);
      }

      const kayitliKurModlari = localStorage.getItem("nurusiyah_kur_modlari_v2");
      if (kayitliKurModlari) {
        try {
          setKurModlari((prev) => ({ ...prev, ...JSON.parse(kayitliKurModlari) }));
        } catch (hata) {
          hataKaydet("Kur modları okunamadı", hata);
        }
      }
      const kayitliSabitKurlar = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
      if (kayitliSabitKurlar) {
        try {
          const sk = JSON.parse(kayitliSabitKurlar);
          if (sk.usdKur) setUsdKur(Number(sk.usdKur));
          if (sk.sarKur) setSarKur(Number(sk.sarKur));
          if (sk.usdSarKur) setUsdSarKur(Number(sk.usdSarKur));
        } catch (hata) {
          hataKaydet("Sabit kurlar okunamadı", hata);
        }
      }

      if (localStorage.getItem("nurusiyah_test_ozellikleri_v1") === "1") {
        setTestOzellikleri(true);
      }

      const pin = localStorage.getItem("nurusiyah_pin_kodu") || "";
      if (pin.length === 4) {
        setKayitliPin(pin);
        setEkranKilitli(true);
      }

      setTemaHazir(true);
    }
  }, []);

  const otomatikYedekOlustur = useCallback(
    (manuelTetik = false) => {
      if (typeof window === "undefined") return;
      try {
        const bugunAnahtar = new Date().toISOString().slice(0, 10);
        const mevcutListe: OtomatikYedekNoktasi[] = JSON.parse(
          localStorage.getItem("nurusiyah_oto_yedekler_v1") || "[]"
        );

        if (!manuelTetik && mevcutListe.some((y) => y.id === bugunAnahtar)) {
          return;
        }

        const kasaVerisi = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
        const yeniNokta: OtomatikYedekNoktasi = {
          id: manuelTetik ? `${bugunAnahtar}-${Date.now()}` : bugunAnahtar,
          tarihEtiketi: new Date().toLocaleString("tr-TR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          zamanDamgasi: Date.now(),
          turSayisi: turlar.length,
          umreciSayisi: umreciler.length,
          veri: {
            turlar,
            silinenTurlar,
            umreciler,
            kasa: kasaVerisi,
            onKayitlar,
          },
        };

        const filtrelenmis = mevcutListe.filter((y) => y.id !== yeniNokta.id);
        const guncelListe = [yeniNokta, ...filtrelenmis].slice(0, 7);
        localStorage.setItem("nurusiyah_oto_yedekler_v1", JSON.stringify(guncelListe));
        setOtomatikYedekler(guncelListe);

        if (manuelTetik) {
          setYedekMesaji("Anlık yedek noktası oluşturuldu.");
          setTimeout(() => setYedekMesaji(""), 3000);
        }
      } catch (hata) {
        hataKaydet("Otomatik günlük yedek oluşturulamadı", hata);
      }
    },
    [turlar, silinenTurlar, umreciler, onKayitlar]
  );

  const otomatikYedekSil = (id: string) => {
    const guncel = otomatikYedekler.filter((y) => y.id !== id);
    setOtomatikYedekler(guncel);
    localStorage.setItem("nurusiyah_oto_yedekler_v1", JSON.stringify(guncel));
    setYedekMesaji("Yedek noktası silindi.");
    setTimeout(() => setYedekMesaji(""), 2500);
  };

  useEffect(() => {
    if (!acilisGoster && yuklendi && umreciler.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Start the backup after splash completes.
      otomatikYedekOlustur(false);
    }
  }, [acilisGoster, yuklendi, umreciler.length, otomatikYedekOlustur]);

  const hedefeOdakla = useCallback((secici: string) => {
    if (typeof document === "undefined") return;
    let deneme = 0;
    const bulVeVurgula = () => {
      const elemanlar = Array.from(document.querySelectorAll<HTMLElement>(secici));
      const gorunur = elemanlar.find((el) => el.offsetParent !== null) || elemanlar[0];
      if (gorunur) {
        gorunur.scrollIntoView({ behavior: "smooth", block: "center" });
        gorunur.classList.remove("ns-search-highlight");
        void gorunur.offsetWidth;
        gorunur.classList.add("ns-search-highlight");
        setTimeout(() => gorunur.classList.remove("ns-search-highlight"), 2300);
        return;
      }
      if (deneme < 8) {
        deneme++;
        setTimeout(bulVeVurgula, 120);
      }
    };
    setTimeout(bulVeVurgula, 180);
  }, []);

  const metinIleHedefeOdakla = useCallback(
    (arananMetin: string, hedefSekme?: string) => {
      if (typeof document === "undefined" || !arananMetin) return;
      const hedefNorm = trNormal(arananMetin);
      const hedefIdx = hedefSekme
        ? (sekmeSirasi as readonly string[]).indexOf(hedefSekme)
        : -1;
      let deneme = 0;

      const bulVeVurgula = () => {
        const aktifSayfa =
          hedefIdx >= 0 && pagerTrackRef.current?.children[hedefIdx]
            ? pagerTrackRef.current.children[hedefIdx]
            : document.body;

        const adaylar = Array.from(
          aktifSayfa.querySelectorAll<HTMLElement>(
            "button, h1, h2, h3, h4, p, span, label, th, td"
          )
        ).filter((el) => {
          if (el.offsetParent === null) return false;
          const metin = trNormal(el.textContent || "");
          return metin.includes(hedefNorm) && metin.length < 160;
        });

        adaylar.sort(
          (a, b) => (a.textContent?.length || 999) - (b.textContent?.length || 999)
        );
        const bulunan = adaylar[0];

        if (bulunan) {
          const hedefEl =
            bulunan.closest("tr") ||
            bulunan.closest("button") ||
            bulunan;
          const tabloSatiriMi = hedefEl.tagName === "TR";
          const animSinifi = tabloSatiriMi
            ? "ns-search-highlight"
            : "ns-text-pop-highlight";

          if (!tabloSatiriMi && getComputedStyle(hedefEl).display === "inline") {
            hedefEl.style.display = "inline-block";
          }

          hedefEl.scrollIntoView({ behavior: "smooth", block: "center" });
          hedefEl.classList.remove("ns-search-highlight", "ns-text-pop-highlight");
          void hedefEl.offsetWidth;
          hedefEl.classList.add(animSinifi);
          setTimeout(() => hedefEl.classList.remove(animSinifi), 1800);
          return;
        }

        if (deneme < 12) {
          deneme++;
          setTimeout(bulVeVurgula, 120);
        }
      };

      setTimeout(bulVeVurgula, 240);
    },
    [sekmeSirasi]
  );

  const altSekmeyeGit = useCallback((hedef: string) => {
    if (typeof window === "undefined") return;
    (window as unknown as { __nsBekleyenAltSekme?: string }).__nsBekleyenAltSekme = hedef;
    window.dispatchEvent(new CustomEvent("ns:alt-sekme-git", { detail: hedef }));
  }, []);

  const aramaPenceresiniAc = useCallback(() => {
    setHizliAramaSorgu("");
    setSeciliAramaIndeks(-1);
    setHizliAramaAcik(true);
    // State setter fonksiyonları hiç değişmez; burada yazılmaları sadece kuralı netleştirir.
  }, [setHizliAramaSorgu, setSeciliAramaIndeks, setHizliAramaAcik]);

  useEffect(() => {
    const tusDinle = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (hizliAramaAcik) {
          setHizliAramaAcik(false);
        } else {
          aramaPenceresiniAc();
        }
        return;
      }

      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        geriGit();
        return;
      }

      if (e.key === "Escape") {
        setHizliAramaAcik(false);
        if (menuAcik) setMenuAcik(false);
        else if (onKayitAcik && !hizliAramaAcik) setOnKayitAcik(false);
        return;
      }

      // Masaüstünde Yön Tuşlarıyla Sekme Geçişi (Sağ/Sol) ve Sayfa Kaydırma (Yukarı/Aşağı)
      if (
        (e.key === "ArrowRight" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowUp") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey
      ) {
        if (
          hizliAramaAcik ||
          menuAcik ||
          devirSihirbaziAcik ||
          ekranKilitli ||
          onKayitAcik ||
          (aktifSekme === "turlar" && seciliTurDetayId !== null)
        ) {
          return;
        }

        const aktifEl = document.activeElement as HTMLElement | null;
        if (
          aktifEl &&
          (aktifEl.tagName === "INPUT" ||
            aktifEl.tagName === "TEXTAREA" ||
            aktifEl.tagName === "SELECT" ||
            aktifEl.isContentEditable)
        ) {
          return;
        }

        const acikModal = document.querySelector(
          "[data-ns-modal-backdrop='true'], .fixed.inset-0.z-50, .fixed.inset-0.z-\\[999\\], .fixed.inset-0.z-\\[9999\\]"
        );
        if (acikModal) return;

        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          const aktifSayfa = pagerTrackRef.current?.children[suAnkiSekmeIndex] as
            | HTMLElement
            | undefined;
          if (aktifSayfa) {
            e.preventDefault();
            aktifSayfa.scrollBy({
              top: e.key === "ArrowDown" ? 140 : -140,
              behavior: "smooth",
            });
          }
          return;
        }

        if (e.key === "ArrowRight" && suAnkiSekmeIndex < sekmeSirasi.length - 1) {
          e.preventDefault();
          sekmeyeGecRef.current(sekmeSirasi[suAnkiSekmeIndex + 1]);
        } else if (e.key === "ArrowLeft" && suAnkiSekmeIndex > 0) {
          e.preventDefault();
          sekmeyeGecRef.current(sekmeSirasi[suAnkiSekmeIndex - 1]);
        }
      }
    };

    window.addEventListener("keydown", tusDinle);
    return () => window.removeEventListener("keydown", tusDinle);
  }, [
    onKayitAcik,
    menuAcik,
    hizliAramaAcik,
    devirSihirbaziAcik,
    ekranKilitli,
    seciliTurDetayId,
    suAnkiSekmeIndex,
    aktifSekme,
    sekmeSirasi,
    aramaPenceresiniAc,
    geriGit,
  ]);

  useEffect(() => {
    if (!yuklendi) return;
    const ua =
      typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
    if (ua.includes("electron")) {
      console.log("__NS_APP_READY__");
      return;
    }
    (async () => {
      try {
        const { Capacitor, registerPlugin } = await import("@capacitor/core");
        if (
          Capacitor.isNativePlatform() &&
          Capacitor.getPlatform() === "android"
        ) {
          const updater = registerPlugin<{
            confirmBundleReady(): Promise<void>;
          }>("AppUpdater");
          await updater.confirmBundleReady();
        }
      } catch (hata) {
        hataKaydet("Android hızlı güncelleme paketi onaylanamadı (web/Electron ortamında normaldir)", hata);
      }
    })();
  }, [yuklendi]);

  const surumKontrolEt = useCallback(async (manuelMi = false) => {
    if (manuelMi) setSurumKontrolEdiliyor(true);
    try {
      // 1. Önbelleksiz anlık GitHub Contents API (0 saniye gecikme), sorun olursa raw yedek
      let veri: GuncellemeBilgisi | null = null;
      try {
        const apiRes = await fetch(
          "https://api.github.com/repos/eymenkuru/umre-yonetim/contents/public/version.json?ref=main",
          { cache: "no-store" }
        );
        if (apiRes.ok) {
          const apiData: { content?: string } = await apiRes.json();
          if (apiData?.content) {
            const b64 = apiData.content.replace(/\s/g, "");
            const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            const jsonText = new TextDecoder("utf-8").decode(bytes);
            veri = JSON.parse(jsonText) as GuncellemeBilgisi;
          }
        }
      } catch (hata) {
        hataKaydet("GitHub API üzerinden sürüm bilgisi alınamadı, yedek adres denenecek", hata);
      }

      if (!veri) {
        const rawRes = await fetch(`${SURUM_KONTROL_URL}?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!rawRes.ok) return;
        veri = (await rawRes.json()) as GuncellemeBilgisi;
      }

      const ua =
        typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
      const isElectron = ua.includes("electron");

      if (!veri?.version || !yeniSurumVarMi(MEVCUT_SURUM, veri.version)) {
        if (manuelMi) {
          setYedekMesaji(`Uygulamanız güncel (v${MEVCUT_SURUM}).`);
          setTimeout(() => setYedekMesaji(""), 3500);
        }
        return;
      }

      // 2. Cihazın mevcut kabuk (native) sürümünü ve OTA desteğini oku
      let nativeVersion = MEVCUT_SURUM;
      let otaDestekli = false;

      if (isElectron) {
        try {
          const rtRes = await fetch("/__ns_runtime.json", { cache: "no-store" });
          if (rtRes.ok) {
            const rt = await rtRes.json();
            if (rt?.nativeVersion) nativeVersion = String(rt.nativeVersion);
            otaDestekli = Boolean(rt?.otaSupported);
          }
        } catch (hata) {
          hataKaydet("__ns_runtime.json okunamadı", hata);
        }
      } else {
        try {
          const { Capacitor, registerPlugin } = await import("@capacitor/core");
          if (
            Capacitor.isNativePlatform() &&
            Capacitor.getPlatform() === "android"
          ) {
            const updater = registerPlugin<{
              getRuntimeInfo(): Promise<{
                nativeVersion?: string;
                otaSupported?: boolean;
              }>;
            }>("AppUpdater");
            const rt = await updater.getRuntimeInfo();
            if (rt?.nativeVersion) nativeVersion = String(rt.nativeVersion);
            otaDestekli = Boolean(rt?.otaSupported);
          }
        } catch (hata) {
          hataKaydet("Android yerel sürüm bilgisi alınamadı (web/Electron ortamında normaldir)", hata);
        }
      }

      const minNative = veri.minNativeVersion || "0.0.0";
      const kabukYeterli = !yeniSurumVarMi(nativeVersion, minNative);

      // 3. GitHub Releases altındaki dosyaları doğrudan kontrol et
      const relRes = await fetch(
        "https://api.github.com/repos/eymenkuru/umre-yonetim/releases/tags/latest-apk",
        { cache: "no-store" }
      );
      if (!relRes.ok) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} güncelleme paketi henüz yayınlanmadı, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      const relData: {
        assets?: {
          name?: string;
          size?: number;
          browser_download_url?: string;
          digest?: string;
        }[];
      } = await relRes.json();
      const assets = Array.isArray(relData?.assets) ? relData.assets : [];

      const bundleAdi = `web-bundle-${veri.version}.zip`;
      const bundleAsset = assets.find((a) => a.name === bundleAdi);

      // Hızlı güncelleme paketi hazırsa beklemeden hemen aç
      if (otaDestekli && kabukYeterli && bundleAsset) {
        const apiSha =
          typeof bundleAsset.digest === "string" &&
          bundleAsset.digest.startsWith("sha256:")
            ? bundleAsset.digest.slice(7)
            : "";

        setGuncellemeBilgisi({
          ...veri,
          updateType: "bundle",
          bundleUrl:
            bundleAsset.browser_download_url ||
            veri.bundleUrl ||
            `https://github.com/eymenkuru/umre-yonetim/releases/download/latest-apk/${bundleAdi}`,
          bundleSize: bundleAsset.size || veri.bundleSize || 0,
          bundleSha256: veri.bundleSha256 || apiSha || "",
        });
        setGuncellemeModaliAcik(true);
        return;
      }

      // Paket henüz Release'e düşmediyse veya tam paket gerekiyorsa Actions durumunu kontrol et
      const runRes = await fetch(
        "https://api.github.com/repos/eymenkuru/umre-yonetim/actions/runs?branch=main&per_page=5",
        { cache: "no-store" }
      );
      if (runRes.ok) {
        const runData: {
          workflow_runs?: { status?: string; conclusion?: string | null }[];
        } = await runRes.json();
        const runs = Array.isArray(runData?.workflow_runs)
          ? runData.workflow_runs
          : [];
        const derlemeDevamEdiyor = runs.some(
          (r) => r.status === "queued" || r.status === "in_progress"
        );
        if (derlemeDevamEdiyor) {
          if (manuelMi) {
            setYedekMesaji(
              `Yeni sürüm (v${veri.version}) şu an hazırlanıyor, biraz sonra tekrar deneyin.`
            );
            setTimeout(() => setYedekMesaji(""), 4000);
          }
          return;
        }
      }

      // Hızlı paket bekleniyordu ama henüz oluşmamışsa
      if (otaDestekli && kabukYeterli && !bundleAsset) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} hızlı güncelleme paketi henüz hazır değil, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      // Tam paket (Native .exe / .apk) kontrolü
      const hedefUrl = isElectron ? veri.exeUrl : veri.apkUrl;
      if (!hedefUrl) {
        if (manuelMi) {
          setYedekMesaji(`Uygulamanız güncel (v${MEVCUT_SURUM}).`);
          setTimeout(() => setYedekMesaji(""), 3500);
        }
        return;
      }

      const dosyaAdiBul = (u?: string) => {
        if (!u) return "";
        try {
          return decodeURIComponent(
            new URL(u).pathname.split("/").pop() || ""
          );
        } catch {
          return "";
        }
      };

      const assetAdlari = new Set(assets.map((a) => String(a.name || "")));
      const hedefDosyaAdi = dosyaAdiBul(hedefUrl);
      const exeDosyaAdi = dosyaAdiBul(veri.exeUrl);
      const hedefVarMi = Boolean(
        hedefDosyaAdi && assetAdlari.has(hedefDosyaAdi)
      );
      const surumDogrulamaGerekli =
        !hedefDosyaAdi.includes(veri.version) &&
        Boolean(exeDosyaAdi && exeDosyaAdi.includes(veri.version));
      const surumDosyasiVarMi =
        !surumDogrulamaGerekli || assetAdlari.has(exeDosyaAdi);

      if (!hedefVarMi || !surumDosyasiVarMi) {
        if (manuelMi) {
          setYedekMesaji(
            `v${veri.version} kurulum paketi henüz hazır değil, biraz sonra tekrar deneyin.`
          );
          setTimeout(() => setYedekMesaji(""), 4000);
        }
        return;
      }

      setGuncellemeBilgisi({ ...veri, updateType: "native" });
      setGuncellemeModaliAcik(true);
    } catch {
      if (manuelMi) {
        setYedekMesaji("Güncelleme sunucusuna ulaşılamadı.");
        setTimeout(() => setYedekMesaji(""), 3500);
      }
    } finally {
      if (manuelMi) setSurumKontrolEdiliyor(false);
    }
  }, []);

  useEffect(() => {
    if (acilisGoster) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Check the app version after splash completes.
    surumKontrolEt(false);
  }, [acilisGoster, surumKontrolEt]);

  // Bekleyen (buluta gidemeyen) kaydı, uygulama kapanıp açılsa da hatırlamak için.
  const bekleyenKaydiSakla = () => {
    try {
      localStorage.setItem(
        BEKLEYEN_KAYIT_ANAHTARI,
        JSON.stringify({ taban: bulutTabanRef.current, zaman: bulutZamaniRef.current })
      );
    } catch (hata) {
      // Yer kalmadıysa en azından "bekleyen kayıt var" bilgisini sakla
      // (taban olmadan birleştirmede hiçbir kayıt silinmez, iki taraf da korunur).
      hataKaydet("Bekleyen kayıt bilgisi tam saklanamadı", hata);
      try {
        localStorage.setItem(
          BEKLEYEN_KAYIT_ANAHTARI,
          JSON.stringify({ taban: null, zaman: null })
        );
      } catch (hata2) {
        hataKaydet("Bekleyen kayıt bilgisi saklanamadı", hata2);
      }
    }
  };

  // Buluta yazmalar sırayla yapılır: aynı anda iki yazma birbirini ezmesin.
  const bulutaYaz = async (
    gTurlar: TurPaketi[],
    gSilinen: TurPaketi[],
    gUmreciler: Umreci[],
    gKasa?: unknown[],
    gSablonlar?: unknown[],
    gOdalama?: Record<string, OdaKarti[]>,
    gKilitler?: Record<string, Record<number, boolean>>
  ): Promise<void> => {
    // eslint-disable-next-line react-hooks/purity -- Yanlış alarm: bu fonksiyon ekran çizilirken değil, kayıt anında çağrılır.
    sonKayitZamaniRef.current = Date.now();
    if (!bulutIlkOkumaTamamRef.current) return;
    bekleyenKayitRef.current = true;
    kuyruktakiYazmaRef.current += 1;
    const is = yazmaKuyruguRef.current
      .then(() =>
        bulutaYazSirali(gTurlar, gSilinen, gUmreciler, gKasa, gSablonlar, gOdalama, gKilitler)
      )
      .finally(() => {
        kuyruktakiYazmaRef.current -= 1;
      });
    yazmaKuyruguRef.current = is.catch(() => {});
    return is;
  };

  const bulutaYazSirali = async (
    gTurlar: TurPaketi[],
    gSilinen: TurPaketi[],
    gUmreciler: Umreci[],
    gKasa?: unknown[],
    gSablonlar?: unknown[],
    gOdalama?: Record<string, OdaKarti[]>,
    gKilitler?: Record<string, Record<number, boolean>>
  ) => {
    setBulutDurumu("Kaydediliyor...");
    const kasaVerisi =
      gKasa || JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const sablonVerisi =
      gSablonlar ??
      JSON.parse(localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]");

    let kurModlariVerisi = {
      usdTrySabit: false,
      sarTrySabit: false,
      usdSarSabit: false,
    };
    let sabitKurlarVerisi: {
      usdKur?: number;
      sarKur?: number;
      usdSarKur?: number;
    } = {};
    let kalemAdetVerisi: Record<string, number> = {};
    try {
      const hamMod = localStorage.getItem("nurusiyah_kur_modlari_v2");
      if (hamMod) {
        kurModlariVerisi = { ...kurModlariVerisi, ...JSON.parse(hamMod) };
      }
      const hamSabit = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
      if (hamSabit) sabitKurlarVerisi = JSON.parse(hamSabit);
      const hamAdet = localStorage.getItem("nurusiyah_kalem_adet_v1");
      if (hamAdet) {
        const parsedAdet = JSON.parse(hamAdet);
        if (parsedAdet && typeof parsedAdet === "object") {
          kalemAdetVerisi = parsedAdet;
        }
      }
    } catch (hata) {
      hataKaydet("Buluta yazarken yerel kur ayarları okunamadı", hata);
    }

    const hamOdalama = gOdalama ?? odalamaHaritasiRef.current;
    const odalamaVerisi: Record<string, OdaKarti[]> = {};
    Object.entries(hamOdalama || {}).forEach(([turIdKey, liste]) => {
      if (!Array.isArray(liste)) return;
      odalamaVerisi[turIdKey] = liste
        .filter((o) => o && Array.isArray(o.uyeler) && o.uyeler.length > 0)
        .map((o) => ({
          odaNo: Number(o.odaNo),
          tip: o.tip,
          uyeler: o.uyeler.map(
            (u) =>
              ({
                id: u.id,
                adSoyad: u.adSoyad,
                odaTipi: u.odaTipi,
                pasaportNo: u.pasaportNo || "",
              }) as Umreci
          ),
        }));
    });
    const kilitVerisi = gKilitler ?? kilitliOdalarHaritasiRef.current;

    const veri: Record<string, unknown> = {
      turlar: gTurlar,
      silinenTurlar: gSilinen,
      umreciler: gUmreciler,
      kasa: kasaVerisi,
      excelSablonlar: sablonVerisi,
      onKayitlar: JSON.parse(localStorage.getItem(ON_KAYIT_ANAHTARI) || "[]"),
      odalamaV2: odalamaVerisi,
      kilitliOdalarV2: kilitVerisi,
      odalamaSenkronV3: true,
      kurAyarlari: {
        modlar: kurModlariVerisi,
        sabit: sabitKurlarVerisi,
      },
      kalemAdetV1: kalemAdetVerisi,
    };
    const basliklar = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
    };

    try {
      let yazilacak = veri;
      let birlestirildi = false;
      let basarili = false;
      let eskiYontemeDon = false;

      // En fazla 3 deneme: koşullu yaz -> çakışırsa güncel bulutu oku, birleştir, tekrar yaz.
      for (let deneme = 0; deneme < 3 && !basarili && !eskiYontemeDon; deneme++) {
        if (bulutZamaniRef.current) {
          // Sadece bulut hâlâ en son gördüğümüz zamandaysa yazar (araya kimse girmediyse).
          const res = await fetch(
            `${SUPABASE_URL}/rest/v1/app_state?id=eq.ortak_veri&updated_at=eq.${encodeURIComponent(
              bulutZamaniRef.current
            )}&select=updated_at`,
            {
              method: "PATCH",
              headers: { ...basliklar, Prefer: "return=representation" },
              body: JSON.stringify({
                data: yazilacak,
                updated_at: new Date().toISOString(),
              }),
            }
          );
          if (!res.ok) {
            hataKaydet("Koşullu bulut yazma reddedildi, eski yönteme dönülüyor", res.status);
            eskiYontemeDon = true;
            break;
          }
          const satirlar = await res.json();
          if (Array.isArray(satirlar) && satirlar.length > 0) {
            bulutZamaniRef.current = satirlar[0]?.updated_at || null;
            bulutTabanRef.current = yazilacak;
            basarili = true;
            break;
          }
          // 0 satır güncellendi: araya başka bir cihaz yazmış (çakışma).
        }

        const okuma = await fetch(
          `${SUPABASE_URL}/rest/v1/app_state?id=eq.ortak_veri&select=data,updated_at`,
          { headers: basliklar, cache: "no-store" }
        );
        if (!okuma.ok) {
          eskiYontemeDon = true;
          break;
        }
        const satirlar = await okuma.json();
        const satir = Array.isArray(satirlar) ? satirlar[0] : null;
        if (!satir?.data || !satir.updated_at) {
          // Bulutta henüz kayıt yok (ilk kurulum): eski yöntemle oluştur.
          eskiYontemeDon = true;
          break;
        }
        yazilacak = bulutVerisiniBirlestir(bulutTabanRef.current, yazilacak, satir.data);
        bulutTabanRef.current = satir.data;
        bulutZamaniRef.current = satir.updated_at;
        birlestirildi = true;
      }

      if (eskiYontemeDon) {
        // v1.5.9'daki yazma yöntemi (koşulsuz). Sadece koşullu yazma kullanılamazsa.
        const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?select=updated_at`, {
          method: "POST",
          headers: {
            ...basliklar,
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: JSON.stringify({
            id: "ortak_veri",
            data: yazilacak,
            updated_at: new Date().toISOString(),
          }),
        });
        if (res.ok) {
          basarili = true;
          bulutTabanRef.current = yazilacak;
          try {
            const satirlar = await res.json();
            bulutZamaniRef.current =
              (Array.isArray(satirlar) && satirlar[0]?.updated_at) || null;
          } catch (hata) {
            hataKaydet("Bulut yazma cevabı okunamadı", hata);
            bulutZamaniRef.current = null;
          }
        }
      }

      if (basarili) {
        kayitBekleyenOdalamaRef.current = false;
        // Sırada başka yazma yoksa bekleyen kayıt kalmamıştır.
        if (kuyruktakiYazmaRef.current <= 1) {
          bekleyenKayitRef.current = false;
          localStorage.removeItem(BEKLEYEN_KAYIT_ANAHTARI);
        }
        setBulutDurumu("Senkron (Canlı)");
        // Başka cihazın değişiklikleriyle birleştirildiyse ekranı da güncelle.
        if (birlestirildi) {
          setTimeout(() => buluttanCekRef.current(false, true), 0);
        }
      } else {
        bekleyenKaydiSakla();
        setBulutDurumu(eskiYontemeDon ? "Tablo Hatası!" : "Kaydediliyor...");
      }
    } catch {
      // İnternet yok: değişiklik bu cihazda duruyor, bağlantı gelince gönderilecek.
      bekleyenKaydiSakla();
      setBulutDurumu("Çevrimdışı (Yerel)");
    }
  };

  const buluttanCek = useCallback(async (ilkAcilis = false, zorla = false) => {
    if (!ilkAcilis && !zorla && Date.now() - sonKayitZamaniRef.current < 5000) return;

    // Buluta gidemeyen bir değişiklik varsa: buluttakini ekrana UYGULAMA,
    // önce bu cihazdaki veriyi gönder (gönderirken başka cihazın değişiklikleri
    // varsa birleştirilir). Böylece internet gidip gelince değişiklik kaybolmaz.
    if (bekleyenKayitRef.current) {
      if (kuyruktakiYazmaRef.current > 0) return; // yazma zaten sürüyor
      const yTurlar = depoJsonOku<TurPaketi[] | null>("nurusiyah_turlar_v3", null);
      const ySilinen = depoJsonOku<TurPaketi[] | null>("nurusiyah_silinen_turlar_v3", null);
      const yUmreciler = depoJsonOku<Umreci[] | null>("nurusiyah_umreciler_v3", null);
      if (yTurlar && ySilinen && yUmreciler) {
        bulutIlkOkumaTamamRef.current = true;
        try {
          await bulutaYaz(yTurlar, ySilinen, yUmreciler);
        } catch (hata) {
          hataKaydet("Bekleyen kayıt buluta gönderilemedi", hata);
        }
        return;
      }
      // Cihazdaki veri okunamıyorsa gönderme; buluttan normal şekilde çek.
      bekleyenKayitRef.current = false;
      localStorage.removeItem(BEKLEYEN_KAYIT_ANAHTARI);
    }

    const cekmeBaslangici = Date.now();
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/app_state?id=eq.ortak_veri&select=data,updated_at`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          cache: "no-store",
        }
      );

      if (!res.ok) {
        setBulutDurumu("Tablo Yok (SQL Çalıştır)");
        return;
      }

      const rows = await res.json();

      // Bu okuma sürerken bu cihazda yeni bir kayıt yapıldıysa, gelen (artık eski)
      // veriyi ekrana uygulama; yoksa az önce yapılan değişiklik ekrandan silinirdi.
      if (
        !ilkAcilis &&
        (bekleyenKayitRef.current || sonKayitZamaniRef.current >= cekmeBaslangici)
      ) {
        return;
      }

      if (rows && rows.length > 0 && rows[0].data) {
        const d = rows[0].data;
        // Bu cihazın buluttan en son gördüğü hal (çakışma kontrolü için).
        bulutTabanRef.current = d;
        bulutZamaniRef.current = rows[0].updated_at || null;
        uzaktanGuncelleniyorRef.current = true;

        if (Array.isArray(d.turlar)) {
          const yeniTurlarStr = JSON.stringify(d.turlar);
          if (localStorage.getItem("nurusiyah_turlar_v3") !== yeniTurlarStr) {
            setTurlar(d.turlar);
            localStorage.setItem("nurusiyah_turlar_v3", yeniTurlarStr);
          }
        }
        if (Array.isArray(d.silinenTurlar)) {
          const yeniSilinenStr = JSON.stringify(d.silinenTurlar);
          if (localStorage.getItem("nurusiyah_silinen_turlar_v3") !== yeniSilinenStr) {
            setSilinenTurlar(d.silinenTurlar);
            localStorage.setItem("nurusiyah_silinen_turlar_v3", yeniSilinenStr);
          }
        }
        if (Array.isArray(d.umreciler)) {
          const yeniUmrecilerStr = JSON.stringify(d.umreciler);
          if (localStorage.getItem("nurusiyah_umreciler_v3") !== yeniUmrecilerStr) {
            setUmreciler(d.umreciler);
            localStorage.setItem("nurusiyah_umreciler_v3", yeniUmrecilerStr);
          }
        }
        if (Array.isArray(d.kasa)) {
          const mevcutKasaStr = localStorage.getItem("nurusiyah_kasa_v2") || "[]";
          const yeniKasaStr = JSON.stringify(d.kasa);
          if (mevcutKasaStr !== yeniKasaStr) {
            localStorage.setItem("nurusiyah_kasa_v2", yeniKasaStr);
            window.dispatchEvent(
              new CustomEvent("nurusiyah:kasa-senkron", { detail: d.kasa })
            );
          }
          // Yalnızca değiştiyse (ya da ilk açılışta) güncelle: her 10 sn'de yeni bir dizi vermek
          // bütün ekranı baştan çizdiriyor, telefonda periyodik takılmaya yol açıyordu.
          if (ilkAcilis || mevcutKasaStr !== yeniKasaStr) {
            setKasaAramaListesi(d.kasa);
          }
        }

        let yerelVeriyiBulutaIt = false;
        let itilecekSablonlar: unknown[] | undefined = undefined;
        let itilecekOdalama: Record<string, OdaKarti[]> | undefined = undefined;
        let itilecekKilitler: Record<string, Record<number, boolean>> | undefined =
          undefined;

        const bulutOdalama: Record<string, OdaKarti[]> =
          d.odalamaV2 && typeof d.odalamaV2 === "object" ? d.odalamaV2 : {};
        const bulutKilitler: Record<string, Record<number, boolean>> =
          d.kilitliOdalarV2 && typeof d.kilitliOdalarV2 === "object"
            ? d.kilitliOdalarV2
            : {};

        const buluttaOdaVar = Object.values(bulutOdalama).some(
          (liste) => Array.isArray(liste) && liste.length > 0
        );
        const yereldeOdaVar = Object.values(odalamaHaritasiRef.current).some(
          (liste) => Array.isArray(liste) && liste.length > 0
        );

        if (kayitBekleyenOdalamaRef.current) {
          yerelVeriyiBulutaIt = true;
          itilecekOdalama = odalamaHaritasiRef.current;
          itilecekKilitler = kilitliOdalarHaritasiRef.current;
        } else if (d.odalamaSenkronV3 === true || buluttaOdaVar) {
          const yeniOdaStr = JSON.stringify(bulutOdalama);
          const eskiOdaStr = JSON.stringify(odalamaHaritasiRef.current);
          const yeniKilitStr = JSON.stringify(bulutKilitler);
          const eskiKilitStr = JSON.stringify(kilitliOdalarHaritasiRef.current);
          if (yeniOdaStr !== eskiOdaStr || yeniKilitStr !== eskiKilitStr) {
            odalamaHaritasiRef.current = bulutOdalama;
            kilitliOdalarHaritasiRef.current = bulutKilitler;
            setOdalamaHaritasi(bulutOdalama);
            setKilitliOdalarHaritasi(bulutKilitler);
            yerelOdalariYaz(bulutOdalama, bulutKilitler);
          }
        } else if (ilkAcilis && yereldeOdaVar) {
          yerelVeriyiBulutaIt = true;
          itilecekOdalama = odalamaHaritasiRef.current;
          itilecekKilitler = kilitliOdalarHaritasiRef.current;
        }

        if (Array.isArray(d.excelSablonlar)) {
          const mevcutSablonStr =
            localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]";
          const yeniSablonStr = JSON.stringify(d.excelSablonlar);
          if (mevcutSablonStr !== yeniSablonStr) {
            localStorage.setItem("nurusiyah_excel_sablonlar_v1", yeniSablonStr);
            setSablonYenileKey((prev) => prev + 1);
          }
        } else if (ilkAcilis) {
          try {
            const yerelSablonlar = JSON.parse(
              localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]"
            );
            if (Array.isArray(yerelSablonlar) && yerelSablonlar.length > 0) {
              yerelVeriyiBulutaIt = true;
              itilecekSablonlar = yerelSablonlar;
            }
          } catch (hata) {
            hataKaydet("Yerel Excel şablonları okunamadı (bulut eşitleme)", hata);
          }
        }

        const yerelOnKayitlar = depoJsonOku<OnKayit[]>(ON_KAYIT_ANAHTARI, []);
        if (Array.isArray(d.onKayitlar) && !onKayitBekliyorRef.current) {
          if (JSON.stringify(yerelOnKayitlar) !== JSON.stringify(d.onKayitlar)) {
            localStorage.setItem(ON_KAYIT_ANAHTARI, JSON.stringify(d.onKayitlar));
            setOnKayitlar(d.onKayitlar);
          }
        } else if (yerelOnKayitlar.length > 0) {
          // Bulutta liste yok (eski sürümlü bir cihaz yazmış olabilir) ya da bu cihazda
          // okumadan önce eklenen kayıt var: iki tarafı birleştirip buluta gönder.
          const yerelIdler = new Set(yerelOnKayitlar.map((k) => k.id));
          const bulutOnKayitlar: OnKayit[] = Array.isArray(d.onKayitlar) ? d.onKayitlar : [];
          const birlesik = [
            ...yerelOnKayitlar,
            ...bulutOnKayitlar.filter((k) => !yerelIdler.has(k.id)),
          ];
          localStorage.setItem(ON_KAYIT_ANAHTARI, JSON.stringify(birlesik));
          setOnKayitlar(birlesik);
          onKayitBekliyorRef.current = false;
          yerelVeriyiBulutaIt = true;
        }

        if (d.kurAyarlari && typeof d.kurAyarlari === "object") {
          const bm = d.kurAyarlari.modlar || {};
          const bs = d.kurAyarlari.sabit || {};
          const yeniMod = {
            usdTrySabit: Boolean(bm.usdTrySabit),
            sarTrySabit: Boolean(bm.sarTrySabit),
            usdSarSabit: Boolean(bm.usdSarSabit),
          };
          let mevcutMod = {
            usdTrySabit: false,
            sarTrySabit: false,
            usdSarSabit: false,
          };
          let mevcutSabit: {
            usdKur?: number;
            sarKur?: number;
            usdSarKur?: number;
          } = {};
          try {
            const hm = localStorage.getItem("nurusiyah_kur_modlari_v2");
            if (hm) mevcutMod = { ...mevcutMod, ...JSON.parse(hm) };
            const hs = localStorage.getItem("nurusiyah_sabit_kurlar_v2");
            if (hs) mevcutSabit = JSON.parse(hs);
          } catch (hata) {
            hataKaydet("Yerel kur ayarları okunamadı (bulut eşitleme)", hata);
          }

          const modDegisti =
            mevcutMod.usdTrySabit !== yeniMod.usdTrySabit ||
            mevcutMod.sarTrySabit !== yeniMod.sarTrySabit ||
            mevcutMod.usdSarSabit !== yeniMod.usdSarSabit;
          const sabitDegisti =
            (bs.usdKur !== undefined &&
              Number(mevcutSabit.usdKur) !== Number(bs.usdKur)) ||
            (bs.sarKur !== undefined &&
              Number(mevcutSabit.sarKur) !== Number(bs.sarKur)) ||
            (bs.usdSarKur !== undefined &&
              Number(mevcutSabit.usdSarKur) !== Number(bs.usdSarKur));

          if (modDegisti || sabitDegisti) {
            const guncelSabit = {
              usdKur:
                bs.usdKur !== undefined
                  ? Number(bs.usdKur)
                  : mevcutSabit.usdKur,
              sarKur:
                bs.sarKur !== undefined
                  ? Number(bs.sarKur)
                  : mevcutSabit.sarKur,
              usdSarKur:
                bs.usdSarKur !== undefined
                  ? Number(bs.usdSarKur)
                  : mevcutSabit.usdSarKur,
            };
            localStorage.setItem(
              "nurusiyah_kur_modlari_v2",
              JSON.stringify(yeniMod)
            );
            localStorage.setItem(
              "nurusiyah_sabit_kurlar_v2",
              JSON.stringify(guncelSabit)
            );
            setKurModlari(yeniMod);
            if (yeniMod.usdTrySabit && guncelSabit.usdKur) {
              setUsdKur(guncelSabit.usdKur);
            }
            if (yeniMod.usdSarSabit && guncelSabit.usdSarKur) {
              setUsdSarKur(guncelSabit.usdSarKur);
            }
            if (yeniMod.sarTrySabit && guncelSabit.sarKur) {
              setSarKur(guncelSabit.sarKur);
            }
          }
        } else if (
          ilkAcilis &&
          (localStorage.getItem("nurusiyah_kur_modlari_v2") ||
            localStorage.getItem("nurusiyah_sabit_kurlar_v2"))
        ) {
          yerelVeriyiBulutaIt = true;
        }

        if (d.kalemAdetV1 && typeof d.kalemAdetV1 === "object") {
          const bulutAdet = d.kalemAdetV1 as Record<string, number>;
          let mevcutAdet: Record<string, number> = {};
          try {
            const ha = localStorage.getItem("nurusiyah_kalem_adet_v1");
            if (ha) mevcutAdet = JSON.parse(ha) || {};
          } catch (hata) {
            hataKaydet("Yerel kalem adetleri okunamadı (bulut eşitleme)", hata);
          }
          const anahtarlar = new Set([
            ...Object.keys(bulutAdet),
            ...Object.keys(mevcutAdet),
          ]);
          let adetDegisti = false;
          anahtarlar.forEach((k) => {
            if (bulutAdet[k] !== mevcutAdet[k]) adetDegisti = true;
          });
          if (adetDegisti) {
            localStorage.setItem(
              "nurusiyah_kalem_adet_v1",
              JSON.stringify(bulutAdet)
            );
            window.dispatchEvent(
              new CustomEvent("nurusiyah:kalem-adet-senkron", {
                detail: bulutAdet,
              })
            );
          }
        } else if (ilkAcilis) {
          try {
            const yerelAdet = JSON.parse(
              localStorage.getItem("nurusiyah_kalem_adet_v1") || "{}"
            );
            if (yerelAdet && Object.keys(yerelAdet).length > 0) {
              yerelVeriyiBulutaIt = true;
            }
          } catch (hata) {
            hataKaydet("Yerel kalem adetleri okunamadı (ilk açılış)", hata);
          }
        }

        bulutIlkOkumaTamamRef.current = true;

        if (yerelVeriyiBulutaIt) {
          const kTurlar = Array.isArray(d.turlar)
            ? d.turlar
            : JSON.parse(localStorage.getItem("nurusiyah_turlar_v3") || "[]");
          const kSilinen = Array.isArray(d.silinenTurlar)
            ? d.silinenTurlar
            : JSON.parse(localStorage.getItem("nurusiyah_silinen_turlar_v3") || "[]");
          const kUmreciler = Array.isArray(d.umreciler)
            ? d.umreciler
            : JSON.parse(localStorage.getItem("nurusiyah_umreciler_v3") || "[]");
          const kKasa = Array.isArray(d.kasa)
            ? d.kasa
            : JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
          await bulutaYaz(
            kTurlar,
            kSilinen,
            kUmreciler,
            kKasa,
            itilecekSablonlar,
            itilecekOdalama,
            itilecekKilitler
          );
        }
        setBulutDurumu("Senkron (Canlı)");
        setTimeout(() => {
          uzaktanGuncelleniyorRef.current = false;
        }, 400);
      } else if (ilkAcilis) {
        bulutIlkOkumaTamamRef.current = true;
        const kTurlar = JSON.parse(
          localStorage.getItem("nurusiyah_turlar_v3") ||
            JSON.stringify(VARSAYILAN_TURLAR)
        );
        const kSilinen = JSON.parse(
          localStorage.getItem("nurusiyah_silinen_turlar_v3") || "[]"
        );
        const kUmreciler = JSON.parse(
          localStorage.getItem("nurusiyah_umreciler_v3") || "[]"
        );
        const kKasa = JSON.parse(
          localStorage.getItem("nurusiyah_kasa_v2") || "[]"
        );
        await bulutaYaz(
          kTurlar,
          kSilinen,
          kUmreciler,
          kKasa,
          undefined,
          odalamaHaritasiRef.current,
          kilitliOdalarHaritasiRef.current
        );
      }
    } catch {
      setBulutDurumu("Çevrimdışı (Yerel)");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bulutaYaz sadece ref, localStorage ve setState kullanır; her çizimde yeniden oluşan eski kopyası da aynı işi yapar.
  }, []);

  useEffect(() => {
    // Bozuk bir kayıt uygulamayı açılışta çökertmesin diye güvenli okuma
    // kullanılıyor (app/lib/depo.ts). Kayıt yoksa/bozuksa null döner ve
    // o liste varsayılan haliyle kalır; birkaç saniye sonra buluttan gelen
    // veri zaten yerine geçer.
    const kayitliTurlar = depoJsonOku<TurPaketi[] | null>("nurusiyah_turlar_v3", null);
    const kayitliSilinenler = depoJsonOku<TurPaketi[] | null>("nurusiyah_silinen_turlar_v3", null);
    const kayitliUmreciler = depoJsonOku<Umreci[] | null>("nurusiyah_umreciler_v3", null);
    const kayitliKasa = localStorage.getItem("nurusiyah_kasa_v2");
    // Önceki oturumda buluta gidemeyen bir kayıt kaldıysa hatırla.
    const bekleyen = depoJsonOku<{
      taban?: Record<string, unknown> | null;
      zaman?: string | null;
    } | null>(BEKLEYEN_KAYIT_ANAHTARI, null);
    if (bekleyen) {
      bekleyenKayitRef.current = true;
      bulutTabanRef.current = bekleyen.taban ?? null;
      bulutZamaniRef.current = bekleyen.zaman ?? null;
    }
    const { odalama, kilitler } = yerelOdalariOku();
    odalamaHaritasiRef.current = odalama;
    kilitliOdalarHaritasiRef.current = kilitler;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate app data from browser storage.
    setOdalamaHaritasi(odalama);
    setKilitliOdalarHaritasi(kilitler);
    if (kayitliTurlar) setTurlar(kayitliTurlar);
    if (kayitliSilinenler) setSilinenTurlar(kayitliSilinenler);
    if (kayitliUmreciler) setUmreciler(kayitliUmreciler);
    setOnKayitlar(depoJsonOku<OnKayit[]>(ON_KAYIT_ANAHTARI, []));
    if (kayitliKasa) {
      try {
        const islemler: unknown = JSON.parse(kayitliKasa);
        // Hydrate the overview's cash total from persisted transactions.
        if (Array.isArray(islemler)) setKasaAramaListesi(islemler as Islem[]);
      } catch {
        setKasaAramaListesi([]);
      }
    }
    setYuklendi(true);
  }, []);

  useEffect(() => {
    if (acilisGoster || !yuklendi) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Bulut eşitlemesi bir ağ isteğidir; açılış ekranı bittikten sonra efekt içinde başlatılması gerekir.
    buluttanCek(true);
    // Periyodik eşitleme kullanıcı ekranı kaydırırken / dokunurken çalışmasın: veri işleme ve
    // yeniden çizim, kaydırmanın ortasına denk gelince akıcılığı bozuyordu. O anda atlanır,
    // bir sonraki turda (en geç 10 sn sonra) yapılır. Uygulama arka plandayken de çekilmez.
    let sonEtkilesim = 0;
    let dokunmaSuruyor = false;
    const etkilesim = () => {
      sonEtkilesim = Date.now();
    };
    const dokunmaBasladi = () => {
      dokunmaSuruyor = true;
      sonEtkilesim = Date.now();
    };
    const dokunmaBitti = () => {
      dokunmaSuruyor = false;
      sonEtkilesim = Date.now();
    };
    const secenek = { passive: true, capture: true } as const;
    window.addEventListener("touchstart", dokunmaBasladi, secenek);
    window.addEventListener("touchend", dokunmaBitti, secenek);
    window.addEventListener("touchcancel", dokunmaBitti, secenek);
    window.addEventListener("scroll", etkilesim, secenek);
    window.addEventListener("wheel", etkilesim, secenek);
    const senkronZamanlayici = setInterval(() => {
      if (document.hidden) return;
      if (dokunmaSuruyor || Date.now() - sonEtkilesim < 1500) return;
      buluttanCek(false);
    }, 10000);
    return () => {
      clearInterval(senkronZamanlayici);
      window.removeEventListener("touchstart", dokunmaBasladi, secenek);
      window.removeEventListener("touchend", dokunmaBitti, secenek);
      window.removeEventListener("touchcancel", dokunmaBitti, secenek);
      window.removeEventListener("scroll", etkilesim, secenek);
      window.removeEventListener("wheel", etkilesim, secenek);
    };
  }, [acilisGoster, yuklendi, buluttanCek]);

  useEffect(() => {
    buluttanCekRef.current = buluttanCek;
  }, [buluttanCek]);

  // Uygulama arka plandan öne gelince (telefonda geri açılınca, bilgisayarda
  // pencereye dönülünce) 10 saniyeyi beklemeden hemen buluttaki güncel veriyi çek.
  useEffect(() => {
    if (acilisGoster || !yuklendi) return;
    const oneGelince = () => {
      if (document.visibilityState === "visible") buluttanCek(false, true);
    };
    document.addEventListener("visibilitychange", oneGelince);
    window.addEventListener("focus", oneGelince);
    return () => {
      document.removeEventListener("visibilitychange", oneGelince);
      window.removeEventListener("focus", oneGelince);
    };
  }, [acilisGoster, yuklendi, buluttanCek]);

  useEffect(() => {
    const kasaDegisti = (event: Event) => {
      const islemler = (event as CustomEvent<Islem[]>).detail;
      if (Array.isArray(islemler)) setKasaAramaListesi(islemler);
    };
    window.addEventListener("nurusiyah:kasa-guncellendi", kasaDegisti);
    return () => window.removeEventListener("nurusiyah:kasa-guncellendi", kasaDegisti);
  }, []);

  useEffect(() => {
    if (yuklendi && bulutIlkOkumaTamamRef.current) {
      localStorage.setItem("nurusiyah_turlar_v3", JSON.stringify(turlar));
      localStorage.setItem(
        "nurusiyah_silinen_turlar_v3",
        JSON.stringify(silinenTurlar)
      );
      localStorage.setItem("nurusiyah_umreciler_v3", JSON.stringify(umreciler));

      if (!uzaktanGuncelleniyorRef.current) {
        bulutaYaz(turlar, silinenTurlar, umreciler);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Sadece veri değişince yazılmalı; bulutaYaz eklenirse her çizimde buluta yazardı.
  }, [turlar, silinenTurlar, umreciler, yuklendi]);

  const kurlariCek = useCallback(async () => {
    setKurGuncelleniyor(true);
    try {
      let tryOrani = 0;
      let sarOrani = 0;
      try {
        const yanit = await fetch(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json?t=${Date.now()}`,
          { cache: "no-store" }
        );
        const veri = await yanit.json();
        if (veri?.usd?.try && veri?.usd?.sar) {
          tryOrani = Number(veri.usd.try);
          sarOrani = Number(veri.usd.sar);
        }
      } catch {
        const yedekYanit = await fetch("https://open.er-api.com/v6/latest/USD", {
          cache: "no-store",
        });
        const yedekVeri = await yedekYanit.json();
        if (yedekVeri?.rates?.TRY && yedekVeri?.rates?.SAR) {
          tryOrani = Number(yedekVeri.rates.TRY);
          sarOrani = Number(yedekVeri.rates.SAR);
        }
      }

      if (tryOrani > 0 && sarOrani > 0) {
        let modlar = kurModlari;
        let sabitDegerler: { usdKur?: number; sarKur?: number; usdSarKur?: number } = {};
        try {
          const hamMod = localStorage.getItem("nurusiyah_kur_modlari_v2");
          if (hamMod) modlar = { ...modlar, ...JSON.parse(hamMod) };
          sabitDegerler = JSON.parse(
            localStorage.getItem("nurusiyah_sabit_kurlar_v2") || "{}"
          );
        } catch (hata) {
          hataKaydet("Yerel kur ayarları okunamadı (kur güncelleme)", hata);
        }

        const sabitUsd = Number(sabitDegerler.usdKur) || usdKur;
        const sabitSar = Number(sabitDegerler.sarKur) || sarKur;
        const sabitUsdSar = Number(sabitDegerler.usdSarKur) || usdSarKur;

        const guncelUsd = modlar.usdTrySabit ? sabitUsd : Number(tryOrani.toFixed(2));
        const guncelUsdSar = modlar.usdSarSabit
          ? sabitUsdSar
          : Number(sarOrani.toFixed(2));

        if (!modlar.usdTrySabit) setUsdKur(guncelUsd);
        else setUsdKur(sabitUsd);

        if (!modlar.usdSarSabit) setUsdSarKur(guncelUsdSar);
        else setUsdSarKur(sabitUsdSar);

        if (!modlar.sarTrySabit) {
          const oran = guncelUsdSar > 0 ? guncelUsdSar : sarOrani;
          setSarKur(Number((guncelUsd / oran).toFixed(2)));
        } else {
          setSarKur(sabitSar);
        }
      }
    } catch {
    } finally {
      setKurGuncelleniyor(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- usdKur/sarKur/usdSarKur bilerek eklenmedi: eklenirse her kur değişiminde kurlar yeniden indirilir. Bu değerler sadece sabit kur kaydı yoksa yedek olarak kullanılır.
  }, [kurModlari]);

  useEffect(() => {
    if (acilisGoster) return;
    if (kurModlari.usdTrySabit && kurModlari.sarTrySabit && kurModlari.usdSarSabit) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch exchange rates after splash completes.
    kurlariCek();
    const zamanlayici = setInterval(kurlariCek, 30 * 60 * 1000);
    return () => clearInterval(zamanlayici);
  }, [acilisGoster, kurlariCek, kurModlari]);

  const merkezEkleModuDegistir = (yeniMod: boolean) => {
    titresimVer(12);
    setMerkezEkleModu(yeniMod);
    localStorage.setItem(
      "nurusiyah_merkez_ekle_modu_v1",
      yeniMod ? "yeni" : "klasik"
    );
    if (!yeniMod && aktifSekme === "yeni") {
      navigasyonKaydet({ sekme: "genel-bakis", turDetayId: null });
    }
    setYedekMesaji(
      yeniMod
        ? 'Yeni düzen aktif: Ortada "+ Yeni" merkezi açıldı.'
        : "Klasik 6 sekmeli düzene geçildi."
    );
    setTimeout(() => setYedekMesaji(""), 3000);
  };

  const yeniDuzenSecimiTamamla = (yeniKullan: boolean) => {
    localStorage.setItem("nurusiyah_yeni_duzen_popup_v1", "1");
    setYeniDuzenPopupAcik(false);
    merkezEkleModuDegistir(yeniKullan);
  };

  const sekmeyeGec = (yeniSekmeId: string) => {
    titresimVer(14);
    const guncelleme: Partial<NavigasyonDurumu> = {
      sekme: yeniSekmeId,
      eksikFiltre: false,
    };

    if (!sekmeHafizasi.turlar) {
      guncelleme.turDetayId = null;
      if (yeniSekmeId === "turlar") {
        guncelleme.turAlt = "aktif";
      }
    }
    if (yeniSekmeId === "yeni") {
      if (pasaportTaramaAktifVeyaTaslakVarMi()) {
        guncelleme.yeniAlt = "yolcu";
        altSekmeyeGit("pasaport-tara");
      }
    } else if (yeniSekmeId === "umreciler") {
      if (!merkezEkleModu && pasaportTaramaAktifVeyaTaslakVarMi()) {
        guncelleme.umreciMod = "kayit-al";
        altSekmeyeGit("pasaport-tara");
      } else if (!sekmeHafizasi.umreciler) {
        guncelleme.umreciMod = "liste";
      }
    } else if (yeniSekmeId === "kasa" && !sekmeHafizasi.kasa) {
      guncelleme.kasaAlt = "rapor";
    } else if (yeniSekmeId === "yazdir" && !sekmeHafizasi.yazdir) {
      setYazdirCiktiModu("yolcu-listesi");
    } else if (yeniSekmeId === "ayarlar" && !sekmeHafizasi.ayarlar) {
      guncelleme.ayarlarAlt = "menu";
    }

    navigasyonKaydet(guncelleme);
    if (bulutGecikmeRef.current) clearTimeout(bulutGecikmeRef.current);
    bulutGecikmeRef.current = setTimeout(() => buluttanCek(false), 450);
  };

  // Klavye dinleyicisi (yukarıdaki tusDinle) en güncel sekmeyeGec'i kullansın.
  useEffect(() => {
    sekmeyeGecRef.current = sekmeyeGec;
  });

  const anaSayfayaSifirla = () => {
    titresimVer(14);
    const baslangicDurumu: NavigasyonDurumu = {
      sekme: "genel-bakis",
      turDetayId: null,
      turAlt: "aktif",
      kasaAlt: "rapor",
      umreciMod: "liste",
      yeniAlt: "tur",
      ayarlarAlt: "menu",
      eksikFiltre: false,
    };
    durumuUygula(baslangicDurumu);
    setNavGecmis({ yigin: [baslangicDurumu], indeks: 0 });
    buluttanCek(false);
  };

  useEffect(() => {
    const track = pagerTrackRef.current;
    if (!track) return;
    if (seciliTurDetayId !== null) {
      const turSayfa = track.children[1] as HTMLElement | undefined;
      if (turSayfa) turSayfa.scrollTop = 0;
      return;
    }
    const zamanlayici = setTimeout(() => {
      Array.from(track.children).forEach((sayfa, idx) => {
        if (idx !== suAnkiSekmeIndex) {
          (sayfa as HTMLElement).scrollTop = 0;
        }
      });
    }, 320);
    return () => clearTimeout(zamanlayici);
  }, [aktifSekme, seciliTurDetayId, suAnkiSekmeIndex]);

  const kulpTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    kulpBaslangicXRef.current = e.touches[0].clientX;
    kulpHareketEttiRef.current = false;
    kulpGuncelXRef.current = menuAcik ? PANEL_GENISLIK : 0;
  };

  const kulpTouchMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (kulpBaslangicXRef.current === null) return;
    const delta = e.touches[0].clientX - kulpBaslangicXRef.current;
    if (Math.abs(delta) > 6) {
      kulpHareketEttiRef.current = true;
    }
    const taban = menuAcik ? PANEL_GENISLIK : 0;
    const yeniX = Math.max(0, Math.min(PANEL_GENISLIK, taban + delta));
    kulpGuncelXRef.current = yeniX;
    panelPozisyonuUygula(yeniX, false);
  };

  const kulpTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (kulpHareketEttiRef.current) {
      const esik = menuAcik ? PANEL_GENISLIK * 0.65 : PANEL_GENISLIK * 0.35;
      const acilsinMi = kulpGuncelXRef.current > esik;
      if (acilsinMi !== menuAcik) {
        titresimVer(16);
      }
      setMenuAcik(acilsinMi);
      panelPozisyonuUygula(acilsinMi ? PANEL_GENISLIK : 0, true);
    }
    kulpBaslangicXRef.current = null;
  };

  const kulpClick = () => {
    if (kulpHareketEttiRef.current) {
      kulpHareketEttiRef.current = false;
      return;
    }
    titresimVer(14);
    setMenuAcik((prev) => !prev);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const hedef = e.target as HTMLElement;
    const yatayKutu = hedef.closest(".overflow-x-auto") as HTMLElement | null;
    const yatayKutuKayiyorMu =
      yatayKutu && yatayKutu.scrollWidth > yatayKutu.clientWidth + 4;

    // Yazı kutuları (tur adı, otel, dosya adı vb.) sayfa kaydırmayı engellemesin:
    // yalnızca kaydırıcılar, odaktaki ve içi taşan kutular ile sürüklenebilir öğeler hariç tutulur.
    // (Yatay/dikey hareket ayrımı zaten dokunma hareketinde yapılıyor.)
    const alan = hedef.closest("input, textarea") as HTMLInputElement | HTMLTextAreaElement | null;
    const alanKaydirmaIstiyor =
      !!alan &&
      ((alan instanceof HTMLInputElement && alan.type === "range") ||
        (document.activeElement === alan && alan.scrollWidth > alan.clientWidth + 2));

    if (
      yatayKutuKayiyorMu ||
      alanKaydirmaIstiyor ||
      hedef.closest("[draggable='true']")
    ) {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
    yatayKaydirmaKilitRef.current = null;
    pagerDeltaXRef.current = 0;
  };

  const handleTouchCancel = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pagerPozisyonuUygula(0, true);
    pagerDeltaXRef.current = 0;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    yatayKaydirmaKilitRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;

    const deltaX = e.touches[0].clientX - touchStartXRef.current;
    const deltaY = e.touches[0].clientY - touchStartYRef.current;

    if (yatayKaydirmaKilitRef.current === null) {
      if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
        yatayKaydirmaKilitRef.current = Math.abs(deltaX) > Math.abs(deltaY) * 1.05;
      }
    }

    if (!yatayKaydirmaKilitRef.current) return;

    if (yanPanelModu !== "kapali" && menuAcik) {
      if (deltaX < 0) {
        const yeniX = Math.max(0, PANEL_GENISLIK + deltaX);
        kulpGuncelXRef.current = yeniX;
        panelPozisyonuUygula(yeniX, false);
      }
      return;
    }

    if (yanPanelModu !== "kapali" && suAnkiSekmeIndex === 0 && deltaX > 0) {
      const yeniX = Math.min(PANEL_GENISLIK, deltaX);
      kulpGuncelXRef.current = yeniX;
      panelPozisyonuUygula(yeniX, false);
      return;
    }

    if (aktifSekme === "turlar" && seciliTurDetayId) return;

    let efektifDelta = deltaX;
    if (suAnkiSekmeIndex === sekmeSirasi.length - 1 && deltaX < 0) {
      efektifDelta = deltaX * 0.25;
    }

    pagerDeltaXRef.current = efektifDelta;

    if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(() => {
      pagerPozisyonuUygula(efektifDelta, false);
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    if (touchStartXRef.current === null || touchStartYRef.current === null) {
      return;
    }

    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;

    if (
      yanPanelModu !== "kapali" &&
      yatayKaydirmaKilitRef.current &&
      (menuAcik || (suAnkiSekmeIndex === 0 && deltaX > 0))
    ) {
      const esik = menuAcik ? PANEL_GENISLIK * 0.65 : PANEL_GENISLIK * 0.35;
      const acilsinMi = kulpGuncelXRef.current > esik;
      if (acilsinMi !== menuAcik) titresimVer(16);
      setMenuAcik(acilsinMi);
      panelPozisyonuUygula(acilsinMi ? PANEL_GENISLIK : 0, true);
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      yatayKaydirmaKilitRef.current = null;
      return;
    }

    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
    const yatayKaydirmaMi =
      yatayKaydirmaKilitRef.current ??
      (Math.abs(deltaX) > 18 && Math.abs(deltaX) > Math.abs(deltaY) * 1.1);

    const gecenSureMs = Math.max(1, Date.now() - touchStartTimeRef.current);
    const kaydirmaHizi = Math.abs(deltaX) / gecenSureMs;
    const hizliKaydirma = kaydirmaHizi > 0.22 && Math.abs(deltaX) > 22;
    const gecisEsigi = Math.min(52, ekranGenisligi * 0.13);
    const gecisYeterli = Math.abs(deltaX) > gecisEsigi || hizliKaydirma;

    if (
      yatayKaydirmaMi &&
      !menuAcik &&
      !(aktifSekme === "turlar" && seciliTurDetayId)
    ) {
      if (deltaX < 0 && gecisYeterli && suAnkiSekmeIndex < sekmeSirasi.length - 1) {
        sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex + 1]);
      } else if (deltaX > 0 && gecisYeterli && suAnkiSekmeIndex > 0) {
        sekmeyeGec(sekmeSirasi[suAnkiSekmeIndex - 1]);
      } else {
        pagerPozisyonuUygula(0, true);
      }
    } else {
      pagerPozisyonuUygula(0, true);
    }

    pagerDeltaXRef.current = 0;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    yatayKaydirmaKilitRef.current = null;
  };

  const handleFormEnterGecis = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    const hedef = e.target as HTMLElement;
    if (!hedef || hedef.tagName !== "INPUT") return;

    const inputEl = hedef as HTMLInputElement;
    if (
      inputEl.type === "submit" ||
      inputEl.type === "button" ||
      inputEl.type === "checkbox" ||
      inputEl.type === "radio" ||
      inputEl.type === "file"
    ) {
      return;
    }

    const form = inputEl.closest("form");
    if (!form) return;

    const kutular = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        "input:not([type='hidden']):not([type='checkbox']):not([type='radio']):not([type='file']):not([type='submit']):not([type='button']):not(:disabled), select:not(:disabled), textarea:not(:disabled)"
      )
    ).filter((el) => el.offsetParent !== null);

    const suAnkiIndeks = kutular.indexOf(inputEl);
    if (suAnkiIndeks > -1 && suAnkiIndeks < kutular.length - 1) {
      e.preventDefault();
      const sonraki = kutular[suAnkiIndeks + 1];
      sonraki.focus();
      if ("select" in sonraki && typeof sonraki.select === "function") {
        try {
          sonraki.select();
        } catch {
          // Bazı alan türleri (ör. tarih) select() desteklemez; bilerek sessiz bırakıldı.
        }
      }
    }
  };

  // Tur açılınca (ya da tarihi değişince) o ayı bekleyen ön kayıtları bağlamayı sorar
  const bekleyenOnKayitlariSor = (paket: TurPaketi) => {
    if (turGecmisMi(paket)) return;
    const bekleyen = turuBekleyenler(
      onKayitlar,
      paket,
      turlar.map((t) => t.id)
    );
    if (!bekleyen) return;
    const sayi = bekleyen.idler.length;
    silmeSor({
      sakin: true,
      soru: `${donemAdi(bekleyen.donem)} için bekleyen ${sayi} ön kayıt bu tura bağlansın mı?`,
      aciklama: paket.ad,
      vazgecEtiketi: "Şimdi değil",
      onayEtiketi: "Bağla",
      onOnayla: () => onKayitlariTuraBaglaRef.current(paket.id, bekleyen.idler),
    });
  };

  // Soru ekrandayken başka cihazdan veri gelebilir: onaylanınca güncel listelerle çalışır
  const onKayitlariTuraBaglaRef = useRef<(turId: number, idler: number[]) => void>(() => {});

  const handleTurKaydet = (paket: TurPaketi, duzenlemeMi: boolean) => {
    if (duzenlemeMi) {
      const eskiTur = turlar.find((t) => t.id === paket.id);
      if (eskiTur && eskiTur.baslangicTarihi !== paket.baslangicTarihi) bekleyenOnKayitlariSor(paket);
      setTurlar(turlar.map((t) => (t.id === paket.id ? paket : t)));
      if (!eskiTur) return;

      // Kasa hareketleri tura adıyla bağlı: ad değişince eski hareketler turdan kopmasın
      const eskiAdNorm = kasaMetinNorm(eskiTur.ad);
      if (
        eskiTur.ad !== paket.ad &&
        !turlar.some((t) => t.id !== paket.id && kasaMetinNorm(t.ad) === eskiAdNorm)
      ) {
        const kasa = yerelKasayiOku();
        if (kasa.some((i) => kasaMetinNorm(i.tur) === eskiAdNorm)) {
          kasayiYaz(
            kasa.map((i) =>
              kasaMetinNorm(i.tur) === eskiAdNorm ? { ...i, tur: paket.ad } : i
            )
          );
        }
      }

      const standartFiyatBul = (turObj: TurPaketi, u: Umreci) => {
        let taban =
          u.odaTipi === "2 Kişilik"
            ? turObj.fiyat2Li
            : u.odaTipi === "3 Kişilik"
            ? turObj.fiyat3Lu
            : u.odaTipi === "4 Kişilik"
            ? turObj.fiyat4Lu
            : 0;
        if (u.yolcuTipi === "Bebek") {
          taban = turObj.fiyatBebek ?? Math.round(turObj.fiyat4Lu * 0.45);
        } else if (u.yolcuTipi === "Çocuk") {
          taban = turObj.fiyatCocuk ?? Math.round(turObj.fiyat4Lu * 0.75);
        }
        return Math.max(0, taban);
      };

      const guncelUmreciler = umreciler.map((u) => {
        if (u.turId !== paket.id || u.ucretsizMi) return u;
        const eskiStandart = standartFiyatBul(eskiTur, u);
        const yeniStandart = standartFiyatBul(paket, u);
        // Sadece eski standart liste fiyatıyla birebir eşleşenleri güncelle; pazarlıklı veya boş (0) fiyatları koru
        if (eskiStandart <= 0 || u.toplamTutar !== eskiStandart) return u;
        const yeniOdenen =
          yeniStandart > 0 ? Math.min(yeniStandart, u.odenenTutar) : u.odenenTutar;
        const guncelU = {
          ...u,
          toplamTutar: yeniStandart,
          odenenTutar: yeniOdenen,
        };
        if (yeniOdenen < u.odenenTutar) {
          kasaTahsilatKaydiniEsitle(
            u,
            guncelU,
            yeniOdenen - u.odenenTutar,
            false
          );
        }
        return guncelU;
      });
      setUmreciler(guncelUmreciler);
    } else {
      setTurlar([paket, ...turlar]);
      bekleyenOnKayitlariSor(paket);
    }
  };

  const handleTurSil = (turId: number) => {
    const silinecek = turlar.find((t) => t.id === turId);
    if (!silinecek) return;
    setTurlar(turlar.filter((t) => t.id !== turId));
    setSilinenTurlar([silinecek, ...silinenTurlar]);
    bildir(`"${silinecek.ad}" turu çöp kutusuna taşındı.`, {
      tur: "silme",
      eylem: {
        etiket: "Geri Al",
        // Bildirim açıkken başka değişiklik olmuş olabilir: güncel listeler üzerinden geri alınır
        onClick: () => {
          setSilinenTurlar((liste) => liste.filter((t) => t.id !== turId));
          setTurlar((liste) => (liste.some((t) => t.id === turId) ? liste : [silinecek, ...liste]));
        },
      },
    });
  };

  const handleTurGeriYukle = (turId: number) => {
    const geriAlinacak = silinenTurlar.find((t) => t.id === turId);
    if (!geriAlinacak) return;
    setSilinenTurlar(silinenTurlar.filter((t) => t.id !== turId));
    setTurlar([geriAlinacak, ...turlar]);
    bildir(`"${geriAlinacak.ad}" turu geri yüklendi.`);
  };

  const handleTurKaliciSil = (turId: number) => {
    const silinecek = silinenTurlar.find((t) => t.id === turId);
    setSilinenTurlar(silinenTurlar.filter((t) => t.id !== turId));
    if (silinecek) bildir(`"${silinecek.ad}" turu kalıcı olarak silindi.`, { tur: "silme" });
  };

  const handleUmreciEkle = (yeni: Umreci, onKayitId?: number) => {
    titresimVer([15, 25, 15]);
    setUmreciler([yeni, ...umreciler]);

    const kaynak = aktarilanOnKayit;
    if (!kaynak || kaynak.id !== onKayitId) return;
    const kaydedilen = kaynak.kaydedilen + 1;
    const bitti = kaydedilen >= kaynak.kisi;
    onKayitlariYaz(
      depoJsonOku<OnKayit[]>(ON_KAYIT_ANAHTARI, []).map((k) =>
        k.id === kaynak.id
          ? { ...k, kaydedilen, durum: bitti ? ("kayit" as const) : k.durum }
          : k
      )
    );
    // Ailede sıradaki kişi: adı yazılmışsa dolu gelir, telefon ve tur aynı
    setAktarilanOnKayit(
      bitti
        ? null
        : {
            ...kaynak,
            adSoyad: siradakiAd("", kaynak.digerIsimler, kaydedilen),
            turId: yeni.turId,
            kaydedilen,
          }
    );
    if (bitti && kaynak.kisi > 1) {
      bildir(`${kaynak.sahip}: ${kaynak.kisi} kişinin kaydı tamamlandı.`);
    }
  };

  const onKayitlariYaz = (yeniListe: OnKayit[]) => {
    localStorage.setItem(ON_KAYIT_ANAHTARI, JSON.stringify(yeniListe));
    setOnKayitlar(yeniListe);
    if (!bulutIlkOkumaTamamRef.current) onKayitBekliyorRef.current = true;
  };

  const handleOnKayitDegistir = (yeniListe: OnKayit[]) => {
    titresimVer(12);
    onKayitlariYaz(yeniListe);
    bulutaYaz(turlar, silinenTurlar, umreciler);
  };

  useEffect(() => {
    onKayitlariTuraBaglaRef.current = (turId, idler) => {
      const tur = turlar.find((t) => t.id === turId);
      if (!tur) return;
      handleOnKayitDegistir(
        onKayitlar.map((k) => (idler.includes(k.id) ? { ...k, turId } : k))
      );
      bildir(`${idler.length} ön kayıt bağlandı: ${tur.ad}`);
    };
  });

  // Aynı düğme açar ve kapatır
  const onKayitAcKapat = () => {
    titresimVer(12);
    setOnKayitAcik(!onKayitAcik);
  };

  const handleOnKaydiCevir = (kayit: OnKayit) => {
    const tur = turlar.find((t) => t.id === kayit.turId);
    const kaydedilen = kayit.kaydedilen || 0;
    // Yeni nesne: aynı kişi ikinci kez aktarılırsa form yine dolsun
    setAktarilanOnKayit({
      id: kayit.id,
      sahip: kayit.adSoyad || kayit.telefon,
      adSoyad: siradakiAd(kayit.adSoyad, kayit.digerIsimler, kaydedilen),
      telefon: kayit.telefon,
      turId: tur && !turGecmisMi(tur) ? tur.id : null,
      kisi: kayit.kisi,
      kaydedilen,
      digerIsimler: kayit.digerIsimler || [],
    });
    navigasyonKaydet(
      merkezEkleModu
        ? { sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" }
        : { sekme: "umreciler", turDetayId: null, umreciMod: "kayit-al" }
    );
    altSekmeyeGit("manuel-ekle");
  };

  const handleTopluUmreciEkle = (
    yeniler: Umreci[],
    guncellenecekler: (Partial<Umreci> & { id: number; pasaportNo: string; tcNo: string })[]
  ) => {
    titresimVer([15, 25, 15]);
    const guncellenmisListe = umreciler.map((u) => {
      const eslesen = guncellenecekler.find(
        (g) => g.id === u.id && (g.turId === undefined || g.turId === u.turId)
      );
      if (!eslesen) return u;
      const yeniToplam =
        eslesen.toplamTutar !== undefined ? Number(eslesen.toplamTutar) : u.toplamTutar;
      const yeniOdenen =
        eslesen.odenenTutar !== undefined
          ? yeniToplam > 0
            ? Math.min(yeniToplam, Math.max(0, Number(eslesen.odenenTutar)))
            : Math.max(0, Number(eslesen.odenenTutar))
          : yeniToplam > 0
          ? Math.min(yeniToplam, u.odenenTutar)
          : u.odenenTutar;
      const yeniPasaportNo = eslesen.pasaportNo || u.pasaportNo;

      return {
        ...u,
        adSoyad: eslesen.adSoyad || u.adSoyad,
        pasaportNo: yeniPasaportNo,
        tcNo: eslesen.tcNo || u.tcNo,
        telefon: eslesen.telefon || u.telefon,
        odaTipi: eslesen.odaTipi || u.odaTipi,
        cantaTeslim:
          eslesen.cantaTeslim !== undefined ? eslesen.cantaTeslim : u.cantaTeslim,
        dogumTarihi: eslesen.dogumTarihi || u.dogumTarihi,
        cinsiyet: eslesen.cinsiyet || u.cinsiyet,
        uyruk: eslesen.uyruk || u.uyruk,
        pasaportVerilisTarihi:
          eslesen.pasaportVerilisTarihi || u.pasaportVerilisTarihi,
        pasaportGecerlilikTarihi:
          eslesen.pasaportGecerlilikTarihi || u.pasaportGecerlilikTarihi,
        yolcuTipi: eslesen.yolcuTipi || u.yolcuTipi,
        pnrKodu: eslesen.pnrKodu || u.pnrKodu,
        hocaMi: eslesen.hocaMi !== undefined ? eslesen.hocaMi : u.hocaMi,
        referansKisiMi:
          eslesen.referansKisiMi !== undefined
            ? eslesen.referansKisiMi
            : u.referansKisiMi,
        hocaOzelPrimUsd:
          eslesen.hocaOzelPrimUsd !== undefined
            ? eslesen.hocaOzelPrimUsd
            : u.hocaOzelPrimUsd,
        referansHoca:
          eslesen.referansHoca !== undefined
            ? eslesen.referansHoca
            : u.referansHoca,
        referansOzelPrimUsd:
          eslesen.referansOzelPrimUsd !== undefined
            ? eslesen.referansOzelPrimUsd
            : u.referansOzelPrimUsd,
        ucretsizMi:
          eslesen.ucretsizMi !== undefined ? eslesen.ucretsizMi : u.ucretsizMi,
        indirimUsd:
          eslesen.indirimUsd !== undefined ? eslesen.indirimUsd : u.indirimUsd,
        toplamTutar: yeniToplam,
        odenenTutar: yeniOdenen,
        pasaportTeslim: Boolean(
          yeniPasaportNo || eslesen.pasaportTeslim || u.pasaportTeslim
        ),
      };
    });

    // Aynı tura aynı pasaport / T.C. veya ID ile mükerrer eklemeyi engelle
    const benzersizYeniler = yeniler.filter((yeni, idx, arr) => {
      const pas = (yeni.pasaportNo || "").trim().toUpperCase();
      const tc = (yeni.tcNo || "").trim();
      const ayniTurdeVar = guncellenmisListe.some(
        (m) =>
          m.id === yeni.id ||
          (m.turId === yeni.turId &&
            ((pas && (m.pasaportNo || "").trim().toUpperCase() === pas) ||
              (tc && (m.tcNo || "").trim() === tc)))
      );
      if (ayniTurdeVar) return false;
      const oncekiIndex = arr.findIndex(
        (x) =>
          x.turId === yeni.turId &&
          ((pas && (x.pasaportNo || "").trim().toUpperCase() === pas) ||
            (tc && (x.tcNo || "").trim() === tc))
      );
      return oncekiIndex === -1 || oncekiIndex === idx;
    });

    // Excel'den gelen ödemeler kasaya da "Tahsilat" hareketi olarak işlenir
    const eskiHarita = new Map(umreciler.map((u) => [u.id, u]));
    const mevcutKasa = yerelKasayiOku();
    let kasa = mevcutKasa;
    [...benzersizYeniler, ...guncellenmisListe].reverse().forEach((u) => {
      const eski = eskiHarita.get(u.id);
      if (eski === u) return;
      const fark = Number(u.odenenTutar || 0) - Number(eski?.odenenTutar || 0);
      if (fark === 0 && (!eski || eski.adSoyad === u.adSoyad)) return;
      kasa = tahsilatEsitle(kasa, turlar, eski ?? u, u, fark, true, usdKur, sarKur) ?? kasa;
    });
    if (kasa !== mevcutKasa) kasayiYaz(kasa);

    setUmreciler([...benzersizYeniler, ...guncellenmisListe]);
  };

  const yerelKasayiOku = (): Islem[] => {
    try {
      const parsed = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const kasayiYaz = (yeniListe: Islem[]) => {
    localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(yeniListe));
    window.dispatchEvent(
      new CustomEvent("nurusiyah:kasa-senkron", { detail: yeniListe })
    );
    setKasaAramaListesi(yeniListe);
  };

  const kasaTahsilatKaydiniEsitle = (
    eskiYolcu: Umreci,
    yeniYolcu: Umreci,
    farkUsd: number,
    yoksaOlustur: boolean
  ): Islem[] | null => {
    const yeniListe = tahsilatEsitle(
      yerelKasayiOku(),
      turlar,
      eskiYolcu,
      yeniYolcu,
      farkUsd,
      yoksaOlustur,
      usdKur,
      sarKur
    );
    if (yeniListe) kasayiYaz(yeniListe);
    return yeniListe;
  };

  const handleUmreciGuncelle = (guncel: Umreci) => {
    const sinirliOdenen = guncel.ucretsizMi
      ? 0
      : guncel.toplamTutar > 0
      ? Math.min(guncel.toplamTutar, Math.max(0, Number(guncel.odenenTutar)))
      : Math.max(0, Number(guncel.odenenTutar));

    const eskiYolcu = umreciler.find((u) => u.id === guncel.id);
    const guncelYolcu = { ...guncel, odenenTutar: sinirliOdenen };

    if (eskiYolcu) {
      const odenenFarki = sinirliOdenen - eskiYolcu.odenenTutar;
      const kimlikVeyaTurDegistiMi =
        eskiYolcu.adSoyad !== guncelYolcu.adSoyad ||
        eskiYolcu.turId !== guncelYolcu.turId;

      if (odenenFarki !== 0 || kimlikVeyaTurDegistiMi) {
        kasaTahsilatKaydiniEsitle(eskiYolcu, guncelYolcu, odenenFarki, true);
      }
    }

    setUmreciler((prev) =>
      prev.map((u) => (u.id === guncel.id ? guncelYolcu : u))
    );
  };

  const handleTopluPnrAta = (turId: number, pnrKodu: string) => {
    setUmreciler(
      umreciler.map((u) =>
        u.turId === turId ? { ...u, pnrKodu: pnrKodu.toUpperCase() } : u
      )
    );
  };

  const handleOdemeEkle = (umreciId: number, tutarUsd: number) => {
    const yolcu = umreciler.find((u) => u.id === umreciId);
    if (!yolcu || tutarUsd === 0) return;
    const tutarMetni = `${Math.abs(tutarUsd).toLocaleString("tr-TR")} USD`;
    bildir(
      tutarUsd > 0
        ? `${yolcu.adSoyad}: ${tutarMetni} ödeme eklendi.`
        : `${yolcu.adSoyad}: ${tutarMetni} ödemeden düşüldü.`
    );

    const yeniOdenen =
      yolcu.toplamTutar > 0
        ? Math.min(yolcu.toplamTutar, Math.max(0, yolcu.odenenTutar + tutarUsd))
        : Math.max(0, yolcu.odenenTutar + tutarUsd);
    const gercekFark = yeniOdenen - yolcu.odenenTutar;

    if (gercekFark === 0) return;

    titresimVer([15, 25, 15]);
    const guncelYolcu = { ...yolcu, odenenTutar: yeniOdenen };
    const guncelUmreciler = umreciler.map((u) =>
      u.id === umreciId ? guncelYolcu : u
    );

    const yeniKasaListesi = kasaTahsilatKaydiniEsitle(
      yolcu,
      guncelYolcu,
      gercekFark,
      true
    );

    setUmreciler(guncelUmreciler);
    bulutaYaz(
      turlar,
      silinenTurlar,
      guncelUmreciler,
      yeniKasaListesi ?? undefined
    );
  };

  const handleKasaGuncelle = (yeniKasaListesi: Islem[]) => {
    titresimVer(15);
    sonKayitZamaniRef.current = Date.now();
    setKasaAramaListesi(yeniKasaListesi);
    bulutaYaz(turlar, silinenTurlar, umreciler, yeniKasaListesi);
  };

  const handleSablonGuncelle = (yeniSablonListesi: unknown[]) => {
    titresimVer(12);
    sonKayitZamaniRef.current = Date.now();
    bulutaYaz(turlar, silinenTurlar, umreciler, undefined, yeniSablonListesi);
  };

  const handleKalemAdetGuncelle = (yeniAdetler: Record<string, number>) => {
    sonKayitZamaniRef.current = Date.now();
    localStorage.setItem(
      "nurusiyah_kalem_adet_v1",
      JSON.stringify(yeniAdetler)
    );
    bulutaYaz(turlar, silinenTurlar, umreciler);
  };

  const kurAyariniBulutaIsle = (gecikmeli = false) => {
    sonKayitZamaniRef.current = Date.now();
    if (kurKayitZamanlayiciRef.current) {
      clearTimeout(kurKayitZamanlayiciRef.current);
    }
    if (gecikmeli) {
      kurKayitZamanlayiciRef.current = setTimeout(() => {
        bulutaYaz(turlar, silinenTurlar, umreciler);
      }, 600);
    } else {
      bulutaYaz(turlar, silinenTurlar, umreciler);
    }
  };

  const handleOdalamaGuncelle = (
    turId: number,
    yeniOdalar: OdaKarti[],
    yeniKilitler?: Record<number, boolean>,
    sehir: "mekke" | "medine" = "mekke"
  ) => {
    titresimVer(10);
    const mekkeAnahtar = String(turId);
    const medineAnahtar = `${turId}_medine`;

    const guncelOdalama: Record<string, OdaKarti[]> =
      sehir === "mekke"
        ? {
            ...odalamaHaritasiRef.current,
            [mekkeAnahtar]: yeniOdalar,
            [medineAnahtar]: yeniOdalar,
          }
        : {
            ...odalamaHaritasiRef.current,
            [medineAnahtar]: yeniOdalar,
          };

    const guncelKilitler: Record<string, Record<number, boolean>> =
      yeniKilitler !== undefined
        ? sehir === "mekke"
          ? {
              ...kilitliOdalarHaritasiRef.current,
              [mekkeAnahtar]: yeniKilitler,
              [medineAnahtar]: yeniKilitler,
            }
          : {
              ...kilitliOdalarHaritasiRef.current,
              [medineAnahtar]: yeniKilitler,
            }
        : kilitliOdalarHaritasiRef.current;

    odalamaHaritasiRef.current = guncelOdalama;
    kilitliOdalarHaritasiRef.current = guncelKilitler;
    setOdalamaHaritasi(guncelOdalama);
    if (yeniKilitler !== undefined) {
      setKilitliOdalarHaritasi(guncelKilitler);
    }
    yerelOdalariYaz(guncelOdalama, guncelKilitler);

    kayitBekleyenOdalamaRef.current = true;
    sonKayitZamaniRef.current = Date.now();
    bulutaYaz(
      turlar,
      silinenTurlar,
      umreciler,
      undefined,
      undefined,
      guncelOdalama,
      guncelKilitler
    );
  };

  const handleUmreciSil = (id: number) => {
    const sira = umreciler.findIndex((u) => u.id === id);
    if (sira < 0) return;
    const silinen = umreciler[sira];
    setUmreciler((liste) => liste.filter((u) => u.id !== id));
    bildir(`${silinen.adSoyad} silindi.`, {
      tur: "silme",
      sure: 10000,
      eylem: {
        etiket: "Geri Al",
        // Bildirim açıkken liste değişmiş olabilir: güncel listeye eski sırasıyla eklenir
        onClick: () =>
          setUmreciler((liste) =>
            liste.some((u) => u.id === id)
              ? liste
              : [...liste.slice(0, sira), silinen, ...liste.slice(sira)]
          ),
      },
    });
  };

  const handlePasaportToggle = (id: number) => {
    titresimVer(12);
    setUmreciler(
      umreciler.map((u) => (u.id === id ? { ...u, pasaportTeslim: !u.pasaportTeslim } : u))
    );
  };

  const handleCantaToggle = (id: number) => {
    titresimVer(12);
    setUmreciler(
      umreciler.map((u) => (u.id === id ? { ...u, cantaTeslim: !u.cantaTeslim } : u))
    );
  };

  const handleVizeDegistir = (id: number) => {
    titresimVer(12);
    const sira: Umreci["vizeDurumu"][] = ["Başvurulmadı", "Bekliyor", "Onaylandı"];
    setUmreciler(
      umreciler.map((u) => {
        if (u.id !== id) return u;
        const sonraki = (sira.indexOf(u.vizeDurumu) + 1) % sira.length;
        return { ...u, vizeDurumu: sira[sonraki] };
      })
    );
  };

  const yedektenVeriyiUygula = async (veriPaketi: {
    turlar: TurPaketi[];
    silinenTurlar?: TurPaketi[];
    umreciler: Umreci[];
    kasa?: unknown[];
    excelSablonlar?: unknown[];
    onKayitlar?: OnKayit[];
    odalamaV2?: Record<string, OdaKarti[]>;
    kilitliOdalarV2?: Record<string, Record<number, boolean>>;
  }) => {
    setTurlar(veriPaketi.turlar);
    setSilinenTurlar(veriPaketi.silinenTurlar || []);
    setUmreciler(veriPaketi.umreciler);
    if (Array.isArray(veriPaketi.kasa)) {
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(veriPaketi.kasa));
      window.dispatchEvent(
        new CustomEvent("nurusiyah:kasa-senkron", { detail: veriPaketi.kasa })
      );
      setKasaAramaListesi(veriPaketi.kasa as Islem[]);
    }
    if (Array.isArray(veriPaketi.onKayitlar)) onKayitlariYaz(veriPaketi.onKayitlar);
    if (Array.isArray(veriPaketi.excelSablonlar)) {
      localStorage.setItem(
        "nurusiyah_excel_sablonlar_v1",
        JSON.stringify(veriPaketi.excelSablonlar)
      );
      setSablonYenileKey((p) => p + 1);
    }
    if (veriPaketi.odalamaV2 && typeof veriPaketi.odalamaV2 === "object") {
      const kilitler =
        veriPaketi.kilitliOdalarV2 && typeof veriPaketi.kilitliOdalarV2 === "object"
          ? veriPaketi.kilitliOdalarV2
          : {};
      odalamaHaritasiRef.current = veriPaketi.odalamaV2;
      kilitliOdalarHaritasiRef.current = kilitler;
      setOdalamaHaritasi(veriPaketi.odalamaV2);
      setKilitliOdalarHaritasi(kilitler);
      yerelOdalariYaz(veriPaketi.odalamaV2, kilitler);
    }
    bulutIlkOkumaTamamRef.current = true;
    await bulutaYaz(
      veriPaketi.turlar,
      veriPaketi.silinenTurlar || [],
      veriPaketi.umreciler,
      veriPaketi.kasa || [],
      veriPaketi.excelSablonlar,
      veriPaketi.odalamaV2,
      veriPaketi.kilitliOdalarV2
    );
    setYedekMesaji("Yedek başarıyla geri yüklendi ve buluta işlendi!");
    setTimeout(() => setYedekMesaji(""), 4000);
  };

const handleYedekIndir = async () => {
    const kasaVerisi = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    const sablonVerisi = JSON.parse(
      localStorage.getItem("nurusiyah_excel_sablonlar_v1") || "[]"
    );
    const yedekPaketi = {
      surum: MEVCUT_SURUM,
      tarih: new Date().toISOString(),
      turlar,
      silinenTurlar,
      umreciler,
      kasa: kasaVerisi,
      excelSablonlar: sablonVerisi,
      onKayitlar,
      odalamaV2: odalamaHaritasiRef.current,
      kilitliOdalarV2: kilitliOdalarHaritasiRef.current,
    };
    const dosyaAdi = `Nurusiyah_Panel_Yedek_${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(yedekPaketi, null, 2)], {
      type: "application/json",
    });
    await dosyaIndir(blob, dosyaAdi);
    setYedekMesaji("JSON yedek dosyası başarıyla indirildi.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const handleYedekYukle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    const okuyucu = new FileReader();
    okuyucu.onload = async (olay) => {
      try {
        const icerik = JSON.parse(String(olay.target?.result || "{}"));
        if (Array.isArray(icerik.turlar) && Array.isArray(icerik.umreciler)) {
          await yedektenVeriyiUygula(icerik);
        } else {
          setYedekMesaji("Hata: Dosyada geçerli tur veya umreci verisi bulunamadı.");
          setTimeout(() => setYedekMesaji(""), 4000);
        }
      } catch {
        setYedekMesaji("Hata: Geçersiz JSON yedek dosyası.");
        setTimeout(() => setYedekMesaji(""), 4000);
      }
    };
    okuyucu.readAsText(dosya);
    e.target.value = "";
  };

  const temaDegistir = () => {
    titresimVer(12);
    const yeni = !koyuTema;
    setKoyuTema(yeni);
    localStorage.setItem("nurusiyah_koyu_tema", String(yeni));
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("ns-dark", yeni);
    }
  };

  const vurguRengiDegistir = (renk: VurguRengi) => {
    titresimVer(10);
    setVurguRengi(renk);
    localStorage.setItem("nurusiyah_vurgu_rengi", renk);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.classList.forEach((className) => {
        if (className.startsWith("ns-accent-")) root.classList.remove(className);
      });
      root.classList.add(`ns-accent-${renk}`);
    }
  };

  const yaziBoyutuDegistir = (boyut: YaziBoyutuSecenegi) => {
    titresimVer(10);
    setYaziBoyutu(boyut);
    localStorage.setItem("nurusiyah_yazi_boyutu", boyut);
  };

  const genelBakisStiliDegistir = (stil: GenelBakisStili) => {
    titresimVer(10);
    setGenelBakisStili(stil);
    localStorage.setItem("nurusiyah_gb_stili", stil);
  };

  const altBarStiliDegistir = (yeniStil: AltBarStili) => {
    titresimVer(12);
    setAltBarStili(yeniStil);
    localStorage.setItem("nurusiyah_alt_bar_stili", yeniStil);
  };

  const yanPanelModuDegistir = (yeniMod: YanPanelModu) => {
    titresimVer(12);
    setYanPanelModu(yeniMod);
    localStorage.setItem("nurusiyah_yan_panel", yeniMod);
    if (yeniMod === "kapali") {
      setMenuAcik(false);
    }
  };

  const operasyonNotuEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniNotMetni.trim()) return;
    titresimVer(14);
    const guncel = [
      { id: yeniId(), metin: yeniNotMetni.trim(), tamamlandi: false },
      ...operasyonNotlari,
    ];
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
    setYeniNotMetni("");
  };

  const operasyonNotuToggle = (id: number) => {
    titresimVer(10);
    const guncel = operasyonNotlari.map((n) =>
      n.id === id ? { ...n, tamamlandi: !n.tamamlandi } : n
    );
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
  };

  const operasyonNotuSil = (id: number) => {
    titresimVer(10);
    const guncel = operasyonNotlari.filter((n) => n.id !== id);
    setOperasyonNotlari(guncel);
    localStorage.setItem("nurusiyah_op_notlar", JSON.stringify(guncel));
  };

  const tamEkranDegistir = () => {
    if (electronMu) {
      console.log("__NS_TOGGLE_FULLSCREEN__");
    } else if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const pinKaydet = () => {
    if (yeniPinInput.length !== 4 || !/^\d{4}$/.test(yeniPinInput)) {
      setYedekMesaji("PIN kodu 4 rakamdan oluşmalıdır.");
      setTimeout(() => setYedekMesaji(""), 3000);
      return;
    }
    setKayitliPin(yeniPinInput);
    localStorage.setItem("nurusiyah_pin_kodu", yeniPinInput);
    setYeniPinInput("");
    setYedekMesaji("4 Haneli Güvenlik PIN Kilidi aktif edildi.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const pinKaldir = () => {
    setKayitliPin("");
    localStorage.removeItem("nurusiyah_pin_kodu");
    setYedekMesaji("Güvenlik PIN Kilidi kaldırıldı.");
    setTimeout(() => setYedekMesaji(""), 3500);
  };

  const devirKurulumunuUygula = async () => {
    const devirUsd = Number(devirKasaTutari) || 0;
    const mevcutKasa = JSON.parse(localStorage.getItem("nurusiyah_kasa_v2") || "[]");
    let guncelKasa = [...mevcutKasa];

    if (devirUsd > 0) {
      const devirKaydi = {
        id: yeniId(),
        tarih: new Date().toLocaleDateString("tr-TR"),
        tip: "Gelir",
        kategori: "Diğer Gelir",
        aciklama: "Sistem Açılış / Kasa Devir Bakiyesi",
        tur: "Genel İşletme (Tur Bağımsız)",
        tutar: devirUsd,
        doviz: "USD",
        yontem: "Devir",
        arsivlendi: false,
      };
      guncelKasa = [devirKaydi, ...guncelKasa];
      localStorage.setItem("nurusiyah_kasa_v2", JSON.stringify(guncelKasa));
      window.dispatchEvent(
        new CustomEvent("nurusiyah:kasa-senkron", { detail: guncelKasa })
      );
      setKasaAramaListesi(guncelKasa);
    }

    const guncelUmreciler = umreciler.map((u) => {
      const girilen = devirYolcuOdemeleri[u.id];
      if (girilen === undefined || girilen.trim() === "") return u;
      const odenen = Math.min(u.toplamTutar, Math.max(0, Number(girilen) || 0));
      return { ...u, odenenTutar: odenen };
    });

    setUmreciler(guncelUmreciler);
    setDevirTamamlandi(true);
    setDevirSihirbaziAcik(false);
    localStorage.setItem("nurusiyah_devir_tamamlandi_v1", "true");

    await bulutaYaz(turlar, silinenTurlar, guncelUmreciler, guncelKasa);
    setYedekMesaji("Açılış devir bakiyesi ve geçmiş yolcu ödemeleri başarıyla işlendi!");
    setTimeout(() => setYedekMesaji(""), 4000);
  };

  const aktifTurlar = turlar.filter((t) => !turGecmisMi(t));
  const aktifTurIdSet = new Set(aktifTurlar.map((t) => t.id));
  const aktifUmreciler = umreciler.filter((u) => aktifTurIdSet.has(u.turId));

  const toplamKontenjan = aktifTurlar.reduce((acc, t) => acc + t.kontenjan, 0);
  const eksikPasaportSayisi = aktifUmreciler.filter(
    (u) => !u.pasaportTeslim
  ).length;
  const eksikVizeSayisi = aktifUmreciler.filter(
    (u) => !(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı"
  ).length;
  const eksikEvrakListesi = aktifUmreciler.filter(
    (u) =>
      !u.pasaportTeslim ||
      (!(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı")
  );
  const eksikPasaportAdet = aktifUmreciler.filter((u) => !u.pasaportTeslim).length;
  const eksikVizeAdet = aktifUmreciler.filter(
    (u) => !(u.muafGiderler || []).includes("vize") && u.vizeDurumu !== "Onaylandı"
  ).length;
  const eksikEvrakSayisi = eksikPasaportAdet + eksikVizeAdet;

  const beklenenToplamCiro = aktifUmreciler.reduce(
    (acc, u) => acc + (u.ucretsizMi ? 0 : Number(u.toplamTutar || 0)),
    0
  );
  const toplamTahsilEdilen = aktifUmreciler.reduce(
    (acc, u) => acc + (u.ucretsizMi ? 0 : Number(u.odenenTutar || 0)),
    0
  );
  const kasaNetUsd = kasaAramaListesi.reduce((net, hareket) => {
    const tutar = Number(hareket.tutar) || 0;
    const doviz = hareket.doviz || "USD";
    const usdTutar =
      doviz === "USD"
        ? tutar
        : doviz === "SAR"
        ? !kurModlari.sarTrySabit && usdSarKur > 0
          ? tutar / usdSarKur
          : usdKur > 0
          ? (tutar * sarKur) / usdKur
          : 0
        : usdKur > 0
        ? tutar / usdKur
        : 0;
    return net + (hareket.tip === "Gelir" ? usdTutar : -usdTutar);
  }, 0);
  const kasaOzetTutari =
    varsayilanDoviz === "USD"
      ? kasaNetUsd
      : varsayilanDoviz === "SAR"
      ? !kurModlari.sarTrySabit && usdSarKur > 0
        ? kasaNetUsd * usdSarKur
        : sarKur > 0
        ? (kasaNetUsd * usdKur) / sarKur
        : 0
      : kasaNetUsd * usdKur;
  const kasaOzetSembol = varsayilanDoviz === "TL" ? "₺" : varsayilanDoviz;

  const usdToSeciliDoviz = (usdTutar: number): number => {
    if (varsayilanDoviz === "USD") return usdTutar;
    if (varsayilanDoviz === "SAR") {
      if (!kurModlari.sarTrySabit && usdSarKur > 0) {
        return usdTutar * usdSarKur;
      }
      return sarKur > 0 ? (usdTutar * usdKur) / sarKur : 0;
    }
    return usdTutar * usdKur;
  };

  const formatSeciliDoviz = (usdTutar: number): string => {
    const cevrilmis = usdToSeciliDoviz(usdTutar);
    const sembol = varsayilanDoviz === "TL" ? "₺" : varsayilanDoviz === "SAR" ? "SAR" : "$";
    return `${cevrilmis.toLocaleString("tr-TR", {
      maximumFractionDigits: varsayilanDoviz === "TL" ? 0 : 2,
    })} ${sembol}`;
  };

  const kalanToplamAlacak = aktifUmreciler.reduce(
    (acc, u) =>
      acc +
      (u.ucretsizMi
        ? 0
        : Math.max(0, Number(u.toplamTutar || 0) - Number(u.odenenTutar || 0))),
    0
  );
  const tahsilatOrani =
    beklenenToplamCiro > 0
      ? Math.min(100, Math.round((toplamTahsilEdilen / beklenenToplamCiro) * 100))
      : 0;

  const yaklasanTurBilgisi = (() => {
    if (aktifTurlar.length === 0) return null;
    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);
    const sirali = [...aktifTurlar].sort(
      (a, b) =>
        new Date(a.baslangicTarihi).getTime() - new Date(b.baslangicTarihi).getTime()
    );
    const gelecekTur =
      sirali.find((t) => new Date(t.baslangicTarihi).getTime() >= bugun.getTime()) ||
      sirali[0];
    const farkGun = Math.ceil(
      (new Date(gelecekTur.baslangicTarihi).getTime() - bugun.getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return { tur: gelecekTur, kalanGun: farkGun };
  })();

  const seciliDetayTuru = turlar.find((t) => t.id === seciliTurDetayId) || null;

  const menuElemanlari: MenuElemani[] = merkezEkleModu
    ? [
        { id: "genel-bakis", ad: "Genel Bakış", kisaAd: "Özet", ikon: LayoutDashboard },
        { id: "turlar", ad: "Turlar & Kafileler", kisaAd: "Turlar", ikon: Plane },
        { id: "umreciler", ad: "Umreciler & Evrak", kisaAd: "Umreciler", ikon: Users },
        { id: "yeni", ad: "Yeni Ekle", kisaAd: "Yeni", ikon: PlusCircle },
        { id: "yazdir", ad: "Listeler & Excel/PDF", kisaAd: "Çıktı", ikon: Printer },
        { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
        { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
      ]
    : [
        { id: "genel-bakis", ad: "Genel Bakış", kisaAd: "Özet", ikon: LayoutDashboard },
        { id: "turlar", ad: "Turlar & Hesaplayıcı", kisaAd: "Turlar", ikon: Plane },
        { id: "umreciler", ad: "Umreciler & Evrak", kisaAd: "Umreciler", ikon: Users },
        { id: "yazdir", ad: "Listeler & Excel/PDF", kisaAd: "Çıktı", ikon: Printer },
        { id: "kasa", ad: "Kasa & Ödemeler", kisaAd: "Kasa", ikon: Wallet },
        { id: "ayarlar", ad: "Ayarlar & Kılavuz", kisaAd: "Ayarlar", ikon: Settings },
      ];

  const sabitKomutlar: EvrenselAramaOgesi[] = [
    {
      id: "cmd-canta",
      grup: "Özellikler & Sayfalar",
      baslik: "Çanta Teslim Durumu (Aldı / Almadı)",
      altBilgi: "Umreciler → Yolcuların çanta teslim sütunu ve durumu",
      etiket: "Çanta",
      anahtarKelimeler: "canta aldi almadi bagaj valiz teslim",
      aksiyon: () => {
        const hedefKelime = trNormal(hizliAramaSorgu).includes("almadi")
          ? "Almadı"
          : trNormal(hizliAramaSorgu).includes("aldi")
          ? "Aldı"
          : "Çanta";
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla(hedefKelime, "umreciler");
      },
    },
    {
      id: "cmd-odeme-umreci",
      grup: "Özellikler & Sayfalar",
      baslik: "Ödeme & Taksit İşlemleri (Yolcu Tahsilatı)",
      altBilgi: "Umreciler → Ödeme gir, taksit böl veya kalan bakiyeyi gör",
      etiket: "Ödeme",
      anahtarKelimeler: "odeme taksit tahsilat borc bakiye kalan para al",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla("Ödeme", "umreciler");
      },
    },
    {
      id: "cmd-vize-durum",
      grup: "Özellikler & Sayfalar",
      baslik: "Vize Durumu (Başvurulmadı / Bekliyor / Onaylandı)",
      altBilgi: "Umreciler → Yolcu vize durumlarını güncelle",
      etiket: "Vize",
      anahtarKelimeler: "vize basvurulmadi bekliyor onaylandi evrak",
      aksiyon: () => {
        const qNorm = trNormal(hizliAramaSorgu);
        const hedef = qNorm.includes("bekliyor")
          ? "Bekliyor"
          : qNorm.includes("onaylandi")
          ? "Onaylandı"
          : qNorm.includes("basvurulmadi")
          ? "Başvurulmadı"
          : "Vize";
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: false,
        });
        metinIleHedefeOdakla(hedef, "umreciler");
      },
    },
    {
      id: "cmd-on-kayit",
      grup: "Özellikler & Sayfalar",
      baslik: "Ön Kayıt",
      altBilgi: "Arayanları kaydet, bekleyenleri gör",
      etiket: "Ön Kayıt",
      anahtarKelimeler: "on kayit arayan arayanlar telefon aday gorusme not",
      aksiyon: () => setOnKayitAcik(true),
    },
    {
      id: "cmd-gider",
      grup: "Özellikler & Sayfalar",
      baslik: "Gider / Harcama / Tahsilat Gir (Kasa)",
      altBilgi: "Kasa & Ödemeler → Yeni gelir veya gider hareketi ekle",
      etiket: "Kasa",
      anahtarKelimeler:
        "gider harcama masraf fatura tahsilat gelir para kasa nakit havale eft bilet otel",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "islem-ekle" });
        metinIleHedefeOdakla("İşlem Ekle", "kasa");
      },
    },
    {
      id: "cmd-kar",
      grup: "Özellikler & Sayfalar",
      baslik: "Tur Bazlı Net Kâr & Zarar Analizi",
      altBilgi: "Kasa & Ödemeler → Kafilelerin ciro, maliyet ve kâr raporu",
      etiket: "Finans",
      anahtarKelimeler:
        "kar zarar ciro bilanco analiz rapor kazanc maliyet ne kadar kazandik kasa",
      aksiyon: () =>
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "rapor" }),
    },
    {
      id: "cmd-umreci-ekle",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Umreci / Yolcu Kaydı Ekle",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu (Manuel, Pasaport, Excel)"
        : "Umreciler & Evrak → Manuel kayıt veya pasaport tarama",
      etiket: "Yolcu",
      anahtarKelimeler:
        "umreci ekle yolcu kayit yeni kisi musteri kaydet manuel bebek cocuk hoca",
      aksiyon: () =>
        merkezEkleModu
          ? navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" })
          : navigasyonKaydet({
              sekme: "umreciler",
              turDetayId: null,
              umreciMod: "kayit-al",
            }),
    },
    {
      id: "cmd-ocr",
      grup: "Özellikler & Sayfalar",
      baslik: "Pasaport Tara (OCR)",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu → Pasaport Tara"
        : "Umreciler → Kayıt & Güncelleme → Pasaport Tara",
      etiket: "Pasaport",
      anahtarKelimeler: "pasaport tara ocr kamera fotograf okut mrz kimlik tc okuma",
      aksiyon: () => {
        if (merkezEkleModu) {
          navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" });
          altSekmeyeGit("pasaport-tara");
          metinIleHedefeOdakla("Pasaport", "yeni");
        } else {
          navigasyonKaydet({
            sekme: "umreciler",
            turDetayId: null,
            umreciMod: "kayit-al",
          });
          altSekmeyeGit("pasaport-tara");
          metinIleHedefeOdakla("Pasaport", "umreciler");
        }
      },
    },
    {
      id: "cmd-excel-aktar",
      grup: "Özellikler & Sayfalar",
      baslik: "Excel'den Toplu Yolcu Aktar",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Yolcu → Excel Aktar"
        : "Umreciler → Kayıt & Güncelleme → Excel Aktar",
      etiket: "Excel",
      anahtarKelimeler: "excel aktar toplu yukle guncelleme xlsx csv dosya",
      aksiyon: () => {
        if (merkezEkleModu) {
          navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "yolcu" });
          altSekmeyeGit("excel-aktar");
          metinIleHedefeOdakla("Excel Dosyası Seç", "yeni");
        } else {
          navigasyonKaydet({
            sekme: "umreciler",
            turDetayId: null,
            umreciMod: "kayit-al",
          });
          altSekmeyeGit("excel-aktar");
          metinIleHedefeOdakla("Excel Dosyası Seç", "umreciler");
        }
      },
    },
    {
      id: "cmd-hoca-prim",
      grup: "Özellikler & Sayfalar",
      baslik: "Kafile Hocaları, Temsilci & Prim Hakedişi",
      altBilgi: "Turlar → Tur Detayı → Hoca & Prim",
      etiket: "Prim",
      anahtarKelimeler: "hoca prim referans temsilci hakedis komisyon enver",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "turlar",
          turDetayId: aktifTurlar[0]?.id ?? null,
        });
        altSekmeyeGit("hoca-prim");
        metinIleHedefeOdakla("Prim", "turlar");
      },
    },
    {
      id: "cmd-eksik",
      grup: "Özellikler & Sayfalar",
      baslik: `Eksik Evrak & Vize Bekleyen Yolcular (${eksikEvrakSayisi} Kişi)`,
      altBilgi: "Umreciler & Evrak → Sadece pasaportu veya vizesi eksik olanlar",
      etiket: "Evrak",
      anahtarKelimeler:
        "eksik evrak pasaport teslim vize basvuru bekliyor onaylanmadi acil",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "umreciler",
          turDetayId: null,
          umreciMod: "liste",
          eksikFiltre: true,
        }),
    },
    {
      id: "cmd-tur-olustur",
      grup: "Özellikler & Sayfalar",
      baslik: "Yeni Tur Oluştur & Maliyet Hesaplayıcı",
      altBilgi: merkezEkleModu
        ? "+ Yeni → Yeni Tur Oluştur & Maliyet Hesaplayıcı"
        : "Turlar & Hesaplayıcı → Uçak, otel SAR/USD fiyat ve paket hesabı",
      etiket: "Turlar",
      anahtarKelimeler:
        "tur olustur yeni kafile maliyet hesaplayici paket fiyat sar dolar ucak otel",
      aksiyon: () =>
        merkezEkleModu
          ? navigasyonKaydet({ sekme: "yeni", turDetayId: null, yeniAlt: "tur" })
          : navigasyonKaydet({ sekme: "turlar", turDetayId: null, turAlt: "yeni" }),
    },
    {
      id: "cmd-odalama",
      grup: "Özellikler & Sayfalar",
      baslik: "Oda Yerleşimi & Odalama Planı",
      altBilgi: "Turlar → İlgili turu seçerek 2'li, 3'lü ve 4'lü oda dağılımını yönetin",
      etiket: "Odalar",
      anahtarKelimeler:
        "oda yerlesimi odalama 2 kisilik 3 kisilik 4 kisilik yatak aile",
      aksiyon: () => {
        navigasyonKaydet({
          sekme: "turlar",
          turDetayId: aktifTurlar[0]?.id ?? null,
        });
        altSekmeyeGit("odalar");
        metinIleHedefeOdakla("Otel Oda Yerleşimi", "turlar");
      },
    },
    {
      id: "cmd-excel-pdf",
      grup: "Özellikler & Sayfalar",
      baslik: "Excel (.xlsx) & PDF Liste Yazdır",
      altBilgi: "Listeler & Excel/PDF → Yolcu isim listesi, hoca yoklama, otobüs listesi",
      etiket: "Çıktı",
      anahtarKelimeler:
        "excel xlsx pdf yazdir cikti liste indir hoca yoklama otobus ucak pnr",
      aksiyon: () => sekmeyeGec("yazdir"),
    },
    {
      id: "cmd-oda-pdf",
      grup: "Özellikler & Sayfalar",
      baslik: "Otel Resepsiyon Oda Dağılım Listesi (PDF)",
      altBilgi: "Listeler & Excel/PDF → Otel girişi için oda oda dağılım çıktısı",
      etiket: "Oda PDF",
      anahtarKelimeler:
        "oda dagilim pdf resepsiyon otel giris check in oda listesi yazdir",
      aksiyon: () => sekmeyeGec("yazdir"),
    },
    {
      id: "cmd-tema",
      grup: "Özellikler & Sayfalar",
      baslik: "Koyu Tema (Obsidyen) & Görünüm",
      altBilgi: "Ayarlar → Tema, Renk & Yazı Boyutu",
      etiket: "Görünüm",
      anahtarKelimeler: "tema koyu acik obsidyen karanlik gorunum",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "tema" });
        metinIleHedefeOdakla("Koyu Tema", "ayarlar");
      },
    },
    ...(
      [
        { id: "gold", ad: "Klasik Altın", kw: "klasik altin sari gold tema renk" },
        { id: "emerald", ad: "Zümrüt Vaha", kw: "zumrut vaha yesil emerald tema renk" },
        { id: "sapphire", ad: "Gece Mavisi", kw: "gece mavisi mavi sapphire tema renk" },
        { id: "crimson", ad: "Kızıl Vaha", kw: "kizil vaha kirmizi bordo crimson tema renk" },
        { id: "monochrome", ad: "Siyah Beyaz", kw: "siyah beyaz monokrom gri tema renk" },
        { id: "amethyst", ad: "Mor Kehribar", kw: "mor kehribar lila amethyst tema renk" },
        { id: "turquoise", ad: "Safir Kubbe", kw: "safir kubbe turkuaz camgobegi tema renk" },
      ] as const
    ).map((r) => ({
      id: `cmd-renk-${r.id}`,
      grup: "Özellikler & Sayfalar" as const,
      baslik: `${r.ad} — Kurumsal Vurgu Rengi`,
      altBilgi: "Ayarlar → Tema, Renk & Yazı Boyutu → Kurumsal Vurgu Rengi",
      etiket: "Renk",
      anahtarKelimeler: r.kw,
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "tema" });
        // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
        metinIleHedefeOdakla(r.ad, "ayarlar");
      },
    })),
    ...(
      [
        { ad: "Büyük Kartlar", kw: "buyuk kartlar genel bakis duzeni" },
        { ad: "Hızlı Başlangıç", kw: "hizli baslangic vitrin genel bakis" },
        { ad: "Yönetici Özeti", kw: "yonetici ozeti minimal genel bakis" },
        { ad: "Görev Odaklı", kw: "gorev odakli aksiyon genel bakis" },
        { ad: "Finans Kokpiti", kw: "finans kokpiti genel bakis" },
        { ad: "Uçuş Takvimi", kw: "ucus takvimi genel bakis" },
      ] as const
    ).map((g, i) => ({
      id: `cmd-gb-${i}`,
      grup: "Özellikler & Sayfalar" as const,
      baslik: `${g.ad} — Genel Bakış Düzeni`,
      altBilgi: "Ayarlar → Ekran Düzeni & Menüler → Genel Bakış Sayfa Düzeni",
      etiket: "Düzen",
      anahtarKelimeler: g.kw,
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "duzen" });
        // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
        metinIleHedefeOdakla(g.ad, "ayarlar");
      },
    })),
    {
      id: "cmd-yan-panel",
      grup: "Özellikler & Sayfalar",
      baslik: "Sol Yan Panel (Döviz, Hesap Makinesi, Notlar, Rehber)",
      altBilgi: "Ayarlar → Ekran Düzeni & Menüler → Sol Yan Panel",
      etiket: "Panel",
      anahtarKelimeler: "sol yan panel doviz cevirici hesap makinesi notlar rehber gizle",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "duzen" });
        metinIleHedefeOdakla("Sol Yan Panel", "ayarlar");
      },
    },
    {
      id: "cmd-alt-bar",
      grup: "Özellikler & Sayfalar",
      baslik: "Alt Menü Stili (Cam, Kapsül, Ada, Çizgili, Tam Bar)",
      altBilgi: "Ayarlar → Ekran Düzeni & Menüler → Alt Menü Stili",
      etiket: "Menü",
      anahtarKelimeler: "alt menu stili bar cam kapsul ada cizgili tam bar",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "duzen" });
        metinIleHedefeOdakla("Alt Menü Stili", "ayarlar");
      },
    },
    {
      id: "cmd-fiili-kasa",
      grup: "Özellikler & Sayfalar",
      baslik: "Kasadaki Para",
      altBilgi: "Kasa & Ödemeler → Kasadaki tutar, gelir/gider toplamları",
      etiket: "Kasa",
      anahtarKelimeler: "gerceklesen fiili kasa net bakiye nakit kasa ozeti",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "rapor" });
        metinIleHedefeOdakla("Fiili", "kasa");
      },
    },
    {
      id: "cmd-sekme-hafiza",
      grup: "Özellikler & Sayfalar",
      baslik: "Sekme Dönüş Hafızası (Kaldığı Yerden Devam Et)",
      altBilgi: "Ayarlar → Açılış & Sekme Hafızası",
      etiket: "Kullanım",
      anahtarKelimeler: "sekme donus hafizasi kaldigi yerden devam et varsayilan acilis sayfasi",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "acilis" });
        metinIleHedefeOdakla("Sekme Dönüş Hafızası", "ayarlar");
      },
    },
    {
      id: "cmd-devir",
      grup: "Özellikler & Sayfalar",
      baslik: "İlk Kurulum ve Devir",
      altBilgi: "Ayarlar → Gelişmiş & Kurulum → Kasa devir ve geçmiş ödemeler",
      etiket: "Kurulum",
      anahtarKelimeler: "devir sihirbazi ilk kurulum acilis bakiyesi kapora",
      aksiyon: () => {
        navigasyonKaydet({ sekme: "ayarlar", turDetayId: null, ayarlarAlt: "gelismis" });
        metinIleHedefeOdakla("Devir Sihirbazı", "ayarlar");
      },
    },
    {
      id: "cmd-pin",
      grup: "Özellikler & Sayfalar",
      baslik: "Ekran Güvenlik Kilidi (PIN)",
      altBilgi: "Ayarlar → Güvenlik Kilidi → 4 haneli şifre koy / kaldır",
      etiket: "Güvenlik",
      anahtarKelimeler: "pin sifre kilit guvenlik parola",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "guvenlik",
        }),
    },
    {
      id: "cmd-kur",
      grup: "Özellikler & Sayfalar",
      baslik: "Döviz Kurları & Varsayılan Para Birimi",
      altBilgi: "Ayarlar → Döviz & Kurlar → canlı / sabit USD, SAR kuru, TL karşılığı",
      etiket: "Döviz",
      anahtarKelimeler: "doviz kur sabit canli usd sar tl dolar riyal para birimi",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "doviz",
        }),
    },
    {
      id: "cmd-yedek",
      grup: "Özellikler & Sayfalar",
      baslik: "Veri Yedekleme, Otomatik Yedekler & Bulut Eşitleme",
      altBilgi: "Ayarlar → Yedekleme, Bulut & Güncelleme",
      etiket: "Yedek",
      anahtarKelimeler:
        "yedek json geri yukle otomatik bulut supabase senkron guncelleme surum apk",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "yedek",
        }),
    },
    {
      id: "cmd-kilavuz",
      grup: "Özellikler & Sayfalar",
      baslik: "Nurusiyah Panel Kullanım Kılavuzu & SSS",
      altBilgi: "Ayarlar → Tüm özelliklerin adım adım anlatımı ve sıkça sorulan sorular",
      etiket: "Yardım",
      anahtarKelimeler: "kilavuz yardim nasil kullanilir rehber aciklama sss sorular",
      aksiyon: () =>
        navigasyonKaydet({
          sekme: "ayarlar",
          turDetayId: null,
          ayarlarAlt: "kilavuz",
        }),
    },
    {
      id: "cmd-ozet",
      grup: "Özellikler & Sayfalar",
      baslik: "Genel Bakış (Ana Sayfa)",
      altBilgi: "Kafile dolulukları, alacak durumu ve özet gösterge paneli",
      etiket: "Ana Sayfa",
      anahtarKelimeler: "genel bakis ana sayfa ozet kokpit",
      aksiyon: () => sekmeyeGec("genel-bakis"),
    },
  ];

  const evrenselSonuclar = ((): EvrenselAramaOgesi[] => {
    if (!hizliAramaAcik && !aramaGovdesi) return [];
    const q = trNormal(hizliAramaSorgu);

    if (!q) {
      const varsayilanTurlar: EvrenselAramaOgesi[] = aktifTurlar.slice(0, 2).map((t) => ({
        id: `tur-${t.id}`,
        grup: "Turlar & Kafileler",
        baslik: t.ad,
        altBilgi: `Gidiş: ${t.baslangicTarihi} • ${
          umreciler.filter((u) => u.turId === t.id).length
        }/${t.kontenjan} Yolcu`,
        etiket: "Kafile",
        anahtarKelimeler: "",
        aksiyon: () => navigasyonKaydet({ sekme: "turlar", turDetayId: t.id }),
      }));

      const oncelikliIdler = [
        "cmd-umreci-ekle",
        "cmd-ocr",
        "cmd-gider",
        "cmd-excel-pdf",
        "cmd-eksik",
        "cmd-tur-olustur",
      ];
      const varsayilanKomutlar = oncelikliIdler
        // eslint-disable-next-line react-hooks/refs -- Ref burada sadece tıklama/seçim anında okunur, ekran çizilirken değil (yanlış alarm).
        .map((id) => sabitKomutlar.find((k) => k.id === id))
        .filter((k): k is EvrenselAramaOgesi => Boolean(k));

      return [...varsayilanTurlar, ...varsayilanKomutlar];
    }

    const kelimeler = q.split(/\s+/).filter(Boolean);
    const eslesiyorMu = (havuz: string) => {
      const normHavuz = trNormal(havuz);
      return kelimeler.every((k) => normHavuz.includes(k));
    };

    // eslint-disable-next-line react-hooks/refs -- Command actions are invoked only after selection.
    const komutSonuclari = sabitKomutlar
      .filter((item) =>
        eslesiyorMu(`${item.baslik} ${item.altBilgi} ${item.anahtarKelimeler}`)
      )
      .sort((a, b) => {
        const aBaslik = trNormal(a.baslik);
        const bBaslik = trNormal(b.baslik);
        const aSkor = aBaslik.startsWith(q) ? 3 : aBaslik.includes(q) ? 2 : 1;
        const bSkor = bBaslik.startsWith(q) ? 3 : bBaslik.includes(q) ? 2 : 1;
        return bSkor - aSkor;
      });

    const turSonuclari: EvrenselAramaOgesi[] = turlar
      .filter((t) =>
        eslesiyorMu(
          `${t.ad} ${t.baslangicTarihi} ${t.mekkeOtel} ${t.medineOtel} ${t.mekkeGece} ${t.medineGece}`
        )
      )
      .map((t) => ({
        id: `tur-${t.id}`,
        grup: "Turlar & Kafileler",
        baslik: t.ad,
        altBilgi: `Gidiş: ${t.baslangicTarihi} • ${t.mekkeGece}G Mekke + ${t.medineGece}G Medine`,
        etiket: `${umreciler.filter((u) => u.turId === t.id).length}/${t.kontenjan} Kişi`,
        anahtarKelimeler: "",
        aksiyon: () => navigasyonKaydet({ sekme: "turlar", turDetayId: t.id }),
      }));

    // Yalnızca mevcut (silinmemiş) turlardaki yolcular aranır; silinen turlarda kalan
    // ya da turu bulunmayan eski kayıtlar sonuçlarda görünmez.
    const umreciSonuclari: EvrenselAramaOgesi[] = umreciler
      .filter((u) => turlar.some((t) => t.id === u.turId))
      .filter((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "";
        return eslesiyorMu(
          `${u.adSoyad} ${u.tcNo} ${u.pasaportNo} ${u.pnrKodu} ${u.telefon} ${u.odaTipi} ${u.vizeDurumu} ${u.referansHoca || ""} ${turAdi}`
        );
      })
      .slice(0, 6)
      .flatMap((u) => {
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "Umre Turu";
        const kalan = Math.max(0, u.toplamTutar - u.odenenTutar);
        const durum = u.ucretsizMi
          ? "Ücretsiz"
          : kalan > 0
          ? `Kalan: ${kalan}$`
          : "Ödendi ✓";

        return [
          {
            id: `umreci-tur-${u.id}`,
            grup: "Umreciler" as const,
            baslik: u.adSoyad,
            altBilgi: `Tur Kartı: ${turAdi} • ${u.pasaportNo || "-"} • ${durum}`,
            etiket: "Tur Kartı",
            anahtarKelimeler: "",
            aksiyon: () => {
              navigasyonKaydet({ sekme: "turlar", turDetayId: u.turId });
              hedefeOdakla(`[data-ns-umreci="${u.id}"]`);
            },
          },
          {
            id: `umreci-liste-${u.id}`,
            grup: "Umreciler" as const,
            baslik: u.adSoyad,
            altBilgi: `Umreciler Listesi • ${turAdi} • ${u.odaTipi || "Oda Belirsiz"}`,
            etiket: "Umreciler",
            anahtarKelimeler: "",
            aksiyon: () => {
              navigasyonKaydet({
                sekme: "umreciler",
                turDetayId: null,
                umreciMod: "liste",
                eksikFiltre: false,
              });
              hedefeOdakla(`[data-ns-umreci="${u.id}"]`);
            },
          },
        ];
      });

    const kasaSonuclari: EvrenselAramaOgesi[] = kasaAramaListesi
      .filter((k) =>
        eslesiyorMu(
          `${k.tip} ${k.kategori || ""} ${k.aciklama} ${k.tur} ${k.tutar} ${k.doviz} ${k.yontem} ${k.tarih}`
        )
      )
      .slice(0, 8)
      .map((k) => ({
        id: `kasa-${k.id}`,
        grup: "Kasa Hareketleri",
        baslik: `${k.tip === "Gelir" ? "+" : "-"}${trSayi(Number(k.tutar))} ${
          k.doviz
        } — ${k.aciklama}`,
        altBilgi: `${k.tarih} • ${k.tur} • ${k.yontem}`,
        etiket: k.tip,
        anahtarKelimeler: "",
        aksiyon: () =>
          navigasyonKaydet({ sekme: "kasa", turDetayId: null, kasaAlt: "hareketler" }),
      }));

    return [
      ...komutSonuclari,
      ...turSonuclari,
      ...umreciSonuclari,
      ...kasaSonuclari,
    ];
  })();

  if (ekranKilitli && kayitliPin) {
    return (
      <div className="min-h-screen bg-[#0E0E10] text-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-xs bg-[#161619] border border-zinc-800 rounded-3xl p-7 text-center space-y-5 shadow-2xl">
          <div
            style={{ color: koyuArkaPlanLogoRengi }}
            className="flex justify-center"
          >
            <Logo className="h-14 w-auto" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Nurusiyah Panel Kilitli</h2>
            <p className="text-xs text-stone-400 mt-1">
              Devam etmek için 4 haneli güvenlik PIN kodunu girin
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoFocus
            value={pinGiris}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              setPinGiris(val);
              if (val === kayitliPin) {
                setEkranKilitli(false);
                setPinGiris("");
              }
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = aktifHexRenk;
              e.currentTarget.style.boxShadow = `0 0 0 3px ${aktifHexRenk}33`;
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "#3f3f46";
              e.currentTarget.style.boxShadow = "none";
            }}
            style={{
              borderColor: aktifHexRenk,
              boxShadow: `0 0 0 3px ${aktifHexRenk}33`,
              outline: "none",
            }}
            placeholder="••••"
            className="w-full h-14 text-center text-2xl tracking-[0.6em] font-mono bg-[#0E0E10] border rounded-2xl transition-all"
          />
          {pinGiris.length === 4 && pinGiris !== kayitliPin && (
            <p className="text-xs text-red-400 font-semibold">Hatalı PIN kodu</p>
          )}
        </div>
      </div>
    );
  }

  const bekleyenOnKayitSayisi = onKayitlar.filter(onKayitAcikMi).length;

  const vurguSinifi =
    vurguRengi === "emerald"
      ? "ns-accent-emerald"
      : vurguRengi === "sapphire"
      ? "ns-accent-sapphire"
      : vurguRengi === "crimson"
      ? "ns-accent-crimson"
      : vurguRengi === "monochrome"
      ? "ns-accent-monochrome"
      : vurguRengi === "amethyst"
      ? "ns-accent-amethyst"
      : vurguRengi === "turquoise"
      ? "ns-accent-turquoise"
      : "ns-accent-gold";

  return (
    <div
      onKeyDown={handleFormEnterGecis}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`ns-root-bg h-[100dvh] overflow-hidden relative flex flex-col pt-3 md:pt-0 touch-pan-y ${
        animasyonAktif ? "transition-colors duration-300" : ""
      } ${koyuTema ? "ns-dark text-stone-100" : "text-stone-900"} ${
        !animasyonAktif ? "ns-no-anim" : ""
      } ${vurguSinifi}`}
    >
      {/* PROFESYONEL AÇILIŞ EKRANI */}
      {acilisGoster && (
        <AcilisEkrani
          setAcilisGoster={setAcilisGoster}
          yuklendi={yuklendi}
          vurguRengi={vurguRengi}
          koyuArkaPlanLogoRengi={koyuArkaPlanLogoRengi}
        />
      )}

      {/* KÖŞE TOAST BİLDİRİMİ */}
      <BildirimKutusu mesaj={yedekMesaji} />
      <GenelBildirim />
      <SilmeOnayi />
      <IpucuKutusu />
      <BildirimKutusu mesaj={cikisUyarisiGoster ? "Çıkmak için geri tuşuna tekrar basın" : ""} tur="bilgi" />

      {/* YAN PANEL & SÜRGÜLÜ TUTAMAK */}
      {yanPanelModu !== "kapali" && (
        <>
          <button
            ref={kulpRef}
            type="button"
            onTouchStart={kulpTouchStart}
            onTouchMove={kulpTouchMove}
            onTouchEnd={kulpTouchEnd}
            onClick={kulpClick}
            title={menuAcik ? "Paneli Kapat" : "Yan Paneli Çek / Aç"}
            style={{
              top: "max(calc(env(safe-area-inset-top) + 20px), 20px)",
              transform: `translate3d(${menuAcik ? PANEL_GENISLIK : 0}px, 0, 0)`,
            }}
            className={`fixed left-0 z-[55] h-11 w-5 rounded-r-xl bg-[#151519] hover:bg-[#1E1E24] ${
              vurguRengi === "monochrome"
                ? "text-white"
                : "text-[var(--ns-accent,#DFB468)]"
            } border-y border-r border-zinc-700 shadow-md flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing will-change-transform`}
          >
            <div className="flex gap-[3px] opacity-85">
              <span className="w-[2px] h-4 rounded-full bg-current" />
              <span className="w-[2px] h-4 rounded-full bg-current" />
            </div>
          </button>

          <aside
            ref={asideRef}
            style={{
              width: `${PANEL_GENISLIK}px`,
              paddingTop: "max(env(safe-area-inset-top), 24px)",
              transform: `translate3d(${menuAcik ? 0 : -PANEL_GENISLIK}px, 0, 0)`,
            }}
            className={`fixed inset-y-2 left-0 z-50 rounded-r-3xl bg-gradient-to-b from-[#1A1A20] via-[#131317] to-[#0D0D10] text-stone-100 flex flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden border-y border-r border-zinc-700/80 px-5 pb-5 pt-7 md:pt-5 will-change-transform ${
              menuAcik ? "shadow-2xl pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="relative z-10 space-y-4 min-w-0">
              <div className="mb-2 border-b border-zinc-800/90 pb-4 flex items-center justify-center">
                <div
                  onClick={() => {
                    sekmeyeGec("genel-bakis");
                    setMenuAcik(false);
                  }}
                  style={{
                    color: vurguRengi === "monochrome" ? "#ffffff" : koyuArkaPlanLogoRengi,
                  }}
                  className="cursor-pointer flex-1 flex items-center justify-center overflow-hidden transition-colors duration-300"
                >
                  <Logo className="w-full max-h-15" />
                </div>
              </div>

              {yanPanelModu === "menu" && (
                <YanPanelMenu
                  menuElemanlari={menuElemanlari}
                  aktifSekme={aktifSekme}
                  sekmeyeGec={sekmeyeGec}
                  setMenuAcik={setMenuAcik}
                />
              )}

              {yanPanelModu === "notlar" && (
                <YanPanelNotlar
                  operasyonNotuEkle={operasyonNotuEkle}
                  yeniNotMetni={yeniNotMetni}
                  setYeniNotMetni={setYeniNotMetni}
                  operasyonNotlari={operasyonNotlari}
                  operasyonNotuToggle={operasyonNotuToggle}
                  operasyonNotuSil={operasyonNotuSil}
                />
              )}

              {yanPanelModu === "doviz" && (
                <YanPanelDoviz
                  ceviriTutar={ceviriTutar}
                  ceviriBirim={ceviriBirim}
                  usdKur={usdKur}
                  sarKur={sarKur}
                  kurlariCek={kurlariCek}
                  kurGuncelleniyor={kurGuncelleniyor}
                  setCeviriTutar={setCeviriTutar}
                  setCeviriBirim={setCeviriBirim}
                />
              )}

              {yanPanelModu === "rehber" && (
                <YanPanelOtelRehberi
                  turlar={turlar}
                  umreciler={umreciler}
                  navigasyonKaydet={navigasyonKaydet}
                  setMenuAcik={setMenuAcik}
                />
              )}

              {yanPanelModu === "hesap" && (
                <YanPanelHesapMakinesi
                  hesapOnceki={hesapOnceki}
                  hesapIslem={hesapIslem}
                  hesapEkran={hesapEkran}
                  hesapTusBas={hesapTusBas}
                />
              )}
            </div>

            <div className="relative z-10 space-y-2.5">
              <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
                {(
                  [
                    { id: "doviz", ad: "Döviz", ikon: ArrowLeftRight },
                    { id: "hesap", ad: "Hesap", ikon: Calculator },
                    { id: "notlar", ad: "Not", ikon: StickyNote },
                    { id: "rehber", ad: "Otel", ikon: Building2 },
                    { id: "menu", ad: "Menü", ikon: LayoutDashboard },
                  ] as const
                ).map((item) => {
                  const Ikon = item.ikon;
                  const aktif = yanPanelModu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => yanPanelModuDegistir(item.id)}
                      title={item.ad}
                      className={`touch-manipulation flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[9.5px] font-bold transition ${
                        aktif
                          ? "bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] shadow-xs"
                          : "text-stone-400 hover:bg-white/[0.07] hover:text-stone-100"
                      }`}
                    >
                      <Ikon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-full leading-none">
                        {item.ad}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white/[0.04] p-3.5 rounded-2xl text-xs space-y-1.5 border border-white/10">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-stone-400">Bulut:</span>
                  <button
                    type="button"
                    onClick={() => buluttanCek(false)}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    {bulutDurumu}
                  </button>
                </div>
                <div className="flex justify-between text-stone-300 text-[11px]">
                  <span>1 USD: {usdKur.toFixed(2)}₺</span>
                  <span>1 SAR: {sarKur.toFixed(2)}₺</span>
                </div>
              </div>
            </div>
          </aside>
        </>
      )}

      {menuAcik && yanPanelModu !== "kapali" && (
        <div
          onClick={() => setMenuAcik(false)}
          className="fixed inset-0 z-[45] bg-black/30"
        />
      )}

      {guncellemeBilgisi && guncellemeModaliAcik && (
        <GuncellemeModali
          bilgi={guncellemeBilgisi}
          mevcutSurum={MEVCUT_SURUM}
          electronMu={electronMu}
          onKapat={() => setGuncellemeModaliAcik(false)}
        />
      )}

      {/* ÜST PANEL (HEADER) + TEK EVRENSEL MİNİMAL GERİ OK UCU */}
      <div className="ns-ust-kap px-3 pt-1 md:pt-5 w-full shrink-0">

        <div className="relative mb-3">
          {/* ÖN KAYIT PANELİ: üst çubuğu örterek onunla aynı hizada açılır. Kapanınca
              yarım kalan form kaybolmasın diye kaldırılmaz, gizlenir. */}
          {yuklendi && (
            <div
              inert={!onKayitAcik}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className={`ns-ok-panel ${
                onKayitAcik ? "ns-acik" : ""
              } absolute z-[901] top-0 inset-x-0 h-[min(680px,calc(100dvh-105px))] md:h-[min(660px,calc(100dvh-125px))] min-h-[360px]`}
            >
              <OnKayitSayfasi
                kayitlar={onKayitlar}
                turlar={turlar}
                onDegistir={handleOnKayitDegistir}
                onKaydaCevir={handleOnKaydiCevir}
                bekleyenSayisi={bekleyenOnKayitSayisi}
                acik={onKayitAcik}
                onKapat={onKayitAcKapat}
              />
            </div>
          )}

          {/* MASAÜSTÜ: BEYAZ KUTUNUN KONUMUNU HİÇ BOZMADAN HEMEN SOL DIŞINDA MİNİMAL GERİ OK UCU */}
          <button
            type="button"
            data-ns-geri-buton="true"
            onClick={geriGit}
            disabled={gecmisIndeks <= 0}
            title="Geri Git (Alt + Sol Ok)"
            style={
              gecmisIndeks > 0
                ? {
                    color:
                      vurguRengi === "gold"
                        ? koyuTema
                          ? "#E6BE74"
                          : "#B88B4A"
                        : aktifHexRenk,
                  }
                : undefined
            }
            className={`hidden md:flex touch-manipulation items-center justify-center w-8 h-8 rounded-full md:absolute md:-left-9 md:top-1/2 md:-translate-y-1/2 z-10 transition-all ${
              gecmisIndeks > 0
                ? "hover:bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] hover:-translate-x-0.5 active:scale-90 cursor-pointer"
                : "text-stone-400 opacity-25 cursor-default"
            }`}
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.4]" />
          </button>

          <header className="relative w-full bg-white px-4 py-2.5 md:px-6 md:py-3 rounded-2xl border border-stone-200/80 shadow-xs">
            <div className="hidden md:grid md:grid-cols-3 items-center gap-3">
              <div className="min-w-0 pl-2">
                <h2 className="text-xl font-semibold tracking-wide text-stone-800 truncate">
                  {aktifSekme === "turlar" && seciliDetayTuru
                    ? seciliDetayTuru.ad.toLocaleUpperCase("tr-TR")
                    : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
                </h2>
              </div>

              <div className="flex items-center justify-center gap-1">
                <span className="hidden lg:block w-px h-12 bg-stone-300/80 shadow-[2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
                <div
                  onClick={anaSayfayaSifirla}
                  style={{ color: uyumluLogoRengi }}
                  className="cursor-pointer transition-all active:scale-95"
                >
                  <Logo className="h-18 scale-80 w-auto" />
                </div>
                <span className="hidden lg:block w-px h-12 bg-stone-300/80 shadow-[-2px_0_6px_rgba(0,0,0,0.06)] shrink-0" />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onKayitAcKapat}
                  aria-expanded={onKayitAcik}
                  title="Ön Kayıt: arayanları kaydet"
                  className={`touch-manipulation relative h-9 w-[102px] gap-2 text-xs shrink-0 rounded-xl font-semibold inline-flex items-center justify-center whitespace-nowrap transition active:scale-95 border bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100 hover:border-[var(--ns-accent,#DFB468)] hover:shadow-xs`}
                >
                  <PhoneCall className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                  Ön Kayıt
                  {bekleyenOnKayitSayisi > 0 && (
                    <span
                      aria-label={`${bekleyenOnKayitSayisi} kişi bekliyor`}
                      className={`absolute transition-opacity duration-150 ${hizliAramaAcik ? "opacity-0" : ""} -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[10px] font-bold leading-none flex items-center justify-center`}
                    >
                      {bekleyenOnKayitSayisi > 99 ? "99+" : bekleyenOnKayitSayisi}
                    </span>
                  )}
                </button>

                <div className="relative h-9 w-[74px] shrink-0">
                  <div
                    className={`ns-arama-kutu absolute right-0 top-0 rounded-xl border overflow-hidden transform-gpu ${
                      hizliAramaAcik
                        ? "ns-acik z-50 w-[360px] bg-white border-stone-200 shadow-2xl"
                        : `${aramaGovdesi ? "z-50" : "z-10"} w-[74px] bg-stone-50 border-stone-200 hover:bg-stone-100 hover:border-[var(--ns-accent,#DFB468)] hover:shadow-xs cursor-pointer select-none`
                    }`}
                    onClick={() => {
                      if (!hizliAramaAcik) aramaPenceresiniAc();
                    }}
                  >
                    <div
                      className={`h-[34px] flex items-center ${
                        hizliAramaAcik ? "px-2 gap-1.5" : "px-3 gap-1.5"
                      }`}
                    >
                      {hizliAramaAcik ? (
                        <button
                          type="button"
                          title="Ara (En Üstteki Sonuca Git)"
                          onClick={(e) => {
                            e.stopPropagation();
                            const hedef = evrenselSonuclar[0];
                            if (hedef) {
                              hedef.aksiyon();
                              setHizliAramaAcik(false);
                              setHizliAramaSorgu("");
                            }
                          }}
                          className="touch-manipulation p-1 rounded-lg hover:bg-stone-100 active:scale-75 transition-transform duration-150 shrink-0 cursor-pointer"
                        >
                          <Search className="ns-arama-ikon-yuvarlan w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />
                        </button>
                      ) : (
                        <Search className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                      )}
                      {hizliAramaAcik ? (
                        <>
                          <input
                            type="text"
                            autoFocus
                            placeholder="Herhangi bir şey arayın..."
                            value={hizliAramaSorgu}
                            onChange={(e) => {
                              setHizliAramaSorgu(e.target.value);
                              setSeciliAramaIndeks(-1);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setSeciliAramaIndeks((prev) =>
                                  evrenselSonuclar.length > 0
                                    ? (prev + 1) % evrenselSonuclar.length
                                    : -1
                                );
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setSeciliAramaIndeks((prev) =>
                                  evrenselSonuclar.length > 0
                                    ? prev <= 0
                                      ? evrenselSonuclar.length - 1
                                      : prev - 1
                                    : -1
                                );
                              } else if (e.key === "Enter") {
                                const hedef =
                                  seciliAramaIndeks >= 0
                                    ? evrenselSonuclar[seciliAramaIndeks]
                                    : evrenselSonuclar[0];
                                if (hedef) {
                                  e.preventDefault();
                                  hedef.aksiyon();
                                  setHizliAramaAcik(false);
                                  setHizliAramaSorgu("");
                                }
                              }
                            }}
                            className="ns-search-input ns-arama-icerik flex-1 min-w-0 text-xs font-semibold bg-transparent focus:outline-none border-none placeholder:select-none"
                          />
                          {hizliAramaSorgu && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHizliAramaSorgu("");
                                setSeciliAramaIndeks(-1);
                              }}
                              className="text-[11px] text-stone-400 hover:text-stone-700 px-1 shrink-0"
                            >
                              Temizle
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHizliAramaAcik(false);
                            }}
                            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-stone-600 whitespace-nowrap select-none">
                          Ara
                        </span>
                      )}
                    </div>

                    {aramaGovdesi && (
                      <div inert={!hizliAramaAcik} className={`ns-arama-govde overflow-hidden ${hizliAramaAcik ? "ns-acik" : ""}`}>
                      <div className="min-h-0">
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onMouseMove={() => {
                          if (seciliAramaIndeks !== -1) setSeciliAramaIndeks(-1);
                        }}
                        className="w-[var(--arama-en,358px)] max-h-[340px] overflow-y-auto border-t border-stone-200 p-2 space-y-2.5 text-xs select-none"
                      >
                        {evrenselSonuclar.length === 0 ? (
                          <p className="text-center text-stone-400 py-8">
                            &quot;{hizliAramaSorgu}&quot; ile eşleşen bir sonuç bulunamadı.
                          </p>
                        ) : (
                          (
                            [
                              "Özellikler & Sayfalar",
                              "Turlar & Kafileler",
                              "Umreciler",
                              "Kasa Hareketleri",
                            ] as const
                          ).map((grupAdi) => {
                            const grupOgeleri = evrenselSonuclar.filter(
                              (o) => o.grup === grupAdi
                            );
                            if (grupOgeleri.length === 0) return null;

                            return (
                              <div key={grupAdi} className="space-y-0.5">
                                <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2 pb-0.5">
                                  {grupAdi} ({grupOgeleri.length})
                                </p>
                                {grupOgeleri.map((oge) => {
                                  const globalIdx = evrenselSonuclar.findIndex(
                                    (x) => x.id === oge.id
                                  );
                                  const secili = globalIdx === seciliAramaIndeks;

                                  return (
                                    <button
                                      key={oge.id}
                                      type="button"
                                      onClick={() => {
                                        oge.aksiyon();
                                        setHizliAramaAcik(false);
                                        setHizliAramaSorgu("");
                                      }}
                                      className={`ns-search-item w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left text-stone-800 ${
                                        secili ? "is-active" : ""
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="ns-search-title font-bold truncate text-xs text-stone-800">
                                          {oge.baslik}
                                        </p>
                                        <p className="ns-search-sub text-[10px] truncate mt-0.5 text-stone-500">
                                          {oge.altBilgi}
                                        </p>
                                      </div>

                                      {oge.etiket && (
                                        <span className="ns-search-badge shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 text-stone-600">
                                          {oge.etiket} →
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            );
                          })
                        )}
                      </div>
                      </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="md:hidden py-2.5">
              <div className="flex items-center justify-between gap-2 px-5">
                <div
                  onClick={anaSayfayaSifirla}
                  style={{ color: uyumluLogoRengi }}
                  className="cursor-pointer transition-all active:scale-95 shrink-0"
                >
                  <Logo className="h-10 scale-120 w-auto" />
                </div>

                <div className="flex items-center justify-end gap-3 shrink-0 -mr-3">
                  <button
                    type="button"
                    onClick={onKayitAcKapat}
                    aria-expanded={onKayitAcik}
                    title="Ön Kayıt: arayanları kaydet"
                    className={`touch-manipulation relative h-8 w-10 shrink-0 rounded-xl inline-flex items-center justify-center transition active:scale-95 border bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100 hover:border-[var(--ns-accent,#DFB468)] hover:shadow-xs`}
                  >
                    <PhoneCall className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                    <span className="sr-only">Ön Kayıt</span>
                    {bekleyenOnKayitSayisi > 0 && (
                      <span
                        aria-label={`${bekleyenOnKayitSayisi} kişi bekliyor`}
                        className={`absolute transition-opacity duration-150 ${hizliAramaAcik ? "opacity-0" : ""} -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-fg,#111113)] text-[10px] font-bold leading-none flex items-center justify-center`}
                      >
                        {bekleyenOnKayitSayisi > 99 ? "99+" : bekleyenOnKayitSayisi}
                      </span>
                    )}
                  </button>

                  <div className="relative h-8 w-[64px] shrink-0">
                    <div
                      ref={mobilAramaRef}
                      className={`ns-arama-kutu absolute right-0 top-0 rounded-xl border overflow-hidden ${
                        hizliAramaAcik
                          ? "ns-acik z-50 w-[64px] bg-white border-stone-200 shadow-2xl"
                          : `${aramaGovdesi ? "z-50" : "z-10"} w-[64px] bg-stone-50 border-stone-200 hover:border-[var(--ns-accent,#DFB468)] active:scale-95 cursor-pointer select-none`
                      }`}
                      onClick={() => {
                        if (!hizliAramaAcik) aramaPenceresiniAc();
                      }}
                    >
                      <div
                        className={`h-[30px] flex items-center ${
                          hizliAramaAcik ? "px-2 gap-1.5" : "px-2.5 gap-1"
                        }`}
                      >
                        {hizliAramaAcik ? (
                          <button
                            type="button"
                            title="Ara"
                            onClick={(e) => {
                              e.stopPropagation();
                              const hedef = evrenselSonuclar[0];
                              if (hedef) {
                                hedef.aksiyon();
                                setHizliAramaAcik(false);
                                setHizliAramaSorgu("");
                              }
                            }}
                            className="touch-manipulation p-1 rounded-lg active:scale-75 transition-transform duration-150 shrink-0"
                          >
                            <Search className="ns-arama-ikon-yuvarlan w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)]" />
                          </button>
                        ) : (
                          <Search className="w-3.5 h-3.5 text-[var(--ns-accent-text,#B88B4A)] shrink-0" />
                        )}
                        {hizliAramaAcik ? (
                          <>
                            <input
                              type="text"
                              autoFocus
                              placeholder="Herhangi bir şey arayın..."
                              value={hizliAramaSorgu}
                              onChange={(e) => {
                                setHizliAramaSorgu(e.target.value);
                                setSeciliAramaIndeks(-1);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  const hedef =
                                    seciliAramaIndeks >= 0
                                      ? evrenselSonuclar[seciliAramaIndeks]
                                      : evrenselSonuclar[0];
                                  if (hedef) {
                                    e.preventDefault();
                                    hedef.aksiyon();
                                    setHizliAramaAcik(false);
                                    setHizliAramaSorgu("");
                                  }
                                }
                              }}
                              className="ns-arama-icerik flex-1 min-w-0 text-xs font-semibold bg-transparent focus:outline-none border-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setHizliAramaAcik(false);
                              }}
                              className="ns-arama-icerik p-0.5 rounded-lg text-stone-400 hover:text-stone-700 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-stone-600 whitespace-nowrap">
                            Ara
                          </span>
                        )}
                      </div>

                      {aramaGovdesi && (
                        <div inert={!hizliAramaAcik} className={`ns-arama-govde overflow-hidden ${hizliAramaAcik ? "ns-acik" : ""}`}>
                        <div className="min-h-0">
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-[var(--arama-en,358px)] max-h-[320px] overflow-y-auto border-t border-stone-200 p-2 space-y-2.5 text-xs select-none"
                        >
                          {evrenselSonuclar.length === 0 ? (
                            <p className="text-center text-stone-400 py-8">
                              &quot;{hizliAramaSorgu}&quot; ile eşleşen bir sonuç bulunamadı.
                            </p>
                          ) : (
                            (
                              [
                                "Özellikler & Sayfalar",
                                "Turlar & Kafileler",
                                "Umreciler",
                                "Kasa Hareketleri",
                              ] as const
                            ).map((grupAdi) => {
                              const grupOgeleri = evrenselSonuclar.filter(
                                (o) => o.grup === grupAdi
                              );
                              if (grupOgeleri.length === 0) return null;

                              return (
                                <div key={grupAdi} className="space-y-0.5">
                                  <p className="font-bold text-stone-400 uppercase tracking-wider text-[10px] px-2 pb-0.5">
                                    {grupAdi} ({grupOgeleri.length})
                                  </p>
                                  {grupOgeleri.map((oge) => (
                                    <button
                                      key={oge.id}
                                      type="button"
                                      onClick={() => {
                                        oge.aksiyon();
                                        setHizliAramaAcik(false);
                                        setHizliAramaSorgu("");
                                      }}
                                      className="ns-search-item w-full flex items-center justify-between gap-2 p-2 rounded-xl text-left text-stone-800"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <p className="ns-search-title font-bold truncate text-xs text-stone-800">
                                          {oge.baslik}
                                        </p>
                                        <p className="ns-search-sub text-[10px] truncate mt-0.5 text-stone-500">
                                          {oge.altBilgi}
                                        </p>
                                      </div>

                                      {oge.etiket && (
                                        <span className="ns-search-badge shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-stone-100 text-stone-600">
                                          {oge.etiket} →
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              );
                            })
                          )}
                        </div>
                        </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* MOBİL: LOGO & ARA'YA DOKUNMADAN, BAŞLIĞIN SOLUNDAKİ BOŞLUKTA MİNİMAL GERİ OK UCU */}
              <div className="relative px-4 mt-1.5 flex items-center justify-center transform translate-y-2">
                <button
                  type="button"
                  data-ns-geri-buton="true"
                  onClick={geriGit}
                  disabled={gecmisIndeks <= 0}
                  title="Geri Git"
                  style={
                    gecmisIndeks > 0
                      ? {
                          color:
                            vurguRengi === "gold"
                              ? koyuTema
                                ? "#E6BE74"
                                : "#B88B4A"
                              : aktifHexRenk,
                        }
                      : undefined
                  }
                  className={`touch-manipulation absolute left-2 p-1 rounded-full transition-all ${
                    gecmisIndeks > 0
                      ? "active:scale-90 cursor-pointer"
                      : "text-stone-400 opacity-25 cursor-default"
                  }`}
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
                </button>

                <h2 className="text-base font-semibold tracking-wide text-stone-800 leading-snug inline-block truncate max-w-[78%]">
                  {aktifSekme === "turlar" && seciliDetayTuru
                    ? seciliDetayTuru.ad.toLocaleUpperCase("tr-TR")
                    : menuElemanlari.find((m) => m.id === aktifSekme)?.ad}
                </h2>
              </div>
            </div>
          </header>

          {hizliAramaAcik && (
            <div
              onClick={() => setHizliAramaAcik(false)}
              className="fixed inset-0 z-40 bg-black/15"
            />
          )}
        </div>
      </div>

      {/* 6 SAYFA YAN YANA 144 HZ GPU PAGER */}
      <div className="relative flex-1 w-full overflow-hidden">
        {bilgisayarMi && !onKayitAcik && !menuAcik && !(aktifSekme === "turlar" && seciliTurDetayId !== null) && (
          <YanOklar
            onceki={menuElemanlari[suAnkiSekmeIndex - 1]}
            sonraki={menuElemanlari[suAnkiSekmeIndex + 1]}
            onGit={sekmeyeGec}
          />
        )}
        <div
          ref={pagerTrackRef}
          inert={onKayitAcik}
          style={{
            transform: `translate3d(${-suAnkiSekmeIndex * ekranGenisligi}px, 0, 0)`,
          }}
          className="ns-sayfalar flex h-full will-change-transform"
        >
          {/* SAYFA 1: GENEL BAKIŞ */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility: suAnkiSekmeIndex > 1 ? "hidden" : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full space-y-5 pt-1">
              <GenelBakisSayfasi
                genelBakisStili={genelBakisStili}
                navigasyonKaydet={navigasyonKaydet}
                sekmeyeGec={sekmeyeGec}
                aktifTurlar={aktifTurlar}
                yaklasanTurBilgisi={yaklasanTurBilgisi}
                aktifUmreciler={aktifUmreciler}
                toplamKontenjan={toplamKontenjan}
                eksikEvrakSayisi={eksikEvrakSayisi}
                formatSeciliDoviz={formatSeciliDoviz}
                kalanToplamAlacak={kalanToplamAlacak}
                tahsilatOrani={tahsilatOrani}
                umreciler={umreciler}
                toplamTahsilEdilen={toplamTahsilEdilen}
                beklenenToplamCiro={beklenenToplamCiro}
                eksikEvrakListesi={eksikEvrakListesi}
                turlar={turlar}
                handlePasaportToggle={handlePasaportToggle}
                handleVizeDegistir={handleVizeDegistir}
                tlKarsiligiGoster={tlKarsiligiGoster}
                varsayilanDoviz={varsayilanDoviz}
                usdKur={usdKur}
                eksikPasaportSayisi={eksikPasaportSayisi}
                eksikVizeSayisi={eksikVizeSayisi}
                kasaOzetTutari={kasaOzetTutari}
                kasaOzetSembol={kasaOzetSembol}
              />
            </div>
          </div>

          {/* SAYFA 2: TURLAR & HESAPLAYICI */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("turlar") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "turlar") &&
                (Math.abs(sekmeIdx("turlar") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("turlar")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "turlar"}
                    deps={[
                      seciliDetayTuru,
                      turAltSekme,
                      merkezEkleModu,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      odalamaHaritasi,
                      kilitliOdalarHaritasi,
                      titresimAktif,
                    ]}
                  >
                    {seciliDetayTuru ? (
                      <div
                        key={`tur-detay-${seciliDetayTuru.id}`}
                        className="animate-ns-enter"
                      >
                        <TurDetay
                          tur={seciliDetayTuru}
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          usdSarKur={usdSarKur}
                          sarTrySabit={kurModlari.sarTrySabit}
                          turlar={turlar}
                          umreciler={umreciler}
                          kayitliOdalar={
                            odalamaHaritasi[String(seciliDetayTuru.id)] || []
                          }
                          kayitliKilitliOdalar={
                            kilitliOdalarHaritasi[String(seciliDetayTuru.id)] || {}
                          }
                          kayitliMedineOdalar={
                            odalamaHaritasi[`${seciliDetayTuru.id}_medine`]
                          }
                          kayitliMedineKilitliOdalar={
                            kilitliOdalarHaritasi[`${seciliDetayTuru.id}_medine`]
                          }
                          onOdalarDegistir={handleOdalamaGuncelle}
                          onGeriDon={() => navigasyonKaydet({ turDetayId: null })}
                          onTurGuncelle={(guncel) => handleTurKaydet(guncel, true)}
                          onTurSil={(id) => {
                            handleTurSil(id);
                            navigasyonKaydet({ turDetayId: null });
                          }}
                          onUmreciEkle={handleUmreciEkle}
                          onUmreciGuncelle={handleUmreciGuncelle}
                          onTopluPnrAta={handleTopluPnrAta}
                          onKasaGuncelle={handleKasaGuncelle}
                          onOdemeEkle={handleOdemeEkle}
                          onUmreciSil={handleUmreciSil}
                          onPasaportToggle={handlePasaportToggle}
                          onVizeDegistir={handleVizeDegistir}
                          onCantaToggle={handleCantaToggle}
                        />
                      </div>
                    ) : (
                      <div key="tur-liste" className="animate-ns-enter">
                        <TurHesaplayici
                          aktifSekme={aktifSekme}
                          disAltSekme={turAltSekme}
                          yeniTurSekmesiniGizle={merkezEkleModu}
                          onAltSekmeDegistir={(alt) =>
                            navigasyonKaydet({ turAlt: alt })
                          }
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          turlar={turlar}
                          silinenTurlar={silinenTurlar}
                          umreciler={umreciler}
                          onTurKaydet={handleTurKaydet}
                          onTurSil={handleTurSil}
                          onTurGeriYukle={handleTurGeriYukle}
                          onTurKaliciSil={handleTurKaliciSil}
                          onTurDetayAc={(id) =>
                            navigasyonKaydet({ turDetayId: id })
                          }
                        />
                      </div>
                    )}
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 3: UMRECİLER & EVRAK */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("umreciler") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "umreciler") &&
                (Math.abs(sekmeIdx("umreciler") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("umreciler")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "umreciler"}
                    deps={[
                      umreciAnaMod,
                      merkezEkleModu,
                      umreciEksikFiltresi,
                      aktarilanOnKayit,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      titresimAktif,
                    ]}
                  >
                    <UmreciTakip
                      aktifSekme={aktifSekme}
                      gorunumModu={merkezEkleModu ? "sadece-liste" : "tam"}
                      disAnaMod={umreciAnaMod}
                      onAnaModDegistir={(mod) =>
                        navigasyonKaydet({ umreciMod: mod })
                      }
                      turlar={turlar}
                      umreciler={umreciler}
                      varsayilanDoviz={varsayilanDoviz}
                      usdKur={usdKur}
                      sarKur={sarKur}
                      varsayilanSadeceEksikler={umreciEksikFiltresi}
                      hazirForm={merkezEkleModu ? null : aktarilanOnKayit}
                      onHazirFormBirak={() => setAktarilanOnKayit(null)}
                      onUmreciEkle={handleUmreciEkle}
                      onTopluUmreciEkle={handleTopluUmreciEkle}
                      onUmreciGuncelle={handleUmreciGuncelle}
                      onOdemeEkle={handleOdemeEkle}
                      onUmreciSil={handleUmreciSil}
                      onPasaportToggle={handlePasaportToggle}
                      onVizeDegistir={handleVizeDegistir}
                      onCantaToggle={handleCantaToggle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* ORTA SAYFA: + YENİ MERKEZİ (Sadece Yeni Düzende) */}
          {merkezEkleModu && (
            <div
              style={{
                width: `${ekranGenisligi}px`,
                visibility:
                  Math.abs(sekmeIdx("yeni") - suAnkiSekmeIndex) > 1
                    ? "hidden"
                    : "visible",
              }}
              className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
            >
              <div className="max-w-7xl mx-auto w-full pt-1 space-y-4">
                {yuklendi &&
                  (!acilisGoster || aktifSekme === "yeni") &&
                  (Math.abs(sekmeIdx("yeni") - suAnkiSekmeIndex) <= 1 ||
                    ziyaretEdilenSekmeler.includes("yeni")) && (
                    <SayfaKapsayici
                      aktif={aktifSekme === "yeni"}
                      deps={[
                        yeniAltSekme,
                        aktarilanOnKayit,
                        varsayilanDoviz,
                        usdKur,
                        sarKur,
                        turlar,
                        silinenTurlar,
                        umreciler,
                        titresimAktif,
                      ]}
                    >
                      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigasyonKaydet({ yeniAlt: "tur" })}
                          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition cursor-pointer ${
                            yeniAltSekme === "tur"
                              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          <Plane className="w-4 h-4 shrink-0" />
                          <span>Yeni Tur Oluştur</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => navigasyonKaydet({ yeniAlt: "yolcu" })}
                          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition cursor-pointer ${
                            yeniAltSekme === "yolcu"
                              ? "ns-grad-btn shadow-xs"
                              : "text-stone-600 hover:bg-stone-100"
                          }`}
                        >
                          <UserPlus className="w-4 h-4 shrink-0" />
                          <span>Yeni Yolcu Ekle</span>
                        </button>
                      </div>

                      {yeniAltSekme === "tur" ? (
                        <TurHesaplayici
                          aktifSekme="turlar"
                          sadeceYeniForm={true}
                          onYeniTurKaydedildi={() =>
                            navigasyonKaydet({
                              sekme: "turlar",
                              turDetayId: null,
                              turAlt: "aktif",
                            })
                          }
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          turlar={turlar}
                          silinenTurlar={silinenTurlar}
                          umreciler={umreciler}
                          onTurKaydet={handleTurKaydet}
                          onTurSil={handleTurSil}
                          onTurGeriYukle={handleTurGeriYukle}
                          onTurKaliciSil={handleTurKaliciSil}
                          onTurDetayAc={(id) =>
                            navigasyonKaydet({ sekme: "turlar", turDetayId: id })
                          }
                        />
                      ) : (
                        <UmreciTakip
                          aktifSekme="umreciler"
                          gorunumModu="sadece-kayit"
                          hazirForm={aktarilanOnKayit}
                          onHazirFormBirak={() => setAktarilanOnKayit(null)}
                          onListeyeGit={() =>
                            navigasyonKaydet({
                              sekme: "umreciler",
                              turDetayId: null,
                              umreciMod: "liste",
                            })
                          }
                          turlar={turlar}
                          umreciler={umreciler}
                          varsayilanDoviz={varsayilanDoviz}
                          usdKur={usdKur}
                          sarKur={sarKur}
                          onUmreciEkle={handleUmreciEkle}
                          onTopluUmreciEkle={handleTopluUmreciEkle}
                          onUmreciGuncelle={handleUmreciGuncelle}
                          onOdemeEkle={handleOdemeEkle}
                          onUmreciSil={handleUmreciSil}
                          onPasaportToggle={handlePasaportToggle}
                          onVizeDegistir={handleVizeDegistir}
                          onCantaToggle={handleCantaToggle}
                        />
                      )}
                    </SayfaKapsayici>
                  )}
              </div>
            </div>
          )}

          {/* SAYFA 4: LİSTELER & EXCEL/PDF */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("yazdir") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "yazdir") &&
                (Math.abs(sekmeIdx("yazdir") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("yazdir")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "yazdir"}
                    deps={[
                      sablonYenileKey,
                      yazdirCiktiModu,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      odalamaHaritasi,
                      titresimAktif,
                    ]}
                  >
                    <ListeYazdirmaAraci
                      key={sablonYenileKey}
                      turlar={turlar}
                      umreciler={umreciler}
                      odalamaHaritasi={odalamaHaritasi}
                      disCiktiModu={yazdirCiktiModu}
                      onCiktiModuDegistir={(mod) => setYazdirCiktiModu(mod)}
                      onSablonGuncelle={handleSablonGuncelle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 5: KASA & ÖDEMELER */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("kasa") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 border-r border-stone-200/40 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full pt-1">
              {yuklendi &&
                (!acilisGoster || aktifSekme === "kasa") &&
                (Math.abs(sekmeIdx("kasa") - suAnkiSekmeIndex) <= 1 ||
                  ziyaretEdilenSekmeler.includes("kasa")) && (
                  <SayfaKapsayici
                    aktif={aktifSekme === "kasa"}
                    deps={[
                      kasaAltSekme,
                      varsayilanDoviz,
                      usdKur,
                      sarKur,
                      usdSarKur,
                      kurModlari.sarTrySabit,
                      turlar,
                      silinenTurlar,
                      umreciler,
                      titresimAktif,
                    ]}
                  >
                    <KasaYonetimi
                      turlar={turlar}
                      umreciler={umreciler}
                      varsayilanDoviz={varsayilanDoviz}
                      usdKur={usdKur}
                      sarKur={sarKur}
                      usdSarKur={usdSarKur}
                      sarTrySabit={kurModlari.sarTrySabit}
                      disAltSekme={kasaAltSekme}
                      onAltSekmeDegistir={(alt) =>
                        navigasyonKaydet({ kasaAlt: alt })
                      }
                      onKasaGuncelle={handleKasaGuncelle}
                      onKalemAdetGuncelle={handleKalemAdetGuncelle}
                    />
                  </SayfaKapsayici>
                )}
            </div>
          </div>

          {/* SAYFA 6: KATEGORİ BAZLI MODERN AYARLAR & KILAVUZ */}
          <div
            style={{
              width: `${ekranGenisligi}px`,
              visibility:
                Math.abs(sekmeIdx("ayarlar") - suAnkiSekmeIndex) > 1
                  ? "hidden"
                  : "visible",
            }}
            className="h-full shrink-0 overflow-y-auto overscroll-contain px-3 md:px-6 lg:px-8 pb-32"
          >
            <div className="max-w-7xl mx-auto w-full space-y-4 pt-1">
              {ayarSayfasi !== "menu" && <AyarSayfaBasligi id={ayarSayfasi} />}

              {ayarSayfasi === "menu" && (
                <AyarlarMenu
                  navigasyonKaydet={navigasyonKaydet}
                  MEVCUT_SURUM={MEVCUT_SURUM}
                />
              )}

              {(ayarSayfasi === "tema" || ayarSayfasi === "duzen") && (
                <AyarlarGorunum
                  bolum={ayarSayfasi}
                  koyuTema={koyuTema}
                  temaDegistir={temaDegistir}
                  vurguRengiDegistir={vurguRengiDegistir}
                  vurguRengi={vurguRengi}
                  genelBakisStiliDegistir={genelBakisStiliDegistir}
                  genelBakisStili={genelBakisStili}
                  yanPanelModuDegistir={yanPanelModuDegistir}
                  yanPanelModu={yanPanelModu}
                  altBarStiliDegistir={altBarStiliDegistir}
                  altBarStili={altBarStili}
                  merkezEkleModu={merkezEkleModu}
                  merkezEkleModuDegistir={merkezEkleModuDegistir}
                  yaziBoyutuDegistir={yaziBoyutuDegistir}
                  yaziBoyutu={yaziBoyutu}
                  animasyonAktif={animasyonAktif}
                  setAnimasyonAktif={setAnimasyonAktif}
                  tamEkranDegistir={tamEkranDegistir}
                  titresimVer={titresimVer}
                  setKoyuTema={setKoyuTema}
                  setVurguRengi={setVurguRengi}
                  setYaziBoyutu={setYaziBoyutu}
                  setGenelBakisStili={setGenelBakisStili}
                  setYanPanelModu={setYanPanelModu}
                  setAltBarStili={setAltBarStili}
                  setYedekMesaji={setYedekMesaji}
                />
              )}

              {(ayarSayfasi === "acilis" ||
                ayarSayfasi === "doviz" ||
                ayarSayfasi === "guvenlik" ||
                ayarSayfasi === "gelismis") && (
                <AyarlarOperasyon
                  bolum={ayarSayfasi}
                  menuElemanlari={menuElemanlari}
                  acilisSekmesi={acilisSekmesi}
                  setAcilisSekmesi={setAcilisSekmesi}
                  sekmeHafizasi={sekmeHafizasi}
                  sekmeHafizasiDegistir={sekmeHafizasiDegistir}
                  titresimVer={titresimVer}
                  setVarsayilanDoviz={setVarsayilanDoviz}
                  setYedekMesaji={setYedekMesaji}
                  varsayilanDoviz={varsayilanDoviz}
                  tlKarsiligiGoster={tlKarsiligiGoster}
                  setTlKarsiligiGoster={setTlKarsiligiGoster}
                  kurlariCek={kurlariCek}
                  usdKur={usdKur}
                  setUsdKur={setUsdKur}
                  kurModlari={kurModlari}
                  usdSarKur={usdSarKur}
                  sarKur={sarKur}
                  setSarKur={setSarKur}
                  kurAyariniBulutaIsle={kurAyariniBulutaIsle}
                  setUsdSarKur={setUsdSarKur}
                  setKurModlari={setKurModlari}
                  kayitliPin={kayitliPin}
                  pinKaldir={pinKaldir}
                  yeniPinInput={yeniPinInput}
                  setYeniPinInput={setYeniPinInput}
                  aktifHexRenk={aktifHexRenk}
                  pinKaydet={pinKaydet}
                  testOzellikleriDegistir={testOzellikleriDegistir}
                  testOzellikleri={testOzellikleri}
                  ornekDenemeYolculariEkle={ornekDenemeYolculariEkle}
                  ornekDenemeYolculariniSil={ornekDenemeYolculariniSil}
                />
              )}

              {(ayarSayfasi === "yedek" || ayarSayfasi === "gelismis") && (
                <AyarlarVeriBulut
                  bolum={ayarSayfasi}
                  electronMu={electronMu}
                  bulutDurumu={bulutDurumu}
                  surumKontrolEt={surumKontrolEt}
                  surumKontrolEdiliyor={surumKontrolEdiliyor}
                  buluttanCek={buluttanCek}
                  handleYedekIndir={handleYedekIndir}
                  handleYedekYukle={handleYedekYukle}
                  otomatikYedekOlustur={otomatikYedekOlustur}
                  otomatikYedekler={otomatikYedekler}
                  yedektenVeriyiUygula={yedektenVeriyiUygula}
                  otomatikYedekSil={otomatikYedekSil}
                  devirTamamlandi={devirTamamlandi}
                  devirSihirbaziAcik={devirSihirbaziAcik}
                  umreciler={umreciler}
                  setDevirYolcuOdemeleri={setDevirYolcuOdemeleri}
                  setDevirSihirbaziAcik={setDevirSihirbaziAcik}
                  devirKasaTutari={devirKasaTutari}
                  setDevirKasaTutari={setDevirKasaTutari}
                  turlar={turlar}
                  devirYolcuOdemeleri={devirYolcuOdemeleri}
                  setDevirTamamlandi={setDevirTamamlandi}
                  devirKurulumunuUygula={devirKurulumunuUygula}
                  MEVCUT_SURUM={MEVCUT_SURUM}
                />
              )}

              {ayarSayfasi === "kilavuz" && (
                <AyarlarKilavuz />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TEK SEFERLİK YENİ DÜZEN TANITIM POP-UP'I */}
      {!acilisGoster && yuklendi && !ekranKilitli && yeniDuzenPopupAcik && (
        <YeniDuzenTanitimPenceresi
          yeniDuzenSecimiTamamla={yeniDuzenSecimiTamamla}
        />
      )}

      {/* YÜKSELTİLMİŞ ALT NAVİGASYON PANELİ */}
      <AltNavigasyon
        gostergeRef={altGostergeRef}
        merkezEkleModu={merkezEkleModu}
        sekmeyeGec={sekmeyeGec}
        animasyonAktif={animasyonAktif}
        koyuTema={koyuTema}
        altBarStili={altBarStili}
        menuElemanlari={menuElemanlari}
        aktifSekme={aktifSekme}
      />

      {/* ÖN KAYIT açıkken arkadaki sayfayı karartan perde; dokununca panel kapanır */}
      <div
        onClick={onKayitAcKapat}
        onTouchStart={(e) => e.stopPropagation()}
        className={`ns-ok-perde ${onKayitAcik ? "ns-acik" : ""} fixed inset-0 z-[900] bg-black/45`}
      />
    </div>
  );
}
