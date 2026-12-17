export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/preview/"] },
    sitemap: (process.env.SITE_URL || "http://localhost:3092") + "/sitemap.xml",
  };
}
