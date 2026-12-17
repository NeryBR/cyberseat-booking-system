import { PendingRoute } from "@/shared/shell/pending-route";
import "@/shared/styles/base.css";
import "@/shared/styles/site.css";
import "@/shared/search/controls.css";
import "@/features/catalogue/clubs.css";
import "@/features/legal/legal.css";
import "@/shared/styles/tailwind.css";
import "@/shared/styles/motion.css";
import "@/shared/shell/squad.css";
import "@/scenes/hall/hall.css";
import "@/features/home/deck.css";
import "@/features/catalogue/orbit.css";
import "@/shared/search/discovery.css";

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3092"),
  icons: { icon: "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <style>{"@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}"}</style>
      </head>
      <body>
        {children}
        <PendingRoute />
      </body>
    </html>
  );
}
