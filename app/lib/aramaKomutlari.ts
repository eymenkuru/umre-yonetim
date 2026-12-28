// =====================================================================
// ARAMA KOMUTLARI
// ---------------------------------------------------------------------
// Aramada çıkan sayfa, bölüm ve ayarların listesi. Uygulamada bir yazının adı
// değişirse burada da değiştirilir.
//   icinde: o bölümde ekranda yazan alanlar (yazı ekrandakiyle aynı olmalı;
//           bu yazı aranırsa doğrudan o alan işaretlenir)
//   benzer: o yeri arayanın yazabileceği başka kelimeler
// =====================================================================

import type { AyarlarAltSekme, NavigasyonDurumu, YanPanelModu } from "./anasayfaTipleri";
import { SAYFA_ADI, type SayfaIstegi } from "./aramaHedefi";

export interface AramaKomutu {
  id: string;
  baslik: string;
  yer: string;
  etiket: string;
  nav?: Partial<NavigasyonDurumu> & { sekme: string };
  istek?: Omit<SayfaIstegi, "sekme">;
  /** Sayfa yerine açılan pencere */
  pencere?: "on-kayit" | YanPanelModu;
  hedefler: string[];
  benzer?: string[];
  icinde?: string[];
}

export interface AramaKomutuBilgisi {
  merkezEkleModu: boolean;
  /** Tur içindeki bölümler bu turda açılır */
  turId: number | null;
  turAdi: string;
  eksikEvrakSayisi: number;
  silinenTurSayisi: number;
}

const ara = (ad: string) => `[data-ns-ara="${ad}"]`;

const YOLCU_FORMU = [
  "T.C. Kimlik No", "Pasaport No", "Doğum Tarihi", "Pas. Veriliş", "Pas. Bitiş", "Yaş Kategorisi",
  "Cinsiyet", "Uyruk", "Oda Tipi", "Telefon", "Görev / Rol",
  "Referans / Temsilci", "Anlaşılan Fiyat", "Maliyet Muafiyetleri", "Umreciyi Kaydet",
];
const TUR_FORMU = [
  "Tur / Kafile Adı", "Formu Temizle", "Turu Yayınla ve Kaydet",
  "Gidiş Tarihi", "Dönüş Tarihi", "Mekke (Gece)", "Medine (Gece)", "Kontenjan", "Mekke Oteli",
  "Medine Oteli", "Uçak Bileti ($)", "Mekke Oda / Gece (SAR)", "Medine Oda / Gece (SAR)",
  "Ekstra Giderler", "Tahmini Ücretsiz Kişi", "Hoca Primi ($)",
  "Gerçek Maliyetler & Satış Fiyatları", "Çocuk / Bebek Fiyatları",
];

export const aramaKomutlari = ({
  merkezEkleModu,
  turId,
  turAdi,
  eksikEvrakSayisi,
  silinenTurSayisi,
}: AramaKomutuBilgisi): AramaKomutu[] => {
  const yolcuKaydi: AramaKomutu["nav"] = merkezEkleModu
    ? { sekme: "yeni", yeniAlt: "yolcu" }
    : { sekme: "umreciler", umreciMod: "kayit-al" };
  const yolcuYeri = merkezEkleModu ? "Yeni → Yeni Yolcu" : "Umreciler → Kayıt & Güncelleme";
  const yolcuListesi: AramaKomutu["nav"] = { sekme: "umreciler", umreciMod: "liste", eksikFiltre: false };

  const turIci = (alt: string | undefined): Pick<AramaKomutu, "nav" | "istek"> => ({
    nav: { sekme: "turlar", turDetayId: turId },
    istek: { alt, turId: turId ?? undefined },
  });
  const turYeri = (bolum: string) => (turAdi ? `Turlar → ${turAdi} → ${bolum}` : `Turlar → ${bolum}`);
  const ayar = (sayfa: AyarlarAltSekme): AramaKomutu["nav"] => ({ sekme: "ayarlar", ayarlarAlt: sayfa });
  const TEMA = "Ayarlar → Tema, Renk & Yazı Boyutu";
  const DUZEN = "Ayarlar → Ekran Düzeni & Menüler";
  const YEDEK = "Ayarlar → Yedekleme, Bulut & Güncelleme";

  return [
    // ---------------------------------------------------------- SAYFALAR
    {
      id: "cmd-ozet",
      baslik: "Özet",
      yer: "Ana sayfa",
      etiket: "Sayfa",
      nav: { sekme: "genel-bakis" },
      hedefler: [SAYFA_ADI],
      benzer: ["Genel Bakış", "Ana sayfa", "Gösterge paneli", "Başlangıç"],
      icinde: ["Aktif Kafile", "Toplam Yolcu", "Kalan Alacak", "Tahsilat Özeti", "Tüm Turlar"],
    },
    {
      id: "cmd-turlar",
      baslik: "Aktif Turlar",
      yer: "Turlar",
      etiket: "Sayfa",
      nav: { sekme: "turlar", turAlt: "aktif" },
      hedefler: ["Aktif Turlar"],
      benzer: ["Turlar & Kafileler", "Tur listesi", "Yaklaşan turlar", "Programlar", "Doluluk"],
    },
    {
      id: "cmd-gecmis-turlar",
      baslik: "Geçmiş Turlar",
      yer: "Turlar",
      etiket: "Turlar",
      nav: { sekme: "turlar", turAlt: "gecmis" },
      hedefler: ["Geçmiş Turlar"],
      benzer: ["Biten turlar", "Tamamlanan turlar", "Eski turlar"],
    },
    ...(silinenTurSayisi > 0
      ? [
          {
            id: "cmd-silinen-turlar",
            baslik: "Silinen Turlar",
            yer: "Turlar → Silinen",
            etiket: "Turlar",
            nav: { sekme: "turlar", turAlt: "arsiv" as const },
            hedefler: ["Silinen Turlar", "Silinen ("],
            benzer: ["Geri Yükleme Arşivi", "Çöp kutusu", "Tur geri yükle", "Geri al"],
          },
        ]
      : []),
    {
      id: "cmd-umreciler",
      baslik: "Umreciler",
      yer: "Bütün turların yolcuları",
      etiket: "Sayfa",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [SAYFA_ADI],
      benzer: ["Umreciler & Evrak", "Umreci listesi", "Kayıtlı umreciler", "Yolcular", "Kişiler", "Müşteriler", "Hacılar"],
    },
    {
      id: "cmd-filtre",
      baslik: "Ara & Filtrele",
      yer: "Umreciler",
      etiket: "Umreciler",
      nav: yolcuListesi,
      istek: { alt: "filtre" },
      hedefler: [ara("yolcu-filtre")],
      benzer: ["Yolcu bul", "Süz", "Filtre"],
      icinde: ["Pasaport Eksik", "Vize Eksik", "Çanta Eksik", "Borçlu", "Tamam"],
    },
    {
      id: "cmd-cikti",
      baslik: "Çıktı",
      yer: "Yolcu listesi, oda dağılımı, yaka kartı ve Excel",
      etiket: "Sayfa",
      nav: { sekme: "yazdir" },
      istek: { alt: "yolcu-listesi" },
      hedefler: [SAYFA_ADI],
      benzer: ["Listeler & Excel/PDF", "Yazdır", "Printer", "Belge"],
    },
    {
      id: "cmd-ayarlar",
      baslik: "Ayarlar",
      yer: "Bütün ayarların listesi",
      etiket: "Sayfa",
      nav: ayar("menu"),
      hedefler: [SAYFA_ADI],
      benzer: ["Ayarlar & Kılavuz", "Seçenekler", "Tercihler"],
    },

    // ---------------------------------------------------------- ÖN KAYIT
    {
      id: "cmd-on-kayit",
      baslik: "Ön Kayıt",
      yer: "Üst çubuk",
      etiket: "Ön Kayıt",
      pencere: "on-kayit",
      hedefler: [ara("on-kayit")],
      benzer: ["Arayanlar", "Aday", "Görüşme", "Bilgi aldı", "Düşünüyor", "Vazgeçti", "Kayıt oldu"],
      icinde: ["Kaç kişi", "Hangi tur ya da ay"],
    },

    // ---------------------------------------------------------- YOLCU KAYDI
    {
      id: "cmd-umreci-ekle",
      baslik: "Yeni Yolcu Kaydı",
      yer: `${yolcuYeri} → Manuel Kayıt`,
      etiket: "Yolcu",
      nav: yolcuKaydi,
      istek: { alt: "manuel-ekle" },
      hedefler: [ara("kayit-manuel")],
      benzer: ["Manuel Kayıt", "Umreci ekle", "Kişi ekle", "Müşteri kaydet", "Yolcu ekle", "Bebek", "Çocuk", "Yetişkin"],
      icinde: YOLCU_FORMU,
    },
    {
      id: "cmd-ocr",
      baslik: "Pasaport Tara",
      yer: yolcuYeri,
      etiket: "Pasaport",
      nav: yolcuKaydi,
      istek: { alt: "pasaport-tara" },
      hedefler: [ara("kayit-pasaport")],
      benzer: ["Kamera", "Fotoğraf", "Pasaport okut", "MRZ", "Kimlik okuma"],
    },
    {
      id: "cmd-excel-aktar",
      baslik: "Excel Aktar",
      yer: yolcuYeri,
      etiket: "Excel",
      nav: yolcuKaydi,
      istek: { alt: "excel-aktar" },
      hedefler: [ara("kayit-excel")],
      benzer: ["Excel yükle", "Toplu yolcu ekle", "Dosyadan yükle", "xlsx", "csv"],
    },
    ...(merkezEkleModu
      ? [
          {
            id: "cmd-toplu-guncelle",
            baslik: "Toplu Bilgi Güncelleme",
            yer: "Umreciler",
            etiket: "Umreciler",
            nav: yolcuListesi,
            istek: { alt: "toplu-guncelle" },
            hedefler: ["Pasaportla Güncelle"],
            benzer: ["Kayıt & Güncelleme", "Pasaportla güncelle", "Excel ile güncelle", "Toplu düzenle"],
          },
        ]
      : []),

    // ---------------------------------------------------------- YOLCU LİSTESİ SÜTUNLARI
    {
      id: "cmd-odeme-umreci",
      baslik: "Ödeme & Taksit",
      yer: "Umreciler → Ödeme sütunu",
      etiket: "Ödeme",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [ara("sutun-odeme")],
      benzer: ["Ödeme Gir", "Taksit planı", "Tahsilat", "Borç", "Bakiye", "Kalan", "Para al"],
    },
    {
      id: "cmd-vize-durum",
      baslik: "Vize Durumu",
      yer: "Umreciler → Vize sütunu",
      etiket: "Vize",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [ara("sutun-vize")],
      benzer: ["Başvurulmadı", "Bekliyor", "Onaylandı", "Evrak"],
    },
    {
      id: "cmd-pasaport-durum",
      baslik: "Pasaport Durumu",
      yer: "Umreciler → Pasaport sütunu",
      etiket: "Pasaport",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [ara("sutun-pasaport")],
      benzer: ["Pasaport teslim", "Pasaport süresi", "Evrak"],
    },
    {
      id: "cmd-canta",
      baslik: "Çanta Durumu",
      yer: "Umreciler → Çanta sütunu",
      etiket: "Çanta",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [ara("sutun-canta")],
      benzer: ["Aldı", "Almadı", "Bagaj", "Valiz"],
    },
    {
      id: "cmd-oda-tipi",
      baslik: "Yolcunun Oda Tipi",
      yer: "Umreciler → Oda sütunu",
      etiket: "Oda",
      nav: yolcuListesi,
      istek: { alt: "liste" },
      hedefler: [ara("sutun-odaTipi")],
      benzer: ["2 kişilik", "3 kişilik", "4 kişilik"],
    },
    {
      id: "cmd-eksik",
      baslik: `Eksik Evrak (${eksikEvrakSayisi} kişi)`,
      yer: "Umreciler → Pasaportu veya vizesi eksik olanlar",
      etiket: "Evrak",
      nav: { sekme: "umreciler", umreciMod: "liste", eksikFiltre: true },
      istek: { alt: "eksikler" },
      hedefler: ["[data-ns-umreci]", ara("yolcu-filtre")],
      benzer: ["Pasaport eksik", "Vize eksik", "Eksikler", "Acil"],
    },

    // ---------------------------------------------------------- TUR
    {
      id: "cmd-tur-olustur",
      baslik: "Yeni Tur & Maliyet Hesaplayıcı",
      yer: merkezEkleModu ? "Yeni → Yeni Tur Oluştur" : "Turlar → Yeni Tur",
      etiket: "Tur",
      nav: merkezEkleModu ? { sekme: "yeni", yeniAlt: "tur" } : { sekme: "turlar", turAlt: "yeni" },
      hedefler: ["Yeni Tur & Maliyet Hesaplayıcı"],
      benzer: ["Yeni Tur Oluştur", "Tur ekle", "Tur aç", "Kafile oluştur", "Paket fiyatı", "Vize & Sigorta", "Otobüs", "Yemek", "Zemzem"],
      icinde: TUR_FORMU,
    },
    ...(turId === null
      ? []
      : ([
          {
            id: "cmd-tur-yolcular",
            baslik: "Turun Yolcuları",
            yer: turYeri("Yolcular"),
            etiket: "Tur",
            ...turIci("kayit"),
            hedefler: ["Yolcular ("],
          },
          {
            id: "cmd-odalama",
            baslik: "Odalar",
            yer: turYeri("Odalar"),
            etiket: "Odalar",
            ...turIci("odalar"),
            hedefler: ["Odalar (", ara("tur-odalar")],
            benzer: ["Odalama", "Yerleştirme", "Otomatik oda", "Mekke odaları", "Medine odaları", "Yatak", "Aile"],
            icinde: ["Yerleştirilmemiş Yolcular", "Odaları Boşalt"],
          },
          {
            id: "cmd-hoca-prim",
            baslik: "Hoca & Prim",
            yer: turYeri("Hoca & Prim"),
            etiket: "Prim",
            ...turIci("hoca-prim"),
            hedefler: [ara("tur-prim")],
            benzer: ["Hoca ve Referans Primleri", "Referans", "Temsilci", "Komisyon"],
            icinde: ["Yolcu başı prim"],
          },
          {
            id: "cmd-ucus",
            baslik: "Uçuş & PNR",
            yer: turYeri("Uçuş & PNR"),
            etiket: "Uçuş",
            ...turIci("ucus"),
            hedefler: ["Uçuş & PNR"],
            benzer: ["Uçak bileti", "Bilet kodu", "Rezervasyon"],
            icinde: ["Grup PNR", "Herkese Yaz"],
          },
          {
            id: "cmd-detaylar",
            baslik: "Detaylar",
            yer: turYeri("Detaylar"),
            etiket: "Detaylar",
            ...turIci("detaylar"),
            hedefler: ["Detaylar"],
            benzer: ["Tur kârı", "Tur maliyeti"],
            icinde: [
              "Toplam sözleşme", "Planlanan maliyet", "Öngörülen net kâr", "İndirim ve ücretsiz yükü",
              "Oda Tipine Göre Kişi Başı Kâr", "İndirimli ve Ücretsiz Yolcular", "Uçak bileti",
              "Teslim alınan pasaport", "Onaylanan vize", "Kişi başı ortalama", "Kâr oranı",
              "Kişi başı kâr", "Yapılan indirim", "Konaklama, Uçak ve Evrak",
            ],
          },
          {
            id: "cmd-checklist",
            baslik: "Checklist",
            yer: turYeri("Checklist"),
            etiket: "Tur",
            ...turIci(undefined),
            hedefler: ['[title="Checklist"]'],
            benzer: [
              "Yapılacaklar", "Kontrol listesi", "Pasaportlar toplandı", "Vizeler alındı",
              "Uçak biletleri alındı", "Yaka kartları hazırlandı", "Eşarplar dağıtıldı",
              "Valiz ve çantalar dağıtıldı", "WhatsApp grubu kuruldu",
            ],
          },
          {
            id: "cmd-tur-duzenle",
            baslik: "Turu Düzenle",
            yer: turYeri("Turu Düzenle"),
            etiket: "Tur",
            ...turIci(undefined),
            hedefler: ['[title="Turu Düzenle"]'],
            benzer: ["Tur tarihini değiştir", "Otel değiştir", "Fiyat değiştir", "Kontenjan değiştir"],
          },
          {
            id: "cmd-tur-bilgi",
            baslik: "Tur Bilgileri",
            yer: turYeri("Bilgiler"),
            etiket: "Tur",
            ...turIci(undefined),
            hedefler: ['[title="Tur bilgileri"]'],
            benzer: ["Konaklama", "Paket fiyatı", "Bay bayan sayısı", "Gidiş dönüş"],
          },
        ] satisfies AramaKomutu[])),

    // ---------------------------------------------------------- KASA
    {
      id: "cmd-fiili-kasa",
      baslik: "Kasadaki Para",
      yer: "Kasa",
      etiket: "Kasa",
      nav: { sekme: "kasa", kasaAlt: "rapor" },
      hedefler: ["Kasadaki Para"],
      benzer: ["Kasa & Ödemeler", "Nakit", "Bakiye"],
      icinde: ["Kasaya Giren", "Kasadan Çıkan"],
    },
    {
      id: "cmd-kar",
      baslik: "Tur Finans",
      yer: "Kasa → Turların gelir, gider ve kârı",
      etiket: "Kasa",
      nav: { sekme: "kasa", kasaAlt: "rapor" },
      hedefler: ["Turların Gelir, Gider ve Kârı"],
      benzer: ["Kâr", "Zarar", "Ciro", "Bilanço", "Kazanç", "Maliyet"],
      icinde: ["Şu Ana Kadar", "Tur Sonunda Beklenen", "Beklenen Sözleşme", "Tahsil Edilen", "Ödenen Gider", "Anlık Nakit", "Öngörülen Net Kâr", "Kalan Alacak", "Kalan Ödemeler", "Tahsilat İlerlemesi", "Gider İşle"],
    },
    {
      id: "cmd-hareketler",
      baslik: "Kasa Hareketleri",
      yer: "Kasa → Hareketler",
      etiket: "Kasa",
      nav: { sekme: "kasa", kasaAlt: "hareketler" },
      istek: { alt: "hareketler" },
      hedefler: ["Kasa Hareketleri"],
      benzer: ["Gelir gider listesi", "Ödeme geçmişi", "Ekstre", "Dekont"],
      icinde: ["Geçmişi Temizle"],
    },
    {
      id: "cmd-gider",
      baslik: "İşlem Ekle",
      yer: "Kasa",
      etiket: "Kasa",
      nav: { sekme: "kasa", kasaAlt: "islem-ekle" },
      hedefler: ["İşlem Ekle", ara("islem-ekle")],
      benzer: ["Gider ekle", "Gelir ekle", "Harcama", "Masraf", "Fatura", "Havale", "EFT"],
      icinde: ["İlgili Kafile / Tur", "İşlem Türü", "Gider Çıkışı", "Gelir Girişi", "Açıklama", "Tutar", "Yöntem"],
    },

    // ---------------------------------------------------------- ÇIKTI
    {
      id: "cmd-excel-pdf",
      baslik: "Excel Listesi",
      yer: "Çıktı → Excel",
      etiket: "Excel",
      nav: { sekme: "yazdir" },
      istek: { alt: "excel" },
      hedefler: [ara("cikti-excel")],
      benzer: ["Excel indir", "Excel al", "xlsx", "Havayolu listesi"],
    },
    {
      id: "cmd-sablon",
      baslik: "Şablonları Yönet",
      yer: "Çıktı → Excel",
      etiket: "Excel",
      nav: { sekme: "yazdir" },
      istek: { alt: "excel" },
      hedefler: ['[title="Excel şablonlarını ekle, düzenle veya sil"]'],
      benzer: ["Excel şablonu", "Şablon ekle", "Havayolu şablonu"],
    },
    {
      id: "cmd-liste-pdf",
      baslik: "Yolcu Listesi",
      yer: "Çıktı → PDF",
      etiket: "PDF",
      nav: { sekme: "yazdir" },
      istek: { alt: "yolcu-listesi" },
      hedefler: [ara("cikti-liste")],
      benzer: ["PDF", "Liste PDF", "İsim listesi", "Yoklama", "Otobüs listesi", "Yazdır"],
      icinde: ["Sütunlar"],
    },
    {
      id: "cmd-oda-pdf",
      baslik: "Oda Dağılımı",
      yer: "Çıktı → PDF",
      etiket: "PDF",
      nav: { sekme: "yazdir" },
      istek: { alt: "oda-dagilimi" },
      hedefler: [ara("cikti-oda")],
      benzer: ["Oda listesi", "Resepsiyon", "Otel girişi", "Check-in", "PDF", "Yazdır"],
    },
    {
      id: "cmd-yaka-karti",
      baslik: "Yaka Kartı",
      yer: "Çıktı → PDF",
      etiket: "PDF",
      nav: { sekme: "yazdir" },
      istek: { alt: "yaka-karti" },
      hedefler: [ara("cikti-yaka")],
      benzer: ["Boyun kartı", "İsimlik", "Kart", "PDF", "Yazdır"],
    },

    // ---------------------------------------------------------- AYARLAR
    {
      id: "cmd-tema",
      baslik: "Koyu Tema",
      yer: TEMA,
      etiket: "Ayar",
      nav: ayar("tema"),
      hedefler: ["Koyu Tema (Obsidyen)"],
      benzer: ["Obsidyen", "Karanlık mod", "Gece modu", "Açık tema", "Görünüm", "Siyah ekran"],
    },
    {
      id: "cmd-vurgu",
      baslik: "Kurumsal Vurgu Rengi",
      yer: TEMA,
      etiket: "Ayar",
      nav: ayar("tema"),
      hedefler: ["Kurumsal Vurgu Rengi"],
      benzer: ["Tema rengi", "Renk değiştir"],
    },
    ...(
      [
        ["gold", "Klasik Altın", ["Sarı"]],
        ["emerald", "Zümrüt Vaha", ["Yeşil"]],
        ["sapphire", "Gece Mavisi", ["Mavi"]],
        ["crimson", "Kızıl Vaha", ["Kırmızı", "Bordo"]],
        ["monochrome", "Siyah Beyaz", ["Gri", "Monokrom"]],
        ["amethyst", "Mor Kehribar", ["Lila"]],
        ["turquoise", "Safir Kubbe", ["Turkuaz", "Camgöbeği"]],
      ] as const
    ).map(([id, ad, benzer]) => ({
      id: `cmd-renk-${id}`,
      baslik: ad,
      yer: `${TEMA} → Kurumsal Vurgu Rengi`,
      etiket: "Renk",
      nav: ayar("tema"),
      hedefler: [ad],
      benzer: [...benzer],
    })),
    {
      id: "cmd-yazi",
      baslik: "Yazı Boyutu & Geçiş Efektleri",
      yer: TEMA,
      etiket: "Ayar",
      nav: ayar("tema"),
      hedefler: ["Yazı Boyutu & Geçiş Efektleri"],
      benzer: ["Yazıları büyüt", "Font", "Animasyon", "Küçük yazı", "Büyük yazı", "Orta", "Rahat", "Efekt açık", "Punto"],
    },
    {
      id: "cmd-bildirim",
      baslik: "Bildirim Görünümü",
      yer: TEMA,
      etiket: "Ayar",
      nav: ayar("tema"),
      hedefler: ["Bildirim Görünümü"],
      benzer: ["Sade", "Cam", "Uyarı kutusu"],
    },
    {
      id: "cmd-varsayilan-gorunum",
      baslik: "Görünümü Varsayılana Döndür",
      yer: TEMA,
      etiket: "Ayar",
      nav: ayar("tema"),
      hedefler: ["Görünümü Varsayılana Döndür"],
      benzer: ["Görünümü sıfırla", "İlk hâline getir"],
    },
    {
      id: "cmd-genel-duzen",
      baslik: "Genel Bakış Sayfa Düzeni",
      yer: DUZEN,
      etiket: "Ayar",
      nav: ayar("duzen"),
      hedefler: ["Genel Bakış Sayfa Düzeni"],
      benzer: ["Ana sayfa görünümü", "Özet düzeni"],
    },
    ...["Büyük Kartlar", "Hızlı Başlangıç", "Yönetici Özeti", "Görev Odaklı", "Finans Kokpiti", "Uçuş Takvimi"].map(
      (ad, i) => ({
        id: `cmd-gb-${i}`,
        baslik: ad,
        yer: `${DUZEN} → Genel Bakış Sayfa Düzeni`,
        etiket: "Düzen",
        nav: ayar("duzen"),
        hedefler: [ad],
      })
    ),
    {
      id: "cmd-yan-panel",
      baslik: "Sol Yan Panel",
      yer: DUZEN,
      etiket: "Ayar",
      nav: ayar("duzen"),
      hedefler: ["Sol Yan Panel"],
      benzer: ["Paneli gizle", "Paneli aç", "Kulp"],
    },
    {
      id: "cmd-alt-bar",
      baslik: "Alt Menü Stili",
      yer: DUZEN,
      etiket: "Ayar",
      nav: ayar("duzen"),
      hedefler: ["Alt Menü Stili"],
      benzer: ["Cam", "Kapsül", "Ada", "Çizgili", "Tam Bar", "Alt çubuk"],
    },
    {
      id: "cmd-ekle-duzen",
      baslik: "Ekleme & Menü Düzeni",
      yer: DUZEN,
      etiket: "Ayar",
      nav: ayar("duzen"),
      hedefler: ["Ekleme & Menü Düzeni"],
      benzer: ["Ortadaki artı düğmesi", "Klasik düzen", "Yeni düzen"],
    },
    {
      id: "cmd-tam-ekran",
      baslik: "Tam Ekran",
      yer: DUZEN,
      etiket: "Ayar",
      nav: ayar("duzen"),
      hedefler: ["Tam Ekran"],
      benzer: ["Ekranı büyüt", "F11"],
    },
    {
      id: "cmd-acilis",
      baslik: "Varsayılan Açılış Sayfası",
      yer: "Ayarlar → Açılış & Sekme Hafızası",
      etiket: "Ayar",
      nav: ayar("acilis"),
      hedefler: ["Varsayılan Açılış Sayfası"],
      benzer: ["İlk açılan sayfa"],
    },
    {
      id: "cmd-sekme-hafiza",
      baslik: "Sekme Dönüş Hafızası",
      yer: "Ayarlar → Açılış & Sekme Hafızası",
      etiket: "Ayar",
      nav: ayar("acilis"),
      hedefler: ["Sekme Dönüş Hafızası"],
      benzer: ["Kaldığı yerden devam et"],
    },
    {
      id: "cmd-doviz-birim",
      baslik: "Varsayılan Döviz Birimi",
      yer: "Ayarlar → Döviz & Kurlar",
      etiket: "Ayar",
      nav: ayar("doviz"),
      hedefler: ["Varsayılan Döviz Birimi"],
      benzer: ["TL", "Dolar", "Riyal", "USD", "SAR"],
      icinde: ["Otomatik TL Karşılığı"],
    },
    {
      id: "cmd-kur",
      baslik: "Döviz Kurları",
      yer: "Ayarlar → Döviz & Kurlar",
      etiket: "Ayar",
      nav: ayar("doviz"),
      hedefler: ["Döviz Kuru İkilileri"],
      benzer: ["Döviz Kuru İkilileri", "Canlı kur", "Sabit kur", "Dolar kuru", "Riyal kuru"],
      icinde: ["Canlıları Yenile"],
    },
    {
      id: "cmd-pin",
      baslik: "Güvenlik Kilidi (PIN)",
      yer: "Ayarlar",
      etiket: "Ayar",
      nav: ayar("guvenlik"),
      hedefler: ["4 Haneli Ekran Güvenlik Kilidi"],
      benzer: ["4 Haneli Ekran Güvenlik Kilidi", "Şifre", "Parola", "Kilidi aç", "Kilidi kaldır", "Şifre değiştir"],
    },
    {
      id: "cmd-yedek",
      baslik: "Dosya Yedekleme & Geri Yükleme",
      yer: YEDEK,
      etiket: "Ayar",
      nav: ayar("yedek"),
      hedefler: ["Dosya Yedekleme"],
      benzer: ["Yedek al", "Yedekten dön", "JSON"],
      icinde: ["Tam Sistem Yedeği İndir", "Yedek Dosyasından (.json) Geri Yükle"],
    },
    {
      id: "cmd-oto-yedek",
      baslik: "Otomatik Günlük Yedekler",
      yer: YEDEK,
      etiket: "Ayar",
      nav: ayar("yedek"),
      hedefler: ["Otomatik Günlük Yedek Noktaları"],
      benzer: ["Otomatik Günlük Yedek Noktaları", "Yedek noktası", "Eski tarihe dön"],
      icinde: ["Şimdi Yedek Noktası Al", "Bu Tarihe Geri Dön"],
    },
    {
      id: "cmd-bulut",
      baslik: "Bulutla Eşitle",
      yer: YEDEK,
      etiket: "Ayar",
      nav: ayar("yedek"),
      hedefler: ["Bulutla Eşitle"],
      benzer: ["Senkron", "Cihazları eşitle"],
    },
    {
      id: "cmd-guncelleme",
      baslik: "Güncelleme Denetle",
      yer: YEDEK,
      etiket: "Ayar",
      nav: ayar("yedek"),
      hedefler: ["Güncelleme Denetle"],
      benzer: ["Yeni sürüm", "Uygulamayı güncelle"],
      icinde: ["Sistem, Bulut & Sürüm Kontrolü"],
    },
    {
      id: "cmd-devir",
      baslik: "İlk Kurulum ve Devir",
      yer: "Ayarlar → Gelişmiş & Kurulum",
      etiket: "Ayar",
      nav: ayar("gelismis"),
      hedefler: ["İlk Kurulum ve Devir", "Devir"],
      benzer: ["Açılış bakiyesi", "Kapora", "Geçmiş ödemeler"],
    },
    {
      id: "cmd-test",
      baslik: "Test & Geliştirici Özellikleri",
      yer: "Ayarlar → Gelişmiş & Kurulum",
      etiket: "Ayar",
      nav: ayar("gelismis"),
      hedefler: ["Test & Geliştirici Özellikleri"],
      benzer: ["Deneme yolcusu"],
    },
    {
      id: "cmd-kilavuz",
      baslik: "Kullanım Kılavuzu",
      yer: "Ayarlar → Kullanım Kılavuzu & İpuçları",
      etiket: "Yardım",
      nav: ayar("kilavuz"),
      hedefler: ["Kullanım Kılavuzu"],
      benzer: ["Yardım", "Nasıl kullanılır", "SSS", "İpuçları", "Rehber"],
      icinde: ["Sıkça Sorulan Sorular", "Telefon, bilgisayar ve güvenlik"],
    },

    // ---------------------------------------------------------- SOL YAN PANEL
    ...(
      [
        ["doviz", "Döviz Çevirici", ["Kur hesapla", "Dolar çevir", "Riyal çevir"]],
        ["hesap", "Hesap Makinesi", ["Hesapla", "Topla", "Çarp"]],
        ["notlar", "Notlar", ["Operasyon notu", "Not al", "Hatırlatma"]],
        ["rehber", "Otel Rehberi", ["Otel", "Rehber", "Harita"]],
      ] as const
    ).map(([mod, ad, benzer]) => ({
      id: `cmd-panel-${mod}`,
      baslik: ad,
      yer: "Sol yan panel",
      etiket: "Panel",
      pencere: mod,
      hedefler: [ara("yan-panel")],
      benzer: [...benzer],
    })),
  ];
};
