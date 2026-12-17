"use client";
import { useState, useEffect } from "react";
import { ShieldCheck, Send, Inbox } from "lucide-react";
import "./desk.css";
type Listing = {
  name: string;
  address: string;
  about: string;
  zones: string[];
};
type Entry = Listing & { id: string; stage: number; note: string };
const key = "cyberseat-demo-review-v1";
const labels = ["На проверке", "Одобрено", "На доработку"];
function entries(): Entry[] {
  const list = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(list) ||
    list.some(
      (e) =>
        !Array.isArray(e?.zones) ||
        !e.zones.every((z: unknown) => typeof z === "string") ||
        ![e.id, e.name, e.address, e.about, e.note].every(
          (v) => typeof v === "string",
        ) ||
        ![0, 1, 2].includes(e.stage),
    )
  )
    throw Error();
  return list;
}
export function SubmitDemo({ listing }: { listing: Listing }) {
  const [sent, set] = useState(false),
    [error, warn] = useState(false);
  return (
    <div className="cs-submit">
      {sent ? (
        <a className="btn" href="/preview/admin">
          Открыть очередь модерации
        </a>
      ) : (
        <button
          className="btn"
          onClick={() => {
            try {
              const list = entries();
              list.unshift({
                ...listing,
                id: crypto.randomUUID(),
                stage: 0,
                note: "",
              });
              localStorage.setItem(key, JSON.stringify(list));
              set(true);
              warn(false);
            } catch {
              warn(true);
            }
          }}
        >
          <Send size={17} />В тестовую очередь
        </button>
      )}
      <p role="status">
        {error
          ? "Не удалось сохранить заявку. Проверь хранилище браузера."
          : sent
            ? "Заявка сохранена только в этом браузере."
            : "В браузере сохранятся текст и зоны без фото. Публикации на сайте не будет."}
      </p>
    </div>
  );
}
export function Review() {
  const [items, set] = useState<Entry[]>([]),
    [stage, filter] = useState(0),
    [error, warn] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        set(entries());
        warn(false);
      } catch {
        warn(true);
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function decide(id: string, stage: number, note: string) {
    try {
      const next = entries().map((e) =>
        e.id === id ? { ...e, stage, note } : e,
      );
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      filter(stage);
      warn(false);
    } catch {
      warn(true);
    }
  }
  const shown = items.filter((i) => i.stage === stage);
  return (
    <div className="wrap cs-desk">
      <header>
        <div>
          <ShieldCheck size={19} /> Модерация
        </div>
        <h1>Заявки клубов</h1>
        <p>
          Тестовая очередь этого браузера. Решения не меняют публичный каталог.
        </p>
      </header>
      <nav aria-label="Фильтр заявок">
        {labels.map((s, i) => (
          <button key={s} aria-pressed={stage === i} onClick={() => filter(i)}>
            {s} <b>{items.filter((e) => e.stage === i).length}</b>
          </button>
        ))}
      </nav>
      {error ? (
        <p role="alert">Не удалось открыть или сохранить очередь.</p>
      ) : !shown.length ? (
        <section className="cs-inbox">
          <Inbox size={36} />
          <h2>Здесь пока нет заявок</h2>
          <a href="/preview/owner" className="btn soft">
            В кабинет клуба
          </a>
        </section>
      ) : (
        shown.map((item) => (
          <section key={item.id}>
            <h2>{item.name}</h2>
            <p>{item.address}</p>
            <p>{item.about}</p>
            {item.zones.map((z, i) => (
              <p key={i}>{z}</p>
            ))}
            {stage === 0 ? (
              <form
                className="formgrid"
                onSubmit={(e) => {
                  e.preventDefault();
                  const note = String(
                    new FormData(e.currentTarget).get("note") || "",
                  ).trim();
                  if (note) decide(item.id, 2, note);
                }}
              >
                <label>
                  Комментарий для доработки
                  <input required pattern=".*\S.*" name="note" />
                </label>
                <button className="btn soft">Вернуть на доработку</button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => decide(item.id, 1, "")}
                >
                  Одобрить
                </button>
              </form>
            ) : (
              <>
                <p>{item.note}</p>
                <button
                  className="btn soft"
                  onClick={() => decide(item.id, 0, "")}
                >
                  Вернуть в очередь
                </button>
              </>
            )}
          </section>
        ))
      )}
    </div>
  );
}
