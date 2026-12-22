import type { MetadataRoute } from "next";

import { absoluteUrl } from "../lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/login",
          "/register",
          "/auth",
          "/design/",
          "/share/",
          "/services",
          "/cart",
          "/checkout",
          "/payment/",
          "/coming-soon",
          "/api-docs",
          "/original_album_cd",
          "/original_album_cd/",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
