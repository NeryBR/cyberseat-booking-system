// Local demo only. A nickname selects a profile without authenticating a user.
export const games = [
  "CS2",
  "Dota 2",
  "Valorant",
  "PUBG",
  "Apex Legends",
  "Fortnite",
];
export type Profile = {
  id: string;
  nick: string;
  owner: boolean;
  games: string[];
};
type Profiles = { active: string | null; profiles: Profile[] };
const key = "cyberseat-profile-v1";
const normalize = (nick: string) => nick.trim().normalize("NFC").toLowerCase();
function load(): Profiles {
  const data = JSON.parse(localStorage.getItem(key) || "null");
  if (!data) return { active: null, profiles: [] };
  if (Array.isArray(data.profiles)) return data;
  if (typeof data.nick !== "string" || !Array.isArray(data.games))
    throw Error("Invalid profile");
  const previous = {
    id: "legacy",
    nick: data.nick,
    owner: data.owner === true,
    games: games.filter((g) => data.games.includes(g)),
  };
  return { active: data.signedOut ? null : previous.id, profiles: [previous] };
}
function save(data: Profiles) {
  localStorage.setItem(key, JSON.stringify(data));
}
export function read() {
  try {
    const data = load();
    return data.profiles.find((p) => p.id === data.active) ?? null;
  } catch {
    return null;
  }
}
export function scope() {
  const data = load();
  return {
    id: data.active ?? "guest",
    original: data.profiles.some((p) => p.id === "legacy") ? "legacy" : "guest",
  };
}
export function signOut(id: string) {
  const data = load();
  if (data.active === id) save({ ...data, active: null });
}
export function signIn(nick: string) {
  const data = load();
  const found = data.profiles.find(
    (p) => normalize(p.nick) === normalize(nick),
  );
  if (!found) return false;
  save({ ...data, active: found.id });
  return true;
}
export function saveProfile(current: Profile | null, form: FormData) {
  const data = load();
  if ((current?.id ?? null) !== data.active)
    return "Профиль изменился в другой вкладке. Обнови страницу.";
  const nick = String(form.get("nick") || "").trim();
  if (nick.length < 2) return "Введи хотя бы два символа.";
  if (
    data.profiles.some(
      (p) => p.id !== current?.id && normalize(p.nick) === normalize(nick),
    )
  )
    return "Этот ник уже используется в этом браузере. Введи другой ник или войди в профиль.";
  const profile = {
    nick,
    id: current?.id ?? crypto.randomUUID(),
    owner: form.get("owner") === "true",
    games: games.filter((g) => form.getAll("game").includes(g)),
  };
  save({
    active: profile.id,
    profiles: [...data.profiles.filter((p) => p.id !== profile.id), profile],
  });
}
