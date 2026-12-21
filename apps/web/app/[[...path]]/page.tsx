import { Review } from "@/features/owner/review";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Users, Trophy, Gamepad2, Home } from "lucide-react";
import { defaults, cities, valid } from "@cyberseat/search";
import { Booking } from "@/features/booking/booking";
import { Catalogue } from "@/features/catalogue/catalogue";
import { Start } from "@/features/home/start";
import {
  AccountLink,
  AccountPreview,
} from "@/features/identity/account-preview";
import { LegalDocument, legal } from "@/features/legal/document";
import docs from "@/features/legal/legal.json";
import Owner from "@/features/owner/owner";
import { Landing } from "@/features/teams/lobby";
import { Mates } from "@/features/teams/mates";
import { Cup } from "@/features/tournaments/cup";
import { CityPicker, Finder } from "@/shared/search/controls";
import { Frame, Brand } from "@/shared/shell/frame";
import pages from "@/shared/shell/pages.json";

type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const route = async (p: Props["params"]) =>
  "/" + ((await p).path || []).join("/");
export async function generateMetadata({ params, searchParams }: Props) {
  const path = await route(params),
    entry = pages[path as keyof typeof pages];
  if (!entry) return {};
  const kk = path.startsWith("/legal/") && (await searchParams).lang === "kk";
  const doc = docs[path.slice(7) as keyof typeof docs];
  const index = !/^\/(profile|search|login|register|bookings|preview)/.test(
    path,
  );
  return {
    title: kk ? doc.kk.title : entry[0],
    description: kk ? doc.kk.description : entry[1],
    alternates: { canonical: path + (kk ? "?lang=kk" : "") },
    robots: { index, follow: true },
  };
}
const links = [
  ["/", "Главная", Home],
  ["/clubs", "Клубы", Gamepad2],
  ["/players", "Тиммейты", Users],
  ["/tournaments", "Турниры", Trophy],
] as const;
const logo = <Brand />;
export default async function Page({ params, searchParams }: Props) {
  const path = await route(params);
  if (!Object.hasOwn(pages, path) || path === "/preview/club") notFound();
  const query = await searchParams;
  const get = (key: string) =>
    typeof query[key] === "string" ? query[key] : "";
  const city =
    path === "/club/orbit"
      ? "Алматы"
      : [get("city"), (await cookies()).get("squad_city")?.value || ""].find(
          (c) => cities.includes(c),
        ) || cities[0];
  const { today, ...base } = defaults();
  const filters = {
    city,
    q: get("q").slice(0, 120),
    date: get("date") || base.date,
    time: get("time") || base.time,
    duration: Number(get("duration") || base.duration),
    players: Number(
      get("players") || (path === "/club/orbit" ? 1 : base.players),
    ),
  };
  const ok = valid(filters);
  const current = ok ? filters : { ...base, city, q: filters.q };
  // Keep well-formed expired sessions visible so an old link cannot book defaults.
  const requested = Date.parse(filters.date + "T" + filters.time + ":00+05:00");
  const expired = !ok && requested <= Date.now() && valid(filters, requested - 1);
  const search = (
    <Finder
      today={today}
      options={{
        game: get("game").slice(0, 28),
        adjacent: get("adjacent") === "yes",
      }}
      initial={current}
    />
  );
  const nav = (mobile = false) =>
    links.map(([href, title, Icon]) => (
      <a
        href={href}
        key={href}
        className={
          (path === "/search" || path === "/club/orbit" ? "/clubs" : path) ===
          href
            ? "on"
            : ""
        }
        aria-current={
          (path === "/search" || path === "/club/orbit" ? "/clubs" : path) ===
          href
            ? "page"
            : undefined
        }
      >
        {mobile && <Icon size={21} />}
        {title}
        {(path === "/search" || path === "/club/orbit" ? "/clubs" : path) ===
          href && <span className="nav-line" aria-hidden="true" />}
      </a>
    ));
  const players = path === "/players",
    events = path === "/tournaments",
    home = path === "/",
    register = path === "/register";
  const doc = docs[path.slice(7) as keyof typeof docs],
    kk = get("lang") === "kk";

  return (
    <>
      <a className="skip" href="#content">
        К содержимому
      </a>
      <Frame city={city} path={path} account={<AccountLink />} />
      <main
        id="content"
        className={home || players ? "squad-home" : "squad-app"}
      >
        {home ? (
          <Start today={today} filters={current} />
        ) : players ? (
          <>
            <Landing today={today} initial={current} />
            <Mates />
          </>
        ) : events ? (
          <Cup />
        ) : path === "/club/orbit" || path === "/bookings" ? (
          <Booking
            filters={expired ? filters : current}
            historyOnly={path === "/bookings"}
            adjacentOnly={get("adjacent") === "yes"}
            game={get("game").slice(0, 28)}
            invalidLink={!ok && !expired}
          />
        ) : doc ? (
          <LegalDocument doc={doc} path={path} kk={kk} />
        ) : path === "/preview/owner" ? (
          <Owner />
        ) : path === "/preview/admin" ? (
          <Review />
        ) : register || path === "/login" || path === "/profile" ? (
          <AccountPreview
            city={city}
            register={register}
            owner={get("role") === "owner"}
          />
        ) : (
          <div className="wrap cs-discovery">
            <section className="block">
              <header className="cs-scout">
                <CityPicker city={city} />
                <h1>
                  {path === "/search" ? (
                    <>
                      Результаты <em>поиска</em>
                    </>
                  ) : (
                    <>
                      Найди <em>свой клуб</em>
                    </>
                  )}
                </h1>
                <p>Выбери время и проверь свободные места в зале.</p>
                <div aria-hidden="true" className="cs-signal">
                  <i />
                  <img src="/mark.svg" alt="" />
                </div>
              </header>
              {search}
              {!ok && (
                <p role="alert" className="controls-warning">
                  Параметры сброшены. Проверь дату и время начала.
                </p>
              )}
              {current.q && (
                <p className="cs-filter-label">По запросу «{current.q}»</p>
              )}
              <Catalogue
                filters={current}
                adjacent={get("adjacent") === "yes"}
                game={get("game").slice(0, 28)}
              />
            </section>
          </div>
        )}
      </main>
      <footer className="wrap foot">
        {logo}
        <div className="foot-links">
          <a href="/preview/owner">Кабинет клуба</a>
          <a href="/preview/admin">Модерация</a>
          <a href="/bookings">Мои брони</a>
          {legal.map(([slug, name]) => (
            <a href={"/legal/" + slug} key={slug}>
              {name}
            </a>
          ))}
        </div>
      </footer>
      <nav id="bottom">{nav(true)}</nav>
    </>
  );
}
