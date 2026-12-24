"use client";
import { useCaptainAvatar } from "@/features/identity/captain-avatar";
import { useState, useRef, useEffect } from "react";

import { Finder } from "@/shared/search/controls";
import { type Filters } from "@cyberseat/search";
import {
  ArrowUpRight,
  ArrowDown,
  UserRoundSearch,
  Check,
  Copy,
  Crown,
  Link2,
  PencilLine,
  Plus,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";

import { newRoster, readRoster, saveRoster, rosterKey } from "./roster";

const empty = newRoster();
const seats = [1, 2, 0, 3, 4];
export function Landing({
  today,
  initial,
}: {
  today: string;
  initial: Filters;
}) {
  const avatar = useCaptainAvatar();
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
  const originalNick = useRef("");
  const size = members.filter(Boolean).length;
  function show(i: number, team = members) {
    originalNick.current = team[i] || "";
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
    let team = readRoster(key);
    if (invite && !team) {
      report("Ссылка доступна только в браузере, где создано лобби.");
      key = crypto.randomUUID();
    }
    if (invite && team) sessionStorage.setItem("guest", key);
    visit(sessionStorage.getItem("guest") === key);
    sessionStorage.setItem("lobby", key);
    setRoom(key);
    if (team) update(team);
    else saveRoster(key, empty);
    if (invite && team) {
      visit(true);
      const i = team.findIndex((v) => !v);
      if (i !== -1) show(i, team);
      else report("В команде уже пять игроков.");
    }
    function changed(e: StorageEvent) {
      if (e.key === rosterKey(key)) update(readRoster(key) || empty);
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  useEffect(() => {
    const add = (event: Event) => {
      const nick = String((event as CustomEvent).detail || "")
        .trim()
        .slice(0, 18);
      const team = readRoster(room) || members;
      if (!nick || !room) return;
      if (team.some((n) => n.toLowerCase() === nick.toLowerCase()))
        return report("Этот игрок уже в составе.");
      const free = team.indexOf("");
      if (free < 0)
        return report("Все пять мест заняты. Освободи слот в команде.");
      const next = team.map((v, i) => (i === free ? nick : v));
      saveRoster(room, next);
      update(next);
      window.dispatchEvent(new Event("squad-changed"));
      report(nick + " добавлен в команду");
    };
    window.addEventListener("squad-add", add);
    return () => window.removeEventListener("squad-add", add);
  }, [room, members]);
  function save(value: string) {
    const team = readRoster(room) || members;
    if (
      team[slot] !== originalNick.current ||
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
    if (room) saveRoster(room, next);
    update(next);
    window.dispatchEvent(new Event("squad-changed"));
    dialog.current?.close();
    if (guest)
      history.replaceState(null, "", location.pathname + location.search);
  }
  function findMates() {
    dialog.current?.close();
    window.dispatchEvent(new CustomEvent("mates-search", { detail: game }));
    const target = document.getElementById("mates-title");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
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
          <p>
            {size === 5
              ? "Команда собрана. Выбери время игры."
              : "Добавь друзей или найди игроков в клубе."}
          </p>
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
      <div id="squad-lineup" className="lineup" aria-label="Состав команды">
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
                    <span className={avatar && !guest ? "portrait profile-photo" : "portrait"}>
                      {avatar && !guest && <img src={avatar} alt="" />}
                    </span>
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
      {size < 5 && (
        <button className="squad-recruit" onClick={findMates}>
          <UserRoundSearch size={17} />
          {size === 4 ? "Найти пятого игрока" : "Найти тиммейтов"}
          <ArrowDown size={15} />
        </button>
      )}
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
        aria-labelledby="lobby-dialog-title"
        className="editor"
        onClose={() => report("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="editor-in">
          <div className="dialog-top">
            <h2 id="lobby-dialog-title">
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
            <>
              {" "}
              <small>Ссылка работает только в этом браузере.</small>
              <button
                type="button"
                className="squad-recruit"
                onClick={findMates}
              >
                <UserRoundSearch size={17} />
                Смотреть объявления
                <ArrowDown size={15} />
              </button>
            </>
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
