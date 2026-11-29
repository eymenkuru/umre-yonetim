"use client";

import React, { useState, useRef } from "react";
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
import OzelSecici from "./OzelSecici";
import Logo from "./Logo";
import ExcelSablonAraci from "./ExcelSablonAraci";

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
  const [yerelCiktiModu, setYerelCiktiModu] = useState<
    "yolcu-listesi" | "oda-dagilimi"
  >("yolcu-listesi");
  const ciktiModu = disCiktiModu ?? yerelCiktiModu;

  const setCiktiModu = (yeni: "yolcu-listesi" | "oda-dagilimi") => {
    setYerelCiktiModu(yeni);
    if (onCiktiModuDegistir) onCiktiModuDegistir(yeni);
  };

  const [seciliTurId, setSeciliTurId] = useState<string>(
    turlar[0]?.id ? String(turlar[0].id) : "tumu"
  );
  const [belgeBasligi, setBelgeBasligi] = useState("KAFİLE YOLCU İSİM LİSTESİ");
  const [altNot, setAltNot] = useState("");
  const [bildirim, setBildirim] = useState("");
  const logoSvgRef = useRef<HTMLDivElement>(null);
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

  const [siralama, setSiralama] = useState<{
    alan:
      | "adSoyad"
      | "soyad"
      | "tur"
      | "tcNo"
      | "pasaportNo"
      | "telefon"
      | "odaTipi"
      | "pnrKodu"
      | null;
    yon: "asc" | "desc";
  }>({ alan: null, yon: "asc" });

  const siralamaDegistir = (
    alan: "tur" | "tcNo" | "pasaportNo" | "telefon" | "odaTipi" | "pnrKodu"
  ) => {
    setSiralama((prev) => {
      if (prev.alan !== alan) return { alan, yon: "asc" };
      if (prev.yon === "asc") return { alan, yon: "desc" };
      return { alan: null, yon: "asc" };
    });
  };

  const soyadGetir = (ad: string) => {
    const p = (ad || "").trim().split(/\s+/);
    return p.length > 1 ? p[p.length - 1] : p[0] || "";
  };

  const mevcutTurIdSet = new Set(turlar.map((t) => t.id));
  const mevcutUmreciler = umreciler.filter((u) => mevcutTurIdSet.has(u.turId));

  const hamYolcular = tumTurlarMi
    ? mevcutUmreciler
    : mevcutUmreciler.filter(
        (u) => u.turId === (seciliTur?.id ?? Number(seciliTurId))
      );

  const kafileYolculari = (() => {
    if (!siralama.alan) return hamYolcular;
    const carpan = siralama.yon === "asc" ? 1 : -1;
    const odaSirasi: Record<string, number> = {
      "2 Kişilik": 2,
      "3 Kişilik": 3,
      "4 Kişilik": 4,
    };

    return [...hamYolcular].sort((a, b) => {
      if (siralama.alan === "adSoyad") {
        return a.adSoyad.localeCompare(b.adSoyad, "tr-TR") * carpan;
      }
      if (siralama.alan === "soyad") {
        const fark =
          soyadGetir(a.adSoyad).localeCompare(soyadGetir(b.adSoyad), "tr-TR") *
          carpan;
        return fark !== 0 ? fark : a.adSoyad.localeCompare(b.adSoyad, "tr-TR");
      }
      if (siralama.alan === "tur") {
        const turA = turlar.find((t) => t.id === a.turId)?.ad || "";
        const turB = turlar.find((t) => t.id === b.turId)?.ad || "";
        return turA.localeCompare(turB, "tr-TR") * carpan;
      }
      if (siralama.alan === "tcNo") {
        return (a.tcNo || "").localeCompare(b.tcNo || "", "tr-TR") * carpan;
      }
      if (siralama.alan === "pasaportNo") {
        return (
          (a.pasaportNo || "").localeCompare(b.pasaportNo || "", "tr-TR") *
          carpan
        );
      }
      if (siralama.alan === "telefon") {
        return (
          (a.telefon || "").localeCompare(b.telefon || "", "tr-TR") * carpan
        );
      }
      if (siralama.alan === "odaTipi") {
        return (
          ((odaSirasi[a.odaTipi] || 0) - (odaSirasi[b.odaTipi] || 0)) * carpan
        );
      }
      if (siralama.alan === "pnrKodu") {
        return (
          (a.pnrKodu || "").localeCompare(b.pnrKodu || "", "tr-TR") * carpan
        );
      }
      return 0;
    });
  })();

  const aktifTurBasligi = tumTurlarMi
    ? "TÜM AKTİF KAFİLELER (GENEL LİSTE)"
    : seciliTur?.ad || "Umre Kafilesi";

  const aktifTurTarihi = tumTurlarMi
    ? new Date().toLocaleDateString("tr-TR")
    : seciliTur?.baslangicTarihi || "-";

  const seciliTurOdalari = ((): OdaGrubu[] => {
    if (typeof window === "undefined" || !seciliTur) return [];
    try {
      const yeniKayit = localStorage.getItem(
        `nurusiyah_odalar_v2_${seciliTur.id}`
      );
      if (yeniKayit) {
        const parsed: {
          odaNo: number;
          tip: "2 Kişilik" | "3 Kişilik" | "4 Kişilik";
          uyeler: Umreci[];
        }[] = JSON.parse(yeniKayit);
        return parsed.map((o) => ({
          id: `oda-${seciliTur.id}-${o.odaNo}`,
          turId: seciliTur.id,
          odaAdi: `Oda #${o.odaNo}`,
          kapasite: o.tip === "2 Kişilik" ? 2 : o.tip === "3 Kişilik" ? 3 : 4,
          uyelerIds: (o.uyeler || []).map((u) => u.id),
          kilitli: false,
        }));
      }

      const eskiKayit = localStorage.getItem("nurusiyah_odalar_dnd_v2");
      if (!eskiKayit) return [];
      const tumOdalar: OdaGrubu[] = JSON.parse(eskiKayit);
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

  const odaDagilimiHtmlOlustur = (logoSrc: string) => {
    const atanmisIds = new Set(seciliTurOdalari.flatMap((o) => o.uyelerIds));
    const odasizlar = kafileYolculari.filter((u) => !atanmisIds.has(u.id));

    const grupBloklari = ([2, 3, 4] as const)
      .map((kapasite) => {
        const grupOdalari = seciliTurOdalari.filter(
          (o) => o.kapasite === kapasite
        );
        if (grupOdalari.length === 0) return "";

        const odaKartlari = grupOdalari
          .map((oda, idx) => {
            const uyeler = oda.uyelerIds
              .map((id) => kafileYolculari.find((u) => u.id === id))
              .filter(Boolean) as Umreci[];

            const satirlar = Array.from({ length: kapasite })
              .map((_, bIdx) => {
                const uye = uyeler[bIdx];
                if (!uye) {
                  return `<div class="guest-row"><span class="guest-num">${bIdx + 1}</span><span class="empty-row">&nbsp;</span></div>`;
                }
                return `<div class="guest-row"><span class="guest-num">${bIdx + 1}</span><span class="guest-name">${uye.adSoyad}</span>${
                  uye.pasaportNo
                    ? `<span class="guest-pass">${uye.pasaportNo}</span>`
                    : ""
                }</div>`;
              })
              .join("");

            return `
              <div class="room-wrap">
                <div class="room-top-no">Oda No:</div>
                <div class="room-card">
                  <div class="room-head">
                    <span class="room-badge">ODA #${idx + 1}</span>
                  </div>
                  <div class="room-body">${satirlar}</div>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="section-group">
            <div class="section-title">${kapasite} KİŞİLİK ODALAR (${grupOdalari.length} Oda)</div>
            <div class="room-grid">${odaKartlari}</div>
          </div>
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
          * { box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0 2px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 14px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; color: #DFB468; }
          .brand-wrap svg { height: 44px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 11px; color: #444; line-height: 1.5; }
          .doc-title {
            font-size: 15.5px; font-weight: 800; text-align: center;
            background: transparent; color: #141416; border: none;
            letter-spacing: 2px; padding: 0; margin: 2px 0 6px 0;
          }
          .section-group { margin-top: 14px; }
          .section-group:first-of-type { margin-top: 4px; }
          .section-title {
            font-size: 12.5px; font-weight: 800; background: transparent; color: #141416;
            padding: 0 0 5px 0; margin: 0 0 10px 0; letter-spacing: 0.8px;
            border-bottom: 2px solid #DFB468; break-after: avoid; page-break-after: avoid;
          }
          .room-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 11px; }
          .room-wrap {
            break-inside: avoid; page-break-inside: avoid;
          }
          .room-top-no {
            font-size: 9.5px; font-weight: 700; color: #57534E;
            padding: 0 2px 3px 2px; letter-spacing: 0.3px;
          }
          .room-card {
            border: 1px solid #9E9891; border-radius: 10px; overflow: hidden;
            background: #FFFFFF;
          }
          .room-head {
            background: #141416; color: #DFB468; padding: 7px 11px; font-size: 11px;
            display: flex; align-items: center; justify-content: space-between;
          }
          .room-badge {
            font-weight: 800; letter-spacing: 0.5px; color: #DFB468;
          }
          .room-body { padding: 7px 11px 8px; font-size: 11px; }
          .guest-row {
            display: flex; align-items: baseline; gap: 7px;
            padding: 4px 0; border-bottom: 1px solid #C8C3BC;
          }
          .guest-row:last-child { border-bottom: none; }
          .guest-num {
            font-size: 10px; font-weight: 700; color: #A67C37; min-width: 12px;
          }
          .guest-name { font-weight: 600; color: #1C1917; flex: 1; }
          .guest-pass { font-family: monospace; font-size: 10px; color: #78716C; }
          .empty-row { color: #A8A29E; font-style: italic; flex: 1; }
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
            ${logoSrc}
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
      baslikSatirlari.push(
        `<th style="width:90px; text-align:center;">İMZA / ONAY</th>`
      );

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
          hucreler.push(
            `<td style="font-family:monospace;">${u.pasaportNo || "-"}</td>`
          );
        if (sutunlar.telefon) hucreler.push(`<td>${u.telefon || "-"}</td>`);
        if (sutunlar.odaTipi) hucreler.push(`<td>${u.odaTipi}</td>`);
        if (sutunlar.pnrKodu)
          hucreler.push(
            `<td style="font-family:monospace;">${u.pnrKodu || "-"}</td>`
          );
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
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #141416; margin: 0; padding: 0 2px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .header {
            display: flex; justify-content: space-between; align-items: center; gap: 16px;
            border-bottom: 3px solid #141416; padding-bottom: 8px; margin-bottom: 12px;
          }
          .brand-wrap { flex-shrink: 0; display: flex; align-items: center; color: #DFB468; }
          .brand-wrap svg { height: 44px; width: auto; display: block; }
          .doc-info { text-align: right; font-size: 11px; color: #444; line-height: 1.5; }
          .doc-title {
            font-size: 15.5px; font-weight: 800; text-align: center;
            background: transparent; color: #141416; border: none;
            letter-spacing: 2px; padding: 0; margin: 2px 0 10px 0;
          }
          .table-wrap {
            width: 100%; border: none; border-radius: 0; overflow: visible;
          }
          table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 11.5px; }
          thead { display: table-header-group; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          th {
            background-color: #141416; color: #DFB468; text-align: left;
            padding: 8px 10px; font-size: 11px; font-weight: 800;
            letter-spacing: 0.4px; border-right: 1px solid #3A3A40;
            border-top: 1px solid #141416;
          }
          th:first-child { border-left: 1px solid #141416; border-top-left-radius: 10px; }
          th:last-child { border-right: 1px solid #141416; border-top-right-radius: 10px; }
          td {
            padding: 7px 10px; border-bottom: 1px solid #BDB7B0; border-right: 1px solid #BDB7B0;
          }
          td:first-child { border-left: 1px solid #9E9891; }
          td:last-child { border-right: 1px solid #9E9891; }
          tfoot { display: table-footer-group; }
          tfoot td {
            height: 8px; padding: 0; background-color: #FFFFFF;
            border-top: none;
            border-left: 1px solid #9E9891;
            border-right: 1px solid #9E9891;
            border-bottom: 1px solid #9E9891;
            border-bottom-left-radius: 10px;
            border-bottom-right-radius: 10px;
          }
          tbody tr:nth-child(even) td { background-color: #FAFAF9; }
          .footer { margin-top: 14px; font-size: 11px; color: #555; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand-wrap">
            ${logoSrc}
          </div>
          <div class="doc-info">
            <strong>Tur:</strong> ${aktifTurBasligi}<br/>
            <strong>Tarih:</strong> ${aktifTurTarihi} • <strong>Toplam Yolcu:</strong> ${
              kafileYolculari.length
            } Kişi
          </div>
        </div>
        <div class="doc-title">${belgeBasligi.toUpperCase()}</div>
        <div class="table-wrap">
          <table>
            <thead><tr>${baslikSatirlari.join("")}</tr></thead>
            <tbody>
              ${
                govdeSatirlari ||
                `<tr><td colspan="${baslikSatirlari.length}" style="text-align:center; padding:20px;">Bu seçimde kayıtlı yolcu bulunmuyor.</td></tr>`
              }
            </tbody>
            <tfoot>
              <tr><td colspan="${baslikSatirlari.length}"></td></tr>
            </tfoot>
          </table>
        </div>
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
      </body>
      </html>
    `;
  };

  const pdfYazdir = async () => {
    try {
      const logoHtml =
        logoSvgRef.current?.innerHTML ||
        `<strong style="font-size:18px;letter-spacing:1px;">NURUSİYAH TURİZM</strong>`;
      const htmlIcerik = pdfHtmlOlustur(logoHtml);

      const styleMatch = htmlIcerik.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
      const bodyMatch = htmlIcerik.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const icerikStyle = styleMatch ? styleMatch[1] : "";
      const icerikBody = bodyMatch ? bodyMatch[1] : htmlIcerik;

      document.getElementById("ns-print-root")?.remove();
      document.getElementById("ns-print-style")?.remove();

      const printStyle = document.createElement("style");
      printStyle.id = "ns-print-style";
      printStyle.textContent = `
        #ns-print-root { display: none; }
        @media print {
          html, body {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #141416 !important;
            color-scheme: light !important;
          }
          body > *:not(#ns-print-root) { display: none !important; }
          #ns-print-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 0 3px !important;
            background: #ffffff !important;
            color: #141416 !important;
          }
          ${icerikStyle}
          #ns-print-root .brand-wrap,
          #ns-print-root .brand-wrap svg {
            color: #DFB468 !important;
          }
          #ns-print-root .doc-title {
            background: transparent !important;
            color: #141416 !important;
            border: none !important;
          }
          #ns-print-root .section-title {
            background: transparent !important;
            color: #141416 !important;
            border-bottom-color: #DFB468 !important;
          }
          #ns-print-root .room-top-no {
            color: #57534E !important;
          }
          #ns-print-root .room-card {
            background: #ffffff !important;
            border-color: #9E9891 !important;
          }
          #ns-print-root .guest-row {
            border-bottom-color: #C8C3BC !important;
          }
          #ns-print-root .room-head {
            background: #141416 !important;
            color: #DFB468 !important;
          }
          #ns-print-root .room-badge {
            background: transparent !important;
            color: #DFB468 !important;
          }
          #ns-print-root .guest-num {
            color: #A67C37 !important;
          }
          #ns-print-root .guest-name {
            color: #1C1917 !important;
          }
          #ns-print-root .guest-pass {
            color: #78716C !important;
          }
          #ns-print-root .table-wrap {
            border: none !important;
          }
          #ns-print-root table {
            background: #ffffff !important;
            color:  #141416 !important;
          } 
          #ns-print-root thead,
          #ns-print-root thead th {
            background-color: #141416 !important;
            color: #DFB468 !important;
            border-right-color: #3A3A40 !important;
          }
          #ns-print-root tbody tr:nth-child(odd) td {
            background-color: #ffffff !important;
            color: #141416 !important;
          }
          #ns-print-root tbody tr:nth-child(even) td {
            background-color: #FAFAF9 !important;
            color: #141416 !important;
          }
          #ns-print-root td {
            border-color: #BDB7B0 !important;
          }
          #ns-print-root tfoot td {
            background-color: #ffffff !important;
            border-top: none !important;
            border-left-color: #9E9891 !important;
            border-right-color: #9E9891 !important;
            border-bottom-color: #9E9891 !important;
          }
        }
      `;

      const printRoot = document.createElement("div");
      printRoot.id = "ns-print-root";
      printRoot.innerHTML = icerikBody;

      document.head.appendChild(printStyle);
      document.body.appendChild(printRoot);

      const temizle = () => {
        document.getElementById("ns-print-root")?.remove();
        document.getElementById("ns-print-style")?.remove();
        window.removeEventListener("afterprint", temizle);
      };

      const electronOrtam =
        typeof navigator !== "undefined" &&
        navigator.userAgent.toLowerCase().includes("electron");

      if (electronOrtam) {
        setTimeout(() => {
          console.log("__NS_PRINT_PDF__");
          setTimeout(temizle, 4000);
        }, 150);
      } else {
        window.addEventListener("afterprint", temizle);
        setTimeout(() => {
          window.print();
          setTimeout(temizle, 2000);
        }, 250);
      }
    } catch {
      setBildirim("PDF yazdırma başlatılamadı.");
      setTimeout(() => setBildirim(""), 3000);
    }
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
        hucreler.push(
          u.pasaportNo ? u.pasaportNo.trim().toLocaleUpperCase("tr-TR") : "-"
        );
      if (sutunlar.telefon) hucreler.push(u.telefon ? u.telefon.trim() : "-");
      if (sutunlar.odaTipi) hucreler.push(turkceBaslikDuzeni(u.odaTipi));
      if (sutunlar.pnrKodu)
        hucreler.push(
          u.pnrKodu ? u.pnrKodu.trim().toLocaleUpperCase("tr-TR") : "-"
        );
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
      return {
        wch: Math.max(colIdx === siraSutunIndeksi ? 9 : 12, maxUzunluk + 4),
      };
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
      <div ref={logoSvgRef} className="hidden" aria-hidden="true">
        <Logo className="h-11 w-auto" />
      </div>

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
              tumuEtiketi={`Tüm Turlar (${mevcutUmreciler.length} Kişi)`}
              compact={true}
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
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
              <ExcelSablonAraci
                yolcular={kafileYolculari}
                turlar={turlar}
                aktifTurAdi={aktifTurBasligi}
              />
            )}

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
              <BedDouble className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />{" "}
              Oda Dağılımı ({aktifTurBasligi})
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
                const grup = seciliTurOdalari.filter(
                  (o) => o.kapasite === kapasite
                );
                if (grup.length === 0) return null;
                return (
                  <div key={kapasite} className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {kapasite} Kişilik Odalar ({grup.length} Oda)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {grup.map((oda, idx) => {
                        const uyeler = oda.uyelerIds
                          .map((id) =>
                            kafileYolculari.find((u) => u.id === id)
                          )
                          .filter(Boolean) as Umreci[];
                        return (
                          <div
                            key={oda.id}
                            className="rounded-xl border border-stone-200 overflow-hidden bg-white"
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
                              {Array.from({ length: kapasite }).map(
                                (_, bIdx) => {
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
                                        {bIdx + 1}.{" "}
                                        {uye ? uye.adSoyad : "Boş Yatak"}
                                      </span>
                                      {uye?.pasaportNo && (
                                        <span className="font-mono text-[11px] text-stone-500">
                                          {uye.pasaportNo}
                                        </span>
                                      )}
                                    </div>
                                  );
                                }
                              )}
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
              <Users className="w-4 h-4 text-[var(--ns-accent-text,#B88B4A)]" />{" "}
              Belge Önizlemesi ({aktifTurBasligi})
            </span>
            <span className="text-xs text-stone-400">
              {kafileYolculari.length} Yolcu
            </span>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#141416] text-[var(--ns-accent,#DFB468)]">
                <tr>
                  {sutunlar.siraNo && (
                    <th className="p-3 w-12 text-center">#</th>
                  )}
                  {sutunlar.adSoyad && (
                    <th className="p-3">
                      <OzelSecici
                        sadeceYazi={true}
                        koyuBaslik={true}
                        secenekler={[
                          { value: "", label: "AD SOYAD" },
                          { value: "ad-asc", label: "Ad (A → Z)" },
                          { value: "ad-desc", label: "Ad (Z → A)" },
                          { value: "soyad-asc", label: "Soyad / Aile (A → Z)" },
                          {
                            value: "soyad-desc",
                            label: "Soyad / Aile (Z → A)",
                          },
                        ]}
                        seciliDeger={
                          siralama.alan === "adSoyad"
                            ? `ad-${siralama.yon}`
                            : siralama.alan === "soyad"
                            ? `soyad-${siralama.yon}`
                            : ""
                        }
                        onDegistir={(v) => {
                          if (v === "ad-asc")
                            setSiralama({ alan: "adSoyad", yon: "asc" });
                          else if (v === "ad-desc")
                            setSiralama({ alan: "adSoyad", yon: "desc" });
                          else if (v === "soyad-asc")
                            setSiralama({ alan: "soyad", yon: "asc" });
                          else if (v === "soyad-desc")
                            setSiralama({ alan: "soyad", yon: "desc" });
                          else setSiralama({ alan: null, yon: "asc" });
                        }}
                      />
                    </th>
                  )}
                  {[
                    {
                      goster: tumTurlarMi,
                      id: "tur" as const,
                      etiket: "KAFİLE / TUR",
                    },
                    {
                      goster: sutunlar.tcNo,
                      id: "tcNo" as const,
                      etiket: "T.C. KİMLİK NO",
                    },
                    {
                      goster: sutunlar.pasaportNo,
                      id: "pasaportNo" as const,
                      etiket: "PASAPORT NO",
                    },
                    {
                      goster: sutunlar.telefon,
                      id: "telefon" as const,
                      etiket: "TELEFON",
                    },
                    {
                      goster: sutunlar.odaTipi,
                      id: "odaTipi" as const,
                      etiket: "ODA TİPİ",
                    },
                    {
                      goster: sutunlar.pnrKodu,
                      id: "pnrKodu" as const,
                      etiket: "PNR / BİLET",
                    },
                  ].map((sutun) => {
                    if (!sutun.goster) return null;
                    const aktif = siralama.alan === sutun.id;
                    return (
                      <th key={sutun.id} className="p-3">
                        <button
                          type="button"
                          onClick={() => siralamaDegistir(sutun.id)}
                          className={`inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-lg font-bold transition select-none cursor-pointer ${
                            aktif
                              ? "bg-white/15 text-white"
                              : "hover:bg-white/10 hover:text-white"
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
                  {sutunlar.imzaKutusu && (
                    <th className="p-3 w-24 text-center">İMZA</th>
                  )}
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
                    const turAdi =
                      turlar.find((t) => t.id === u.turId)?.ad || "-";
                    return (
                      <tr
                        key={u.id}
                        className="odd:bg-white even:bg-stone-50/60"
                      >
                        {sutunlar.siraNo && (
                          <td className="p-3 text-center font-bold text-stone-500">
                            {idx + 1}
                          </td>
                        )}
                        {sutunlar.adSoyad && (
                          <td className="p-3 font-bold text-stone-800">
                            {u.adSoyad}
                          </td>
                        )}
                        {tumTurlarMi && (
                          <td className="p-3 text-stone-600">{turAdi}</td>
                        )}
                        {sutunlar.tcNo && (
                          <td className="p-3 font-mono text-stone-700">
                            {u.tcNo || "-"}
                          </td>
                        )}
                        {sutunlar.pasaportNo && (
                          <td className="p-3 font-mono text-stone-700">
                            {u.pasaportNo || "-"}
                          </td>
                        )}
                        {sutunlar.telefon && (
                          <td className="p-3 text-stone-600">
                            {u.telefon || "-"}
                          </td>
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