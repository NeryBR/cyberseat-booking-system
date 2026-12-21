export const providers = [
  "steam",
  "faceit",
  "dota",
  "lichess",
  "valorant",
  "pubg",
  "fortnite",
  "apex",
] as const;
export type Provider = (typeof providers)[number];
export const names: Record<Provider, string> = {
  steam: "Steam",
  faceit: "FACEIT",
  dota: "Dota 2",
  lichess: "Lichess",
  valorant: "Valorant",
  pubg: "PUBG",
  fortnite: "Fortnite",
  apex: "Apex Legends",
};
export const trackers = {
  valorant: "tracker.gg/valorant/profile/riot/",
  pubg: "op.gg/pubg/user/",
  fortnite: "fortnitetracker.com/profile/all/",
  apex: "apex.tracker.gg/apex/profile/origin/",
};
export type Account = {
  id: string;
  name: string;
  via: "steam" | "faceit" | "public";
  rating?: string;
  checked?: number;
};
export type Accounts = Partial<Record<Provider, Account>>;
export type Status = {
  accounts: Accounts;
  connect: boolean;
  data: boolean;
  error?: string;
  url?: string;
};
export function external(p: Provider, a: Account) {
  const id = encodeURIComponent(a.id);
  switch (p) {
    case "steam":
      return "https://steamcommunity.com/profiles/" + id;
    case "faceit":
      if (a.via === "faceit" && a.name === a.id) return "";
      return "https://www.faceit.com/en/players/" + encodeURIComponent(a.name);
    case "dota":
      return "https://www.opendota.com/players/" + id;
    case "lichess":
      return "https://lichess.org/@/" + id;
    default:
      return tracker(p, a.id) ?? "";
  }
}
const profilePaths = {
  valorant: /^tracker\.gg\/valorant\/profile\/riot\/([^/]+)$/,
  pubg: /^(?:pubg\.op\.gg\/user|op\.gg\/pubg\/user)\/([^/]+)$/,
  fortnite:
    /^fortnitetracker\.com\/profile\/(?:all|kbm|gamepad|touch|pc|psn|xbl)\/([^/]+)$/,
  apex: /^(?:apex\.)?tracker\.gg\/apex\/profile\/(?:origin|psn|xbl)\/([^/]+)$/,
};

export function tracker(p: keyof typeof trackers, value: string) {
  try {
    const input = value.trim();
    let url = input;
    if (!/^https:\/\//i.test(input)) {
      // A nickname is a single path component, never a URL or a relative path.
      const nickname = p === "valorant" ? input.split("#", 1)[0] : input;
      if (
        !/^[\p{L}\p{M}\p{N} ._'-]+$/u.test(nickname) ||
        !/[\p{L}\p{N}]/u.test(nickname) ||
        (p === "valorant" && !/^[^#]+#[\p{L}\p{N}]+$/u.test(input))
      )
        return;
      url = "https://" + trackers[p] + encodeURIComponent(input);
    }
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return;
    // Callers derive the display name from the final segment of this URL.
    const host = u.hostname.replace(/^www\./, "");
    let path = u.pathname.replace(/\/$/, "");
    if (!profilePaths[p].test(host + path))
      path = path.replace(/\/overview$/, "");
    const match = profilePaths[p].exec(host + path);
    if (!match) return;
    const name = decodeURIComponent(match[1]);
    if (!name.trim() || /[/\\\u0000-\u001f\u007f]/.test(name)) return;
    if (p === "valorant" && !/^[^#]+#[^#\s]+$/.test(name)) return;
    return u.origin + path;
  } catch {
    return undefined;
  }
}
export function steamID(s: string) {
  const id = s.match(
    /^(?:https:\/\/steamcommunity\.com\/profiles\/)?(\d{17})\/?$/,
  )?.[1];
  if (
    id &&
    BigInt(id) > BigInt("76561197960265728") &&
    BigInt(id) <= BigInt("76561202255233023")
  )
    return id;
}
export function dotaID(steam: string) {
  return String(BigInt(steam) - BigInt("76561197960265728"));
}
function rankNumber(value: unknown) {
  if (typeof value === "string" && /^\d+$/.test(value)) value = Number(value);
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : 0;
}
export function medal(tier: unknown, position: unknown) {
  const rank = rankNumber(tier),
    level = Math.floor(rank / 10),
    stars = rank % 10;
  const title = [
    "",
    "Рекрут",
    "Страж",
    "Рыцарь",
    "Герой",
    "Легенда",
    "Властелин",
    "Божество",
    "Титан",
  ][level];
  if (rank === 80) {
    const place = rankNumber(position);
    return place ? "Титан · № " + place : "Титан";
  }
  if (!title || level > 7 || stars < 1 || stars > 5)
    return "Ранг не опубликован";
  return title + " " + stars;
}
