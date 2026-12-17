"use client";
import { Hall } from "@/scenes/hall/hall";
import { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

type Zone = {
  id: number;
  name: string;
  count: number;
  spec: string;
  price: string;
};

export function SeatPreview({ zones }: { zones: Zone[] }) {
  const [index, select] = useState(0);
  const [page, go] = useState(0);
  const [picks, set] = useState<string[]>([]);
  const [done, finish] = useState(false);
  const zone = zones[index];
  const start = page * 20;
  const end = Math.min(start + 20, zone.count);
  if (done)
    return (
      <div className="preview-result" role="status">
        <svg
          width="50"
          height="50"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="21" />
          <path
            d="M14 24l7 7 14-15"
            pathLength="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <h2>Предпросмотр завершён</h2>
        <p>Выбрано мест — {picks.length}. Бронь не создана.</p>
        <button
          type="button"
          className="btn soft"
          onClick={() => finish(false)}
        >
          Вернуться к выбору
        </button>
      </div>
    );
  return (
    <div className="seat-preview">
      <h2>Предпросмотр выбора ПК</h2>
      <p>
        Условная схема по числу ПК в каждой зоне. Выбери до пяти мест, чтобы
        проверить анимацию. Бронь не создаётся.
      </p>
      <div className="zone-tabs">
        {zones.map((z, i) => (
          <button
            type="button"
            aria-pressed={index === i}
            key={z.id}
            onClick={() => {
              select(i);
              go(0);
            }}
          >
            {z.name}
          </button>
        ))}
      </div>
      <p>
        {zone.spec} · {zone.price} ₸/ч за ПК
      </p>
      <Hall
        count={end - start}
        start={start}
        chosen={picks
          .filter((k) => k.startsWith(zone.id + "-"))
          .map((k) => Number(k.split("-")[1]))}
        pick={(n) => {
          const id = zone.id + "-" + n;
          set(
            picks.includes(id)
              ? picks.filter((k) => k !== id)
              : picks.length < 5
                ? [...picks, id]
                : picks,
          );
        }}
      />
      <div className="seat-grid" key={zone.id + "-" + page}>
        {Array.from({ length: end - start }, (_, i) => {
          const number = start + i + 1,
            key = zone.id + "-" + number,
            active = picks.includes(key);
          return (
            <button
              type="button"
              key={key}
              aria-label={zone.name + ", ПК " + number}
              aria-pressed={active}
              disabled={!active && picks.length >= 5}
              className={"seat" + (active ? " selected" : "")}
              onClick={() =>
                set(active ? picks.filter((id) => id !== key) : [...picks, key])
              }
            >
              {active && <Check size={13} />}
              {number}
            </button>
          );
        })}
      </div>
      {zone.count > 20 && (
        <div className="station-pages">
          <button
            type="button"
            disabled={!page}
            aria-label="Предыдущие ПК"
            onClick={() => go(page - 1)}
          >
            <ChevronLeft />
          </button>
          <span>
            {start + 1}–{end} из {zone.count}
          </span>
          <button
            type="button"
            disabled={end >= zone.count}
            aria-label="Следующие ПК"
            onClick={() => go(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <button
        type="button"
        className="btn"
        disabled={!picks.length}
        onClick={() => finish(true)}
      >
        Проверить выбор · {picks.length}/5
      </button>
    </div>
  );
}
