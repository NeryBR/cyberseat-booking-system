"use client";
import { useCaptainAvatar } from "@/features/identity/captain-avatar";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Crosshair,
  CalendarDays,
  Check,
  Crown,
  Gamepad2,
  MapPin,
  Network,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { Mates } from "@/features/teams/mates";
import { newRoster, readRoster, validPlayers } from "@/features/teams/roster";
import "./cup.css";
import { Prize } from "@/scenes/trophy/prize";

type Team = { name: string; players: string[] };
type CupState = { teams: Team[]; wins: (string | null)[] };
const key = "orbit-cup-2026-v1";
const blank = (): Team => ({ name: "", players: newRoster() });
const seed = (): CupState => ({ teams: [], wins: [null, null, null] });
const normalize = (s: string) => s.trim().toLowerCase();
function read(): CupState {
  const data = JSON.parse(localStorage.getItem(key) || "null");
  if (
    !data ||
    !Array.isArray(data.teams) ||
    data.teams.length > 4 ||
    !data.teams.every(
      (t: Team) => t && typeof t.name === "string" && validPlayers(t.players),
    ) ||
    !Array.isArray(data.wins) ||
    data.wins.length !== 3 ||
    !data.wins.every(
      (name: unknown) => name === null || typeof name === "string",
    )
  )
    return seed();
  return data;
}
export function Cup() {
  const avatar = useCaptainAvatar();
  const [cup, set] = useState<CupState>(seed);
  const [team, draft] = useState<Team>(blank);
  const [tab, show] = useState<"teams" | "grid" | "rules">("teams");
  const [editing, edit] = useState<number | null>(-1);
  const [original, remember] = useState<Team | null>(null);
  const [confirm, ask] = useState<number | null>(null);
  const [status, say] = useState("");
  const [error, report] = useState("");
  const [finding, find] = useState(false);
  const { teams, wins } = cup;
  const locked = wins.some(Boolean);
  const phase = wins[2]
    ? "Турнир завершён"
    : wins[0] && wins[1]
      ? "Финал"
      : teams.length === 4
        ? "Полуфиналы"
        : "Регистрация открыта";
  const count = team.players.filter((x) => x.trim()).length;
  function resetView() {
    find(false);
    ask(null);
    say("");
    report("");
  }
  useEffect(() => {
    function load(event?: StorageEvent) {
      if (event && event.key !== key && event.key !== null) return;
      try {
        const data = read();
        set(data);
        ask(null);
        if (event) {
          say("Состав турнира обновлён в другой вкладке.");
        } else {
          edit(data.teams.length ? null : -1);
          draft({ name: "", players: readRoster() || blank().players });
        }
      } catch {
        report(
          "Браузер не разрешает сохранить заявки. Проверь доступ к локальному хранилищу.",
        );
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  function write(value: CupState, text: string) {
    try {
      if (JSON.stringify(read()) !== JSON.stringify(cup)) {
        set(read());
        ask(null);
        report("Заявки изменились. Проверь список и повтори действие.");
        return false;
      }
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      report("Не удалось сохранить изменения в браузере.");
      return false;
    }
    set(value);
    resetView();
    say(text);
    return true;
  }
  function pull() {
    resetView();
    try {
      const roster = readRoster();
      if (!roster) {
        report(
          "Лобби пока пусто. Добавь ники вручную или собери состав в разделе «Тиммейты».",
        );
        return;
      }
      draft({ ...team, players: roster });
      say("Состав обновлён из лобби.");
    } catch {
      report("Не удалось прочитать состав лобби. Введи ники вручную.");
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (editing === null || locked) return;
    if (editing < 0 && teams.length >= 4) {
      report("Все места заняты. Заявку можно отправить, когда освободится место.");
      return;
    }
    if (editing >= 0 && JSON.stringify(teams[editing]) !== JSON.stringify(original)) {
      report("Эту заявку изменили или удалили. Открой список и проверь состав.");
      return;
    }
    const entry = {
      name: team.name.trim(),
      players: team.players.map((p) => p.trim()),
    };
    const others = teams.filter((_, i) => i !== editing);
    if (count < 5) {
      find(true);
      return;
    }
    if (!entry.name) {
      report("Укажи название команды.");
      return;
    }
    if (others.some((t) => normalize(t.name) === normalize(entry.name))) {
      report("Команда с таким названием уже есть в сетке.");
      return;
    }
    if (new Set(entry.players.map(normalize)).size !== 5) {
      report("У каждого игрока должен быть свой никнейм.");
      return;
    }
    const busy = new Set(others.flatMap((t) => t.players.map(normalize)));
    const conflict = entry.players.find((n) => busy.has(normalize(n)));
    if (conflict) {
      report("Игрок «" + conflict + "» уже в другом составе.");
      return;
    }
    const next = [...teams];
    next[editing < 0 ? teams.length : editing] = entry;
    if (
      next.length <= 4 &&
      write(
        { teams: next, wins: seed().wins },
        editing < 0
          ? "Команда «" + entry.name + "» добавлена в сетку."
          : "Заявка обновлена.",
      )
    )
      edit(null);
  }
  function withdraw(i: number) {
    const remaining = teams.filter((_, j) => i !== j);
    if (write({ teams: remaining, wins: seed().wins }, "Заявка снята.")) {
      draft(teams[i]);
      edit(remaining.length ? null : -1);
    }
  }
  function choose(match: number, name: string) {
    if (wins[match] === name) return;
    const results = [...wins];
    results[match] = name;
    if (match !== 2) results[2] = null;
    write(
      { teams, wins: results },
      match === 2 ? "Победитель турнира — " + name : "В финале — " + name,
    );
  }
  function pair(match: number) {
    const names =
      match === 2
        ? wins.slice(0, 2)
        : teams.slice(match * 2, match * 2 + 2).map((t) => t.name);
    return (
      <div
        className="cup-pair"
        role="group"
        aria-label={match === 2 ? "Финал" : "Полуфинал " + (match + 1)}
      >
        {[0, 1].map((i) => {
          const n = names[i];
          return (
            <button
              type="button"
              key={i}
              aria-pressed={!!n && wins[match] === n}
              disabled={!n || teams.length !== 4 || !names[1] || !names[0]}
              onClick={() => n && choose(match, n)}
            >
              <span aria-hidden className="cup-seed">
                {n
                  ? String(teams.findIndex((t) => t.name === n) + 1).padStart(
                      2,
                      "0",
                    )
                  : "–"}
              </span>
              <span>
                {n || (match === 2 ? "Победитель " + (i + 1) : "Свободно")}
              </span>
              {n && wins[match] === n && <Check size={17} />}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="cup-page">
      <header className="cup-hero">
        <div className="cup-copy">
          <div className="cup-kicker">
            <Trophy size={16} />
            Тестовый турнир <span className="cup-phase">{phase}</span>
          </div>
          <h1>
            Orbit <em>Cup</em>
          </h1>
          <div className="cup-facts">
            <span>
              <Gamepad2 size={17} />
              CS2 · 5×5
            </span>
            <span>
              <CalendarDays size={17} />
              <time dateTime="2026-12-26T18:00:00+05:00">
                26 декабря 2026, 18:00
              </time>
            </span>
            <a href="/club/orbit">
              <MapPin size={17} />
              Orbit Arena · Алматы
              <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="cup-capacity">
            <span aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <i key={i} data-taken={teams.length > i} />
              ))}
            </span>
            <strong>{teams.length} / 4</strong> команд
          </div>
        </div>
        <Prize />
      </header>
      <div className="cup-menu">
        <div>
          <button
            type="button"
            aria-pressed={tab === "teams"}
            onClick={() => {
              show("teams");
              resetView();
            }}
          >
            <Users size={17} />
            Команды
          </button>
          <button
            type="button"
            aria-pressed={tab === "grid"}
            onClick={() => {
              show("grid");
              resetView();
            }}
          >
            <Network size={17} />
            Сетка
          </button>
          <button
            type="button"
            aria-pressed={tab === "rules"}
            onClick={() => {
              show("rules");
              resetView();
            }}
          >
            <BookOpen size={17} />
            Правила
          </button>
        </div>
        <span className="cup-format">
          <Crosshair size={16} />
          Плей-офф · BO1
        </span>
      </div>
      <section className="cup-body">
        {status && (
          <p role="status" className="cup-success">
            {status}
          </p>
        )}
        {error && (
          <p role="alert" className="cup-error">
            {error}
          </p>
        )}
        {tab === "rules" ? (
          <div>
            <div className="cup-line">
              <h2>Как проходит Orbit Cup</h2>
            </div>
            <div className="cup-rules">
              <article>
                <Users />
                <h3>4 команды по 5 игроков</h3>
                <p>
                  Впиши ник капитана в центральное поле. Добавь ещё четырёх
                  игроков вручную или перенеси состав из лобби.
                </p>
              </article>
              <article>
                <Network />
                <h3>Два полуфинала</h3>
                <p>
                  Команды играют по порядку регистрации. Первая встречается со
                  второй, третья — с четвёртой. Проигравшие выбывают.
                </p>
              </article>
              <article>
                <Trophy />
                <h3>Финал</h3>
                <p>
                  В каждом матче достаточно одной победы. Выбери в сетке двух
                  финалистов, а затем чемпиона.
                </p>
              </article>
            </div>
            <button
              className="btn soft"
              type="button"
              onClick={() => {
                show(teams.length === 4 ? "grid" : "teams");
                resetView();
              }}
            >
              {teams.length === 4 ? "Открыть сетку" : "К командам"}
              <ArrowUpRight size={16} />
            </button>
          </div>
        ) : tab === "teams" ? (
          editing !== null && !locked ? (
            <>
              <form
                noValidate
                onSubmit={submit}
                onChange={() => {
                  report("");
                  say("");
                }}
              >
                <div className="cup-line cup-heading">
                  <h2>
                    {editing === -1
                      ? "Заявка на турнир"
                      : "Редактирование заявки"}
                  </h2>
                  <label className="cup-name">
                    Название команды
                    <input
                      aria-label="Название команды"
                      value={team.name}
                      onChange={(e) => draft({ ...team, name: e.target.value })}
                      placeholder="Введи название"
                      required
                      maxLength={32}
                    />
                  </label>
                </div>
                <div className="cup-line">
                  <strong className="cup-size">
                    Состав <span>{count}/5</span>
                  </strong>
                  <button type="button" onClick={pull}>
                    <RotateCcw size={15} />
                    Взять из лобби
                  </button>
                </div>
                <div className="cup-roster">
                  {team.players.map((name, i) => (
                    <label
                      key={i}
                      className={i === 2 ? "cup-captain" : ""}
                      data-filled={Boolean(name.trim())}
                    >
                      <span>
                        {i === 2 ? (
                          <>
                            <Crown size={16} />
                            Капитан
                          </>
                        ) : (
                          "0" + (i < 2 ? i + 1 : i)
                        )}
                      </span>
                      {name.trim() && (
                        <Check className="cup-check" size={16} aria-hidden />
                      )}
                      <b aria-hidden="true">
                        {i === 2 && avatar && name.trim() ? (
                          <img className="entry-avatar" src={avatar} alt="" />
                        ) : name.trim() ? (
                          name.trim().slice(0, 2).toUpperCase()
                        ) : (
                          <Plus size={23} />
                        )}
                      </b>
                      <input
                        required
                        value={name}
                        maxLength={18}
                        aria-label={
                          i === 2 ? "Капитан" : "Игрок " + (i < 2 ? i + 1 : i)
                        }
                        placeholder="Никнейм"
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          draft({
                            ...team,
                            players: team.players.map((v, j) =>
                              i === j ? e.target.value : v,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <div className="cup-form-end">
                  {count < 5 ? (
                    <div className="cup-recruit">
                      <strong aria-live="polite">
                        {count === 4
                          ? "Не хватает одного игрока"
                          : count === 0
                            ? "Нужно 5 игроков"
                            : "Не хватает " + (5 - count) + " игроков"}
                      </strong>
                      <button
                        type="button"
                        className="btn"
                        aria-expanded={finding}
                        onClick={() => find(!finding)}
                      >
                        <Users size={18} />
                        {finding
                          ? "Скрыть поиск"
                          : count === 4
                            ? "Найти тиммейта"
                            : "Найти тиммейтов"}
                      </button>
                    </div>
                  ) : (
                    <button className="btn" type="submit">
                      {editing === -1
                        ? "Зарегистрировать команду"
                        : "Сохранить изменения"}
                    </button>
                  )}
                  {teams.length > 0 && (
                    <button
                      className="btn soft"
                      type="button"
                      onClick={() => {
                        edit(null);
                        resetView();
                      }}
                    >
                      Отмена
                    </button>
                  )}
                </div>
              </form>
              {finding && count < 5 && (
                <div className="cup-recruits">
                  <Mates
                    recruit={{
                      players: team.players,
                      busy: teams
                        .filter((_, i) => i !== editing)
                        .flatMap((t) => t.players.map(normalize)),
                      add: (nick) => {
                        const slot = team.players.findIndex((n) => !n.trim());
                        if (slot < 0) return;
                        draft({
                          ...team,
                          players: team.players.map((n, i) =>
                            i === slot ? nick : n,
                          ),
                        });
                        report("");
                        say(nick + " добавлен в заявку.");
                        if (count === 4) {
                          find(false);
                          requestAnimationFrame(() =>
                            document
                              .querySelector<HTMLButtonElement>(
                                ".cup-form-end [type=submit]",
                              )
                              ?.focus(),
                          );
                        }
                      },
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <div>
              <div className="cup-line">
                <h2>Участники</h2>
                <button
                  type="button"
                  onClick={() => {
                    show("grid");
                    resetView();
                  }}
                >
                  Открыть сетку
                  <ArrowUpRight size={16} />
                </button>
              </div>
              {teams.map((t, i) => (
                <article key={t.name} className="cup-team">
                  <div>
                    <h3>
                      <span className="cup-seed">0{i + 1}</span>
                      {t.name}
                      {wins[2] === t.name && (
                        <Crown size={18} aria-label="Чемпион" />
                      )}
                    </h3>
                    <p>
                      {t.players.map((name, k) => (
                        <span key={name}>
                          {k === 2 && <Crown size={14} />}
                          {name}
                        </span>
                      ))}
                    </p>
                  </div>
                  {confirm === i ? (
                    <div>
                      Снять заявку?
                      <button type="button" onClick={() => withdraw(i)}>
                        Да, снять
                      </button>
                      <button onClick={() => ask(null)}>Нет</button>
                    </div>
                  ) : (
                    !locked && (
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            remember(t);
                            draft(t);
                            edit(i);
                            resetView();
                          }}
                        >
                          <Pencil size={15} />
                          Изменить
                        </button>
                        <button type="button" onClick={() => ask(i)}>
                          <Trash2 size={15} />
                          Снять заявку
                        </button>
                      </div>
                    )
                  )}
                </article>
              ))}
              {teams.length < 4 && (
                <button
                  className="btn soft"
                  type="button"
                  onClick={() => {
                    draft({ ...blank(), players: ["", "", "", "", ""] });
                    edit(-1);
                    resetView();
                  }}
                >
                  <Plus size={16} />
                  Добавить команду
                </button>
              )}
              {locked && (
                <p>Для изменения заявок сначала сбрось результаты в сетке.</p>
              )}
            </div>
          )
        ) : (
          <div>
            <div className="cup-line">
              <h2>Плей-офф</h2>
              {wins.some(Boolean) && (
                <button
                  type="button"
                  onClick={() =>
                    write(
                      { teams, wins: seed().wins },
                      "Результаты сброшены. Команды сохранены.",
                    )
                  }
                >
                  <RotateCcw size={16} />
                  Сбросить результаты
                </button>
              )}
            </div>
            <p>
              {teams.length < 4
                ? "Для старта нужны четыре команды. Каждая встреча проходит до одной победы."
                : "Выбери победителей полуфиналов, затем финала."}
            </p>
            <div className="cup-bracket">
              <section>
                <h3>Полуфиналы</h3>
                {pair(0)}
                {pair(1)}
              </section>
              <section>
                <h3>Финал</h3>
                {pair(2)}
              </section>
              <section>
                <Trophy size={40} />
                <h3>{wins[2] || "Чемпион"}</h3>
                {wins[2] && <span>Победитель Orbit Cup</span>}
              </section>
            </div>
            {teams.length < 4 && (
              <button
                className="btn soft"
                type="button"
                onClick={() => {
                  show("teams");
                  resetView();
                }}
              >
                К заявкам
              </button>
            )}
          </div>
        )}
        <p className="cup-note">
          Заявки и результаты сохраняются только в этом браузере. Выбор команды
          не бронирует ПК.
        </p>
      </section>
    </div>
  );
}
