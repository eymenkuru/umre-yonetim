"use client";

import React from "react";

export const IKON_ARKA_PLANLARI = [
  { id: "obsidyen", ad: "Obsidyen Siyah", bg: "#141416", border: "#27272A" },
  { id: "antrasit", ad: "Koyu Antrasit", bg: "#27272A", border: "#3F3F46" },
  { id: "zumrut", ad: "Derin Zümrüt", bg: "#064E3B", border: "#047857" },
  { id: "lacivert", ad: "Gece Laciverti", bg: "#0F172A", border: "#1E293B" },
  { id: "krem", ad: "Fildişi / Beyaz", bg: "#FAF8F5", border: "#E7E5E4" },
  { id: "bordo", ad: "Hicaz Bordosu", bg: "#450A0A", border: "#7F1D1D" },
] as const;

export const IKON_RENKLERI = [
  { id: "altin", ad: "Klasik Altın", hex: "#DFB468" },
  { id: "parlak-altin", ad: "Parlak Altın", hex: "#F5D08A" },
  { id: "beyaz", ad: "Saf Beyaz", hex: "#FFFFFF" },
  { id: "zumrut", ad: "Zümrüt Yeşili", hex: "#34D399" },
  { id: "gumus", ad: "Platin Gümüş", hex: "#D4D4D8" },
  { id: "siyah", ad: "Koyu Siyah", hex: "#141416" },
] as const;

interface Props {
  arkaPlanId?: string;
  ikonRenkId?: string;
  boyutSinifi?: string;
  svgBoyutSinifi?: string;
  onClick?: () => void;
}

export default function UygulamaIkonu({
  arkaPlanId = "obsidyen",
  ikonRenkId = "altin",
  boyutSinifi = "w-14 h-14 rounded-2xl",
  svgBoyutSinifi = "w-9 h-9",
  onClick,
}: Props) {
  const seciliBg =
    IKON_ARKA_PLANLARI.find((b) => b.id === arkaPlanId) || IKON_ARKA_PLANLARI[0];
  const seciliRenk =
    IKON_RENKLERI.find((r) => r.id === ikonRenkId) || IKON_RENKLERI[0];

  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: seciliBg.bg,
        borderColor: seciliBg.border,
        color: seciliRenk.hex,
      }}
      className={`border shadow-md flex items-center justify-center shrink-0 select-none transition-all duration-300 ${
        onClick ? "cursor-pointer active:scale-95" : ""
      } ${boyutSinifi}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="-1.21 110.31 115.35 115.35"
        role="img"
        aria-label="Nurusiyah Turizm"
        className={`fill-current transition-colors duration-300 ${svgBoyutSinifi}`}
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M79.431,201.931C80.505,199.470 83.015,197.613 84.747,195.575C86.558,193.444 87.988,190.976 89.392,188.567C96.117,177.031 95.129,163.358 88.770,151.968C86.487,147.878 83.487,141.944 78.495,140.824C74.493,142.081 70.805,150.905 68.347,154.344C61.674,163.676 55.121,173.082 48.506,182.459C46.125,185.834 43.390,188.965 41.147,192.435C37.161,198.602 31.671,210.674 22.293,205.937C18.719,204.131 16.167,200.623 14.119,197.293C6.027,184.140 4.430,166.281 10.165,151.825C13.071,144.500 18.193,138.702 23.715,133.205C28.509,128.432 36.696,121.606 42.410,128.639C43.621,130.129 45.078,132.301 45.281,134.174C44.172,135.906 33.377,140.954 30.326,143.756C19.595,153.610 16.886,170.461 21.524,183.810C22.345,186.173 23.525,189.916 25.663,191.272C28.449,190.678 34.657,180.643 36.542,177.868C41.944,169.920 47.674,162.223 53.152,154.338C56.595,149.383 59.638,144.310 63.355,139.529C65.791,136.394 70.045,128.441 72.578,126.508C73.695,125.656 75.059,125.314 76.450,125.411C82.420,125.829 87.625,131.450 91.574,135.422C94.374,138.238 97.250,141.143 99.370,144.523C101.155,147.368 102.195,150.537 103.265,153.697C107.392,165.881 107.106,177.607 102.664,189.649C101.693,192.281 100.650,194.875 99.199,197.286C97.059,200.842 89.516,210.183 85.364,210.571C82.979,209.071 79.714,204.850 79.431,201.931Z"
        />
      </svg>
    </div>
  );
}