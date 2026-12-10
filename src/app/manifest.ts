import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GUARDIAN — Anti-Bullying & Community Protection",
    short_name: "GUARDIAN",
    description:
      "Platform pencegahan perundungan, SOS anti-paksaan, siaga komunitas terdekat, pelaporan rahasia, dan pendampingan pemulihan.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff9f0",
    theme_color: "#426477",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Quick SOS",
        short_name: "SOS",
        description: "Buka langsung konsol darurat & mode siaga GUARDIAN",
        url: "/sos?trigger=quick",
      },
      {
        name: "Lapor Rahasia",
        short_name: "Lapor",
        description: "Buat laporan insiden anonim atau rahasia",
        url: "/report",
      },
    ],
  };
}
