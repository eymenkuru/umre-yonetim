"use client";

// =====================================================================
// AyarlarKilavuz
// ---------------------------------------------------------------------
// Ayarlar > Kullanım Kılavuzu & İpuçları sayfası.
// Adım adım anlatım (KONULAR) ve Sıkça Sorulan Sorular (SORULAR).
// Metinlerde **çift yıldız** arası kalın yazılır: ekrandaki düğme ve
// sayfa adları içindir. Bir düğmenin adı değişirse buradan da değiştir.
// =====================================================================

import React from "react";
import { ChevronDown } from "lucide-react";

export const KONULAR: { baslik: string; ozet: string; adimlar: string[]; not?: string }[] = [
  {
    baslik: "Uygulamayı tanıyın",
    ozet: "Hangi sayfa ne işe yarar",
    adimlar: [
      "**Özet**: Uygulamanın ana sayfası. Turların, eksik evrakların ve kasanın kısa durumunu gösterir.",
      "**Turlar**: Bütün kafileler burada. Bir tura dokununca yolcuları, odaları, hocaları, uçuşu ve maliyeti açılır.",
      "**Umreciler**: Bütün turların yolcuları tek listede. Kişi arama, ödeme alma ve evrak işaretleme buradan yapılır.",
      "**Yeni** (ortadaki artı): Yeni tur açar veya yeni yolcu kaydeder.",
      "**Çıktı**: Yolcu listesi, oda dağılımı, yaka kartı ve Excel dosyası hazırlar.",
      "**Kasa**: Giren ve çıkan parayı, her turun gelir, gider ve kârını gösterir.",
      "**Ayarlar**: Döviz kuru, görünüm, şifre, yedek ve bu kılavuz.",
      "Aradığınızı bulamazsanız üstteki **Ara** düğmesine dokunup kişi, tur ya da yapmak istediğiniz işi yazın. Bilgisayarda Ctrl + K de açar.",
    ],
    not: "İlk kez başlıyorsanız sıra şöyledir: önce turu açın, sonra yolcuları kaydedin, ödemeleri alın, evrakları tamamlayın, odaları yerleştirin ve en son listeleri çıkarın.",
  },
  {
    baslik: "Yeni tur açma",
    ozet: "Tarih, otel, maliyet ve satış fiyatı",
    adimlar: [
      "Alt menüden **Yeni**'ye dokunun ve **Yeni Tur Oluştur**'u seçin.",
      "Tur adını, gidiş ve dönüş tarihini, Mekke ve Medine'de kaç gece kalınacağını, otelleri ve kontenjanı yazın.",
      "Uçak biletini dolar, otellerin gecelik **oda** fiyatını riyal olarak girin. Kişi başına düşen tutarı uygulama hesaplar.",
      "Vize, otobüs, çanta, yemek gibi masrafları **Ekstra Giderler** bölümüne ekleyin. Her birinin kişi başı mı yoksa toplam mı olduğunu seçin.",
      "Hoca gibi ücretsiz gelecek kişi varsa sayısını yazın. Onların masrafı diğer yolculara bölünür.",
      "2, 3 ve 4 kişilik odanın satış fiyatını girin. Her fiyatın altında kişi başı kârınızı görürsünüz.",
      "**Turu Yayınla ve Kaydet**'e dokunun. Tur artık **Turlar** sayfasındadır.",
    ],
    not: "Fiyatlar henüz belli değilse boş bırakıp turu yine açabilirsiniz. Sonradan turun içindeki **Turu Düzenle** ile tamamlarsınız.",
  },
  {
    baslik: "Arayan kişileri not alma",
    ozet: "Henüz kesin karar vermeyenler için Ön Kayıt",
    adimlar: [
      "Üstteki **Ön Kayıt** düğmesine dokunun.",
      "Adını, telefonunu, kaç kişi olduklarını ve hangi turu ya da ayı düşündüklerini yazıp kaydedin.",
      "Kişiyle görüştükçe durumunu değiştirin: **Bilgi aldı**, **Düşünüyor**, **Kayıt oldu**, **Vazgeçti**.",
      "Kişinin yanındaki düğmelerle doğrudan arayabilir veya WhatsApp'tan yazabilirsiniz.",
      "Gelmeye karar verince **Kayda Çevir**'e dokunun. Yazdığınız bilgiler yolcu formuna hazır gelir.",
    ],
    not: "Ön kayıttaki kişi yolcu sayılmaz. Turun kontenjanına ve kasaya girmez.",
  },
  {
    baslik: "Yolcu kaydetme",
    ozet: "Elle, pasaporttan veya Excel'den",
    adimlar: [
      "Alt menüden **Yeni**'ye dokunun ve **Yeni Yolcu Ekle**'yi seçin. Üç yol vardır:",
      "**Manuel**: Turu seçin, ad soyadı ve bildiğiniz bilgileri yazın, **Umreciyi Kaydet**'e dokunun. Yalnızca tur ve ad zorunludur, kalanını sonra ekleyebilirsiniz.",
      "**Pasaport**: Turu seçin, pasaportun fotoğraflı sayfasının resmini yükleyin. Birden fazla pasaportu birlikte seçebilirsiniz. Okunan bilgileri kontrol edip kaydedin.",
      "**Excel**: Turu ve dosyanızı seçin. Uygulama sütunları tanır; yanlış eşleşen varsa düzeltin, önizlemeye bakıp aktarın.",
      "Oda tipini seçince turun fiyatı kendiliğinden gelir. Farklı bir fiyata anlaştıysanız **Anlaşılan Toplam Tutar** alanına yazın.",
      "Yolcuyu biri getirdiyse referans olarak o kişiyi seçin. Kafile hocasıysa görevini **Kafile Hocası** yapın; para ödemeyecekse **Ücretsiz**'i işaretleyin.",
    ],
    not: "Pasaport okuma ışık parlamasında veya bulanık fotoğrafta hata yapabilir. Ad, pasaport numarası ve tarihleri kaydetmeden önce pasaportla karşılaştırın.",
  },
  {
    baslik: "Ödeme alma ve taksit",
    ozet: "Kapora, ara ödeme, kalan borç",
    adimlar: [
      "**Umreciler** sayfasında veya turun **Yolcular** bölümünde kişiyi bulun.",
      "**Ödeme** düğmesine dokunun. Açılan kutuda kalan borcun tamamı yazılıdır; daha azını aldıysanız aldığınız tutarı **dolar** olarak yazıp **Onayla**'ya dokunun.",
      "Tutar yolcunun borcundan düşer ve aynı anda kasaya gelir olarak yazılır. Kasaya ayrıca girmeyin.",
      "Kalanı taksitle ödeyecekse aynı kutuda **Taksit**'e geçip kaç taksit olacağını seçin. Kalan borç aylara bölünür.",
      "Taksit geldikçe yanındaki **Ödendi ✓** düğmesine dokunun. O tutar da borçtan düşer ve kasaya işlenir.",
      "Kimlerin borcu kaldığını görmek için **Umreciler** sayfasında **Ara & Filtrele**'den **Borçlu**'yu seçin.",
    ],
  },
  {
    baslik: "Pasaport, vize ve çanta takibi",
    ozet: "Kimin neyi eksik",
    adimlar: [
      "Yolcunun satırındaki **Pasaport** durumuna dokununca teslim alındı ya da eksik olarak değişir.",
      "**Vize** durumuna her dokunuşta sırayla **Başvurulmadı**, **Bekliyor** ve **Onaylandı** olur.",
      "**Çanta** durumuna dokunarak çantasını alanları işaretleyin.",
      "**Umreciler** sayfasındaki **Pasaport Eksik**, **Vize Eksik** ve **Çanta Eksik** filtreleri yalnızca eksiği olanları gösterir.",
      "Çok sayıda yolcunun eksik bilgisini tek tek yazmak yerine **Umreciler** sayfasındaki **Toplu Bilgi Güncelleme**'yi kullanın. Pasaport resimlerini veya Excel dosyasını yükleyince kayıtlı yolcuların bilgileri tamamlanır.",
      "Turun içinde üstteki sayılı liste simgesi (**Checklist**) hazırlık listesini açar. Pasaport, vize ve çanta maddeleri yolcular tamamlandıkça kendiliğinden işaretlenir. Kendi maddenizi de ekleyebilirsiniz.",
    ],
    not: "Kayıtta pasaport numarası yazılan yolcunun pasaportu teslim alınmış sayılır. Pasaport henüz elinizde değilse dokunup eksik yapın.",
  },
  {
    baslik: "Odaları yerleştirme",
    ozet: "Mekke ve Medine odaları",
    adimlar: [
      "**Turlar**'dan turu açın ve **Odalar** bölümüne geçin.",
      "Üstten **Mekke** veya **Medine**'yi seçin. İki şehrin odaları ayrı düzenlenir.",
      "**Otomatik** düğmesi yolcuları oda tipine ve soyadına göre dağıtır. Bunun için yolcuların oda tipi seçilmiş olmalıdır.",
      "Elle yerleştirmek için **+ Oda** ile oda açın, boş yatağa dokunup yolcuyu seçin. Bilgisayarda yolcuyu tutup başka odaya da sürükleyebilirsiniz.",
      "Kesinleşen odayı kilit simgesiyle sabitleyin. Kilitli odadaki yolcular yanlışlıkla taşınmaz.",
      "Üstteki **Yerleştirilmemiş Yolcular** sayısı sıfırlanınca oda listesi hazırdır.",
    ],
    not: "**Otomatik** düğmesi o şehrin odalarını baştan kurar. Elle düzenleme yapacaksanız önce otomatik dağıtın, sonra düzeltin.",
  },
  {
    baslik: "Uçuş, PNR ve kafile hocası",
    ozet: "Bilet kodları ve hoca primleri",
    adimlar: [
      "Turun **Uçuş & PNR** bölümünde grubun PNR kodunu yazıp **Herkese Yaz**'a dokunun. Kodu farklı olan yolcunun PNR'ını kendi satırından değiştirin.",
      "Yolcuyu **Düzenle** ile açıp görevini **Kafile Hocası** yapınca **Hoca & Prim** bölümünde görünür.",
      "Bir hocanın veya temsilcinin getirdiği yolcularda o kişiyi referans olarak seçin. Kaç kişi getirdiği ve primi kendiliğinden hesaplanır.",
      "Yolcu başı primi **Hoca & Prim** bölümünde belirleyin.",
      "Primi ödediğinizde **Kasaya İşle**'ye dokunun. Tutar o turun gideri olarak kasaya yazılır.",
    ],
  },
  {
    baslik: "Kasa ve giderler",
    ozet: "Harcama girme, tur kârını görme",
    adimlar: [
      "**Kasa** sayfasında **+ İşlem Ekle**'ye dokunun.",
      "İşlemin hangi tura ait olduğunu seçin. Kira ve ofis masrafı gibi turla ilgisi olmayanlar için **Genel İşletme**'yi seçin.",
      "Tur seçince otel, uçak, vize gibi giderler hazır gelir. Ödediğiniz gidere dokunun, tutarı kontrol edip kaydedin. Listede yoksa **Özel Gider**'i kullanın.",
      "Tutarı dolar, riyal veya TL girebilir; nakit, havale ya da kart olduğunu seçebilirsiniz.",
      "**Tur Finans** bölümünde her turun kartı vardır. **Şu Ana Kadar** gerçekten giren ve çıkan parayı, **Tur Sonunda Beklenen** ise herkes borcunu ödediğinde kalacak kârı gösterir.",
      "**Hareketler** bölümünde bütün giriş ve çıkışları görür, yanlış yazılanı düzeltir veya silersiniz.",
    ],
    not: "Yolcudan alınan parayı buradan değil, yolcunun **Ödeme** düğmesinden girin. Yoksa kasa artar ama yolcunun borcu düşmez.",
  },
  {
    baslik: "Liste, yaka kartı ve Excel alma",
    ozet: "Otele, havayoluna ve hocaya verilecekler",
    adimlar: [
      "Alt menüden **Çıktı**'ya dokunun ve turu seçin.",
      "**PDF** altında **Yolcu Listesi**, **Oda Dağılımı** ve **Yaka Kartı** vardır. Oda dağılımı otele verilecek listedir.",
      "Yolcu listesinde **Hoca Yoklama** veya **Otobüs Listesi** hazır düzenini seçebilir, görünecek sütunları kendiniz belirleyebilirsiniz.",
      "Altta kağıdın önizlemesi görünür. **Yazdır** ya da **PDF Olarak Kaydet**'e dokunun.",
      "Düzenlenebilir liste için **Excel**'i seçin. Havayolunun kendi dosyası varsa **Şablonları Yönet**'ten bir kez yükleyin; yolcular o dosyanın sütunlarına yazılır.",
    ],
    not: "Oda dağılımı, turun **Odalar** bölümünde yaptığınız yerleşimden gelir. Önce odaları yerleştirin.",
  },
  {
    baslik: "Kur, yedek ve güvenlik",
    ozet: "Bir kez ayarlanacaklar",
    adimlar: [
      "**Ayarlar > Döviz & Kurlar**: Tutarların hangi parayla görüneceğini seçin. Kurlar internetten gelir; isterseniz kendi kurunuzu yazıp sabitleyin.",
      "**Ayarlar > Güvenlik Kilidi (PIN)**: Açılışta 4 haneli şifre sorulmasını sağlar. Her cihazda ayrı ayarlanır.",
      "**Ayarlar > Yedekleme, Bulut & Güncelleme**: Bilgiler buluta kendiliğinden kaydedilir. Ayda bir **Tam Sistem Yedeği İndir**'e dokunup dosyayı güvenli bir yerde saklayın.",
      "Yeni sürüm çıkıp çıkmadığına aynı sayfadaki **Güncelleme Denetle** ile bakın.",
    ],
  },
];

export const SORULAR: { grup: string; sorular: { soru: string; cevap: string }[] }[] = [
  {
    grup: "Yolcu ve kayıt",
    sorular: [
      {
        soru: "Yolcu vazgeçti, ne yapmalıyım?",
        cevap:
          "Parasını iade ettiyseniz önce **Ödeme** kutusuna iade tutarını eksi olarak yazın (örneğin -500). Tutar kasadan da düşer. Sonra yolcuyu silin. İade yapmadan silerseniz ödediği para kasada kalır ve Kasa sayfası bunun için sizi uyarır.",
      },
      {
        soru: "Yolcuyu başka tura nasıl geçiririm?",
        cevap:
          "Yolcunun satırındaki kalem simgesine (**Düzenle**) dokunup **Kafile / Tur** alanından yeni turu seçin ve kaydedin. Ödemeleri de onunla birlikte yeni tura geçer. Yeni turdaki fiyatını ve odasını kontrol edin.",
      },
      {
        soru: "Yolcuyu yanlışlıkla sildim, geri alabilir miyim?",
        cevap:
          "Sildikten sonra birkaç saniye ekranda **Geri Al** düğmesi durur. Kaçırdıysanız yolcuyu yeniden kaydedin ya da **Ayarlar > Yedekleme, Bulut & Güncelleme** sayfasından önceki bir güne dönün. Eski güne dönmek, o günden sonra yapılan diğer değişiklikleri de geri alır.",
      },
      {
        soru: "Bir aileyi nasıl kaydederim?",
        cevap:
          "Her kişiyi ayrı yolcu olarak kaydedin. Soyadları aynıysa ve aynı oda tipini seçtiyseniz otomatik oda dağıtımı onları bir arada tutar. Soyadı farklı olanları **Odalar** bölümünde elle aynı odaya alın.",
      },
      {
        soru: "Çocuk ve bebek fiyatı nasıl hesaplanır?",
        cevap:
          "Turu açarken çocuk ve bebek için ayrı satış fiyatı girebilirsiniz. Yolcuyu kaydederken yaş kategorisini **Çocuk** (2-11 yaş) veya **Bebek** (0-2 yaş) seçince bu fiyat gelir. Yatak ve çanta masrafı da onlar için maliyete eklenmez.",
      },
      {
        soru: "Pasaportun süresi yetmiyorsa uygulama uyarır mı?",
        cevap:
          "Evet. Pasaport, turun gidiş tarihinden sonra en az 6 ay geçerli değilse bitiş tarihi kırmızı yazar. **Umreciler** sayfasındaki **Pasaport Süresi** filtresi bu yolcuları birlikte gösterir. Bitiş tarihi yazılmamış yolcu için uyarı çıkmaz.",
      },
    ],
  },
  {
    grup: "Ödeme ve kasa",
    sorular: [
      {
        soru: "Ödemeyi yanlış girdim, nasıl düzeltirim?",
        cevap:
          "Yolcunun **Ödeme** kutusuna fazla yazdığınız tutarı eksi olarak girin. 500 yerine 700 yazdıysanız -200 girin. Yolcunun borcu ve kasa birlikte düzelir.",
      },
      {
        soru: "Yolcu TL veya riyal verdi, nasıl gireceğim?",
        cevap:
          "Yolcu ödemeleri dolar olarak tutulur. Aldığınız parayı o günkü kurla dolara çevirip yazın. Sol kenardaki panelin **Döviz** bölümü bu hesabı yapar.",
      },
      {
        soru: "Yolcuya indirim yaptım, fiyatını nereden değiştiririm?",
        cevap:
          "Yolcuyu **Düzenle** ile açıp **Anlaşılan Fiyat** alanına yeni tutarı yazın. Kalan borcu kendiliğinden değişir.",
      },
      {
        soru: "Turun fiyatını değiştirirsem kayıtlı yolcular etkilenir mi?",
        cevap:
          "Liste fiyatından kaydettiğiniz yolcular yeni fiyata geçer. Özel fiyata anlaştığınız yolcuların fiyatı değişmez.",
      },
      {
        soru: "Yolcunun borcundan fazla ödeme girersem ne olur?",
        cevap:
          "Uygulama yalnızca borcu kadarını işler, fazlasını yazmaz. Fiyatı sonradan arttıysa önce fiyatını düzeltin, sonra ödemeyi girin.",
      },
      {
        soru: "Kasa “Hesapta bir hata var” diyor, ne yapmalıyım?",
        cevap:
          "Bir yolcunun ödediği tutar ile kasadaki kaydı birbirini tutmuyor demektir. Uyarıda kimin olduğu yazar. Yolcunun kartındaki tutar doğruysa **Kartla Eşitle**'ye dokunun. Kasadaki kayıt yanlışsa **Düzenle** ile düzeltin.",
      },
      {
        soru: "Kasadaki para ile beklenen kâr neden farklı?",
        cevap:
          "**Kasadaki Para** bugün elinizde olandır. **Öngörülen Net Kâr** ise bütün yolcular borcunu ödediğinde ve bütün giderler ödendiğinde kalacak paradır. Tur bitip her şey işlenince ikisi birbirine yaklaşır.",
      },
    ],
  },
  {
    grup: "Tur, oda ve listeler",
    sorular: [
      {
        soru: "Turu yanlışlıkla sildim, gider mi?",
        cevap:
          "Hayır. **Turlar** sayfasındaki **Silinen** bölümüne taşınır, oradan **Geri Yükle** ile geri gelir. **Kalıcı Sil** derseniz geri alınamaz.",
      },
      {
        soru: "Biten turlar nereye gidiyor?",
        cevap:
          "Dönüş tarihi geçen turlar **Turlar** sayfasında **Geçmiş Turlar** bölümüne geçer, silinmez. Yolcularını görmek için **Umreciler** sayfasındaki filtrelerden **Geçmiş Turlar**'ı açın.",
      },
      {
        soru: "Mekke ile Medine'de odalar farklı olabilir mi?",
        cevap:
          "Evet. Turun **Odalar** bölümünde üstten şehri seçin, her şehri kendi içinde yerleştirin. Otele liste verirken de doğru şehri seçmeyi unutmayın.",
      },
      {
        soru: "Otomatik oda dağıtımı neden bazı yolcuları yerleştirmiyor?",
        cevap:
          "O yolcuların oda tipi seçilmemiştir. **Düzenle** ile 2, 3 veya 4 kişilik seçin ya da yolcuyu elle bir odaya alın.",
      },
      {
        soru: "Havayolu listeyi kendi Excel'inde istiyor, ne yapmalıyım?",
        cevap:
          "**Çıktı > Excel > Şablonları Yönet**'ten havayolunun dosyasını yükleyin ve hangi sütuna ne yazılacağını bir kez seçin. Sonraki turlarda yalnızca turu seçip indirmeniz yeter. Türkçe harf istemiyorlarsa İngilizceye çevirme seçeneğini açın.",
      },
    ],
  },
  {
    grup: "Telefon, bilgisayar ve güvenlik",
    sorular: [
      {
        soru: "Aynı anda iki kişi kullanabilir miyiz?",
        cevap:
          "Evet. Telefon ve bilgisayarlar aynı bilgileri görür, değişiklikler internet varsa saniyeler içinde diğer cihazlara geçer. Yalnızca aynı yolcuyu aynı anda iki kişi değiştirmesin.",
      },
      {
        soru: "İnternet yokken çalışabilir miyim?",
        cevap:
          "Evet. Yaptıklarınız o cihazda saklanır, internet gelince buluta gönderilir. O ana kadar diğer cihazlar yaptıklarınızı görmez.",
      },
      {
        soru: "Telefonum bozulursa bilgiler kaybolur mu?",
        cevap:
          "Buluta gönderilmiş bilgiler kaybolmaz. Uygulamayı yeni cihaza kurunca turlar, yolcular ve kasa buluttan gelir. **Ayarlar > Yedekleme, Bulut & Güncelleme** sayfasında bulut durumu **Senkron** yazıyorsa her şey gönderilmiştir.",
      },
      {
        soru: "Şifremi (PIN) unuttum, ne yapmalıyım?",
        cevap:
          "Şifre ekranından sıfırlanamaz. Şifre yalnızca o cihazda durur, bu yüzden bilgilerinize başka bir telefon veya bilgisayardan ulaşabilirsiniz. Kilitli cihaz için uygulamayı kuran kişiden yardım isteyin.",
      },
      {
        soru: "Yazılar küçük geliyor, büyütebilir miyim?",
        cevap:
          "**Ayarlar > Tema, Renk & Yazı Boyutu** sayfasından büyütebilirsiniz. Görünümü bozduğunuzu düşünürseniz **Görünümü Varsayılana Döndür** her şeyi ilk hâline getirir; yolcu ve kasa bilgilerine dokunmaz.",
      },
    ],
  },
];

const kalinYaz = (metin: string) =>
  metin.split("**").map((parca, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-stone-900">
        {parca}
      </strong>
    ) : (
      parca
    )
  );

const OK_STILI =
  "w-4 h-4 shrink-0 text-stone-400 transition-transform duration-200 group-open:rotate-180";
const BASLIK_STILI =
  "touch-manipulation flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden";

export default function AyarlarKilavuz() {
  return (
    <div className="space-y-5 animate-ns-enter">
      {/* BÖLÜM 1: ADIM ADIM ANLATIM */}
      <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs">
        <h3 className="font-bold text-stone-900 text-base md:text-lg pb-3">
          Kullanım Kılavuzu
        </h3>

        <div className="divide-y divide-stone-200 border-t border-stone-200">
          {KONULAR.map((konu, sira) => (
            <details key={konu.baslik} data-ns-kilavuz={konu.baslik} className="group" open={sira === 0}>
              <summary className={`${BASLIK_STILI} py-4`}>
                <span className="flex items-baseline gap-3 min-w-0">
                  <span className="w-5 shrink-0 text-sm font-bold tabular-nums text-[var(--ns-accent-text,#9E7538)]">
                    {sira + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-stone-900">{konu.baslik}</span>
                    <span className="block text-xs text-stone-500 mt-0.5">{konu.ozet}</span>
                  </span>
                </span>
                <ChevronDown className={OK_STILI} />
              </summary>

              <div className="pb-5 pl-8 max-w-3xl">
                <ul className="space-y-2.5 text-sm text-stone-600 leading-relaxed list-disc pl-4 marker:text-stone-300">
                  {konu.adimlar.map((adim) => (
                    <li key={adim}>{kalinYaz(adim)}</li>
                  ))}
                </ul>
                {konu.not && (
                  <p className="mt-4 pl-4 border-l-2 border-[var(--ns-accent,#DFB468)] text-sm text-stone-600 leading-relaxed">
                    {kalinYaz(konu.not)}
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* BÖLÜM 2: SIKÇA SORULAN SORULAR (SSS) */}
      <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs">
        <h3 className="font-bold text-stone-900 text-base md:text-lg">
          Sıkça Sorulan Sorular
        </h3>

        {SORULAR.map((g) => (
          <div key={g.grup} className="mt-5">
            <h4 className="text-xs font-semibold text-[var(--ns-accent-text,#9E7538)] pb-2">
              {g.grup}
            </h4>
            <div className="divide-y divide-stone-100 border-y border-stone-100">
              {g.sorular.map((s) => (
                <details key={s.soru} data-ns-kilavuz={s.soru} className="group">
                  <summary className={`${BASLIK_STILI} py-3.5 text-sm font-semibold text-stone-800`}>
                    <span className="min-w-0">{s.soru}</span>
                    <ChevronDown className={OK_STILI} />
                  </summary>
                  <p className="pb-4 pr-8 max-w-3xl text-sm text-stone-600 leading-relaxed">
                    {kalinYaz(s.cevap)}
                  </p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
