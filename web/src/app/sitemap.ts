import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`,           changeFrequency: "weekly",  priority: 1.0 },
    { url: `${SITE_URL}/playlists/`, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${SITE_URL}/contact/`,   changeFrequency: "monthly", priority: 0.5 },
  ];
}


