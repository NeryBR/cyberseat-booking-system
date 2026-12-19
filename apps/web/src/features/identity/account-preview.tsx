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

import {
  read,
  games,
  signIn,
  signOut,
  saveProfile,
  type Profile,
} from "./profiles";
function SessionButton({ profile }: { profile: Profile }) {
  const [error, warn] = useState(false);
  return (
    <>
      <button
        className="btn soft"
        onClick={() => {
          try {
            signOut(profile.id);
            location.replace("/login");
          } catch {
            warn(true);
          }
        }}
      >
        <LogOut size={16} />
        Выйти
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
  const p = useProfile();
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
}: {
  register: boolean;
  owner: boolean;
  city: string;
}) {
  const p = useProfile();
  const [edit, change] = useState<string | null>(null);
  if (p === undefined)
    return (
      <div className="cs-account" role="status">
        Загрузка профиля…
      </div>
    );
  if (p && edit !== p.id)
    return <Dashboard profile={p} city={city} edit={() => change(p.id)} />;
  return (
    <Editor
      profile={p}
      owner={owner}
      register={register}
      key={p?.id ?? "guest"}
      cancel={() => change(null)}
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
          {setup
            ? "Локальный профиль хранится в этом браузере. Используй уникальный ник."
            : "Введи ник профиля, созданного в этом браузере. В демоверсии пароль не требуется."}
        </p>
        {setup ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              data.set("owner", String(club));
              try {
                const message = saveProfile(profile, data);
                if (message) return warn(message);
                location.replace("/profile");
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
            {!profile && (
              <a className="btn soft" href="/login">
                Уже есть профиль? Войти
              </a>
            )}
          </form>
        ) : (
          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                if (
                  !signIn(
                    String(new FormData(e.currentTarget).get("nick") || ""),
                  )
                )
                  return warn(
                    "Профиль не найден в этом браузере. Проверь ник или создай профиль.",
                  );
                location.replace("/profile");
              } catch {
                warn("Проверь доступ к хранилищу браузера.");
              }
            }}
          >
            <label>
              Никнейм
              <input
                name="nick"
                autoComplete="off"
                required
                maxLength={20}
                placeholder="Введи свой ник"
                onChange={() => warn("")}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="btn" type="submit">
              Войти <ArrowRight size={18} />
            </button>
            <a className="btn soft" href="/register">
              Создать профиль
            </a>
          </form>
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
          <p>Учитываются брони этого профиля.</p>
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
