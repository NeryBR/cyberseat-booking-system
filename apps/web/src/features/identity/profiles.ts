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
  bio?: string;
  avatar?: string;
  cover?: string;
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
function mergeAppearance(
  initial: Profile,
  latest: Profile,
  avatar: string,
  cover: string,
) {
  const result = { avatar: latest.avatar, cover: latest.cover };
  for (const key of ["avatar", "cover"] as const) {
    const next = key === "avatar" ? avatar : cover;
    const fallback = key === "avatar" ? "" : "mountains";
    const before = initial[key] ?? fallback;
    const stored = latest[key] ?? fallback;
    if (before === next) continue;
    if (stored !== before && stored !== next) return null;
    result[key] = next;
  }
  return result;
}
const conflict = "Оформление изменилось в другой вкладке. Обнови страницу.";

export function saveProfile(
  current: Profile | null,
  form: FormData,
  appearance?: Pick<Profile, "avatar" | "cover">,
) {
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
  const latest = data.profiles.find((p) => p.id === current?.id);
  const merged =
    current && latest && appearance
      ? mergeAppearance(
          current,
          latest,
          appearance.avatar ?? "",
          appearance.cover ?? "mountains",
        )
      : appearance;
  if (merged === null) return conflict;
  const profile = {
    ...latest,
    ...merged,
    bio: String(form.get("bio") ?? current?.bio ?? "")
      .trim()
      .slice(0, 120),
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

export function setAppearance(initial: Profile, avatar: string, cover: string) {
  const id = initial.id;
  const data = load();
  const current = data.profiles.find((p) => p.id === id);
  if (!current || data.active !== id)
    throw Error("Профиль изменился. Обнови страницу.");
  const merged = mergeAppearance(initial, current, avatar, cover);
  if (!merged) return conflict;
  Object.assign(current, merged);
  save(data);
}
