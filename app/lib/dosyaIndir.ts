import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { LocalNotifications } from "@capacitor/local-notifications";
import { hataKaydet } from "./hataKaydi";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const sonuc = String(reader.result || "");
      resolve(sonuc.includes(",") ? sonuc.split(",")[1] : sonuc);
    };
    reader.readAsDataURL(blob);
  });
}

export async function dosyaIndir(blob: Blob, dosyaAdi: string): Promise<void> {
  // 1) WEB TARAYICI
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = dosyaAdi;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  // 2) MOBİL UYGULAMA (ANDROID / iOS)
  const base64Data = await blobToBase64(blob);
  let kayitUri = "";

  try {
    // Android'de doğrudan İndirilenler (Download) klasörüne yazmayı dene
    const res = await Filesystem.writeFile({
      path: `Download/${dosyaAdi}`,
      data: base64Data,
      directory: Directory.ExternalStorage,
      recursive: true,
    });
    kayitUri = res.uri;
  } catch {
    // İzin/Scoped Storage kısıtı varsa Documents klasörüne yaz
    const res = await Filesystem.writeFile({
      path: dosyaAdi,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    kayitUri = res.uri;
  }

  // Sistem bildirimi gönder
  try {
    const izin = await LocalNotifications.requestPermissions();
    if (izin.display === "granted") {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 100000),
            title: "Dosya İndirildi",
            body: `${dosyaAdi} cihazınıza kaydedildi.`,
          },
        ],
      });
    }
  } catch (hata) {
    hataKaydet("İndirme bildirimi gösterilemedi", hata);
  }

  // Dosyayı hemen açabilmek / paylaşabilmek için sistem menüsünü aç
  try {
    await Share.share({
      title: dosyaAdi,
      url: kayitUri,
      dialogTitle: `${dosyaAdi} dosyasını aç veya paylaş`,
    });
  } catch {
    // Kullanıcı paylaşım penceresini kapatınca hata döner; bu normaldir, bilerek sessiz bırakıldı.
  }
}