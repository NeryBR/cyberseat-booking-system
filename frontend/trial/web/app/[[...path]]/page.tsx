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
import { Toolbar, Finder } from "../controls";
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
  const index = !/^\/(search|login|register|preview)/.test(path);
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
const logo = (
  <a className="logo" href="/">
    <img src="/mark.svg" className="logomark" alt="" />
    <b>CYBERSEAT</b>
  </a>
);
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
    [get("city"), (await cookies()).get("cs_city")?.value || ""].find((c) =>
      cities.includes(c),
    ) || cities[0];
  const { today, ...base } = defaults();
  const filters = {
    city,
    q: get("q").slice(0, 120),
    date: get("date") || base.date,
    time: get("time") || base.time,
    duration: Number(get("duration") || base.duration),
    players: Number(get("players") || base.players),
  };
  const ok = valid(filters);
  const search = (
    <Finder
      today={today}
      initial={ok ? filters : { ...base, city, q: filters.q }}
    />
  );
  const nav = (mobile = false) =>
    links.map(([href, title, Icon]) => (
      <a
        href={href}
        key={href}
        className={path === href ? "on" : ""}
        aria-current={path === href ? "page" : undefined}
      >
        {mobile && <Icon size={21} />}
        {title}
      </a>
    ));
  const players = path === "/players",
    events = path === "/tournaments",
    home = path === "/",
    register = path === "/register";
  const doc = docs[path.slice(7) as keyof typeof docs],
    kk = get("lang") === "kk",
    copy = kk ? doc?.kk : doc;
  const Empty = players ? Users : events ? Trophy : Gamepad2;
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
      <header id="header">
        <div className="wrap bar">
          {logo}
          <nav className="nav">{nav()}</nav>
          <div className="actions">
            <Toolbar city={city} />
            <a className="login" aria-label="Войти" href="/login">
              <UserRound size={19} />
              <span>Войти</span>
            </a>
          </div>
        </div>
      </header>
      <main id="content">
        {home && (
          <div className="hero first">
            <picture>
              <source media="(max-width:790px)" srcSet="/compact.webp" />
              <img
                className="cover-hero"
                src="/hero.webp"
                alt=""
                fetchPriority="high"
                width="2002"
                height="786"
              />
            </picture>
            <div className="wrap">
              <div className="hero-in">
                <a className="online" href="/players">
                  <Users size={16} /> Поиск тиммейтов <ArrowUpRight size={15} />
                </a>
                <h1 className="headline">
                  Собери{" "}
                  <span>
                    своих
                    <i />
                  </span>
                </h1>
                <p className="description">
                  Выбери клуб, найди тиммейтов
                  <br />и забронируй места рядом.
                </p>
              </div>
              {search}
            </div>
          </div>
        )}
        {copy ? (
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
              {home ? (
                <div className="section-head">
                  <h2>Клубы рядом</h2>
                  <a className="more" href="/clubs">
                    Все клубы <ArrowUpRight size={16} />
                  </a>
                </div>
              ) : (
                <>
                  <h1 className="mb-6">{heading}</h1>
                  {!events && !players && search}
                  <p className="muted py-5">
                    {city}
                    {filters.q && " · «" + filters.q + "»"}
                    {!ok && " · Проверь дату и параметры поиска"}
                  </p>
                </>
              )}
              <div className="blank">
                <span className="empty-art">
                  <Empty size={30} />
                </span>
                <div>
                  <h3>
                    {players
                      ? "Пока нет объявлений"
                      : events
                        ? "Открытых турниров пока нет"
                        : "В этом городе пока нет клубов"}
                  </h3>
                  <p>
                    {players
                      ? "Здесь появятся игроки, которые ищут команду в своём клубе."
                      : events
                        ? "Здесь появятся турниры клубов города."
                        : "Клуб появится в каталоге после проверки заявки."}
                  </p>
                </div>
                <a
                  className="btn soft"
                  href={players || events ? "/clubs" : "/preview/owner"}
                >
                  {players || events ? "К клубам" : "Добавить клуб"}
                </a>
              </div>
              {home && (
                <div className="discover">
                  <a href="/players">
                    <Users />
                    Найти тиммейтов
                    <ArrowUpRight />
                  </a>
                  <a href="/tournaments">
                    <Trophy />
                    Турниры
                    <ArrowUpRight />
                  </a>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <footer className="wrap foot">
        {logo}
        <div className="foot-links">
          <a href="/preview/owner">Предпросмотр клуба</a>
          <a href="/preview/admin">Макет модерации</a>
          <a href="/register?role=owner">Клубам</a>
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
