export const cities = [
  "Алматы",
  "Астана",
  "Шымкент",
  "Караганда",
  "Кызылорда",
  "Актобе",
  "Павлодар",
  "Семей",
  "Костанай",
  "Тараз",
  "Актау",
  "Атырау",
  "Усть-Каменогорск",
  "Уральск",
  "Кокшетау",
  "Туркестан",
  "Петропавловск",
  "Талдыкорган",
  "Жезказган",
  "Конаев",
];

export const pad = (v: number) => String(v).padStart(2, "0");
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date + "T00:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export function defaults(now = Date.now()) {
  const local = new Date(now + 5 * 3600000);
  const today = local.toISOString().slice(0, 10);
  const next = local.getUTCHours() + 1;
  return {
    today,
    date: next === 24 ? shift(today, 1) : today,
    time: pad(Math.max(19, next % 24)) + ":00",
    duration: 180,
    players: 5,
    q: "",
    city: cities[0],
  };
}
export type Filters = Omit<ReturnType<typeof defaults>, "today">;
export function valid(f: Filters, now = Date.now()) {
  const { today } = defaults(now);
  return (
    cities.includes(f.city) &&
    f.date >= today &&
    f.date <= shift(today, 60) &&
    /^\d{4}-\d\d-\d\d$/.test(f.date) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(f.time) &&
    Date.parse(f.date + "T" + f.time + ":00+05:00") > now &&
    shift(f.date, 0) === f.date &&
    [60, 120, 180, 240, 300, 360].includes(f.duration) &&
    [1, 2, 3, 4, 5].includes(f.players) &&
    f.q.length <= 120
  );
}
export function quantity(n: number, unit: "hours" | "players") {
  const words =
    unit === "hours"
      ? ["час", "часа", "часов"]
      : ["игрок", "игрока", "игроков"];
  return n + " " + words[n === 1 ? 0 : n <= 4 ? 1 : 2];
}
