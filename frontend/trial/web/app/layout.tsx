import { PendingRoute } from "./atmosphere";
import "./base.css";
import "./site.css";
import "./controls.css";
import "./clubs.css";
import "./legal.css";
import "./tailwind.css";
import "./motion.css";
import "./squad.css";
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
import "./hall.css";
import "./deck.css"; import "./orbit.css";
