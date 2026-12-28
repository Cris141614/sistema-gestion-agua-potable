import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Agua Panalvia",
    short_name: "Agua Panalvia",
    description: "Gestión comunitaria de agua potable",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#fcf9ef",
    theme_color: "#044c6d",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
