// Tam sayfa JPEG görüntülerinden A4 PDF dosyası üretir (harici kütüphane yok).
// Her görüntü bir A4 sayfayı kenar boşluğu olmadan tamamen kaplar.
// Önceden ListeYazdirmaAraci içindeydi; yaka kartı aracı da kullandığı için buraya taşındı.

export interface JpegSayfa {
  w: number;
  h: number;
  bytes: Uint8Array;
}

export const jpegSayfalarindanPdf = (imgVerileri: JpegSayfa[]): Blob => {
  const enc = new TextEncoder();
  const parcalar: Uint8Array[] = [];
  let ofset = 0;

  const yazStr = (s: string) => {
    const b = enc.encode(s);
    parcalar.push(b);
    ofset += b.length;
  };
  const yazBin = (b: Uint8Array) => {
    parcalar.push(b);
    ofset += b.length;
  };

  const objOfsetler: number[] = [];
  const objBasla = (id: number) => {
    objOfsetler[id] = ofset;
    yazStr(`${id} 0 obj\n`);
  };

  yazStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const sayfaIds: number[] = [];

  for (let i = 0; i < imgVerileri.length; i++) {
    sayfaIds.push(3 + i * 3 + 2);
  }

  objBasla(1);
  yazStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  objBasla(2);
  yazStr(
    `<< /Type /Pages /Kids [${sayfaIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${sayfaIds.length} >>\nendobj\n`
  );

  imgVerileri.forEach((img, idx) => {
    const imgId = 3 + idx * 3;
    const contentId = imgId + 1;
    const pageId = imgId + 2;

    objBasla(imgId);
    yazStr(
      `<< /Type /XObject /Subtype /Image /Width ${img.w} /Height ${img.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`
    );
    yazBin(img.bytes);
    yazStr("\nendstream\nendobj\n");

    const icerik = `q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n`;
    objBasla(contentId);
    yazStr(`<< /Length ${icerik.length} >>\nstream\n${icerik}endstream\nendobj\n`);

    objBasla(pageId);
    yazStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  });

  const xrefOfset = ofset;
  const toplamObj = 3 + imgVerileri.length * 3;
  yazStr(`xref\n0 ${toplamObj}\n0000000000 65535 f \n`);
  for (let id = 1; id < toplamObj; id++) {
    yazStr(`${String(objOfsetler[id] || 0).padStart(10, "0")} 00000 n \n`);
  }
  yazStr(
    `trailer\n<< /Size ${toplamObj} /Root 1 0 R >>\nstartxref\n${xrefOfset}\n%%EOF`
  );

  return new Blob(parcalar as BlobPart[], { type: "application/pdf" });
};
