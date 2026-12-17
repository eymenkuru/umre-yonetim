"use client";

// =====================================================================
// AyarlarKilavuz
// ---------------------------------------------------------------------
// Ayarlar > Kullanım Kılavuzu & İpuçları sayfası.
// Saha akışı adımları ve Sıkça Sorulan Sorular (SSS) burada.
//
// Bu parça eskiden app/page.tsx içinde doğrudan yazılıydı. Kodu AYNEN
// buraya taşındı; ekranda hiçbir şey değişmedi. Kullandığı bütün
// değerler ve fonksiyonlar page.tsx'ten "props" olarak geliyor; yani
// durum (state) ve iş mantığı hâlâ page.tsx'te duruyor.
// =====================================================================

import React from "react";

export default function AyarlarKilavuz() {
  return (
    <div className="space-y-5 animate-ns-enter">
      {/* BÖLÜM 1: SAHA AKIŞI VE TEMEL İŞLEMLER */}
      <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
        <div className="border-b border-stone-100 pb-3">
          <h3 className="font-bold text-stone-800 text-base">
            Kullanım Kılavuzu
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Sıfırdan bir tur açmaktan yolcu kaydı, odalama, kasa takibi ve liste çıktısına kadar günlük iş akışı.
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
              1. YENİ TUR AÇMA VE PAKET MALİYETİ ÇIKARMA
            </p>
            <p className="font-bold text-stone-800">
              Uçak, Otel ve Oda Fiyatlarını Nasıl Hesaplarım?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Turlar bölümüne geçip yeni tur oluştururken gidiş tarihini, kontenjanı, Mekke ve Medine gece sayılarını girersiniz. Uçak bileti tutarını dolar üzerinden, otel gecelik ücretlerini Riyal (SAR) üzerinden ve varsa ekstra giderleri yazdığınızda sistem güncel kurla maliyeti hesaplar; 2&apos;li, 3&apos;lü ve 4&apos;lü oda fiyatlarınızı belirleyip kafileyi yayına alırsınız.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
              2. YOLCU KAYDI, PASAPORT TARAMA VE EVRAK TAKİBİ
            </p>
            <p className="font-bold text-stone-800">
              Umreciyi Sisteme Nasıl Eklerim ve Eksikleri Nasıl Görürüm?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Yeni kayıt alırken isterseniz pasaport görselinden okutarak isterseniz bilgileri elle girerek yolcuyu ilgili tura eklersiniz. Kayıt sırasında oda tipini seçebilir, peşinat veya taksit düzenleyebilir, pasaport teslim ve vize durumunu işaretleyebilirsiniz. Evrakı veya vizesi eksik olanları Genel Bakış&apos;taki eksik evrak alanından veya Umreciler listesindeki filtrelerden tek seferde görebilir, durumlarını güncelleyebilir ya da WhatsApp üzerinden hatırlatma gönderebilirsiniz.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
              3. ODA YERLEŞİMİ, UÇUŞ PNR VE KAFA HOCASI
            </p>
            <p className="font-bold text-stone-800">
              Kafile İçinde Odaları ve Hocaları Nasıl Düzenlerim?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Bir turun içine girdiğinizde yolcuları oda tiplerine göre yerleştirebilir, aynı aile/soyadlı kişileri bir araya toplayabilir, yerini değiştirmek istemediğiniz odaları kilitleyebilirsiniz. Uçuş PNR kodunu kafileye tanımlayabilir, kafile hocalarının kayıtlarını ve prim/hakediş hesaplarını ayrı bölümden takip edebilirsiniz.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
              4. KASA, ÖDEME ALMA VE TUR KÂRLILIĞI
            </p>
            <p className="font-bold text-stone-800">
              Tahsilat ve Masrafları Kasaya Nasıl İşlerim?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Yolcudan alınan ödemeleri ve tur/ofis harcamalarını (bilet, otel, çanta, transfer, personel vb.) USD, SAR veya TL olarak kasaya girersiniz. Yolcu tahsilatı girildiğinde yolcunun kalan borcu da otomatik düşer; Tur Finans tarafında ise kafile bazında ne kadar toplandığını, ne kadar harcandığını ve net kâr/zarar durumunu görürsünüz.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1.5">
            <p className="font-bold text-[var(--ns-accent-text,#9E7538)] text-xs uppercase tracking-wider">
              5. LİSTE ÇIKTISI, YEDEKLEME VE HIZLI ARAMA
            </p>
            <p className="font-bold text-stone-800">
              Sahaya Gönderilecek Listeleri Nasıl Alırım ve Veriyi Nasıl Korurum?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Hoca yoklama, otobüs, uçuş veya otel oda dağılım listelerini tek veya çoklu tur seçerek Excel (.xlsx) ya da yazdırılabilir/PDF formatta alabilirsiniz. Veriler hem cihazda hem bulutta tutulur; istenirse JSON yedek indirilebilir veya otomatik günlük yedek noktalarından geri dönülebilir. Aradığınız bir kişiyi, turu, işlemi veya ekranı bulmak için üstteki Ara kutusunu (veya bilgisayarda Ctrl + K) kullanabilirsiniz.
            </p>
          </div>
        </div>
      </div>

      {/* BÖLÜM 2: SIKÇA SORULAN SORULAR (SSS) */}
      <div className="bg-white p-5 md:p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
        <div className="border-b border-stone-100 pb-3">
          <h3 className="font-bold text-stone-800 text-base">
            Sıkça Sorulan Sorular
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            İşlem yaparken sık akla gelen pratik sorular ve yanıtları.
          </p>
        </div>

        <div className="divide-y divide-stone-100 text-xs sm:text-sm">
          <div className="py-3.5 space-y-1">
            <p className="font-bold text-stone-800">
              Yolcunun toplam paket tutarından fazla ödeme girersem ne olur?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Sistem ödenen tutarı paket tutarıyla sınırlar; yanlışlıkla fazla girilip yolcunun eksi bakiyeye düşmesini engeller.
            </p>
          </div>

          <div className="py-3.5 space-y-1">
            <p className="font-bold text-stone-800">
              Bir turu yanlışlıkla silersem tamamen yok olur mu?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Hayır. Silinen turlar önce silinenler/arşiv tarafında tutulur; oradan geri yükleyebilir ya da isterseniz kalıcı olarak silebilirsiniz.
            </p>
          </div>

          <div className="py-3.5 space-y-1">
            <p className="font-bold text-stone-800">
              Otel veya tur ücretlerini sabit bir kurdan hesaplamak istersem nasıl ayarlarım?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Ayarlar içindeki Operasyon &amp; Döviz bölümünden kur modunu canlı kur yerine sabit kura çekip USD ve SAR değerlerini kendiniz belirleyebilirsiniz.
            </p>
          </div>

          <div className="py-3.5 space-y-1">
            <p className="font-bold text-stone-800">
              İnternet bağlantısı koparsa kayıt almaya devam edebilir miyim?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Evet. İşlemler cihaz hafızasına kaydedilir; bağlantı geri geldiğinde bulut senkronu ile güncel veri eşitlenir. Risk almamak için önemli dönemlerde düzenli yedek almanız önerilir.
            </p>
          </div>

          <div className="pt-3.5 space-y-1">
            <p className="font-bold text-stone-800">
              Tema, renk, yazı boyutu veya yerleşimi bozarsam nasıl eski haline getiririm?
            </p>
            <p className="text-xs text-stone-600 leading-relaxed">
              Ayarlar &gt; Görünüm bölümündeki <strong>Varsayılana Döndür</strong> tuşuna basarak görünüm tercihlerini ilk haline getirebilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
