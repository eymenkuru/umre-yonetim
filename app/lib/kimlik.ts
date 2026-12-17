// =====================================================================
// YENİ KAYIT KİMLİĞİ (ID) ÜRETİCİ
// ---------------------------------------------------------------------
// Eskiden yeni tur, yolcu, kasa işlemi, not vb. oluşturulurken kimlik
// olarak doğrudan `Date.now()` (o anki milisaniye) kullanılıyordu.
// Sorun: Aynı milisaniyede iki kayıt oluşursa (ör. toplu pasaport
// aktarımı, toplu yolcu ekleme, taksit planı) ikisi de AYNI kimliği
// alabiliyordu. Toplu eklemede `Date.now() + sıra` kullanıldığı için,
// hemen ardından eklenen tek bir kayıt da o aralığa denk gelebiliyordu.
//
// Bu fonksiyon yine milisaniye tabanlı bir SAYI üretir (eski kayıtlarla
// tamamen aynı biçim), ama her çağrıda bir öncekinden kesinlikle büyük
// bir sayı döndürür. Böylece aynı oturumda iki kayıt asla aynı kimliği
// almaz. Mevcut verilerde hiçbir şey değişmez.
// =====================================================================

let sonVerilenId = 0;

/** Benzersiz, sürekli artan sayısal kimlik üretir (Date.now() biçiminde). */
export const yeniId = (): number => {
  const simdi = Date.now();
  sonVerilenId = simdi > sonVerilenId ? simdi : sonVerilenId + 1;
  return sonVerilenId;
};
