"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  Printer,
  FileText,
  CheckSquare,
  Square,
  Users,
  FileSpreadsheet,
  CheckCircle2,
  BedDouble,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";
import TurSecici from "./TurSecici";

const LOGO_YOLU = "/logo.png";

interface OdaGrubu {
  id: string;
  turId: number;
  odaAdi: string;
  kapasite: 2 | 3 | 4;
  uyelerIds: number[];
  kilitli: boolean;
}

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
  disCiktiModu?: "yolcu-listesi" | "oda-dagilimi";
  onCiktiModuDegistir?: (mod: "yolcu-listesi" | "oda-dagilimi") => void;
}

const turkceBaslikDuzeni = (metin: string): string => {
  if (!metin) return "";
  return metin
    .trim()
    .split(/\s+/)
    .map((kelime) => {
      if (!kelime) return "";
      const ilkHarf = kelime.charAt(0).toLocaleUpperCase("tr-TR");
      const kalan = kelime.slice(1).toLocaleLowerCase("tr-TR");
      return ilkHarf + kalan;
    })
    .join(" ");
};

export default function ListeYazdirmaAraci({
  turlar,
  umreciler,
  disCiktiModu,
  onCiktiModuDegistir,
}: Props) {
  const [ciktiModu, setCiktiModuState] = useState<"yolcu-listesi" | "oda-dagilimi">(
    disCiktiModu ?? "yolcu-listesi"
  );

  const setCiktiModu = (yeni: "yolcu-listesi" | "oda-dagilimi") => {
    setCiktiModuState(yeni);
    if (onCiktiModuDegistir) onCiktiModuDegistir(yeni);
  };

  React.useEffect(() => {
    if (disCiktiModu && disCiktiModu !== ciktiModu) {
      setCiktiModuState(disCiktiModu);
    }
  }, [disCiktiModu]);
  const [seciliTurId, setSeciliTurId] = useState<string>(
    turlar[0]?.id ? String(turlar[0].id) : "tumu"
  );
  const [belgeBasligi, setBelgeBasligi] = useState("KAFİLE YOLCU İSİM LİSTESİ");
  const [altNot, setAltNot] = useState("");
  const [bildirim, setBildirim] = useState("");
  const [ayarlarAcik, setAyarlarAcik] = useState<boolean>(false);
  React.useEffect(() => {
    if (!ayarlarAcik) return;
    const dinle = (e: Event) => {
      e.preventDefault();
      setAyarlarAcik(false);
    };
    window.addEventListener("ns:geri-kapat-liste", dinle);
    return () => window.removeEventListener("ns:geri-kapat-liste", dinle);
  }, [ayarlarAcik]);
  const [sutunlar, setSutunlar] = useState({
    siraNo: true,
    adSoyad: true,
    tcNo: true,
    pasaportNo: true,
    telefon: false,
    odaTipi: false,
    pnrKodu: false,
    imzaKutusu: false,
  });

  const tumTurlarMi = ciktiModu === "yolcu-listesi" && seciliTurId === "tumu";
  const seciliTur = tumTurlarMi
    ? null
    : turlar.find((t) => t.id === Number(seciliTurId)) || turlar[0];

  const kafileYolculari = tumTurlarMi
    ? umreciler
    : umreciler.filter((u) => u.turId === (seciliTur?.id ?? Number(seciliTurId)));

  const aktifTurBasligi = tumTurlarMi
    ? "TÜM AKTİF KAFİLELER (GENEL LİSTE)"
    : seciliTur?.ad || "Umre Kafilesi";

  const aktifTurTarihi = tumTurlarMi
    ? new Date().toLocaleDateString("tr-TR")
    : seciliTur?.baslangicTarihi || "-";

  const seciliTurOdalari = ((): OdaGrubu[] => {
    if (typeof window === "undefined" || !seciliTur) return [];
    try {
      const kayitli = localStorage.getItem("nurusiyah_odalar_dnd_v2");
      if (!kayitli) return [];
      const tumOdalar: OdaGrubu[] = JSON.parse(kayitli);
      return tumOdalar.filter((o) => o.turId === seciliTur.id);
    } catch {
      return [];
    }
  })();

  const sutunDegistir = (anahtar: keyof typeof sutunlar) => {
    setSutunlar((prev) => ({ ...prev, [anahtar]: !prev[anahtar] }));
  };

  const hazirSablonUygula = (tip: "otobus" | "ucak" | "hoca") => {
    setCiktiModu("yolcu-listesi");
    if (tip === "otobus") {
      setBelgeBasligi("OTOBÜS ÖN CAM & KAFİLE İSİM LİSTESİ");
      setSutunlar({
        siraNo: true,
        adSoyad: true,
        tcNo: false,
        pasaportNo: false,
        telefon: true,
        odaTipi: true,
        pnrKodu: false,
        imzaKutusu: false,
      });
    } else if (tip === "ucak") {
      setBelgeBasligi("HAVAYOLU UÇUŞ & PNR BİLDİRİM LİSTESİ");
      setSutunlar({
        siraNo: true,
        adSoyad: true,
        tcNo: true,
        pasaportNo: true,
        telefon: false,
        odaTipi: false,
        pnrKodu: true,
        imzaKutusu: false,
      });
    } else if (tip === "hoca") {
      setBelgeBasligi("KAFİLE GÖREVLİ HOCASI YOKLAMA & KAYIT LİSTESİ");
      setSutunlar({
        siraNo: true,
        adSoyad: true,
        tcNo: false,
        pasaportNo: true,
        telefon: true,
        odaTipi: true,
        pnrKodu: false,
        imzaKutusu: true,
      });
    }
  };

  const logoKirpilmisBase64Getir = async (): Promise<string> => {
    return await new Promise<string>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(LOGO_YOLU);
            return;
          }
          ctx.drawImage(img, 0, 0);
          const { data, width, height } = ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );

          let minX = width,
            minY = height,
            maxX = 0,
            maxY = 0;
          let pikselBulundu = false;

          for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
              const alpha = data[(y * width + x) * 4 + 3];
              if (alpha > 15) {
                pikselBulundu = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          if (!pikselBulundu || maxX <= minX || maxY <= minY) {
            resolve(canvas.toDataURL("image/png"));
            return;
          }

          const kirpilmisGenislik = maxX - minX + 1;
          const kirpilmisYukseklik = maxY - minY + 1;
          const outCanvas = document.createElement("canvas");
          outCanvas.width = kirpilmisGenislik;
          outCanvas.height = kirpilmisYukseklik;
          const outCtx = outCanvas.getContext("2d");
          if (!outCtx) {
            resolve(canvas.toDataURL("image/png"));
            return;
          }

          outCtx.drawImage(
            canvas,
            minX,
            minY,
            kirpilmisGenislik,
            kirpilmisYukseklik,
            0,
            0,
            kirpilmisGenislik,
            kirpilmisYukseklik
          );
          resolve(outCanvas.toDataURL("image/png"));
        } catch {
          resolve(LOGO_YOLU);
        }
      };
      img.onerror = () => resolve(LOGO_YOLU);
      img.src = LOGO_YOLU;
    });
  };

  const odaDagilimiHtmlOlustur = (logoSrc: string) => {
    const atanmisIds = new Set(seciliTurOdalari.flatMap((o) => o.uyelerIds));
    const odasizlar = kafileYolculari.filter((u) => !atanmisIds.has(u.id));

    const grupBloklari = ([2, 3, 4] as const)
      .map((kapasite) => {
        const grupOdalari = seciliTurOdalari.filter((o) => o.kapasite === kapasite);
        if (grupOdalari.length === 0) return "";

        const odaKartlari = grupOdalari
          .map((oda, idx) => {
            const uyeler = oda.uyelerIds
              .map((id) => kafileYolculari.find((u) => u.id === id))
              .filter(Boolean) as Umreci[];

            const satirlar = Array.from({ length: kapasite })
              .map((_, yatakIdx) => {
                const uye = uyeler[yatakIdx];
                return `
                  <tr>
                    <td style="width:28px; text-align:center; color:#666;">${yatakIdx + 1}</td>
                    <td style="font-weight:${uye ? "700" : "400"}; color:${
                  uye ? "#141416" : "#999"
                };">
                      ${uye ? uye.adSoyad : "— Boş Yatak —"}
                    </td>
                    <td style="font-family:monospace; font-size:11px; color:#444;">
                      ${uye?.pasaportNo || ""}
                    </td>
                  </tr>
                `;
              })
              .join("");

            return `
              <div class="room-card">
                <div class="room-head">
                  <span>ODA #${idx + 1} (${kapasite} Kişilik)</span>
                  <span>${uyeler.length}/${kapasite} Dolu</span>
                </div>
                <table>
                  <tbody>${satirlar}</tbody>
                </table>
              </div>
            `;
          })
          .join("");

        return `
          <div class="section-title">${kapasite} KİŞİLİK ODALAR (${grupOdalari.length} Oda)</div>
          <div class="room-grid">${odaKartlari}</div>
        `;
      })
      .join("");

    const odasizBlok =
      odasizlar.length > 0
        ? `
        <div class="unassigned">
          <strong>Henüz Odaya Yerleştirilmemiş Yolcular (${odasizlar.length} Kişi):</strong>
          ${odasizlar.map((u) => `${u.adSoyad} (${u.odaTipi})`).join(", ")}
        </div>
      `
        : "";

    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>OTEL ODA YERLEŞİM LİSTESİ - ${aktifTurBasligi}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 14px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; }
          .brand-logo { height: 44px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 11px; color: #444; line-height: 1.5; }
          .doc-title {
            font-size: 15px; font-weight: 700; text-align: center;
            background: #F7F6F2; border: 1px solid #DFB468; padding: 7px; margin-bottom: 12px; border-radius: 6px;
          }
          .section-title {
            font-size: 12px; font-weight: 800; background: #141416; color: #DFB468;
            padding: 5px 10px; border-radius: 5px; margin: 14px 0 8px 0; letter-spacing: 0.5px;
          }
          .room-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .room-card { border: 1px solid #bbb; border-radius: 6px; overflow: hidden; break-inside: avoid; }
          .room-head {
            background: #EFECE6; padding: 5px 9px; font-size: 11px; font-weight: 700;
            display: flex; justify-content: space-between; border-bottom: 1px solid #bbb;
          }
          table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
          td { padding: 5px 8px; border-bottom: 1px solid #eee; }
          tr:last-child td { border-bottom: none; }
          .unassigned {
            margin-top: 14px; padding: 8px 10px; border: 1px dashed #c27849;
            background: #fdf8f4; font-size: 11px; border-radius: 6px;
          }
          .footer { margin-top: 14px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            <img src="${logoSrc}" alt="Nurusiyah Turizm" class="brand-logo" />
          </div>
          <div class="doc-info">
            <strong>Tur:</strong> ${aktifTurBasligi}<br/>
            ${seciliTur?.mekkeOtel ? `<strong>Mekke Otel:</strong> ${seciliTur.mekkeOtel}<br/>` : ""}
            ${seciliTur?.medineOtel ? `<strong>Medine Otel:</strong> ${seciliTur.medineOtel}<br/>` : ""}
            <strong>Gidiş:</strong> ${aktifTurTarihi} • <strong>Toplam Oda:</strong> ${seciliTurOdalari.length} Oda (${kafileYolculari.length} Kişi)
          </div>
        </div>
        <div class="doc-title">${(belgeBasligi || "OTEL ODA YERLEŞİM VE RESEPSİYON LİSTESİ").toUpperCase()}</div>
        ${
          grupBloklari ||
          `<div style="text-align:center; padding:30px; color:#666; border:1px dashed #ccc; border-radius:8px;">Bu tur için henüz oda yerleşimi oluşturulmamış.</div>`
        }
        ${odasizBlok}
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
      </body>
      </html>
    `;
  };

  const pdfHtmlOlustur = (logoSrc: string) => {
    if (ciktiModu === "oda-dagilimi") {
      return odaDagilimiHtmlOlustur(logoSrc);
    }

    const baslikSatirlari: string[] = [];
    if (sutunlar.siraNo)
      baslikSatirlari.push(`<th style="width:36px; text-align:center;">#</th>`);
    if (sutunlar.adSoyad) baslikSatirlari.push(`<th>AD SOYAD</th>`);
    if (tumTurlarMi) baslikSatirlari.push(`<th>KAFİLE / TUR</th>`);
    if (sutunlar.tcNo) baslikSatirlari.push(`<th>T.C. KİMLİK NO</th>`);
    if (sutunlar.pasaportNo) baslikSatirlari.push(`<th>PASAPORT NO</th>`);
    if (sutunlar.telefon) baslikSatirlari.push(`<th>TELEFON</th>`);
    if (sutunlar.odaTipi) baslikSatirlari.push(`<th>ODA TİPİ</th>`);
    if (sutunlar.pnrKodu) baslikSatirlari.push(`<th>PNR / BİLET</th>`);
    if (sutunlar.imzaKutusu)
      baslikSatirlari.push(`<th style="width:90px; text-align:center;">İMZA / ONAY</th>`);

    const govdeSatirlari = kafileYolculari
      .map((u, idx) => {
        const hucreler: string[] = [];
        const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";
        if (sutunlar.siraNo)
          hucreler.push(
            `<td style="text-align:center; font-weight:bold;">${idx + 1}</td>`
          );
        if (sutunlar.adSoyad)
          hucreler.push(`<td style="font-weight:bold;">${u.adSoyad}</td>`);
        if (tumTurlarMi) hucreler.push(`<td>${turAdi}</td>`);
        if (sutunlar.tcNo)
          hucreler.push(`<td style="font-family:monospace;">${u.tcNo || "-"}</td>`);
        if (sutunlar.pasaportNo)
          hucreler.push(`<td style="font-family:monospace;">${u.pasaportNo || "-"}</td>`);
        if (sutunlar.telefon) hucreler.push(`<td>${u.telefon || "-"}</td>`);
        if (sutunlar.odaTipi) hucreler.push(`<td>${u.odaTipi}</td>`);
        if (sutunlar.pnrKodu)
          hucreler.push(`<td style="font-family:monospace;">${u.pnrKodu || "-"}</td>`);
        if (sutunlar.imzaKutusu) hucreler.push(`<td></td>`);
        return `<tr>${hucreler.join("")}</tr>`;
      })
      .join("");

    return `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>${belgeBasligi} - ${aktifTurBasligi}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 16px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; }
          .brand-logo { height: 46px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 12px; color: #444; line-height: 1.5; }
          .doc-title {
            font-size: 16px; font-weight: 700; text-align: center;
            background: #F7F6F2; border: 1px solid #DFB468; padding: 8px; margin-bottom: 14px; border-radius: 6px;
          }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th {
            background-color: #141416; color: #DFB468; text-align: left;
            padding: 8px 10px; border: 1px solid #141416; font-size: 11px;
          }
          td { padding: 7px 10px; border: 1px solid #ccc; }
          tr:nth-child(even) td { background-color: #fafafa; }
          .footer { margin-top: 16px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            <img src="${logoSrc}" alt="Nurusiyah Turizm" class="brand-logo" />
          </div>
          <div class="doc-info">
            <strong>Tur:</strong> ${aktifTurBasligi}<br/>
            <strong>Tarih:</strong> ${aktifTurTarihi} • <strong>Toplam Yolcu:</strong> ${
              kafileYolculari.length
            } Kişi
          </div>
        </div>
        <div class="doc-title">${belgeBasligi.toUpperCase()}</div>
        <table>
          <thead><tr>${baslikSatirlari.join("")}</tr></thead>
          <tbody>
            ${
              govdeSatirlari ||
              `<tr><td colspan="${baslikSatirlari.length}" style="text-align:center; padding:20px;">Bu seçimde kayıtlı yolcu bulunmuyor.</td></tr>`
            }
          </tbody>
        </table>
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
      </body>
      </html>
    `;
  };

  const pdfYazdir = async () => {
    const logoSrc = await logoKirpilmisBase64Getir();
    const htmlIcerik = pdfHtmlOlustur(logoSrc);

    const eskiIframe = document.getElementById("ns-print-iframe");
    if (eskiIframe) eskiIframe.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "ns-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(htmlIcerik);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      }
    }, 300);
  };

  const excelIndir = () => {
    const basliklar: string[] = [];
    let siraSutunIndeksi = -1;

    if (sutunlar.siraNo) {
      siraSutunIndeksi = basliklar.length;
      basliklar.push("Sıra No");
    }
    if (sutunlar.adSoyad) basliklar.push("Ad Soyad");
    if (tumTurlarMi) basliklar.push("Kafile / Tur");
    if (sutunlar.tcNo) basliklar.push("T.C. Kimlik No");
    if (sutunlar.pasaportNo) basliklar.push("Pasaport No");
    if (sutunlar.telefon) basliklar.push("Telefon Numarası");
    if (sutunlar.odaTipi) basliklar.push("Oda Tipi");
    if (sutunlar.pnrKodu) basliklar.push("PNR Kodu");
    if (sutunlar.imzaKutusu) basliklar.push("İmza / Onay");

    const satirlar: (string | number)[][] = kafileYolculari.map((u, idx) => {
      const hucreler: (string | number)[] = [];
      const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";

      if (sutunlar.siraNo) hucreler.push(idx + 1);
      if (sutunlar.adSoyad) hucreler.push(turkceBaslikDuzeni(u.adSoyad));
      if (tumTurlarMi) hucreler.push(turkceBaslikDuzeni(turAdi));
      if (sutunlar.tcNo) hucreler.push(u.tcNo ? u.tcNo.trim() : "-");
      if (sutunlar.pasaportNo)
        hucreler.push(u.pasaportNo ? u.pasaportNo.trim().toLocaleUpperCase("tr-TR") : "-");
      if (sutunlar.telefon) hucreler.push(u.telefon ? u.telefon.trim() : "-");
      if (sutunlar.odaTipi) hucreler.push(turkceBaslikDuzeni(u.odaTipi));
      if (sutunlar.pnrKodu)
        hucreler.push(u.pnrKodu ? u.pnrKodu.trim().toLocaleUpperCase("tr-TR") : "-");
      if (sutunlar.imzaKutusu) hucreler.push("");

      return hucreler;
    });

    const tabloVerisi = [basliklar, ...satirlar];
    const ws = XLSX.utils.aoa_to_sheet(tabloVerisi);

    ws["!cols"] = basliklar.map((baslik, colIdx) => {
      let maxUzunluk = baslik.length;
      for (const satir of satirlar) {
        const hucreDegeri = String(satir[colIdx] ?? "");
        if (hucreDegeri.length > maxUzunluk) {
          maxUzunluk = hucreDegeri.length;
        }
      }
      return { wch: Math.max(colIdx === siraSutunIndeksi ? 9 : 12, maxUzunluk + 4) };
    });

    if (siraSutunIndeksi !== -1) {
      for (let r = 0; r < tabloVerisi.length; r++) {
        const hucreAdresi = XLSX.utils.encode_cell({ r, c: siraSutunIndeksi });
        if (ws[hucreAdresi]) {
          ws[hucreAdresi].s = {
            alignment: { horizontal: "center", vertical: "center" },
          };
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Yolcu Listesi");

    const temizDosyaAdi = belgeBasligi
      .trim()
      .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s_-]/g, "")
      .replace(/\s+/g, "_");

    XLSX.writeFile(
      wb,
      `${temizDosyaAdi || "NS_Panel_Liste"}_${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`
    );

    setBildirim(
      `"${belgeBasligi}" otomatik sütun genişlikli Excel (.xlsx) dosyası olarak indirildi.`
    );
    setTimeout(() => setBildirim(""), 4000);
  };

  const sutunSecenekleri: { key: keyof typeof sutunlar; label: string }[] = [
    { key: "siraNo", label: "Sıra (#)" },
    { key: "adSoyad", label: "Ad Soyad" },
    { key: "tcNo", label: "T.C. No" },
    { key: "pasaportNo", label: "Pasaport No" },
    { key: "telefon", label: "Telefon" },
    { key: "odaTipi", label: "Oda Tipi" },
    { key: "pnrKodu", label: "PNR Kodu" },
    { key: "imzaKutusu", label: "İmza Kutusu" },
  ];

  return (
    <div className="space-y-4">
      {bildirim && (
        <div className="fixed bottom-24 right-4 z-50 bg-[#141416] text-emerald-300 border border-emerald-700/80 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs md:text-sm font-medium max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{bildirim}</span>
        </div>
      )}

      {/* 1. SEVİYE: NET 2 ANA MOD SEÇİCİ */}
      <div className="bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            setCiktiModu("yolcu-listesi");
            setBelgeBasligi("KAFİLE YOLCU İSİM LİSTESİ");
          }}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            ciktiModu === "yolcu-listesi"
              ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Yolcu Listesi</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCiktiModu("oda-dagilimi");
            if (seciliTurId === "tumu" && turlar[0]) {
              setSeciliTurId(String(turlar[0].id));
            }
            setBelgeBasligi("OTEL ODA YERLEŞİM LİSTESİ");
          }}
          className={`touch-manipulation flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs md:text-sm font-bold transition ${
            ciktiModu === "oda-dagilimi"
              ? "ns-grad-btn shadow-xs"
              : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <BedDouble className="w-4 h-4 shrink-0" />
          <span>Oda Dağılımı</span>
        </button>
      </div>

      {/* KONTROL KUTUSU */}
      <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="w-full sm:w-80 min-w-0">
            <TurSecici
              turlar={turlar}
              umreciler={umreciler}
              seciliDeger={seciliTurId}
              onDegistir={(val) => setSeciliTurId(val)}
              tumunuGoster={ciktiModu === "yolcu-listesi"}
              tumuEtiketi={`Tüm Turlar (${umreciler.length} Kişi)`}
              compact={true}
            />
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setAyarlarAcik((p) => !p)}
              className="touch-manipulation inline-flex items-center justify-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-700 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
              <span className="truncate">Sütunlar</span>
              {ayarlarAcik ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {ciktiModu === "yolcu-listesi" && (
              <button
                type="button"
                onClick={excelIndir}
                className="touch-manipulation inline-flex items-center justify-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-2.5 rounded-xl text-xs shadow-xs transition"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span className="truncate">Excel</span>
              </button>
            )}

            <button
              type="button"
              onClick={pdfYazdir}
              className={`touch-manipulation inline-flex items-center justify-center gap-1 bg-gradient-to-r from-[var(--ns-accent,#DFB468)] to-[var(--ns-accent-dark,#C59B52)] text-[var(--ns-accent-fg,#111113)] font-bold px-3 py-2.5 rounded-xl text-xs shadow-xs transition hover:opacity-90 ${
                ciktiModu === "oda-dagilimi" ? "col-span-2" : ""
              }`}
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {ciktiModu === "oda-dagilimi"
                  ? `Oda PDF (${seciliTurOdalari.length})`
                  : `PDF (${kafileYolculari.length})`}
              </span>
            </button>
          </div>
        </div>

        {ayarlarAcik && (
          <div className="pt-3.5 border-t border-stone-100 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Belge Başlığı
                </label>
                <input
                  type="text"
                  value={belgeBasligi}
                  onChange={(e) => setBelgeBasligi(e.target.value)}
                  className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs font-semibold focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                  Alt Bilgi Notu (İsteğe Bağlı)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Kafile Görevlisi: Ahmet Hoca - 0532..."
                  value={altNot}
                  onChange={(e) => setAltNot(e.target.value)}
                  className="w-full h-9 border border-stone-300 rounded-xl px-3 text-xs focus:outline-none focus:border-[var(--ns-accent,#DFB468)] focus:ring-2 focus:ring-[var(--ns-accent,#DFB468)]/20 transition"
                />
              </div>
            </div>

            {ciktiModu === "yolcu-listesi" && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-stone-500">
                    Görünecek Sütunlar:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => hazirSablonUygula("hoca")}
                      className="touch-manipulation text-[11px] bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] hover:bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-text,#8C662E)] hover:text-[var(--ns-accent-fg,#111113)] border border-[var(--ns-accent,#E6C78A)] px-2.5 py-0.5 rounded-lg font-semibold transition"
                    >
                      Hoca Yoklama
                    </button>
                    <button
                      type="button"
                      onClick={() => hazirSablonUygula("otobus")}
                      className="touch-manipulation text-[11px] bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] hover:bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-text,#8C662E)] hover:text-[var(--ns-accent-fg,#111113)] border border-[var(--ns-accent,#E6C78A)] px-2.5 py-0.5 rounded-lg font-semibold transition"
                    >
                      Otobüs Listesi
                    </button>
                    <button
                      type="button"
                      onClick={() => hazirSablonUygula("ucak")}
                      className="touch-manipulation text-[11px] bg-[var(--ns-accent-soft,rgba(223,180,104,0.16))] hover:bg-[var(--ns-accent,#DFB468)] text-[var(--ns-accent-text,#8C662E)] hover:text-[var(--ns-accent-fg,#111113)] border border-[var(--ns-accent,#E6C78A)] px-2.5 py-0.5 rounded-lg font-semibold transition"
                    >
                      Uçak / Pasaport
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                  {sutunSecenekleri.map((item) => {
                    const aktif = sutunlar[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => sutunDegistir(item.key)}
                        className={`touch-manipulation flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold text-left transition ${
                          aktif
                            ? "bg-[#141416] text-[var(--ns-accent,#DFB468)] border-[#141416]"
                            : "bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100"
                        }`}
                      >
                        {aktif ? (
                          <CheckSquare className="w-3.5 h-3.5 shrink-0 text-[var(--ns-accent,#DFB468)]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CANLI BELGE ÖNİZLEMESİ */}
      {ciktiModu === "oda-dagilimi" ? (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <BedDouble className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" /> Oda Dağılımı (
              {aktifTurBasligi})
            </span>
            <span className="text-xs text-stone-400">
              {seciliTurOdalari.length} Oda • {kafileYolculari.length} Yolcu
            </span>
          </div>

          {seciliTurOdalari.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-400 border border-dashed border-stone-200 rounded-xl">
              Bu tur için henüz oda yerleşimi yapılmamış. Turlar sekmesinden ilgili turun{" "}
              <strong>Oda Yerleşimi</strong> bölümünden odaları oluşturabilirsiniz.
            </div>
          ) : (
            <div className="space-y-5">
              {([2, 3, 4] as const).map((kapasite) => {
                const grup = seciliTurOdalari.filter((o) => o.kapasite === kapasite);
                if (grup.length === 0) return null;
                return (
                  <div key={kapasite} className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {kapasite} Kişilik Odalar ({grup.length} Oda)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {grup.map((oda, idx) => {
                        const uyeler = oda.uyelerIds
                          .map((id) => kafileYolculari.find((u) => u.id === id))
                          .filter(Boolean) as Umreci[];
                        return (
                          <div
                            key={oda.id}
                            className="rounded-xl border border-stone-200 overflow-hidden bg-stone-50/60"
                          >
                            <div className="bg-[#141416] text-[var(--ns-accent,#DFB468)] px-3 py-2 text-xs font-bold flex justify-between">
                              <span>
                                Oda #{idx + 1} ({kapasite} Kişilik)
                              </span>
                              <span>
                                {uyeler.length}/{kapasite}
                              </span>
                            </div>
                            <div className="divide-y divide-stone-200/70 text-xs">
                              {Array.from({ length: kapasite }).map((_, bIdx) => {
                                const uye = uyeler[bIdx];
                                return (
                                  <div
                                    key={bIdx}
                                    className="px-3 py-2 flex items-center justify-between"
                                  >
                                    <span
                                      className={
                                        uye
                                          ? "font-semibold text-stone-800"
                                          : "text-stone-400 italic"
                                      }
                                    >
                                      {bIdx + 1}. {uye ? uye.adSoyad : "Boş Yatak"}
                                    </span>
                                    {uye?.pasaportNo && (
                                      <span className="font-mono text-[11px] text-stone-500">
                                        {uye.pasaportNo}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" /> Belge Önizlemesi (
              {aktifTurBasligi})
            </span>
            <span className="text-xs text-stone-400">
              {kafileYolculari.length} Yolcu
            </span>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#141416] text-[var(--ns-accent,#DFB468)]">
                <tr>
                  {sutunlar.siraNo && <th className="p-3 w-12 text-center">#</th>}
                  {sutunlar.adSoyad && <th className="p-3">AD SOYAD</th>}
                  {tumTurlarMi && <th className="p-3">KAFİLE / TUR</th>}
                  {sutunlar.tcNo && <th className="p-3">T.C. KİMLİK NO</th>}
                  {sutunlar.pasaportNo && <th className="p-3">PASAPORT NO</th>}
                  {sutunlar.telefon && <th className="p-3">TELEFON</th>}
                  {sutunlar.odaTipi && <th className="p-3">ODA TİPİ</th>}
                  {sutunlar.pnrKodu && <th className="p-3">PNR / BİLET</th>}
                  {sutunlar.imzaKutusu && <th className="p-3 w-24 text-center">İMZA</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {kafileYolculari.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-stone-400">
                      Seçili turda henüz kayıtlı yolcu bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  kafileYolculari.map((u, idx) => {
                    const turAdi = turlar.find((t) => t.id === u.turId)?.ad || "-";
                    return (
                      <tr key={u.id} className="odd:bg-white even:bg-stone-50/60">
                        {sutunlar.siraNo && (
                          <td className="p-3 text-center font-bold text-stone-500">
                            {idx + 1}
                          </td>
                        )}
                        {sutunlar.adSoyad && (
                          <td className="p-3 font-bold text-stone-800">{u.adSoyad}</td>
                        )}
                        {tumTurlarMi && (
                          <td className="p-3 text-stone-600">{turAdi}</td>
                        )}
                        {sutunlar.tcNo && (
                          <td className="p-3 font-mono text-stone-700">{u.tcNo || "-"}</td>
                        )}
                        {sutunlar.pasaportNo && (
                          <td className="p-3 font-mono text-stone-700">
                            {u.pasaportNo || "-"}
                          </td>
                        )}
                        {sutunlar.telefon && (
                          <td className="p-3 text-stone-600">{u.telefon || "-"}</td>
                        )}
                        {sutunlar.odaTipi && (
                          <td className="p-3 text-stone-600">{u.odaTipi}</td>
                        )}
                        {sutunlar.pnrKodu && (
                          <td className="p-3 font-mono font-semibold text-stone-700">
                            {u.pnrKodu || "-"}
                          </td>
                        )}
                        {sutunlar.imzaKutusu && (
                          <td className="p-3 border-l border-stone-200"></td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}