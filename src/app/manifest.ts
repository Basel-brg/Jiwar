import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "جِوار · Jiwar — الجمعية الذكية للأحياء",
    short_name: "جِوار",
    description:
      "منصة الشراء الجماعي للأحياء بتسعير الجملة اللحظي من مورّدين موثّقين قانونياً",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#1B4D3E",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
