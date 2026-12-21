"use client";
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  X,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  RefreshCw,
  Unlink,
  Mountain,
} from "lucide-react";
import {
  names,
  providers,
  external,
  type Provider,
  type Status,
} from "./game-data";
import { read } from "./profiles";
import "./games.css";

const inputs: Record<Provider, [string, string]> = {
  steam: ["SteamID64 или ссылка на профиль", "steamcommunity.com/profiles/…"],
  faceit: ["Ник или ссылка FACEIT", "Ник в FACEIT"],
  dota: ["ID игрока или SteamID64", "ID из профиля Dota 2"],
  lichess: ["Ник Lichess", "Имя игрока"],
  valorant: ["Riot ID или ссылка Tracker.gg", "Ник#Тег"],
  pubg: ["Ник или ссылка OP.GG", "Ник в PUBG"],
  fortnite: ["Ник или ссылка Fortnite Tracker", "Ник Epic Games"],
  apex: ["Ник на ПК или ссылка Apex Tracker", "Ник EA"],
};
function Mark({ p }: { p: Provider }) {
  return p === "apex" ? (
    <Mountain size={24} aria-hidden />
  ) : (
    <img
      className="game-logo"
      alt=""
      width={24}
      height={24}
      src={"/games/" + (p === "dota" ? "dota2" : p) + ".svg"}
    />
  );
}
async function request(
  id: string,
  provider: Provider,
  action: string,
  value = "",
) {
  const response = await fetch("/api/gaming", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, provider, action, value }),
  });
  const data: Status = await response.json();
  if (!response.ok) throw Error(data.error || "Повтори позже.");
  return data;
}
export function GameAccounts({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, set] = useState<Status>();
  const [selected, choose] = useState<Provider>();
  const [busy, wait] = useState<Provider>();
  const [error, warn] = useState("");
  const [notice, show] = useState("");
  const [retry, reload] = useState(0);
  const [visible, toggle] = useState(false);
  useEffect(() => {
    let live = true;
    const url = new URL(location.href);
    const result = url.searchParams.get("gaming");
    request(id, "steam", "list")
      .then((d) => {
        if (!live) return;
        set(d);
        if (result) {
          url.searchParams.delete("gaming");
          history.replaceState(history.state, "", url);
          show(
            result === "failed"
              ? "Вход отменён или истёк. Попробуй ещё раз."
              : "Вход завершён.",
          );
        }
      })
      .catch(() => {
        if (live) warn("Не удалось загрузить аккаунты.");
      });
    return () => {
      live = false;
    };
  }, [id, retry]);
  const p = selected;
  const account = p && data?.accounts[p];
  const connected = providers.filter((g) => data?.accounts[g]);
  const available = providers.filter((g) => !data?.accounts[g]);
  const login = p === "steam" || (p === "faceit" && data?.connect);
  const useSteam = p === "dota" && data?.accounts.steam?.via === "steam";
  const hasStats = (g: Provider) =>
    g === "dota" || g === "lichess" || (g === "faceit" && data?.data);
  function open(g?: Provider) {
    choose(g);
    warn("");
    show("");
    toggle(true);
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (!visible) return;
    const d = dialog.current!;
    d.scrollTop = 0;
    d.querySelector<HTMLElement>(
      account
        ? "[data-cancel]"
        : p
          ? login || useSteam
            ? "[data-login]"
            : "input"
          : "[data-game]",
    )?.focus({ preventScroll: true });
  }, [visible, p, account, login, useSteam]);
  async function run(g: Provider, action: string, value = "") {
    if (busy) return;
    wait(g);
    warn("");
    show("");
    try {
      if (read()?.id !== id) throw Error("Профиль изменился. Обнови страницу.");
      const d = await request(id, g, action, value.trim());
      if (read()?.id !== id) return;
      if (d.url) {
        location.assign(d.url);
        return;
      }
      dialog.current?.close();
      set(d);
      if (action === "refresh") show("Статистика обновлена");
    } catch (e) {
      warn(
        e instanceof TypeError
          ? "Проверь соединение и повтори попытку."
          : e instanceof Error
            ? e.message
            : "Попробуй ещё раз.",
      );
    } finally {
      wait(undefined);
    }
  }
  return (
    <section className="games-box" aria-label="Игровые аккаунты">
      <div className="games-top">
        <div>
          <h2>Игровые аккаунты</h2>
          {data && !connected.length && (
            <div className="games-shortcuts">
              {["steam", "faceit", "dota", "valorant"].map((key) => {
                const g = key as Provider;
                return (
                  <button
                    type="button"
                    key={g}
                    title={names[g]}
                    aria-label={"Добавить " + names[g]}
                    onClick={() => open(g)}
                  >
                    <Mark p={g} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {data && available.length > 0 && (
          <button className="game-add" disabled={!!busy} onClick={() => open()}>
            <Plus size={18} />
            Добавить аккаунт
          </button>
        )}
      </div>
      {!data && !error && <p role="status">Загрузка…</p>}
      {connected.map((g) => {
        const a = data!.accounts[g]!,
          url = external(g, a);
        return (
          <div key={g} data-game={g} className="game-row">
            <Mark p={g} />
            <div className="game-ident">
              <strong>{names[g]}</strong>
              <small>
                {a.via === "public"
                  ? "Публичная ссылка"
                  : a.via === "steam"
                    ? "Через Steam"
                    : "Через FACEIT"}
              </small>
            </div>
            <div className="game-handle">
              {url ? (
                <a href={url} target="_blank" rel="noreferrer">
                  {a.name}
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                a.name
              )}
            </div>
            <div className="game-rank">
              {a.rating}
              {a.checked && (
                <small>
                  Обновлено{" "}
                  {new Date(a.checked).toLocaleString("ru-RU", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </small>
              )}
            </div>
            <div className="game-actions">
              {hasStats(g) && (
                <button
                  title="Обновить рейтинг"
                  aria-label={"Обновить " + names[g]}
                  disabled={!!busy}
                  onClick={() => run(g, "refresh")}
                >
                  <RefreshCw
                    size={17}
                    className={busy === g ? "game-spin" : ""}
                  />
                </button>
              )}
              <button
                title="Отключить"
                aria-label={"Отключить " + names[g]}
                disabled={!!busy}
                onClick={() => open(g)}
              >
                <Unlink size={17} />
              </button>
            </div>
          </div>
        );
      })}
      {notice && <p role="status">{notice}</p>}
      {error && !visible && (
        <p role="alert">
          {error}{" "}
          {!data && (
            <button
              onClick={() => {
                warn("");
                reload(retry + 1);
              }}
            >
              Повторить
            </button>
          )}
        </p>
      )}
      <dialog
        ref={dialog}
        className="games-dialog"
        aria-labelledby="games-title"
        onClose={() => {
          toggle(false);
          choose(undefined);
          warn("");
        }}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="game-title">
          {p && !account && (
            <button
              aria-label="Назад"
              disabled={!!busy}
              onClick={() => {
                choose(undefined);
                warn("");
              }}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          {p && <Mark p={p} />}
          <h2 id="games-title">
            {p
              ? account
                ? "Отключить " + names[p] + "?"
                : names[p]
              : "Добавить аккаунт"}
          </h2>
          <button
            aria-label="Закрыть"
            disabled={!!busy}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {!p ? (
          <div className="game-picker">
            {available.map((g) => (
              <button key={g} data-game={g} onClick={() => choose(g)}>
                <Mark p={g} />
                <strong>{names[g]}</strong>
                <small>
                  {g === "steam"
                    ? "Вход"
                    : g === "faceit"
                      ? "CS2"
                      : hasStats(g)
                        ? "Рейтинг"
                        : "Ссылка"}
                </small>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        ) : account ? (
          <>
            <p>
              Профиль {account.name} исчезнет из CyberSeat.
              {p === "steam" && data?.accounts.dota?.via === "steam"
                ? " Статистика Dota 2 тоже будет отключена."
                : ""}
            </p>
            <div className="game-confirm">
              <button
                className="btn soft"
                disabled={!!busy}
                data-cancel
                onClick={() => dialog.current?.close()}
              >
                Отмена
              </button>
              <button
                className="btn"
                disabled={!!busy}
                onClick={() => run(p, "remove")}
              >
                Отключить
              </button>
            </div>
          </>
        ) : (
          <>
            {(login || useSteam) && (
              <>
                <button
                  data-login
                  className="btn game-login"
                  disabled={!!busy}
                  onClick={() => run(p, useSteam ? "add" : "connect")}
                >
                  {useSteam ? "Взять ID из Steam" : "Войти через " + names[p]}
                  <ArrowUpRight size={17} />
                </button>
                <div className="game-or">или</div>
              </>
            )}
            <form
              key={p}
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  p,
                  "add",
                  String(new FormData(e.currentTarget).get("account")),
                );
              }}
            >
              <label>
                {inputs[p][0]}
                <input
                  name="account"
                  required
                  maxLength={300}
                  placeholder={inputs[p][1]}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={() => warn("")}
                />
              </label>
              <p>
                {p === "steam"
                  ? "Ссылка не подтверждает, что аккаунт твой."
                  : p === "faceit" && !data?.data
                    ? "ELO можно посмотреть на сайте FACEIT."
                    : hasStats(p)
                      ? "Покажем доступный публичный рейтинг."
                      : "Статистика откроется на сайте трекера."}
              </p>
              <button
                type="submit"
                className={login || useSteam ? "btn soft" : "btn"}
                disabled={!!busy}
              >
                {busy
                  ? "Подождите…"
                  : hasStats(p)
                    ? "Добавить профиль"
                    : "Сохранить ссылку"}
              </button>
            </form>
          </>
        )}
        {error && visible && <p role="alert">{error}</p>}
        {!account && (
          <footer>
            Хранится в этом браузере до 90 дней. Привязки видны всем, кто войдёт
            здесь под твоим ником.
          </footer>
        )}
      </dialog>
    </section>
  );
}
