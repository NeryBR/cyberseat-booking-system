import { ArrowUpRight, CalendarDays, Monitor, Ticket } from "lucide-react";
import { pad } from "@cyberseat/search";
import type { Visit } from "../booking/availability";
import "./visit-card.css";

const interval = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function VisitCard({ visits, now }: { visits: Visit[]; now: number }) {
  const visit = visits.reduce<Visit | undefined>((next, v) => {
    if (v.cancelled || v.end <= now) return next;
    return !next || v.start < next.start ? v : next;
  }, undefined);
  const live = visit && visit.start <= now;

  return (
    <section className="cs-visit-card" aria-labelledby="visit-heading">
      <h2 id="visit-heading">
        <Ticket aria-hidden size={22} />
        {live ? "Текущий сеанс" : "Ближайшая бронь"}
      </h2>
      <div className="cs-visit-content">
        {visit ? (
          <div className="cs-visit-info">
            <strong>Orbit Arena</strong>
            <span>
              <CalendarDays aria-hidden size={16} />
              {interval.formatRange(visit.start, visit.end)}
            </span>
            <span>
              <Monitor aria-hidden size={16} />
              ПК {visit.seats.map(pad).join(", ")} ·{" "}
              {visit.price.toLocaleString("ru-RU")} ₸
            </span>
          </div>
        ) : (
          <span className="cs-visit-empty">Активных броней пока нет</span>
        )}
        <a
          className="btn"
          href={
            visit
              ? "/bookings#ticket-" + encodeURIComponent(visit.id)
              : "/clubs"
          }
        >
          {visit ? "Открыть билет" : "Найти клуб"}
          <ArrowUpRight aria-hidden size={17} />
        </a>
      </div>
    </section>
  );
}
