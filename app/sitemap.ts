import type { MetadataRoute } from "next";
import { beforeAfter, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
      images: [
        `${site.url}/images/hero.jpg`,
        `${site.url}/images/profile-real.jpg`,
        ...beforeAfter.flatMap((p) => [`${site.url}${p.before}`, `${site.url}${p.after}`]),
      ],
    },
  ];
}
