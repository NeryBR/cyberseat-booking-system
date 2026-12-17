"use client";
import { useState, useRef, useEffect } from "react";

import { Toolbar, Finder } from "./controls";
import { type Filters } from "../../shared/search";
import {
  ArrowUpRight,
  Check,
  Copy,
  Crown,
  Gamepad2,
  Link2,
  PencilLine,
  Plus,
  Trash2,
  Ticket,
  Monitor,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";

const tabs = [
  ["/", "Главная", Gamepad2],
  ["/clubs", "Клубы", Monitor],
  ["/players", "Тиммейты", Users],
  ["/tournaments", "Турниры", Trophy],
] as const;
export function Brand() {
  return (
    <a className="word" href="/" aria-label="CyberSeat">
      <img src="/mark.svg" alt="" />
      <b>
        CYBER<span>SEAT</span>
      </b>
    </a>
  );
}
export function Frame({ city, path }: { city: string; path: string }) {
  return (
    <header id="header">
      <Brand />
      <nav className="dock">
        {tabs.map(([href, label, Icon]) => (
          <a
            key={href}
            href={href}
            aria-current={
              (path === "/search" || path === "/club/orbit"
                ? "/clubs"
                : path) === href
                ? "page"
                : undefined
            }
          >
            <Icon size={17} />
            {label}
          </a>
        ))}
      </nav>
      <div className="actions">
        <Toolbar city={city} />
        <a
          className="tickets"
          aria-current={path === "/bookings" ? "page" : undefined}
          href="/bookings"
          title="Мои брони"
          aria-label="Мои брони"
        >
          <Ticket size={20} />
          <span>Мои брони</span>
        </a>
        <a href="/login" className="enter" aria-label="Войти">
          <UserRound size={17} />
          <span>Войти</span>
        </a>
      </div>
    </header>
  );
}
export function Banner({ title, path }: { title: string; path: string }) {
  return (
    <div className="banner">
      <a href="/">Лобби</a>
      <span> / </span>
      {path === "/search" || path === "/club/orbit" ? "Поиск" : title}
      <h1>{title}</h1>
    </div>
  );
}

const empty = ["", "", "Ты", "", ""];
const seats = [1, 2, 0, 3, 4];
const prefix = "squad-v1:";
function read(id: string): string[] | null {
  try {
    const a = JSON.parse(localStorage.getItem(prefix + id) || "null");
    return Array.isArray(a) &&
      a.length === 5 &&
      a.every((v) => typeof v === "string" && v.length <= 18) &&
      a[2]
      ? a
      : null;
  } catch {
    return null;
  }
}
export function Landing({
  today,
  initial,
}: {
  today: string;
  initial: Filters;
}) {
  const [members, update] = useState(empty),
    [room, setRoom] = useState(""),
    [game, setGame] = useState(""),
    [near, toggle] = useState(true);
  const [slot, edit] = useState(-1),
    [name, type] = useState(""),
    [copied, mark] = useState(false),
    [error, report] = useState("");

  const [guest, visit] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null);
  const size = members.filter(Boolean).length;
  function show(i: number, team = members) {
    edit(i);
    type(team[i] || "");
    mark(false);
    report("");
    dialog.current?.showModal();
    requestAnimationFrame(() => field.current?.select());
  }
  useEffect(() => {
    const qs = new URLSearchParams(location.search);
    setGame((qs.get("game") || "").slice(0, 28));
    if (qs.has("players")) toggle(qs.has("adjacent"));
    const invite = location.hash.slice(1).match(/^join=([a-f0-9-]{36})$/)?.[1];
    let key = invite || sessionStorage.getItem("lobby") || crypto.randomUUID();
    let team = read(key);
    if (invite && !team) {
      report("Ссылка доступна только в браузере, где создано лобби.");
      key = crypto.randomUUID();
    }
    if (invite && team) sessionStorage.setItem("guest", key);
    visit(sessionStorage.getItem("guest") === key);
    sessionStorage.setItem("lobby", key);
    setRoom(key);
    if (team) update(team);
    else localStorage.setItem(prefix + key, JSON.stringify(empty));
    if (invite && team) {
      visit(true);
      const i = team.findIndex((v) => !v);
      if (i !== -1) show(i, team);
      else report("В команде уже пять игроков.");
    }
    function changed(e: StorageEvent) {
      if (e.key === prefix + key) update(read(key) || empty);
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  useEffect(() => {
    const add = (event: Event) => {
      const nick = String((event as CustomEvent).detail || "")
        .trim()
        .slice(0, 18);
      const team = read(room) || members;
      if (!nick || !room) return;
      if (team.some((n) => n.toLowerCase() === nick.toLowerCase()))
        return report("Этот игрок уже в составе.");
      const free = team.indexOf("");
      if (free < 0)
        return report("Все пять мест заняты. Освободи слот в команде.");
      const next = team.map((v, i) => (i === free ? nick : v));
      localStorage.setItem(prefix + room, JSON.stringify(next));
      update(next);
      window.dispatchEvent(new Event("squad-changed"));
      report(nick + " добавлен в команду");
    };
    window.addEventListener("squad-add", add);
    return () => window.removeEventListener("squad-add", add);
  }, [room, members]);
  function save(value: string) {
    const team = read(room) || members;
    if (
      team[slot] !== members[slot] ||
      (team[slot] !== "" && guest && slot === 2)
    ) {
      report("Состав изменился. Выбери место ещё раз.");
      update(team);
      return;
    }
    if (
      value &&
      team.some((v, i) => i !== slot && v.toLowerCase() === value.toLowerCase())
    ) {
      report("Этот ник уже в команде.");
      return;
    }
    const next = team.map((v, i) => (i === slot ? value : v));
    if (room) localStorage.setItem(prefix + room, JSON.stringify(next));
    update(next);
    window.dispatchEvent(new Event("squad-changed"));
    dialog.current?.close();
    if (guest)
      history.replaceState(null, "", location.pathname + location.search);
  }
  const url = room ? location.origin + "/players#join=" + room : "";
  return (
    <div className="stage team-stage">
      <div className="summit" />
      <div className="floor-grid" />
      <div className="lobby-title">
        <div>
          <h1>
            Собери <em>своих</em>
          </h1>
          <p>Найди места рядом для всей команды</p>
        </div>
        <button
          type="button"
          className="share"
          aria-label="Пригласить по ссылке"
          onClick={() => show(-1)}
        >
          <Link2 size={18} />
          Пригласить<span> по ссылке</span>
        </button>
      </div>
      <div className="lineup" aria-label="Состав команды">
        {members.map((nick, i) => (
          <button
            key={i}
            className={
              "player p" +
              i +
              (nick ? " filled" : "") +
              (i === 2 ? " captain" : "")
            }
            onClick={() => show(i)}
            disabled={guest && i === 2}
            aria-label={nick ? "Игрок " + nick : "Добавить игрока " + seats[i]}
          >
            <span className="backplate" />
            <span className="slot-inner">
              <span className="slot-top">
                {i === 2 ? (
                  <>
                    <Crown size={15} />
                    Капитан
                  </>
                ) : (
                  <>0{seats[i]}</>
                )}
              </span>
              {nick ? (
                <>
                  {i === 2 ? (
                    <span className="portrait" />
                  ) : (
                    <span className="initials" key={nick}>
                      {nick.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="nick">
                    <b>
                      {i === 2 && guest && nick === "Ты" ? "Капитан" : nick}
                    </b>
                    {!guest && <PencilLine size={14} />}
                  </span>
                </>
              ) : (
                <>
                  <span className="add">
                    <Plus strokeWidth={1.6} />
                  </span>
                  <span className="invite-text">Добавить</span>
                </>
              )}
            </span>
            <span className="platform" />
          </button>
        ))}
      </div>
      <div className="configuration">
        <div className="status-row">
          <div className="party-count" aria-live="polite">
            <Users size={18} />
            <strong>
              {size} <span>/ 5</span>
            </strong>
            <i>
              {seats.map((_, i) => (
                <b key={i} className={i < size ? "hot" : ""} />
              ))}
            </i>
          </div>
          <button
            type="button"
            className="adjacent"
            role="switch"
            aria-checked={near}
            onClick={() => toggle(!near)}
          >
            Соседние ПК <i />
          </button>
        </div>
        <Finder
          initial={{ ...initial, q: "" }}
          today={today}
          squad={{ game, choose: setGame, players: size, adjacent: near }}
        />
      </div>
      <div className="under">
        <a href="/tournaments">
          <Trophy size={17} />
          Турниры
          <ArrowUpRight size={15} />
        </a>
        <a href="/clubs">
          Все клубы
          <ArrowUpRight size={15} />
        </a>
      </div>
      {error && !dialog.current?.open && (
        <p className="team-alert" role="status">
          {error}
        </p>
      )}
      <dialog
        ref={dialog}
        className="editor"
        onClose={() => report("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="editor-in">
          <div className="dialog-top">
            <h2>
              {slot < 0
                ? "Приглашение"
                : members[slot]
                  ? "Изменить ник"
                  : guest
                    ? "Войти в команду"
                    : "Добавить игрока"}
            </h2>
            <button
              aria-label="Закрыть"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {slot < 0 ? (
            <p className="muted">
              Открой ссылку во второй вкладке этого браузера. Состав обновится в
              обеих вкладках.
            </p>
          ) : (
            <form
              className="formgrid"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) save(name.trim());
              }}
            >
              <label>
                Никнейм
                <input
                  ref={field}
                  value={name}
                  autoComplete="off"
                  maxLength={18}
                  placeholder="Введи ник"
                  onChange={(e) => {
                    type(e.target.value);
                    report("");
                  }}
                />
              </label>
              <button className="btn" disabled={!name.trim()}>
                {members[slot]
                  ? "Сохранить"
                  : guest
                    ? "Присоединиться"
                    : "Добавить в команду"}
              </button>
              {slot !== 2 && members[slot] && (
                <button
                  className="btn soft"
                  type="button"
                  onClick={() => save("")}
                >
                  <Trash2 size={16} />
                  Убрать из команды
                </button>
              )}
            </form>
          )}
          {(slot < 0 || (!members[slot] && !guest)) && (
            <button
              className="btn soft copy"
              disabled={!url}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  mark(true);
                } catch {
                  report(url);
                }
              }}
            >
              {copied ? <Check size={17} /> : <Copy size={17} />}
              {copied ? "Скопировано" : "Скопировать ссылку"}
            </button>
          )}
          {slot >= 0 && !members[slot] && !guest && (
            <small>Ссылка работает только в этом браузере.</small>
          )}
          {error && (
            <p className="controls-warning" role="alert">
              {error}
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
