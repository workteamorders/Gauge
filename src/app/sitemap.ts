import type { MetadataRoute } from "next";
import { origin } from "@config/brand";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/compare", "/alerts", "/methodology", "/risk"].map((p) => ({ url: `${origin}${p}` }));
}
