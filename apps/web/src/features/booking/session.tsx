import { useEffect, useState } from "react";
import { ArrowLeft, Heart, Link2, Clock3, ChevronDown } from "lucide-react";
import { type Filters, range, valid, pad } from "@cyberseat/search";
import { favoriteKey } from "../catalogue/favorite";
import { busy, findRow, type Visit } from "./availability";
import "./session.css";

function params(f: Filters) {
  return new URLSearchParams({
    city: f.city,
    date: f.date,
    time: f.time,
    duration: String(f.duration),
    players: String(f.players),
  });
}
export function VenueActions({
  filters,
  report,
  adjacent,
  game,
}: {
  filters: Filters;
  adjacent: boolean;
  game: string;
  report: (text: string) => void;
}) {
  const back = params(filters);
  if (filters.q) back.set("q", filters.q);
  if (adjacent) back.set("adjacent", "yes");
  if (game) back.set("game", game);
  const [saved, save] = useState(false);
  useEffect(() => {
    function sync() {
      try {
        save(localStorage.getItem(favoriteKey()) === "1");
      } catch {
        save(false);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  function toggle() {
    try {
      if (saved) localStorage.removeItem(favoriteKey());
      else localStorage.setItem(favoriteKey(), "1");
      save(!saved);
    } catch {
      report("Не удалось сохранить избранное в браузере.");
    }
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(
        location.origin + "/club/orbit?" + params(filters) + "#reserve",
      );
      report("Ссылка на клуб с датой и временем скопирована.");
    } catch {
      report("Разреши копирование в буфер обмена браузера.");
    }
  }
  return (
    <nav className="ob-links" aria-label="Действия с клубом">
      <a href={"/clubs?" + back}>
        <ArrowLeft size={16} />
        Все клубы
      </a>
      <button aria-pressed={saved} aria-label="Избранное" onClick={toggle}>
        <Heart size={17} />
        <span>{saved ? "В избранном" : "В избранное"}</span>
      </button>
      <button aria-label="Скопировать ссылку" onClick={share}>
        <Link2 size={17} />
        <span>Скопировать ссылку</span>
      </button>
    </nav>
  );
}
export function TimeStrip({
  filters: f,
  visits,
  now,
  select,
}: {
  filters: Filters;
  visits: Visit[];
  now: number;
  select: (next: Partial<Filters>) => void;
}) {
  const [open, toggle] = useState(false);
  const invalid = !!now && !valid(f, now);
  const times = range(24).map((i) => pad(i) + ":00");
  if (!times.includes(f.time)) times.push(f.time);
  return (
    <div className="session-times">
      <button
        type="button"
        className="session-toggle"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Clock3 size={16} />
        Свободные места по часам
        <ChevronDown size={16} />
      </button>
      {invalid && <p role="alert">Этот сеанс недоступен. Выбери время в будущем или другую дату.</p>}
      {open && (
        <>
          <p>Свободные ПК на весь сеанс. Выбери время начала.</p>
          <div className="session-slots">
            {times.sort().map((time) => {
              const start = Date.parse(f.date + "T" + time + ":00+05:00");
              const blocked = busy(visits, start, start + f.duration * 60000);
              const past = start <= now;
              const together =
                f.players > 1 &&
                findRow(f.players, blocked).length === f.players;
              return (
                <button
                  key={time}
                  disabled={past || blocked.length === 10}
                  aria-pressed={f.time === time}
                  onClick={() => select({ time })}
                >
                  <strong>{time}</strong>
                  <small>
                    {past
                      ? "Прошло"
                      : blocked.length === 10
                        ? "Занято"
                        : 10 - blocked.length + " ПК"}
                  </small>
                  {together && !past && <i aria-label="Есть места рядом" />}
                </button>
              );
            })}
          </div>
          {f.players > 1 && (
            <p>
              <i />
              Есть {f.players} ПК рядом
            </p>
          )}
        </>
      )}
    </div>
  );
}
