"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Check,
  Search,
  ArrowUp,
  Users,
  Plus,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { readRoster } from "./roster";
import "./mates.css";

const games = [
  "CS2",
  "Dota 2",
  "Valorant",
  "League of Legends",
  "Fortnite",
  "Apex Legends",
  "PUBG",
];
const storageKey = "cyberseat:orbit:mates:v1";
type Post = { id: string; nick: string; game: string; note: string };

function readPosts(): Post[] {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(list)) return [];
    return list.filter(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.nick === "string" &&
        p.nick.trim() &&
        p.nick.length <= 18 &&
        games.includes(p.game) &&
        typeof p.note === "string",
    );
  } catch {
    return [];
  }
}

function readTeam(): string[] {
  return (readRoster() ?? []).filter(Boolean).map((nick) => nick.toLowerCase());
}

export function Mates({
  recruit,
}: {
  recruit?: { players: string[]; busy: string[]; add: (nick: string) => void };
}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [lobbyTeam, setTeam] = useState<string[]>([]);
  const team = recruit
    ? recruit.players.map((n) => n.trim().toLowerCase()).filter(Boolean)
    : lobbyTeam;
  const [filter, setFilter] = useState(recruit ? "CS2" : "");
  const [game, setGame] = useState(games[0]);
  const [pending, confirm] = useState("");
  const [error, setError] = useState("");
  const formDialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = posts.filter(
    (p) =>
      (!filter || p.game === filter) &&
      (!needle ||
        [p.nick, p.game, p.note].some((field) =>
          field.toLowerCase().includes(needle),
        )),
  );
  useEffect(() => {
    if (recruit) return;
    function find(e: Event) {
      const selection = (e as CustomEvent<string>).detail;
      setFilter(games.includes(selection) ? selection : "");
      setQuery("");
      confirm("");
    }
    window.addEventListener("mates-search", find);
    return () => window.removeEventListener("mates-search", find);
  }, [recruit]);

  useEffect(() => {
    function refresh() {
      setPosts(readPosts());
      setTeam(readTeam());
    }
    function changed() {
      setTeam(readTeam());
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("squad-changed", changed);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("squad-changed", changed);
    };
  }, []);

  function save(next: Post[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setPosts(next);
      setError("");
      confirm("");
      return true;
    } catch {
      setError(
        "Не удалось сохранить изменения. Проверь, разрешено ли хранение данных в браузере.",
      );
      return false;
    }
  }

  function publish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const nick = String(data.get("nick") || "").trim();
    const note = String(data.get("note") || "").trim();
    if (!nick || !note)
      return setError("Введи ник и коротко опиши, когда хочешь сыграть.");
    const current = readPosts();
    if (
      current.some(
        (p) => p.game === game && p.nick.toLowerCase() === nick.toLowerCase(),
      )
    ) {
      return setError("У этого игрока уже есть объявление для выбранной игры.");
    }
    if (save([{ id: crypto.randomUUID(), nick, note, game }, ...current])) {
      setFilter(game);
      setQuery("");
      e.currentTarget.reset();
      formDialog.current?.close();
    }
  }

  return (
    <section className="mates" aria-labelledby="mates-title">
      <div className="mates-heading">
        <div>
          <a href="/club/orbit">
            Orbit Arena · Алматы <ArrowUpRight size={15} />
          </a>
          <h2 id="mates-title" tabIndex={-1}>
            Ищут команду <span>{visible.length}</span>
          </h2>
        </div>
        <button
          className="btn"
          type="button"
          onClick={() => {
            setGame(filter || games[0]);
            setError("");
            confirm("");
            formDialog.current?.showModal();
          }}
        >
          <Plus size={18} /> Создать объявление
        </button>
      </div>
      {!recruit && (
        <div className="mates-tools">
          <label className="mates-search">
            <Search size={18} />
            <input
              aria-label="Поиск по объявлениям"
              placeholder="Ник, роль или ранг"
              maxLength={80}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                confirm("");
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Очистить поиск"
                onClick={() => setQuery("")}
              >
                <X size={17} />
              </button>
            )}
          </label>
          <a href="#squad-lineup">
            <Users size={17} />
            Состав · {team.length}/5 <ArrowUp size={16} />
          </a>
        </div>
      )}
      <div className="mates-games" role="group" aria-label="Фильтр по игре">
        {(recruit ? ["CS2"] : ["", ...games]).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={filter === g}
            onClick={() => {
              setFilter(g);
              confirm("");
            }}
          >
            {g || "Все игры"}
          </button>
        ))}
      </div>
      {!visible.length ? (
        <div className="mates-empty">
          <img className="recruit-art" src="/headset.webp" width="640" height="640" loading="lazy" alt="" />
          <div>
            <h3>
              {needle
                ? "Нет подходящих объявлений"
                : filter
                  ? "Пока никто не ищет команду в " + filter
                  : "Стань первым в Orbit Arena"}
            </h3>
            <p>
              {needle
                ? "Попробуй другой ник или убери часть условий."
                : recruit
                  ? "Можно вписать ник вручную или создать объявление игрока."
                  : posts.length
                    ? "Попробуй другую игру или создай объявление."
                    : "Укажи игру, свой ник и удобное время для встречи в клубе."}
            </p>
          </div>
          {(needle || filter) && !recruit && (
            <button
              className="btn soft"
              type="button"
              onClick={() => {
                setFilter("");
                setQuery("");
              }}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      ) : (
        <ul className="mates-list">
          {visible.map((p) => {
            const joined = team.includes(p.nick.toLowerCase());
            const busy = recruit?.busy.includes(p.nick.toLowerCase());
            const full = team.length >= 5;
            return (
              <li key={p.id} data-joined={joined}>
                <div className="mates-avatar" aria-hidden>
                  {Array.from(p.nick).slice(0, 2).join("").toUpperCase()}
                </div>
                <div className="mates-info">
                  <h3>
                    {p.nick} <span>{p.game}</span>
                  </h3>
                  <p>{p.note}</p>
                </div>
                <div className="mates-actions">
                  {pending === p.id ? (
                    <>
                      <button
                        type="button"
                        className="btn soft"
                        key="cancel-delete"
                        autoFocus
                        onClick={() => confirm("")}
                      >
                        Отмена
                      </button>
                      <button
                        type="button"
                        className="mates-remove"
                        onClick={() =>
                          save(readPosts().filter((a) => a.id !== p.id))
                        }
                      >
                        Удалить
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn soft"
                        type="button"
                        disabled={joined || full || busy}
                        onClick={() => {
                          if (recruit) return recruit.add(p.nick);
                          window.dispatchEvent(
                            new CustomEvent("squad-add", { detail: p.nick }),
                          );
                          setTeam(readTeam());
                        }}
                      >
                        {joined ? <Check size={17} /> : <UserPlus size={17} />}
                        {joined
                          ? "В составе"
                          : busy
                            ? "В другой команде"
                            : full
                              ? "Команда собрана"
                              : recruit
                                ? "В заявку"
                                : "В команду"}
                      </button>
                      <button
                        className="mates-remove"
                        type="button"
                        aria-label={"Удалить объявление " + p.nick}
                        onClick={() => confirm(p.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <small>
        Тестовый клуб. Объявления видны только в этом браузере. Добавление в
        состав не отправляет уведомление.
      </small>
      {error && !formDialog.current?.open && (
        <p role="alert" className="controls-warning">
          {error}
        </p>
      )}
      <dialog
        ref={formDialog}
        className="mates-dialog"
        aria-labelledby="mates-create-title"
        onClose={() => setError("")}
      >
        <div className="dialog-top">
          <h2 id="mates-create-title">Ищу команду</h2>
          <button
            aria-label="Закрыть"
            type="button"
            onClick={() => formDialog.current?.close()}
          >
            <X size={23} />
          </button>
        </div>
        <p>Orbit Arena · Алматы</p>
        <form className="formgrid" onSubmit={publish}>
          <label>
            Ник игрока
            <input
              required
              name="nick"
              maxLength={18}
              autoComplete="off"
              placeholder="Игровой ник"
            />
          </label>
          <fieldset>
            <legend>Игра</legend>
            <div className="mates-games">
              {(recruit ? ["CS2"] : games).map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={game === g}
                  onClick={() => setGame(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            Когда играешь и кого ищешь?
            <textarea
              required
              name="note"
              rows={3}
              maxLength={180}
              placeholder="Время, ранг, роль и язык общения"
            />
          </label>
          <small>Объявление сохранится только в этом браузере.</small>
          {error && (
            <p role="alert" className="controls-warning">
              {error}
            </p>
          )}
          <button className="btn" type="submit">
            Опубликовать
          </button>
        </form>
      </dialog>
    </section>
  );
}
