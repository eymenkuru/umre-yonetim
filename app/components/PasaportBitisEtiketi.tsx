"use client";

import React from "react";
import { pasaportSureUyarisi } from "../lib/pasaportSuresi";
import type { TurPaketi } from "./TurHesaplayici";

/** "Pas. Bitiş" alan adı; pasaportun süresi tura yetmiyorsa kırmızı uyarıya döner */
export default function PasaportBitisEtiketi({
  bitis,
  tur,
}: {
  bitis?: string;
  tur?: TurPaketi;
}) {
  const uyari = pasaportSureUyarisi(bitis, tur);
  if (!uyari) return <>Pas. Bitiş</>;
  return <span className="font-bold text-red-600 truncate">Bitiş: {uyari}</span>;
}
