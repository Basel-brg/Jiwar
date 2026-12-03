import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "جوار · Jiwar — الشراء الجماعي للحي",
    short_name: "جوار",
    description:
      "سوا بالحي.. السعر أرخص — منصة شراء جماعي للأحياء: يفتح ساكن حملة لسلعة من مورّد موثّق قانونياً، وكلما انضم جار نزل السعر للجميع.",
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
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
