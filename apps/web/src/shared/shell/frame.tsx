import {
  Gamepad2,
  Monitor,
  Ticket,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { Toolbar } from "@/shared/search/controls";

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
