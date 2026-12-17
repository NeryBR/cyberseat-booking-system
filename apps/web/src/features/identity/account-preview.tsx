"use client";
import { useState, useEffect } from "react";
import {
  UserRound,
  LogOut,
  ArrowUpRight,
  Gamepad2,
  Store,
  Ticket,
  Pencil,
  Monitor,
  Users,
  Trophy,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { readBookings } from "../booking/visits";
import "./identity.css";

const key = "cyberseat-profile-v1";
const games = ["CS2", "Dota 2", "Valorant", "PUBG", "Apex Legends", "Fortnite"];
type Profile = {
  signedOut: boolean;
  nick: string;
  owner: boolean;
  games: string[];
};
function read(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) || "null");
    if (typeof p?.nick === "string" && p.nick.trim() && Array.isArray(p.games))
      return {
        signedOut: p.signedOut === true,
        nick: p.nick.slice(0, 20),
        owner: p.owner === true,
        games: games.filter((g) => p.games.includes(g)),
      };
  } catch {}
  return null;
}
function SessionButton({ profile }: { profile: Profile }) {
  const [error, warn] = useState(false);
  const resume = profile.signedOut;
  return (
    <>
      <button
        className={resume ? "btn" : "btn soft"}
        onClick={() => {
          try {
            const current = read();
            if (!current || current.nick !== profile.nick) {
              location.reload();
              return;
            }
            localStorage.setItem(
              key,
              JSON.stringify({ ...current, signedOut: !resume }),
            );
            location.replace(resume ? "/profile" : "/login");
          } catch {
            warn(true);
          }
        }}
      >
        {resume ? (
          <>
            <UserRound size={17} />
            Войти как {profile.nick}
          </>
        ) : (
          <>
            <LogOut size={16} />
            Выйти
          </>
        )}
      </button>
      {error && <p role="alert">Проверь доступ к хранилищу браузера.</p>}
    </>
  );
}
function useProfile() {
  const [profile, set] = useState<Profile | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => set(read());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  return profile;
}
export function AccountLink() {
  const saved = useProfile();
  const p = saved?.signedOut ? null : saved;
  return (
    <a
      href={p ? "/profile" : "/login"}
      className="enter"
      aria-label={p ? "Мой профиль" : "Войти"}
    >
      <UserRound size={17} />
      <span>{p ? "Профиль" : "Войти"}</span>
    </a>
  );
}
export function AccountPreview({
  register,
  owner,
  city,
  profilePage,
}: {
  register: boolean;
  owner: boolean;
  city: string;
  profilePage: boolean;
}) {
  const p = useProfile();
  const [edit, change] = useState(false);
  if (p === undefined)
    return (
      <div className="cs-account" role="status">
        Загрузка профиля…
      </div>
    );
  if (p?.signedOut)
    return (
      <div className="cs-account cs-sign">
        <aside className="cs-cover" data-owner={p.owner}>
          <div className="cs-eyebrow">
            <img src="/mark.svg" width="30" alt="" />
            CYBERSEAT
          </div>
          <strong>
            До встречи <br />
            <span>в игре</span>
          </strong>
        </aside>
        <div className="cs-fields">
          <h1>Вход в CyberSeat</h1>
          <p>
            Ты вышел из профиля. В этом браузере можно снова войти без пароля.
            Брони доступны и без входа.
          </p>
          <SessionButton profile={p} />
          <a className="btn soft" href="/">
            На главную
          </a>
        </div>
      </div>
    );
  if (p && !edit)
    return <Dashboard profile={p} city={city} edit={() => change(true)} />;
  return (
    <Editor
      profile={p}
      owner={owner}
      register={register || profilePage}
      cancel={() => change(false)}
    />
  );
}
function Editor({
  profile,
  owner,
  register,
  cancel,
}: {
  profile: Profile | null;
  owner: boolean;
  register: boolean;
  cancel: () => void;
}) {
  const [club, setClub] = useState(profile?.owner ?? owner);
  const [error, warn] = useState("");
  const setup = register || !!profile;
  return (
    <div className="cs-account cs-sign">
      <aside className="cs-cover" data-owner={club}>
        <div className="cs-eyebrow">
          <img src="/mark.svg" width="30" alt="" /> CYBERSEAT &nbsp; / &nbsp;{" "}
          {club ? "CLUB" : "PLAYER"}
        </div>
        <strong>
          {club ? "Твой клуб." : "Твой ник."}
          <br />
          <span>{club ? "Твои правила." : "Твоя команда."}</span>
        </strong>
      </aside>
      <div className="cs-fields">
        <h1>
          {profile
            ? "Настройки профиля"
            : setup
              ? "Создай профиль"
              : "Вход в CyberSeat"}
        </h1>
        <p>
          Профиль доступен только в этом браузере. Вход по почте пока не
          подключён.
        </p>
        {setup ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const nick = String(data.get("nick") || "").trim();
              if (nick.length < 2) return warn("Введи хотя бы два символа.");
              try {
                localStorage.setItem(
                  key,
                  JSON.stringify({
                    nick,
                    owner: club,
                    games: data.getAll("game"),
                  }),
                );
                location.assign("/profile");
              } catch {
                warn("Разреши сохранение данных в браузере.");
              }
            }}
          >
            <div className="cs-roles">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={club === v}
                  onClick={() => setClub(v)}
                >
                  {v ? <Store size={17} /> : <Gamepad2 size={17} />}
                  {v ? "Владелец клуба" : "Игрок"}
                </button>
              ))}
            </div>
            <label>
              {club ? "Имя владельца" : "Никнейм"}
              <input
                name="nick"
                required
                maxLength={20}
                defaultValue={profile?.nick}
                placeholder={club ? "Твоё имя" : "Как тебя зовут в игре?"}
              />
            </label>
            <fieldset>
              <legend>Любимые игры</legend>
              {games.map((g) => (
                <label key={g}>
                  <input
                    type="checkbox"
                    name="game"
                    value={g}
                    defaultChecked={profile?.games.includes(g)}
                  />
                  <span>{g}</span>
                </label>
              ))}
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <button className="btn">
              {profile ? "Сохранить" : "Создать профиль"}
              <ArrowRight size={18} />
            </button>
            {profile && (
              <button type="button" className="btn soft" onClick={cancel}>
                Отмена
              </button>
            )}
          </form>
        ) : (
          <>
            <a className="btn" href="/register">
              Создать локальный профиль <ArrowRight size={18} />
            </a>
            <a className="btn soft" href="/bookings">
              Мои брони без входа
            </a>
          </>
        )}
      </div>
    </div>
  );
}
function Dashboard({
  profile,
  city,
  edit,
}: {
  profile: Profile;
  city: string;
  edit: () => void;
}) {
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const visits = readBookings()
    .filter((v) => !v.cancelled)
    .sort((a, b) => a.start - b.start);
  const next = visits.find((v) => v.end > now);
  const completed = visits.filter((v) => v.end <= now);
  const links = profile.owner
    ? ([
        ["Кабинет клуба", "/preview/owner", Store],
        ["Каталог клубов", "/clubs", Monitor],
      ] as const)
    : ([
        ["Собрать команду", "/players", Users],
        ["Турниры", "/tournaments", Trophy],
      ] as const);
  return (
    <div className="cs-account">
      <section className="cs-banner" data-owner={profile.owner}>
        <div className="cs-eyebrow">
          <Gamepad2 size={18} />
          {profile.owner ? "Владелец клуба" : "Профиль игрока"}
        </div>
        <h1>{profile.nick}</h1>
        <div className="cs-chips">
          <span>
            <MapPin size={15} />
            {city}
          </span>
          {profile.games.map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        <div className="cs-profile-actions">
          <button className="btn soft" onClick={edit}>
            <Pencil size={15} />
            Редактировать
          </button>
          <SessionButton profile={profile} />
        </div>
      </section>
      <div className="cs-panels">
        <section>
          <div className="cs-eyebrow">
            <Ticket size={18} />
            Ближайший сеанс
          </div>
          <h2>{next ? "Orbit Arena" : "Пока нет брони"}</h2>
          <p>
            {next
              ? new Date(next.start).toLocaleString("ru-RU", {
                  timeZone: "Asia/Almaty",
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                }) +
                " · Алматы · ПК " +
                next.seats.join(", ")
              : "Выбери время и места для следующей игры."}
          </p>
          <a className="btn" href={next ? "/bookings" : "/clubs"}>
            {next ? "Мои брони" : "Найти клуб"} <ArrowUpRight size={17} />
          </a>
        </section>
        <section>
          <div className="cs-eyebrow">
            <Monitor size={18} />
            История сеансов
          </div>
          <h2>
            {completed.length} <small>завершено</small>
          </h2>
          <p>Учитываются брони этого браузера.</p>
          <a className="btn soft" href="/bookings">
            Все брони <ArrowUpRight size={17} />
          </a>
        </section>
      </div>
      <div className="cs-panels">
        {links.map(([title, url, Icon]) => (
          <a key={url} href={url}>
            <Icon />
            {title}
            <ArrowUpRight size={18} />
          </a>
        ))}
      </div>
      <p>
        Локальный профиль · Данные доступны только на этом устройстве в текущем
        браузере.
      </p>
    </div>
  );
}
