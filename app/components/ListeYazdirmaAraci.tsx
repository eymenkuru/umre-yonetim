"use client";

import React, { useState } from "react";
import { Printer, FileText, CheckSquare, Square, Users } from "lucide-react";
import { TurPaketi, Umreci } from "./TurHesaplayici";

interface Props {
  turlar: TurPaketi[];
  umreciler: Umreci[];
}

export default function ListeYazdirmaAraci({ turlar, umreciler }: Props) {
  const [seciliTurId, setSeciliTurId] = useState<number>(turlar[0]?.id ?? 1);
  const [belgeBasligi, setBelgeBasligi] = useState("KAFİLE YOLCU İSİM LİSTESİ");
  const [altNot, setAltNot] = useState("");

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

  const seciliTur = turlar.find((t) => t.id === Number(seciliTurId)) || turlar[0];
  const kafileYolculari = umreciler.filter((u) => u.turId === Number(seciliTurId));

  const sutunDegistir = (anahtar: keyof typeof sutunlar) => {
    setSutunlar((prev) => ({ ...prev, [anahtar]: !prev[anahtar] }));
  };

  const hazirSablonUygula = (tip: "otobus" | "ucak" | "hoca") => {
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

  const pdfYazdir = () => {
    if (!seciliTur) return;

    const yazdirmaPenceresi = window.open("", "_blank", "width=950,height=750");
    if (!yazdirmaPenceresi) return;

    const baslikSatirlari: string[] = [];
    if (sutunlar.siraNo)
      baslikSatirlari.push(`<th style="width:36px; text-align:center;">#</th>`);
    if (sutunlar.adSoyad) baslikSatirlari.push(`<th>AD SOYAD</th>`);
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
        if (sutunlar.siraNo)
          hucreler.push(
            `<td style="text-align:center; font-weight:bold;">${idx + 1}</td>`
          );
        if (sutunlar.adSoyad)
          hucreler.push(`<td style="font-weight:bold;">${u.adSoyad}</td>`);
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

    const htmlIcerik = `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>${belgeBasligi} - ${seciliTur.ad}</title>
        <style>
          @page { size: A4 portrait; margin: 14mm; }
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            color: #141416;
            margin: 0;
            padding: 0;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            border-bottom: 3px solid #141416;
            padding-bottom: 10px;
            margin-bottom: 16px;
          }
          .brand {
            font-size: 20px;
            font-weight: 800;
            letter-spacing: 2px;
            color: #141416;
          }
          .brand span {
            color: #9E7538;
            font-size: 12px;
            letter-spacing: 3px;
            display: block;
            text-transform: uppercase;
          }
          .doc-info {
            text-align: right;
            font-size: 12px;
            color: #444;
          }
          .doc-title {
            font-size: 16px;
            font-weight: 700;
            text-align: center;
            background: #F7F6F2;
            border: 1px solid #DFB468;
            padding: 8px;
            margin-bottom: 14px;
            border-radius: 6px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          th {
            background-color: #141416;
            color: #DFB468;
            text-align: left;
            padding: 8px 10px;
            border: 1px solid #141416;
            font-size: 11px;
          }
          td {
            padding: 7px 10px;
            border: 1px solid #ccc;
          }
          tr:nth-child(even) td {
            background-color: #fafafa;
          }
          .footer {
            margin-top: 16px;
            font-size: 11px;
            color: #555;
            display: flex;
            justify-content: space-between;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="brand">NURUSİYAH<span>turizm</span></div>
          <div class="doc-info">
            <strong>Tur:</strong> ${seciliTur.ad}<br/>
            <strong>Gidiş Tarihi:</strong> ${seciliTur.baslangicTarihi} • <strong>Toplam Yolcu:</strong> ${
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
              `<tr><td colspan="${baslikSatirlari.length}" style="text-align:center; padding:20px;">Bu turda kayıtlı yolcu bulunmuyor.</td></tr>`
            }
          </tbody>
        </table>
        <div class="footer">
          <div>${altNot ? `<strong>Not:</strong> ${altNot}` : ""}</div>
          <div>Oluşturulma Tarihi: ${new Date().toLocaleDateString("tr-TR")}</div>
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    yazdirmaPenceresi.document.open();
    yazdirmaPenceresi.document.write(htmlIcerik);
    yazdirmaPenceresi.document.close();
  };

  const sutunSecenekleri: { key: keyof typeof sutunlar; label: string }[] = [
    { key: "siraNo", label: "Sıra No (#)" },
    { key: "adSoyad", label: "Ad Soyad" },
    { key: "tcNo", label: "T.C. Kimlik No" },
    { key: "pasaportNo", label: "Pasaport No" },
    { key: "telefon", label: "Telefon Numarası" },
    { key: "odaTipi", label: "Oda Tipi (2'li / 3'lü / 4'lü)" },
    { key: "pnrKodu", label: "Uçak PNR Kodu" },
    { key: "imzaKutusu", label: "İmza / Yoklama Kutusu" },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h3 className="font-bold text-stone-800 flex items-center gap-2 text-base">
              <FileText className="w-5 h-5 text-[#B88B4A]" /> Kafile Listesi & PDF Yazdırma
              Aracı
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Turunuzu ve çıktıda gözükmesini istediğiniz bilgileri seçin; tek tuşla A4 PDF
              veya yazıcı çıktısı alın.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => hazirSablonUygula("hoca")}
              className="text-xs bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-3 py-1.5 rounded-xl font-semibold transition"
            >
              Hoca Yoklama Listesi
            </button>
            <button
              type="button"
              onClick={() => hazirSablonUygula("otobus")}
              className="text-xs bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-3 py-1.5 rounded-xl font-semibold transition"
            >
              Otobüs İsim Listesi
            </button>
            <button
              type="button"
              onClick={() => hazirSablonUygula("ucak")}
              className="text-xs bg-[#FBF6EC] hover:bg-[#DFB468] text-[#8C662E] hover:text-[#111113] border border-[#E6C78A] px-3 py-1.5 rounded-xl font-semibold transition"
            >
              Uçak / Pasaport Listesi
            </button>
          </div>
        </div>

        {/* MERDİVEN GÖRÜNTÜSÜNÜ ÖNLEYEN EŞİT HİZALI (items-end + h-11) KUTULAR */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
          <div className="flex flex-col justify-end">
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 truncate">
              1. Yazdırılacak Tur / Kafile Seçin
            </label>
            <select
              value={seciliTurId}
              onChange={(e) => setSeciliTurId(Number(e.target.value))}
              className="w-full h-11 border border-stone-300 rounded-xl px-3 text-sm font-semibold bg-stone-50"
            >
              {turlar.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.ad} ({umreciler.filter((u) => u.turId === t.id).length} Kişi)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 truncate">
              2. Kağıt Üst Başlığı
            </label>
            <input
              type="text"
              value={belgeBasligi}
              onChange={(e) => setBelgeBasligi(e.target.value)}
              className="w-full h-11 border border-stone-300 rounded-xl px-3 text-sm font-medium"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 truncate">
              3. Alt Not / Rehber Bilgisi (İsteğe Bağlı)
            </label>
            <input
              type="text"
              placeholder="Örn: Kafile Başkanı: Ahmet Hoca - 0532..."
              value={altNot}
              onChange={(e) => setAltNot(e.target.value)}
              className="w-full h-11 border border-stone-300 rounded-xl px-3 text-sm"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-semibold text-stone-600 mb-2">
            4. Listede Hangi Bilgiler Yer Alsın? (Tıklayarak Açıp Kapatın)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {sutunSecenekleri.map((item) => {
              const aktif = sutunlar[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => sutunDegistir(item.key)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition ${
                    aktif
                      ? "bg-[#141416] text-[#DFB468] border-[#141416]"
                      : "bg-stone-50 text-stone-500 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {aktif ? (
                    <CheckSquare className="w-4 h-4 shrink-0 text-[#DFB468]" />
                  ) : (
                    <Square className="w-4 h-4 shrink-0 text-stone-400" />
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-stone-100">
          <button
            type="button"
            onClick={pdfYazdir}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#DFB468] to-[#C59B52] hover:from-[#E7C27D] hover:to-[#CFA65E] text-[#111113] font-bold px-6 py-3 rounded-xl text-sm shadow-xs transition"
          >
            <Printer className="w-4 h-4" /> PDF Oluştur & Yazdır ({kafileYolculari.length}{" "}
            Kişi)
          </button>
        </div>
      </div>

      {/* CANLI A4 KAĞIT ÖNİZLEMESİ */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#B88B4A]" /> Canlı Belge Önizlemesi (
            {seciliTur?.ad})
          </span>
          <span className="text-xs text-stone-400">
            Yazdır butonuna bastığınızda bu tablo A4 formatında PDF olarak açılır
          </span>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#141416] text-[#DFB468]">
              <tr>
                {sutunlar.siraNo && <th className="p-3 w-12 text-center">#</th>}
                {sutunlar.adSoyad && <th className="p-3">AD SOYAD</th>}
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
                  <td colSpan={8} className="p-8 text-center text-stone-400">
                    Seçili turda henüz kayıtlı yolcu bulunmuyor.
                  </td>
                </tr>
              ) : (
                kafileYolculari.map((u, idx) => (
                  <tr key={u.id} className="odd:bg-white even:bg-stone-50/60">
                    {sutunlar.siraNo && (
                      <td className="p-3 text-center font-bold text-stone-500">
                        {idx + 1}
                      </td>
                    )}
                    {sutunlar.adSoyad && (
                      <td className="p-3 font-bold text-stone-800">{u.adSoyad}</td>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}