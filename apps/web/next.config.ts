import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  async redirects() {
    return [
      ...["/index.html", "/index", "/venues", "/events"].map((source) => ({
        source,
        destination:
          source === "/venues"
            ? "/clubs"
            : source === "/events"
              ? "/tournaments"
              : "/",
        permanent: true,
      })),
      ...["/owner", "/account", "/admin"].map((source) => ({
        source,
        destination: "/login",
        permanent: false,
      })),
    ];
  },
};
export default config;
