import pages from "@/shared/shell/pages.json";
export default function sitemap() {
  return Object.keys(pages)
    .filter((p) => !/^\/(preview|profile|login|register|bookings|search)/.test(p))
    .map((p) => ({
      url: (process.env.SITE_URL || "http://localhost:3092") + p,
    }));
}
