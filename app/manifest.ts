import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DJ's Details",
    short_name: "DJ's Details",
    description: "Mobile car detailing in Needham & Greater Boston.",
    start_url: "/",
    display: "standalone",
    background_color: "#11100e",
    theme_color: "#11100e",
    icons: [{ src: "/favicon.png", sizes: "1254x1254", type: "image/png" }],
  };
}
