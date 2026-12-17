"use client";
import { useState, useEffect } from "react";
import { ArrowUpRight, Box, Monitor, Ticket } from "lucide-react";
import { Carousel } from "./carousel";
import { Finder } from "@/shared/search/controls";

import { type Filters, quantity } from "@cyberseat/search";

export function Start({ today, filters }: { today: string; filters: Filters }) {
  const [count, setCount] = useState(filters.players);
  const [hover, show] = useState(0);
  useEffect(() => {
    if (location.hash.startsWith("#join=") || location.hash === "#team")
      location.replace("/players" + location.hash);
  }, []);
  return (
    <div className="arena-start">
      <div className="mountains" />
      <Carousel />
      <section className="launch" id="finder">
        <div className="launch-title">
          <div>
            <h1>
              Собери <em>своих</em>
            </h1>
            <p>Выбери состав и найди места рядом в ПК-клубе.</p>
          </div>
          <div
            className="group-size"
            role="group"
            aria-label="Количество игроков"
          >
            <div>
              Сколько вас?
              <strong aria-live="polite">{quantity(count, "players")}</strong>
            </div>
            <div onMouseLeave={() => show(0)}>
              {Array.from({ length: 5 }, (_, i) => (
                <button
                  type="button"
                  aria-label={quantity(i + 1, "players")}
                  aria-pressed={i + 1 === count}
                  onMouseEnter={() => show(i + 1)}
                  onClick={() => setCount(i + 1)}
                  key={i}
                  className={i < (hover || count) ? "active" : ""}
                >
                  <Monitor size={29} strokeWidth={1.5} />
                  <span>0{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <Finder today={today} initial={filters} groupSize={count} />
        <div className="launch-actions">
          <a href="/club/orbit">
            <Box size={18} /> Orbit Arena · Тестовый 3D-зал{" "}
            <ArrowUpRight size={15} />
          </a>
          <a href="/bookings">
            <Ticket size={18} />
            Мои брони
          </a>
        </div>
      </section>
    </div>
  );
}
