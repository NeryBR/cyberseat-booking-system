import {
  ArrowDown,
  Clock3,
  MapPin,
  Monitor,
  Users,
  Cpu,
  MemoryStick,
  Gauge,
} from "lucide-react";
import { rate } from "./availability";
import "./venue.css";

function OrbitEmblem() {
  return (
    <svg
      className="venue-planet"
      aria-hidden="true"
      viewBox="0 0 620 280"
      fill="none"
    >
      <defs>
        <radialGradient id="oa-body" cx=".33" cy=".24" r=".82">
          <stop stopColor="#d0f6ff" />
          <stop offset=".32" stopColor="#78cefa" />
          <stop offset=".66" stopColor="#4178cf" />
          <stop offset=".88" stopColor="#172c63" />
          <stop offset="1" stopColor="#122544" />
        </radialGradient>
        <radialGradient id="oa-night" cx=".72" cy=".84" r=".87">
          <stop stopColor="#07152e" />
          <stop offset=".72" stopColor="#0b1a43" stopOpacity=".64" />
          <stop offset="1" stopColor="#152857" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oa-ring">
          <stop stopColor="#598bff" stopOpacity=".22" />
          <stop offset=".23" stopColor="#77ccff" />
          <stop offset=".51" stopColor="#e3feff" />
          <stop offset=".75" stopColor="#76cdff" />
          <stop offset="1" stopColor="#7579ff" stopOpacity=".26" />
        </linearGradient>
        <clipPath id="oa-disc">
          <circle r="108" />
        </clipPath>
        <g id="oa-orbits" stroke="url(#oa-ring)">
          <ellipse rx="290" ry="48" opacity=".54" />
          <ellipse rx="254" ry="44" strokeWidth="4" opacity=".18" />
          <ellipse rx="243" ry="41" strokeWidth="3" />
          <ellipse rx="228" ry="39" />
          <ellipse rx="202" ry="35" strokeWidth="7" opacity=".36" />
          <ellipse rx="190" ry="32" />
        </g>
      </defs>
      <g transform="translate(310 140) rotate(-19)">
        <use href="#oa-orbits" />
        <circle r="108" fill="url(#oa-body)" />
        <g clipPath="url(#oa-disc)">
          {[
            -83, -78, -69, -54, -49, -29, -24, -14, 3, 15, 32, 42, 54, 60, 65,
            73, 80,
          ].map((y, i) => (
            <path
              key={y}
              d={`M-120 ${y} q115 32 240 -4`}
              stroke={i % 3 ? "#d3f8ff" : "#1b579c"}
              opacity=".15"
              strokeWidth={i % 4 === 0 ? 9 : 2}
            />
          ))}
          <circle r="108" fill="url(#oa-night)" />
          <path
            d="M-112 32 Q0 58 112 32"
            stroke="#07112f"
            strokeWidth="16"
            opacity=".52"
          />
        </g>
        <circle r="108" stroke="#a0eeff" opacity=".62" />
        <clipPath id="oa-front">
          <rect x="-300" y="0" width="600" height="60" />
        </clipPath>
        <use href="#oa-orbits" clipPath="url(#oa-front)" />
        <circle cy="-26" cx="175" r="6" fill="#e7fbff" />
        <circle cx="-146" cy="-97" r="15" fill="url(#oa-body)" />
        <circle cx="150" cy="113" r="27" fill="url(#oa-body)" />
        <circle cx="150" cy="113" r="27" fill="url(#oa-night)" />
      </g>
    </svg>
  );
}
export function VenueHero() {
  return (
    <header className="venue-orbit">
      <OrbitEmblem />
      <div className="venue-info">
        <div className="orbit-location">
          <span>Тестовый клуб</span>
          <MapPin size={15} />
          Алматы
          <Clock3 size={15} />
          24/7
        </div>
        <h1>
          Orbit <em>Arena</em>
        </h1>
        <p>
          Основной зал · 10 ПК · {rate.toLocaleString("ru-RU")} ₸/час за место
        </p>
        <div className="venue-shortcuts">
          <a className="btn" href="#reserve">
            Выбрать места <ArrowDown size={16} />
          </a>
          <a href="/players?city=Алматы#mates-title">
            <Users size={17} />
            Тиммейты
          </a>
        </div>
      </div>
      <ul aria-label="Оборудование зала">
        <li>
          <Cpu />
          Ryzen 7 7700
        </li>
        <li>
          <Gauge />
          RTX 4070
        </li>
        <li>
          <MemoryStick />
          32 ГБ RAM
        </li>
        <li>
          <Monitor />
          27″ · 240 Гц
        </li>
      </ul>
    </header>
  );
}
