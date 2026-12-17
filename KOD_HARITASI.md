# Kod Haritası ve Değişiklik Raporu

Bu dosya, kodda yapılan temizlik ve bölme işinin **ne olduğunu, nereye taşındığını ve neden yapıldığını** anlatır. Amacı, kodun hangi parçasının nerede durduğunu eskisi gibi bilmeye devam etmeniz.

> **Kısaca:** Ekranda görünen hiçbir şey değişmedi. Sadece kodun yeri ve düzeni değişti, birkaç gizli hata da düzeltildi.

---

## 0. "Ekranda hiçbir şey değişmedi" nasıl doğrulandı?

1. Değişikliklerden **önceki** sürüm derlendi ve test sunucusunda açıldı.
   - Bu test sunucusu Supabase'e, GitHub'a ve kur servislerine giden **tüm istekleri engelledi**. Gerçek bulut verinize hiçbir şey okunmadı ya da yazılmadı.
2. Aynı örnek verilerle (3 tur, 12 yolcu, 4 kasa işlemi, 2 not) şu ekranların her birinin HTML'i kaydedildi:
   - Bütün sekmeler: Özet, Turlar, Umreciler, Çıktı, Kasa, Ayarlar.
   - Ayarların 5 alt sayfası.
   - Yan panelin 5 modu.
   - Hızlı arama (Ctrl+K) penceresi.
   - Açılış ekranı.
   - Kayıtlar hem **masaüstü (1280 px)** hem **mobil (375 px)** genişlikte alındı.
   - Ayrıca 6 Genel Bakış düzeni, 5 alt menü stili, 6 vurgu rengi ve Klasik/Yeni düzen geçişi tek tek kaydedildi.
3. Değişikliklerden **sonraki** sürüm aynı şekilde kaydedildi.
4. İki sürüm karşılaştırıldı. **Toplam 48 ekranın hepsi harfi harfine aynı çıktı.** Next.js'in her derlemede değişen dosya adları karşılaştırma dışında tutuldu.
5. Ek olarak şunlar elle denendi ve çalıştı:
   - Not ekleme
   - Hesap makinesi (7 × 6 = 42)
   - Döviz çevirici (100 $ → 375 SAR → 3.450 ₺)
   - Klavye ok tuşlarıyla sekme geçişi (Klasik ve Yeni düzende)
6. `npm run build` başarılı. TypeScript kontrolünde hata yok. ESLint: **0 hata, 0 uyarı** (önceden 26 hata ve 9 uyarı vardı).

---

## 1. Yeni klasör ve dosya haritası

```
app/
├── page.tsx                      ← Ana sayfa. Hâlâ bütün state ve iş mantığı burada.
│                                    8046 satırdan 5248 satıra indi.
├── lib/                          ← Ekranı olmayan, yardımcı kodlar
│   ├── anasayfaTipleri.ts        ← YENİ: page.tsx'in tipleri (AltBarStili, VurguRengi, NavigasyonDurumu, MenuElemani...)
│   ├── sabitler.ts               ← YENİ: SUPABASE_URL/KEY, VARSAYILAN_TURLAR, sekme sıraları, PANEL_GENISLIK
│   ├── yardimcilar.ts            ← YENİ: yeniSurumVarMi, trNormal
│   ├── depo.ts                   ← YENİ: güvenli localStorage okuma + yerelOdalariOku / yerelOdalariYaz
│   ├── bicim.ts                  ← YENİ: trSayi, trSayi2, paraBicimle, kisaCinsiyet, dovizSembolu
│   ├── kimlik.ts                 ← YENİ: yeniId() — çakışmayan kayıt kimliği
│   ├── bulutBirlestir.ts         ← YENİ (v1.6.0): iki cihaz aynı anda yazınca verileri birleştirme kuralı
│   ├── hataKaydi.ts              ← YENİ: hataKaydet() — sessiz hataları konsola yazar
│   ├── yakaKarti.ts              ← YENİ (v1.6.0): yaka kartı A4 sayfalarını SVG olarak çizer (ölçüler, ayna, kesim payı)
│   ├── yakaKartiSekilleri.ts     ← YENİ (v1.6.0): logo, "NURUSİYAH turizm" yazısı, TÜRSAB ve bayrak vektörleri (üretilmiş veri)
│   ├── pdfOlustur.ts             ← YENİ (v1.6.0): JPEG sayfalardan PDF; eskiden ListeYazdirmaAraci içindeydi, aynen taşındı
│   └── dosyaIndir.ts             (eskiden de vardı)
└── components/
    ├── anasayfa/                 ← YENİ KLASÖR: page.tsx'ten ayrılan ekran parçaları
    │   ├── SayfaKapsayici.tsx
    │   ├── AcilisEkrani.tsx
    │   ├── YanPanelMenu.tsx
    │   ├── YanPanelNotlar.tsx
    │   ├── YanPanelDoviz.tsx
    │   ├── YanPanelOtelRehberi.tsx
    │   ├── YanPanelHesapMakinesi.tsx
    │   ├── GenelBakisSayfasi.tsx
    │   ├── AyarlarMenu.tsx
    │   ├── AyarlarGorunum.tsx
    │   ├── AyarlarOperasyon.tsx
    │   ├── AyarlarVeriBulut.tsx
    │   ├── AyarlarKilavuz.tsx
    │   ├── YeniDuzenTanitimPenceresi.tsx
    │   └── AltNavigasyon.tsx
    ├── YakaKartiAraci.tsx        ← YENİ (v1.6.0): Çıktı > PDF > Yaka Kartı ekranı (seçimler, ayarlar, önizleme)
    └── (diğer bileşenler: TurDetay, UmreciTakip, KasaYonetimi... yerinde duruyor)
```

---

## 2. page.tsx bölme işi: neyi nereye taşıdım?

### 2.1 Mantık (önemli)

- **Bütün state'ler (`useState`), efektler (`useEffect`), bulut eşitleme, kur çekme ve handler fonksiyonları (`handle...`) hâlâ `page.tsx` içinde.** Hiçbiri taşınmadı.
- Taşınan şey, sadece **ekrana çizilen JSX kısımları**. Bunlar artık ayrı dosyalarda.
- Ayrılan her parça ihtiyaç duyduğu değerleri `page.tsx`'ten **props** olarak alıyor. Örneğin:

```tsx
// page.tsx içinde (Ayarlar sekmesi):
{ayarlarAltSekme === "gorunum" && (
  <AyarlarGorunum
    koyuTema={koyuTema}
    temaDegistir={temaDegistir}
    ...
  />
)}
```

- `koyuTema={koyuTema}` şu demek: page.tsx'teki `koyuTema` değeri, AyarlarGorunum dosyasının içine **aynı isimle** gönderiliyor.
- Bütün prop'lar bilerek eski değişken adıyla aynı tutuldu. Bu yüzden taşınan dosyaların içindeki kod **satırı satırına eskisiyle aynı**.
- Her yeni dosyanın en üstünde bir açıklama ve `...Props` listesi var. O liste, parçanın page.tsx'ten neler aldığını gösterir.

### 2.2 "Eskiden page.tsx'te şuradaydı → şimdi burada" tablosu

Sol sütundaki büyük harfli başlıklar, page.tsx'teki eski `{/* ... */}` yorum başlıklarıdır. Bu yorumların hepsi page.tsx'te yerinde duruyor; altlarında artık sadece bileşen çağrısı var.

| Eski yer (page.tsx yorum başlığı / koşul) | Yeni dosya | Satır sayısı |
|---|---|---|
| `{/* PROFESYONEL AÇILIŞ EKRANI */}` | `components/anasayfa/AcilisEkrani.tsx` | 58 |
| `YAN PANEL` → `yanPanelModu === "menu"` | `components/anasayfa/YanPanelMenu.tsx` | 59 |
| `YAN PANEL` → `yanPanelModu === "notlar"` | `components/anasayfa/YanPanelNotlar.tsx` | 106 |
| `YAN PANEL` → `yanPanelModu === "doviz"` | `components/anasayfa/YanPanelDoviz.tsx` | 132 |
| `YAN PANEL` → `yanPanelModu === "rehber"` | `components/anasayfa/YanPanelOtelRehberi.tsx` | 65 |
| `YAN PANEL` → `yanPanelModu === "hesap"` | `components/anasayfa/YanPanelHesapMakinesi.tsx` | 83 |
| `{/* SAYFA 1: GENEL BAKIŞ */}` (6 düzenin hepsi) | `components/anasayfa/GenelBakisSayfasi.tsx` | 1000 |
| `SAYFA 6: AYARLAR` → `ayarlarAltSekme === "menu"` | `components/anasayfa/AyarlarMenu.tsx` | 113 |
| `SAYFA 6: AYARLAR` → `ayarlarAltSekme === "gorunum"` | `components/anasayfa/AyarlarGorunum.tsx` | 361 |
| `SAYFA 6: AYARLAR` → `ayarlarAltSekme === "operasyon"` | `components/anasayfa/AyarlarOperasyon.tsx` | 473 |
| `SAYFA 6: AYARLAR` → `ayarlarAltSekme === "veri-bulut"` | `components/anasayfa/AyarlarVeriBulut.tsx` | 407 |
| `SAYFA 6: AYARLAR` → `ayarlarAltSekme === "kilavuz"` | `components/anasayfa/AyarlarKilavuz.tsx` | 154 |
| `{/* TEK SEFERLİK YENİ DÜZEN TANITIM POP-UP'I */}` | `components/anasayfa/YeniDuzenTanitimPenceresi.tsx` | 78 |
| `{/* YÜKSELTİLMİŞ ALT NAVİGASYON PANELİ */}` (5 alt menü stili) | `components/anasayfa/AltNavigasyon.tsx` | 352 |
| Dosyanın başındaki `SayfaKapsayici` | `components/anasayfa/SayfaKapsayici.tsx` | 34 |

**page.tsx'te kalan JSX parçaları (bilerek taşınmadı):**

- Yan panelin çerçevesi ve tutamağı.
- Üst başlık (header) ve geri ok.
- Turlar, Umreciler, + Yeni, Çıktı ve Kasa sayfalarının `SayfaKapsayici` sarmalları. Bunların içi zaten ayrı bileşen: TurDetay, UmreciTakip, KasaYonetimi...
- Hızlı arama, kilit ekranı ve devir sihirbazı pencereleri.

Bu parçalar page.tsx'in state'leriyle çok iç içe olduğu için bu turda yerinde bırakıldı.

### 2.3 page.tsx'in en üstünden taşınanlar

| Eski yer (page.tsx'in en üstü) | Yeni yer |
|---|---|
| `yerelOdalariOku`, `yerelOdalariYaz` | `lib/depo.ts` |
| `SUPABASE_URL`, `SUPABASE_KEY` | `lib/sabitler.ts` |
| `VARSAYILAN_TURLAR` | `lib/sabitler.ts` |
| `KLASIK_SEKME_SIRASI`, `YENI_SEKME_SIRASI`, `PANEL_GENISLIK` | `lib/sabitler.ts` |
| `yeniSurumVarMi`, `trNormal` | `lib/yardimcilar.ts` |
| `AltBarStili`, `VurguRengi`, `YaziBoyutuSecenegi`, `GenelBakisStili`, `YanPanelModu`, `OperasyonNotu`, `OtomatikYedekNoktasi`, `NavigasyonDurumu`, `EvrenselAramaOgesi` tipleri | `lib/anasayfaTipleri.ts` |
| (yeni) `MenuElemani` tipi: menü listesinin tipi | `lib/anasayfaTipleri.ts` |

> **Sürüm yükseltirken dikkat:** `MEVCUT_SURUM = "1.5.9"` ve `SURUM_KONTROL_URL` **bilerek page.tsx'te bırakıldı**, alıştığınız yer bozulmasın diye. Şu an page.tsx'in 78. satırında, import'ların hemen altında. Sürüm yükseltirken eskisi gibi orayı değiştirmeniz yeterli.

### 2.4 Bir şeyi değiştirmek istediğinizde nereye bakmalı?

| Ne değişecek? | Hangi dosyaya bakmalı? |
|---|---|
| Ayarlar > Görünüm'deki bir yazı veya buton | `components/anasayfa/AyarlarGorunum.tsx` |
| Ayarlar > Görünüm'deki bir butonun **ne yaptığı** (ör. `temaDegistir`) | `page.tsx` (fonksiyon orada tanımlı) |
| Özet sayfasındaki bir kart veya yazı | `components/anasayfa/GenelBakisSayfasi.tsx` |
| Özet sayfasındaki bir **sayının nasıl hesaplandığı** (ör. `eksikEvrakSayisi`) | `page.tsx` |
| Alt menünün görünüşü | `components/anasayfa/AltNavigasyon.tsx` |
| Hesap makinesinin tuşları | `components/anasayfa/YanPanelHesapMakinesi.tsx` |
| Hesap makinesinin **hesaplama mantığı** (`hesapTusBas`) | `page.tsx` |
| Yedek indir/yükle butonlarının görünüşü | `components/anasayfa/AyarlarVeriBulut.tsx` |
| Yedek indir/yükle **işlemi** (`handleYedekIndir`...) | `page.tsx` |

**Kural:** Görünüş → `anasayfa/` klasörü. Hesap ve işlem → `page.tsx`.

**Gemini veya başka bir yapay zekâyla çalışırken:** Bir ayrılmış parçaya yeni bir değer (state) gerekiyorsa üç adım var:

1. page.tsx'te değeri tanımla (ya da var olanı kullan).
2. Bileşen çağrısına `yeniDeger={yeniDeger}` satırını ekle.
3. Bileşen dosyasındaki `...Props` listesine ve parametre listesine aynı adı ekle.

TypeScript eksik olanı anında hata olarak gösterir.

---

## 3. Diğer düzeltmeler (madde madde)

### Madde 1: Bozuk kayıtlı veride çökmeyi önlemek
- **Ne yapıldı:** `lib/depo.ts` → `depoJsonOku()` eklendi.
- **Nerede kullanılıyor:** page.tsx'in açılışta turları, silinen turları ve umrecileri yerel hafızadan okuduğu yer (`page.tsx` ~1986. satır).
  - Eskiden bu kayıtlardan biri bozuksa uygulama açılışta çöküyordu (beyaz ekran).
  - Şimdi bozuk kayıt atlanıyor. Birkaç saniye içinde buluttan gelen veri zaten yerine geçiyor.
- **Bilerek dokunulmayan yerler:**
  - `bulutaYaz`, `handleYedekIndir`, `devirKurulumunuUygula` ve kasa eşitleme içindeki okumalar eski haliyle bırakıldı.
  - Sebep: Orada bozuk veri görülürse işlemin **durması** gerekiyor. Aksi halde buluttaki sağlam kasa, boş bir listeyle ezilebilir.
- Projedeki diğer neredeyse bütün okumalar zaten `try/catch` içindeydi. Gerçekten korumasız olan sadece açılıştaki bu okumaydı.

### Madde 2: React hataları
- ESLint'in 26 hatası ve 9 uyarısı **sıfıra** indi.
- **Gerçek düzeltmeler:**
  - **Klavye ok tuşlarıyla sekme geçişi** (masaüstü), `page.tsx` ~167, ~1287 ve ~2190. satırlar:
    - Klavye dinleyicisi bazen eski ayarlarla kalmış bir `sekmeyeGec` kopyasını çağırabiliyordu. Örneğin Klasik/Yeni düzen değiştirildikten sonra sekme değiştirmeden ok tuşuna basılırsa yanlış sıraya gidebiliyordu.
    - Artık hep güncel fonksiyon çağrılıyor (`sekmeyeGecRef`).
  - **`TurDetay.tsx` ~195. satır:** Oda eşitleme efekti her çizimde boşuna çalışıyordu. `useMemo` ile düzeltildi. Sonuç aynı, sadece gereksiz iş kalktı.
  - **`TurDetay.tsx` ~538, `OzelTarihSecici.tsx` ~33 ve `PasaportTarayici.tsx` ~960:**
    - "Dışarıdan gelen değer değişince içerideki kutuyu güncelle" işi eskiden `useEffect` ile yapılıyordu. Bu yüzden ekran önce eski değerle, hemen ardından yenisiyle **iki kez** çiziliyordu.
    - Şimdi React'in önerdiği "önceki değeri hatırla" yöntemiyle tek seferde yapılıyor.
  - **`ExcelSablonAraci.tsx` ~208:** Esc/geri tuşu dinleyicisi artık her zaman güncel `onKapat`'ı kullanıyor.
  - **`page.tsx` → `aramaPenceresiniAc`:** Bağımlılık listesi tamamlandı (davranış aynı).
- **Yanlış alarmlar:**
  - Kalan birkaç uyarı, React'in yeni "Compiler" kurallarının yanlış alarmı. Bunlar butona tıklanınca çalışan kodu yanlışlıkla "ekran çizilirken çalışıyor" sanıyor. (React Compiler bu projede zaten açık değil.)
  - Bu satırların üstüne neden yanlış alarm olduğunu anlatan Türkçe bir `// eslint-disable-next-line ... -- açıklama` yorumu kondu.
  - Bölme işinden sonra page.tsx'teki bu yanlış alarmların çoğu **kendiliğinden kayboldu**, ilgili yorumlar da silindi.
- `kurlariCek` için: `usdKur/sarKur` bağımlılığa **bilerek eklenmedi**. Eklenirse her kur değişiminde kurlar yeniden indirilir. Açıklaması satırında yazıyor.

### Madde 3: page.tsx'i bölmek
Yukarıda, bölüm 2'de detaylı anlatıldı.

### Madde 4: Sessizce yutulan hatalar
- **Ne yapıldı:** `lib/hataKaydi.ts` → `hataKaydet("ne oldu", hata)` eklendi.
- Projedeki **48 boş `catch {}`** bloğu tek tek gözden geçirildi:
  - **43'ü** artık hatayı konsola `[Nurusiyah] ...` etiketiyle yazıyor. Örnek: `"Pasaport görseli okunamadı (OCR)"`, `"Android hızlı güncelleme paketi onaylanamadı"`.
  - **5'i** bilerek sessiz bırakıldı ve neden sessiz olduğu yoruma yazıldı:
    - titreşim desteklenmiyor
    - `select()` desteklenmiyor
    - zaten bitmiş isteği durdurmak
    - sunucu hata cevabı JSON değil
    - kullanıcı paylaşım penceresini kapattı
- Kullanıcı ekranında hiçbir şey değişmez. Bu kayıtları sadece F12 / Electron DevTools / Android logcat'te görürsünüz.

### Madde 5: Tekrar eden biçimlendirme kodu
- **Ne yapıldı:** `lib/bicim.ts` eklendi.
  - `sayi.toLocaleString("tr-TR")` → `trSayi(sayi)` (KasaYonetimi'nde 38 yer, toplam 44 yer).
  - `toLocaleString("tr-TR", { maximumFractionDigits: 2 })` → `trSayi2(sayi)` (4 yer).
  - **`paraGoster`**: TurDetay, UmreciTakip ve TurHesaplayici'de birebir aynı üç kopya vardı. Hepsi artık `paraBicimle()`'yi çağırıyor. `paraGoster` adı her dosyada aynen duruyor, sadece içi tek satır oldu.
  - **`kisaCinsiyet`**: TurDetay ve UmreciTakip'teki iki kopya tek yere toplandı.
- **Bilerek ayrı bırakılan:** page.tsx'teki `usdToSeciliDoviz` / `formatSeciliDoviz`. Onlar sabit USD-SAR kuru ayarını da hesaba katıyor, yani farklı hesap yapıyor.

### Madde 6: Kimlik (ID) üretimi
- **Ne yapıldı:** `lib/kimlik.ts` → `yeniId()` eklendi.
- **Eskiden:** `id: Date.now()` ya da toplu eklemede `Date.now() + sıra` kullanılıyordu. Aynı milisaniyede iki kayıt aynı kimliği alabiliyordu. Örneğin 10 kişilik toplu pasaport aktarımından hemen sonra eklenen bir yolcu.
- **Şimdi:** `yeniId()` yine aynı biçimde (milisaniye sayısı) bir kimlik üretiyor. Ama her çağrıda öncekinden kesin büyük bir sayı veriyor.
  - Eski kayıtlarla tamamen uyumlu, mevcut veride hiçbir şey değişmez.
- **Değişen 11 yer:**
  - yeni tur (TurHesaplayici)
  - yeni yolcu ve taksit planı (UmreciTakip)
  - toplu pasaport aktarımı (PasaportTarayici)
  - kasa işlemi (KasaYonetimi)
  - prim gideri ve taksit planı (TurDetay)
  - kasa tahsilat kaydı, operasyon notu, devir kaydı ve test yolcuları (page.tsx)

### Madde 7: Küçük temizlikler
- **Silinenler:**
  - 3 gereksiz `eslint-disable` satırı
  - PasaportTarayici'deki kullanılmayan `TurSecici` import'u
  - Artık kullanılmayan `index` parametresi
- Bölme işinden sonra page.tsx'te **kullanılmayan 29 ikon import'u**, `OzelSecici` ve `trSayi2` import'ları silindi. Bunlar artık ilgili parça dosyalarında import ediliyor.

---

## 3.5 Bulut eşitleme düzeltmeleri (v1.6.0, A ve B senaryoları)

Bunlar onayınızla yapılan **davranış düzeltmeleri**. Ekranda yeni bir şey yok, sadece veri kaybı önleniyor.

### Eskiden ne oluyordu?
Bütün veri Supabase'de tek satırda (`ortak_veri`) duruyor ve her kayıtta tamamı yeniden yazılıyor. Son yazan kazanıyordu:
- **A:** İnternet gidince yapılan değişiklik buluta gidemiyordu. İnternet gelince 10 saniyelik otomatik okuma buluttaki **eski** veriyi indirip değişikliği siliyordu.
  - Test ortamında denendi: eski sürümde 5 yolcu eklendi, internet gelince 17 → 12'ye düştü.
- **B:** Uzun süre arka planda kalan telefon açılır açılmaz bir şeye dokunulursa, kendi eski verisinin tamamını yazıp diğer cihazda eklenenleri siliyordu. Aynı 10 saniye içinde iki cihaz kayıt yaparsa da biri diğerininkini eziyordu.

### Şimdi ne oluyor? (hepsi `page.tsx` içinde, `bulutaYaz` / `buluttanCek` çevresinde)
1. **Koşullu yazma:** Bu cihaz, buluttan en son gördüğü veriyi (`bulutTabanRef`) ve onun zamanını (`bulutZamaniRef`, Supabase'deki `updated_at`) hatırlıyor.
   - Yazarken Supabase'e "sadece `updated_at` hâlâ bu ise yaz" deniyor (`PATCH ...&updated_at=eq.<zaman>`).
   - Araya başka cihaz yazmışsa yazma reddediliyor. O zaman güncel bulut okunuyor, `lib/bulutBirlestir.ts` ile birleştiriliyor ve tekrar yazılıyor (en fazla 3 deneme).
   - Sonra ekran birleşmiş veriyle güncelleniyor.
2. **Birleştirme kuralı** (`lib/bulutBirlestir.ts`), tur, yolcu ve kasa kayıtları için id'ye göre tek tek uygulanıyor:
   - Kaydı sadece bir taraf değiştirdiyse o tarafın hali alınıyor.
   - İki taraf da değiştirdiyse bu cihazın (en son yapılan) hali alınıyor.
   - Yeni eklenen kayıtlar iki taraftan da korunuyor. Silmeler de korunuyor.
3. **Bekleyen kayıt** (`bekleyenKayitRef`, cihazda `nurusiyah_bulut_bekleyen_v1` anahtarı):
   - Yazma başarısız olursa bu işaret konuyor. Uygulama kapanıp açılsa bile hatırlanıyor.
   - İşaret varken otomatik okuma buluttaki veriyi ekrana uygulamıyor, önce bu cihazdakini gönderiyor (gerekirse birleştirerek).
4. **Yazmalar sırayla yapılıyor** (`yazmaKuyruguRef`), aynı anda iki yazma birbirini ezmesin diye.
5. **Okuma sürerken kayıt yapılırsa** gelen (artık eski) veri ekrana uygulanmıyor.
6. **Öne gelince okuma:** Uygulama arka plandan öne gelince (telefonda açılınca, bilgisayarda pencereye dönülünce) 10 saniye beklemeden hemen buluttan okunuyor.
7. **Güvenlik ağı:** Koşullu yazma Supabase tarafından herhangi bir sebeple reddedilirse (hata kodu dönerse), v1.5.9'daki eski yazma yöntemine dönülüyor. Yani en kötü ihtimalle eskisi gibi çalışır.

### Nasıl test edildi?
Sahte bir Supabase sunucusuyla (gerçek buluta hiçbir istek gitmeden) denendi:
- **A:** İnternet yokken 5 yolcu eklendi. İnternet gelince 17 yolcu buluta gitti, hiçbiri kaybolmadı.
- **B:** Telefon kayıt yaparken araya "ofis" 3 yolcu ekleyip 1 yolcu sildi. Sonuç: 24 + 5 + 3 − 1 = 31 yolcu. Telefon ve bulut birebir aynı.
- Birleştirme kuralının 7 ayrı durumu ayrıca test edildi.

---

## 3.6 Yaka kartı aracı (v1.6.0)

- **Nerede:** `ListeYazdirmaAraci.tsx` içinde PDF sekmesine 3. seçenek "Yaka Kartı" eklendi. Bu mod seçilince eski kontrol kutusu ve önizleme gizlenir, yerine `YakaKartiAraci` gösterilir. Mod tipi artık `CiktiModu` (`"yolcu-listesi" | "oda-dagilimi" | "yaka-karti"`); `page.tsx` de bu tipi kullanıyor.
- **Neden SVG + 300 dpi PDF:** Masaüstü uygulaması (`electron-main.js`) HTML çıktısını her kenarda 0,45 inç boşlukla basıyor. Bu, kartların milimetrik yerini bozardı. electron-main'e dokunmak EXE güncellemesi gerektirdiği için kartlar milimetre birimli SVG olarak çizilip 300 dpi görüntüye çevriliyor ve kenar boşluksuz PDF yapılıyor. Masaüstü, telefon ve tarayıcıda çıktı aynı.
- **Hizalama:** Arka sayfada sütunlar ayna çevrilir (uzun kenardan çevirmeli baskı). "Arka kaydır" X/Y (mm) yalnız arka sayfayı kaydırır. Ayarlar `nurusiyah_yaka_karti_ayar_v1` anahtarında, sadece o cihazda saklanır (buluta gitmez).
- **Kesim payı:** Kapalıyken kartlar arası 6 mm / 3 mm boşluk ve ince çerçeve var. Açıkken kartlar bitişik, sayfa dışına bakan kenarlarda 1,5 mm taşma ve kesim işaretleri var.
- **Ortak PDF yazıcısı:** `ListeYazdirmaAraci`'ndaki `canvaslardanPdfBlobOlustur` artık tuvali JPEG'e çevirip `lib/pdfOlustur.ts`'deki `jpegSayfalarindanPdf`'i çağırıyor. Telefondaki yolcu listesi PDF'inin davranışı aynı.
- **Telefon numaraları:** Kart arkasındaki numaralar `lib/yakaKarti.ts` içindeki `ARKA_KUTULAR` listesinde. Değişirse sadece orayı düzenlemek yeterli.

---

## 4. Fark ettiğim ama dokunmadığım bir konu (davranış değiştireceği için)

**Uygulama internet yokken açılırsa, o oturumda yapılan tur ve yolcu değişiklikleri cihaza da kaydedilmiyor olabilir.**

- `page.tsx`'te turları ve umrecileri yerel hafızaya yazan efekt, sadece `bulutIlkOkumaTamamRef.current` true olduğunda çalışıyor.
- Bu değer de ancak buluttan ilk okuma başarılı olunca true oluyor.
- Yani uygulama çevrimdışı açılıp hiç bağlantı gelmezse, o oturumdaki değişiklikler uygulama kapanınca kaybolabilir.
- Bu, ekranda görülen bir davranışı değiştireceği için bu turda dokunulmadı. İsterseniz ayrıca bakılabilir.

---

## 5. Geri almak isterseniz

Hiçbir şey commit edilmedi. Hepsi çalışma klasöründe duruyor.

- Değişikliklerin hepsini görmek için:
  ```
  git status
  git diff
  ```
- Tamamen eski haline dönmek için (dikkat: yapılan her şeyi siler):
  ```
  git checkout -- .
  git clean -fd app/components/anasayfa app/lib KOD_HARITASI.md
  ```
