"use client";


import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import ExcelJS from "exceljs";
import * as XLSX from "xlsx";
import {
  FileSpreadsheet,
  Trash2,
  Download,
  CheckCircle2,
  Settings2,
  X,
  Plus,
} from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";

type AlanAnahtari =
  | ""
  | "siraNo"
  | "adSoyad"
  | "ad"
  | "soyad"
  | "tcNo"
  | "pasaportNo"
  | "telefon"
  | "odaTipi"
  | "yolcuTipi"
  | "title"
  | "dogumTarihi"
  | "cinsiyet"
  | "uyruk"
  | "belgeTipi"
  | "pasaportVerilisTarihi"
  | "pasaportGecerlilikTarihi"
  | "donusTarihi"
  | "firmaAdi"
  | "pnrKodu"
  | "turAdi";

interface ExcelSablonu {
  id: string;
  ad: string;
  dosyaAdi: string;
  base64: string;
  baslangicSatiri: number;
  sutunlar: { harf: string; baslik: string; alan: AlanAnahtari }[];
  cocukRenk: string;
  bebekRenk: string;
}

const ALAN_SECENEKLERI: { value: AlanAnahtari; label: string }[] = [
  { value: "", label: "Boş Bırak" },
  { value: "siraNo", label: "Sıra No (1, 2, 3)" },
  { value: "yolcuTipi", label: "Yolcu Tipi (Adult/Child/Infant)" },
  { value: "title", label: "Hitap (Mr/Mrs)" },
  { value: "adSoyad", label: "Ad Soyad (Tam)" },
  { value: "ad", label: "Ad (First Name)" },
  { value: "soyad", label: "Soyad (Last Name)" },
  { value: "dogumTarihi", label: "Doğum Tarihi (DOB)" },
  { value: "cinsiyet", label: "Cinsiyet (Male/Female)" },
  { value: "uyruk", label: "Uyruk / Ülke (TR)" },
  { value: "belgeTipi", label: "Belge Tipi (Passport no)" },
  { value: "pasaportNo", label: "Pasaport No" },
  { value: "pasaportVerilisTarihi", label: "Pasaport Veriliş (Issue Date)" },
  { value: "pasaportGecerlilikTarihi", label: "Pasaport Bitiş (Expiry Date)" },
  { value: "donusTarihi", label: "Tur Dönüş Tarihi" },
  { value: "firmaAdi", label: "Firma Adı (NURUSİYAH TURİZM)" },
  { value: "tcNo", label: "T.C. Kimlik No" },
  { value: "telefon", label: "Telefon" },
  { value: "odaTipi", label: "Oda Tipi" },
  { value: "pnrKodu", label: "PNR Kodu" },
  { value: "turAdi", label: "Tur Adı" },
];

const isoToDdMmYyyy = (iso?: string): string => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const ingilizceKaraktereCevir = (metin: string): string =>
  (metin || "")
    .replace(/Ç/g, "C")
    .replace(/ç/g, "c")
    .replace(/Ğ/g, "G")
    .replace(/ğ/g, "g")
    .replace(/İ/g, "I")
    .replace(/ı/g, "i")
    .replace(/Ö/g, "O")
    .replace(/ö/g, "o")
    .replace(/Ş/g, "S")
    .replace(/ş/g, "s")
    .replace(/Ü/g, "U")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const STORAGE_KEY = "nurusiyah_excel_sablonlar_v1";

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const base64ToUint8Array = (base64: string): Uint8Array => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const sutunHarfi = (num: number): string => {
  let harf = "";
  let n = num;
  while (n > 0) {
    const mod = (n - 1) % 26;
    harf = String.fromCharCode(65 + mod) + harf;
    n = Math.floor((n - 1) / 26);
  }
  return harf;
};

const otomatikAlanTahminEt = (baslik: string): AlanAnahtari => {
  const b = (baslik || "").toLocaleLowerCase("tr-TR").trim();
  if (!b) return "";
  if (b === "#" || b.includes("sıra") || b.includes("sira") || b === "no") return "siraNo";
  if (b.includes("title") || b.includes("hitap")) return "title";
  if (b.includes("dob") || b.includes("doğum") || b.includes("dogum") || b.includes("birth"))
    return "dogumTarihi";
  if (b.includes("gender") || b.includes("cinsiyet") || b === "sex") return "cinsiyet";
  if (b.includes("issue date") || b.includes("veriliş") || b.includes("verilis"))
    return "pasaportVerilisTarihi";
  if (b.includes("expiry") || b.includes("geçerlilik") || b.includes("bitiş") || b.includes("bitis"))
    return "pasaportGecerlilikTarihi";
  if (b.includes("dönüş") || b.includes("donus") || b.includes("return")) return "donusTarihi";
  if (b.includes("firma") || b.includes("agency") || b.includes("company")) return "firmaAdi";
  if (b.includes("document type number") || b.includes("pasaport") || b.includes("passport"))
    return "pasaportNo";
  if (b === "document type" || b.includes("belge tip")) return "belgeTipi";
  if (b.includes("citizenship") || b.includes("country") || b.includes("nationality") || b.includes("uyruk"))
    return "uyruk";
  if (b.includes("surname") || b.includes("soyad") || b.includes("last name")) return "soyad";
  if (b.includes("first name") || b === "ad" || b === "adı" || b === "name") return "ad";
  if (b.includes("ad soyad") || b.includes("full name") || b.includes("passenger") || b.includes("yolcu"))
    return "adSoyad";
  if (b.includes("tc") || b.includes("t.c") || b.includes("kimlik") || b.includes("id no"))
    return "tcNo";
  if (b.includes("tel") || b.includes("phone") || b.includes("gsm")) return "telefon";
  if (b.includes("oda") || b.includes("room")) return "odaTipi";
  if (b.includes("pnr") || b.includes("bilet") || b.includes("ticket")) return "pnrKodu";
  if (b === "type" || b.includes("tip") || b.includes("pax") || b.includes("chd"))
    return "yolcuTipi";
  return "";
};

interface Props {
  yolcular: Umreci[];
  turlar: TurPaketi[];
  aktifTurAdi: string;
}

export default function ExcelSablonAraci({ yolcular, turlar, aktifTurAdi }: Props) {
  const [acik, setAcik] = useState(false);
  const [sablonlar, setSablonlar] = useState<ExcelSablonu[]>([]);
  const [duzenlenen, setDuzenlenen] = useState<ExcelSablonu | null>(null);
  const [renkAyarAcik, setRenkAyarAcik] = useState(false);
  const [bildirim, setBildirim] = useState("");

  useEffect(() => {
    try {
      const kayitli = localStorage.getItem(STORAGE_KEY);
      if (kayitli) {
        // Browser storage is read after hydration to avoid server/client mismatches.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSablonlar(JSON.parse(kayitli));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!acik) return;
    const kapat = () => {
      if (duzenlenen) {
        setDuzenlenen(null);
      } else {
        setAcik(false);
      }
    };
    const geriDinle = (e: Event) => {
      e.preventDefault();
      kapat();
    };
    const tusDinle = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapat();
    };
    window.addEventListener("ns:geri-kapat-liste", geriDinle);
    window.addEventListener("keydown", tusDinle);
    return () => {
      window.removeEventListener("ns:geri-kapat-liste", geriDinle);
      window.removeEventListener("keydown", tusDinle);
    };
  }, [acik, duzenlenen]);

  const bildirimGoster = (mesaj: string) => {
    setBildirim(mesaj);
    setTimeout(() => setBildirim(""), 3500);
  };

  const kaydetVeGuncelle = (yeniListe: ExcelSablonu[]) => {
    setSablonlar(yeniListe);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(yeniListe));
    } catch {
      bildirimGoster("Depolama alanı dolu. Eski bir şablonu silip tekrar deneyin.");
    }
  };

  const dosyaYuklendi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;

    try {
      const orijinalBuffer = await dosya.arrayBuffer();
      let kullanilacakBuffer: ArrayBuffer = orijinalBuffer;
      const workbook = new ExcelJS.Workbook();

      try {
        await workbook.xlsx.load(orijinalBuffer);
        if (workbook.worksheets.length === 0) throw new Error("Boş");
      } catch {
        const sheetJsWb = XLSX.read(orijinalBuffer, { type: "array", cellStyles: true });
        const donusmus = XLSX.write(sheetJsWb, {
          bookType: "xlsx",
          type: "array",
        }) as ArrayBuffer;
        kullanilacakBuffer = donusmus;
        await workbook.xlsx.load(donusmus);
      }

      const ws =
        workbook.worksheets.find((sheet) => sheet.rowCount > 0) ||
        workbook.worksheets[0];
      if (!ws) throw new Error("Sayfa yok");

      let baslikSatirNo = 1;
      let maxDolu = 0;
      for (let r = 1; r <= Math.min(12, ws.rowCount || 12); r++) {
        let dolu = 0;
        ws.getRow(r).eachCell((cell) => {
          if (cell.text && cell.text.trim()) dolu++;
        });
        if (dolu > maxDolu) {
          maxDolu = dolu;
          baslikSatirNo = r;
        }
      }

      const sutunSayisi = Math.max(ws.columnCount, maxDolu, 6);
      const baslikSatiri = ws.getRow(baslikSatirNo);
      const sutunlar: { harf: string; baslik: string; alan: AlanAnahtari }[] = [];

      for (let c = 1; c <= sutunSayisi; c++) {
        const harf = sutunHarfi(c);
        const baslik = (baslikSatiri.getCell(c).text || "").trim();
        sutunlar.push({
          harf,
          baslik: baslik || `Sütun ${harf}`,
          alan: otomatikAlanTahminEt(baslik),
        });
      }

      setRenkAyarAcik(false);
      setDuzenlenen({
        id: `tpl-${Date.now()}`,
        ad: dosya.name.replace(/\.(xlsx|xls|xlsm|xlsb|csv|ods)$/i, ""),
        dosyaAdi: dosya.name,
        base64: arrayBufferToBase64(kullanilacakBuffer),
        baslangicSatiri: baslikSatirNo + 1,
        sutunlar,
        cocukRenk: "",
        bebekRenk: "",
      });
    } catch {
      bildirimGoster("Dosya okunamadı. Geçerli bir Excel dosyası seçin.");
    }
    e.target.value = "";
  };

  const sablonKaydet = () => {
    if (!duzenlenen || !duzenlenen.ad.trim()) return;
    const varMi = sablonlar.some((s) => s.id === duzenlenen.id);
    const guncel = varMi
      ? sablonlar.map((s) => (s.id === duzenlenen.id ? duzenlenen : s))
      : [duzenlenen, ...sablonlar];
    kaydetVeGuncelle(guncel);
    setDuzenlenen(null);
    bildirimGoster(`"${duzenlenen.ad}" kaydedildi.`);
  };

  const sablonSil = (id: string) => {
    kaydetVeGuncelle(sablonlar.filter((s) => s.id !== id));
  };

  const sablonlaIndir = async (sablon: ExcelSablonu) => {
    try {
      // Şablondan sayfa adı ve mevcut sütun genişliklerini oku
      const kaynakWb = new ExcelJS.Workbook();
      const bytes = base64ToUint8Array(sablon.base64);
      await kaynakWb.xlsx.load(bytes.buffer as ArrayBuffer);
      const kaynakWs =
        kaynakWb.worksheets.find((sheet) => sheet.rowCount > 0) ||
        kaynakWb.worksheets[0];

      const sayfaAdi = (kaynakWs?.name || "NAME LIST").slice(0, 31);
      const baslikSatirNo = Math.max(1, sablon.baslangicSatiri - 1);

      // Sıfırdan temiz çalışma kitabı oluştur (Excel onarım uyarısını %100 önler)
      const yeniWb = new ExcelJS.Workbook();
      const ws = yeniWb.addWorksheet(sayfaAdi);

      const inceKenarlik: Partial<ExcelJS.Borders> = {
        top: { style: "thin", color: { argb: "FF000000" } },
        bottom: { style: "thin", color: { argb: "FF000000" } },
        left: { style: "thin", color: { argb: "FF000000" } },
        right: { style: "thin", color: { argb: "FF000000" } },
      };

      const maxGenislikler: number[] = sablon.sutunlar.map((s, idx) => {
        const sablonW = kaynakWs?.getColumn(idx + 1)?.width || 0;
        return Math.max(sablonW, (s.baslik || "").length + 4, 12);
      });

      // Başlık satırını yaz
      const baslikRow = ws.getRow(baslikSatirNo);
      baslikRow.height = 22;
      sablon.sutunlar.forEach((s, colIdx) => {
        const cell = baslikRow.getCell(colIdx + 1);
        cell.value = s.baslik;
        cell.font = {
          name: "Times New Roman",
          size: 10,
          bold: true,
          color: { argb: "FF000000" },
        };
        cell.alignment = { horizontal: "center", vertical: "middle" };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFCCFFFF" },
        };
        cell.border = inceKenarlik;
      });

      // Yolcu satırlarını birebir aynı font, ortalama, kenarlık ve renklerle yaz
      yolcular.forEach((u, idx) => {
        const targetRow = ws.getRow(sablon.baslangicSatiri + idx);
        targetRow.height = 19;

        const parcalar = u.adSoyad.trim().split(/\s+/);
        const soyad = parcalar.length > 1 ? parcalar[parcalar.length - 1] : "";
        const ad = parcalar.length > 1 ? parcalar.slice(0, -1).join(" ") : u.adSoyad;
        const turObj = turlar.find((t) => t.id === u.turId);
        const turAdi = turObj?.ad || aktifTurAdi;

        let donusStr = "";
        if (turObj?.baslangicTarihi) {
          const d = new Date(turObj.baslangicTarihi);
          if (!isNaN(d.getTime())) {
            d.setDate(d.getDate() + (turObj.mekkeGece || 0) + (turObj.medineGece || 0));
            donusStr = isoToDdMmYyyy(d.toISOString().slice(0, 10));
          }
        }

        const satirRengi =
          u.yolcuTipi === "Bebek"
            ? (sablon.bebekRenk ? `FF${sablon.bebekRenk.replace("#", "").toUpperCase()}` : "FF339966")
            : u.yolcuTipi === "Çocuk"
            ? (sablon.cocukRenk ? `FF${sablon.cocukRenk.replace("#", "").toUpperCase()}` : "FFFFFF00")
            : "FF99CCFF";

        sablon.sutunlar.forEach((sutun, colIdx) => {
          const cell = targetRow.getCell(colIdx + 1);

          let deger: string | number = "";
          if (sutun.alan === "siraNo") deger = idx + 1;
          else if (sutun.alan === "adSoyad") deger = u.adSoyad;
          else if (sutun.alan === "ad") deger = ad;
          else if (sutun.alan === "soyad") deger = soyad;
          else if (sutun.alan === "pasaportNo") deger = u.pasaportNo || "";
          else if (sutun.alan === "tcNo") deger = u.tcNo || "";
          else if (sutun.alan === "telefon") deger = u.telefon || "";
          else if (sutun.alan === "odaTipi") deger = u.odaTipi;
          else if (sutun.alan === "pnrKodu") deger = u.pnrKodu || "";
          else if (sutun.alan === "turAdi") deger = turAdi;
          else if (sutun.alan === "yolcuTipi") {
            deger =
              u.yolcuTipi === "Bebek" ? "Infant" : u.yolcuTipi === "Çocuk" ? "Child" : "Adult";
          } else if (sutun.alan === "title") {
            deger = u.cinsiyet === "Kadın" ? "Mrs" : "Mr";
          } else if (sutun.alan === "cinsiyet") {
            deger = u.cinsiyet === "Kadın" ? "Female" : u.cinsiyet === "Erkek" ? "Male" : "";
          } else if (sutun.alan === "dogumTarihi") {
            deger = isoToDdMmYyyy(u.dogumTarihi);
          } else if (sutun.alan === "uyruk") {
            deger = u.uyruk || "TR";
          } else if (sutun.alan === "belgeTipi") {
            deger = "Passport no";
          } else if (sutun.alan === "pasaportVerilisTarihi") {
            deger = isoToDdMmYyyy(u.pasaportVerilisTarihi);
          } else if (sutun.alan === "pasaportGecerlilikTarihi") {
            deger = isoToDdMmYyyy(u.pasaportGecerlilikTarihi);
          } else if (sutun.alan === "donusTarihi") {
            deger = donusStr;
          } else if (sutun.alan === "firmaAdi") {
            deger = "NURUSİYAH TURİZM";
          }

          cell.value =
            typeof deger === "string" ? ingilizceKaraktereCevir(deger) : deger;
          cell.font = {
            name: "Times New Roman",
            size: 10,
            color: { argb: "FF000000" },
          };
          cell.alignment = { horizontal: "center", vertical: "middle" };
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: satirRengi },
          };
          cell.border = inceKenarlik;

          const metinUzunluk = String(deger).length + 4;
          if (metinUzunluk > maxGenislikler[colIdx]) {
            maxGenislikler[colIdx] = metinUzunluk;
          }
        });
      });

      // Tüm sütun genişliklerini kesin olarak ayarla
      maxGenislikler.forEach((w, colIdx) => {
        ws.getColumn(colIdx + 1).width = Math.min(42, Math.ceil(w));
      });

      const outBuffer = await yeniWb.xlsx.writeBuffer();
      const blob = new Blob([outBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sablon.ad}_${aktifTurAdi.replace(/\s+/g, "_")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      bildirimGoster(`"${sablon.ad}" indirildi.`);
    } catch {
      bildirimGoster("Excel oluşturulurken hata oluştu.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        className="touch-manipulation inline-flex items-center justify-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-700 px-2.5 py-2.5 rounded-xl text-xs font-semibold transition"
        title="Havayolu / Özel Excel Şablonları"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
        <span className="truncate">
          Şablon{sablonlar.length > 0 ? ` (${sablonlar.length})` : ""}
        </span>
      </button>

      {acik &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => {
              setAcik(false);
              setDuzenlenen(null);
            }}
            className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Üst Başlık */}
              <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-[var(--ns-accent-text,#9E7538)] shrink-0" />
                  <h3 className="text-sm font-bold text-stone-800 truncate">
                    {duzenlenen ? "Şablon Sütunlarını Ayarla" : "Özel Excel Şablonları"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAcik(false);
                    setDuzenlenen(null);
                  }}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* İçerik */}
              <div className="p-5 overflow-y-auto space-y-4">
                {bildirim && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{bildirim}</span>
                  </div>
                )}

                {duzenlenen ? (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="col-span-2">
                        <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                          Şablon Adı
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: Flynas"
                          value={duzenlenen.ad}
                          onChange={(e) =>
                            setDuzenlenen({ ...duzenlenen, ad: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-xl border border-stone-300 bg-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-stone-500 mb-1">
                          İlk Yolcu Satırı
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={duzenlenen.baslangicSatiri}
                          onChange={(e) =>
                            setDuzenlenen({
                              ...duzenlenen,
                              baslangicSatiri: Math.max(1, Number(e.target.value) || 2),
                            })
                          }
                          className="w-full h-9 px-3 rounded-xl border border-stone-300 bg-white font-bold text-center"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-stone-500">
                        Hangi sütuna hangi bilgi yazılsın?
                      </p>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {duzenlenen.sutunlar.map((s, idx) => (
                          <div
                            key={s.harf}
                            className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2"
                          >
                            <span className="font-mono font-bold text-stone-700 truncate">
                              {s.harf} — {s.baslik}
                            </span>
                            <select
                              value={s.alan}
                              onChange={(e) => {
                                const yeni = [...duzenlenen.sutunlar];
                                yeni[idx] = {
                                  ...s,
                                  alan: e.target.value as AlanAnahtari,
                                };
                                setDuzenlenen({ ...duzenlenen, sutunlar: yeni });
                              }}
                              className="h-8 px-2 rounded-lg border border-stone-300 bg-white text-[11px] font-semibold shrink-0"
                            >
                              {ALAN_SECENEKLERI.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setRenkAyarAcik((p) => !p)}
                        className="text-[11px] font-semibold text-[var(--ns-accent-text,#9E7538)] hover:underline"
                      >
                        {renkAyarAcik
                          ? "Çocuk / Bebek satır rengini gizle"
                          : "+ Çocuk / Bebek satır rengi ekle (isteğe bağlı)"}
                      </button>

                      {renkAyarAcik && (
                        <div className="grid grid-cols-2 gap-2.5 mt-2 p-3 rounded-xl bg-stone-50 border border-stone-200">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-stone-600">
                              Çocuk Rengi:
                            </span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={duzenlenen.cocukRenk || "#FEF08A"}
                                onChange={(e) =>
                                  setDuzenlenen({
                                    ...duzenlenen,
                                    cocukRenk: e.target.value,
                                  })
                                }
                                className="h-7 w-8 rounded border border-stone-300 cursor-pointer"
                              />
                              {duzenlenen.cocukRenk && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDuzenlenen({ ...duzenlenen, cocukRenk: "" })
                                  }
                                  className="text-[10px] text-red-500"
                                >
                                  Sil
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-stone-600">
                              Bebek Rengi:
                            </span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={duzenlenen.bebekRenk || "#FCE7F3"}
                                onChange={(e) =>
                                  setDuzenlenen({
                                    ...duzenlenen,
                                    bebekRenk: e.target.value,
                                  })
                                }
                                className="h-7 w-8 rounded border border-stone-300 cursor-pointer"
                              />
                              {duzenlenen.bebekRenk && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDuzenlenen({ ...duzenlenen, bebekRenk: "" })
                                  }
                                  className="text-[10px] text-red-500"
                                >
                                  Sil
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => setDuzenlenen(null)}
                        className="px-3.5 py-2 rounded-xl bg-stone-100 text-stone-600 font-bold"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        onClick={sablonKaydet}
                        className="ns-grad-btn px-5 py-2 rounded-xl font-bold shadow-xs"
                      >
                        Kaydet
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sablonlar.length === 0 ? (
                      <div className="py-6 text-center text-xs text-stone-500 space-y-1">
                        <p className="font-semibold text-stone-700">
                          Henüz kayıtlı şablon yok
                        </p>
                        <p>
                          Havayolunun verdiği örnek Excel dosyasını yükleyin; font, renk ve
                          sütun düzeni korunarak yolcular otomatik doldurulur.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {sablonlar.map((s) => (
                          <div
                            key={s.id}
                            className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-stone-800 truncate">
                                {s.ad}
                              </p>
                              <p className="text-[10px] text-stone-500 truncate">
                                {s.dosyaAdi}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => sablonlaIndir(s)}
                                className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition"
                              >
                                <Download className="w-3.5 h-3.5" />
                                İndir ({yolcular.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => setDuzenlenen(s)}
                                title="Düzenle"
                                className="p-1.5 rounded-lg bg-white border border-stone-200 text-stone-600 hover:bg-stone-100"
                              >
                                <Settings2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => sablonSil(s.id)}
                                title="Sil"
                                className="p-1.5 rounded-lg bg-white border border-stone-200 text-red-500 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="touch-manipulation cursor-pointer w-full flex items-center justify-center gap-1.5 bg-[#141416] hover:bg-zinc-800 text-[var(--ns-accent,#DFB468)] py-2.5 px-4 rounded-xl text-xs font-bold transition">
                      <Plus className="w-4 h-4" />
                      <span>Yeni Excel Şablonu Yükle (.xlsx, .xls, .csv)</span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.xlsm,.xlsb,.csv,.ods"
                        onChange={dosyaYuklendi}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
