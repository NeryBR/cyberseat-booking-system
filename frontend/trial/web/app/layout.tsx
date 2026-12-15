import "./base.css";
import "./site.css";
import "./controls.css";
import "./clubs.css";
import "./legal.css";
import "./tailwind.css";
export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3090"),
  icons: { icon: "/mark.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
