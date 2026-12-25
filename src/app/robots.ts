import type { MetadataRoute } from "next";
import { indexable, origin } from "@config/brand";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return indexable
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/styleguide", "/api/"] }, sitemap: `${origin}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}
