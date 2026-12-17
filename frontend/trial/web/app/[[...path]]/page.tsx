import { Booking } from "../booking";
import { Cup } from "../cup";
import { Mates } from "../mates";
import { Start, Catalogue } from "../orbit";
import { Frame, Landing, Banner, Brand } from "../squad";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import {
  Users,
  UserRound,
  Trophy,
  Gamepad2,
  ArrowUpRight,
  Home,
} from "lucide-react";
import pages from "../pages.json";
import docs from "../legal.json";
import { defaults, cities, valid } from "../../../shared/search";
import { Finder } from "../controls";
import Owner from "../owner";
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
  const index = !/^\/(search|login|register|bookings|preview)/.test(path);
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
const legal = [
  ["offer", "Оферта"],
  ["terms", "Условия"],
  ["privacy", "Конфиденциальность"],
  ["cookies", "Cookie"],
];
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
  const search = (
    <Finder
      today={today}
      options={{
        game: get("game").slice(0, 28),
        adjacent: get("adjacent") === "yes",
      }}
      initial={ok ? filters : { ...base, city, q: filters.q }}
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
    kk = get("lang") === "kk",
    copy = kk ? doc?.kk : doc;

  const heading = players
    ? "Поиск тиммейтов"
    : events
      ? "Турниры"
      : path === "/search"
        ? "Результаты поиска"
        : "Компьютерные клубы";
  return (
    <>
      <a className="skip" href="#content">
        К содержимому
      </a>
      <Frame city={city} path={path} />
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
          <Booking filters={current} historyOnly={path === "/bookings"} />
        ) : copy ? (
          <div className="wrap legal-layout">
            <nav className="legal-nav">
              {legal.map(([slug]) => (
                <a key={slug} href={"/legal/" + slug + (kk ? "?lang=kk" : "")}>
                  {
                    (kk
                      ? docs[slug as keyof typeof docs].kk
                      : docs[slug as keyof typeof docs]
                    ).title
                  }
                </a>
              ))}
            </nav>
            <article lang={kk ? "kk" : "ru"} className="legal-copy grid gap-6">
              <a className="inline" href={path + (kk ? "" : "?lang=kk")}>
                {kk ? "Русский" : "Қазақша"}
              </a>
              <h1>{copy.title}</h1>
              <p>
                {kk ? "Жоба" : "Проект документа"} · {doc.version}
              </p>
              {copy.sections.map(([title, p]) => (
                <section key={title}>
                  <h2>{title}</h2>
                  <p className="muted">{p}</p>
                </section>
              ))}
            </article>
          </div>
        ) : path === "/preview/owner" ? (
          <Owner />
        ) : path === "/preview/admin" ? (
          <div className="wrap panel slim">
            <h1>Модерация</h1>
            <p>Предпросмотр очереди. Заявок нет.</p>
          </div>
        ) : register || path === "/login" ? (
          <div className="wrap panel slim">
            <h1>{register ? "Регистрация" : "Вход"}</h1>
            <p>Предпросмотр. Авторизация ещё не подключена.</p>
            <div className="formgrid">
              {register && (
                <div className="pick">
                  {["Игрок", "Владелец клуба"].map((r, i) => (
                    <label key={r}>
                      <input
                        type="radio"
                        name="role"
                        defaultChecked={i === Number(get("role") === "owner")}
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              )}
              <label>
                Почта
                <input disabled type="email" />
              </label>
              <label>
                Пароль
                <input disabled type="password" />
              </label>
              <button disabled className="btn">
                {register ? "Создать аккаунт" : "Войти"}
              </button>
              <a className="inline" href={register ? "/login" : "/register"}>
                {register ? "Уже есть аккаунт" : "Регистрация"}
              </a>
            </div>
          </div>
        ) : (
          <div className="wrap">
            <section className="block">
              <Banner title={heading} path={path} />
              {!events && !players && search}
              <p className="muted py-5">
                {city}
                {get("game") && " · " + get("game").slice(0, 28)}
                {get("adjacent") === "yes" &&
                  filters.players > 1 &&
                  " · Соседние ПК"}
                {filters.q && " · «" + filters.q + "»"}
                {!ok && " · Проверь дату и параметры поиска"}
              </p>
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
