import pages from "./pages.json";
export default function sitemap() {
  return Object.keys(pages)
    .filter((p) => !/^\/(preview|login|register|search)/.test(p))
    .map((p) => ({
      url: (process.env.SITE_URL || "http://localhost:3090") + p,
    }));
}
