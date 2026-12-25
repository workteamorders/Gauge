import type { MetadataRoute } from "next";
import { origin } from "@config/brand";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/bandingkan", "/alert", "/metodologi", "/risiko"].map((p) => ({ url: `${origin}${p}` }));
}
