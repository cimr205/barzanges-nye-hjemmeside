import type { MetadataRoute } from "next";
import { products } from "@/lib/catalog";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/` },
    { url: `${site.url}/find` },
    { url: `${site.url}/produkter` },
    ...products.map((p) => ({ url: `${site.url}/produkter/${p.slug}` })),
  ];
}
