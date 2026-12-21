"use client";
import { useState, useEffect } from "react";
import {
  UserRound,
  LogOut,
  ChevronRight,
  Camera,
  Crosshair,
  Mountain,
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
import { ProfileEditor } from "./profile-editor";
import { VisitCard } from "./visit-card";
import { Appearance, Avatar, coverUrl, isCustom } from "./appearance";
import "./dashboard.css";
import { GameAccounts } from "./game-accounts";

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
  if (p)
    return (
      <ProfileEditor
        key={p.id}
        profile={p}
        city={city}
        cancel={() => change(null)}
      />
    );
  return <AuthForm owner={owner} register={register} />;
}
function AuthForm({
  owner,
  register: setup,
}: {
  owner: boolean;
  register: boolean;
}) {
  const [club, setClub] = useState(owner);
  const [error, warn] = useState("");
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
        <h1>{setup ? "Создай профиль" : "Вход в CyberSeat"}</h1>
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
                const message = saveProfile(null, data);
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

                placeholder={club ? "Твоё имя" : "Как тебя зовут в игре?"}
              />
            </label>
            <fieldset>
              <legend>Любимые игры</legend>
              {games.map((g) => (
                <label key={g}>
                  <input type="checkbox" name="game" value={g} />
                  <span>{g}</span>
                </label>
              ))}
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <button className="btn">
              Создать профиль
              <ArrowRight size={18} />
            </button>
            <a className="btn soft" href="/login">
              Уже есть профиль? Войти
            </a>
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

  const [custom, customize] = useState(false);
  const visits = readBookings();
  const completed = visits.filter((v) => !v.cancelled && v.end <= now);
  const links = profile.owner
    ? ([
        ["Кабинет клуба", "/preview/owner", Store],
        ["Каталог клубов", "/clubs", Monitor],
      ] as const)
    : ([
        ["Собрать команду", "/players", Users],
        ["Турниры", "/tournaments", Trophy],
      ] as const);
  const logos: Record<string, string> = {
    "Dota 2": "dota2",
    Valorant: "valorant",
    PUBG: "pubg",
    Fortnite: "fortnite",
  };
  return (
    <div className="cs-account player-page">
      <section className="cs-banner">
        <div
          className={
            "player-cover" + (isCustom(profile.cover) ? " custom-cover" : "")
          }
          style={{ backgroundImage: coverUrl(profile.cover) }}
        />
        <div className="player-line">
          <Avatar src={profile.avatar} />
          <div className="player-title">
            <h1>{profile.nick}</h1>
            <div>
              <MapPin size={16} />
              {city}
              <i />
              {profile.owner ? "Владелец клуба" : "Игрок"}
            </div>
          </div>
          <div className="cs-profile-actions">
            <button className="btn soft" onClick={edit}>
              <Pencil size={16} />
              Редактировать
            </button>
            <SessionButton profile={profile} />
          </div>
        </div>
        <button
          className="player-camera"
          title="Аватар и обложка"
          aria-label="Аватар и обложка"
          onClick={() => customize(true)}
        >
          <Camera size={19} />
        </button>
        {profile.bio && <p className="player-bio">{profile.bio}</p>}
      </section>
      {custom && (
        <Appearance
          key={profile.id}
          profile={profile}
          close={() => customize(false)}
        />
      )}
      <div className="player-layout">
        <div className="player-primary">
          <VisitCard visits={visits} now={now} />
          {!profile.owner && <GameAccounts key={profile.id} id={profile.id} />}
        </div>
        <aside className="player-side">
          <section>
            <div className="player-heading">
              <h2>Мои игры</h2>
              <button aria-label="Настроить игры" onClick={edit}>
                <Pencil size={16} />
              </button>
            </div>
            {profile.games.length ? (
              <ul>
                {profile.games.map((g) => (
                  <li key={g}>
                    {logos[g] ? (
                      <img src={"/games/" + logos[g] + ".svg"} alt="" />
                    ) : g === "CS2" ? (
                      <Crosshair size={18} />
                    ) : (
                      <Mountain size={18} />
                    )}
                    {g === "CS2" ? "Counter-Strike 2" : g}
                  </li>
                ))}
              </ul>
            ) : (
              <button className="choose-games" onClick={edit}>
                Выбрать игры
              </button>
            )}
          </section>
          <nav aria-label="Разделы профиля">
            <a href="/bookings">
              <Ticket />
              Мои брони
              <ChevronRight />
            </a>
            {links.map(([name, url, Icon]) => (
              <a key={name} href={url}>
                <Icon />
                {name}
                <ChevronRight />
              </a>
            ))}
          </nav>
        </aside>
      </div>
      <div className="player-foot">
        Завершено сеансов · {completed.length}
        <span>Профиль сохранён в этом браузере</span>
      </div>
    </div>
  );
}
