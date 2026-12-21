import {
  type Account,
  type Provider,
  steamID,
  dotaID,
  medal,
  tracker,
  trackers,
} from "@/features/identity/game-data";
export class Problem extends Error {}
function profilePath(value: string, host: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username && !url.password && !url.port &&
      url.hostname.replace(/^www\./, "") === host
    ) return url.pathname;
  } catch {
    // Bare player IDs and nicknames are accepted separately.
  }
}
function steamProfileID(value: string) {
  const path = profilePath(value, "steamcommunity.com");
  if (path && /^\/id\/[^/]+\/?$/i.test(path))
    throw new Problem("Для именной ссылки войди через Steam или введи SteamID64.");
  return steamID(path ? path.match(/^\/profiles\/(\d{17})\/?$/i)?.[1] ?? "" : value);
}
export async function remote(url: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404)
    throw new Problem("Профиль не найден. Проверь данные.");
  if (response.status === 429)
    throw new Problem("Слишком много запросов. Повтори позже.");
  if (!response.ok) throw new Problem("Сервис не ответил. Попробуй позже.");
  return response;
}
export async function lookup(
  p: Provider,
  input: string,
  previous?: Account,
  steam?: Account,
): Promise<Account> {
  const value = input.trim();
  const checked = Date.now();
  if (p === "steam") {
    const id = steamProfileID(value);
    if (!id)
      throw new Problem(
        "Введи SteamID64 или ссылку steamcommunity.com/profiles/…",
      );
    return { id, name: id, via: "public" };
  }
  if (p === "faceit") {
    const key = process.env.FACEIT_API_KEY;
    const fixed =
      previous && /^[a-f0-9-]{36}$/i.test(previous.id) ? previous.id : null;
    const path = profilePath(value, "faceit.com");
    const nick = path
      ? path.match(/^\/(?:[a-z]{2}\/)?players\/([a-z0-9_-]{1,32})\/?$/i)?.[1]
      : value.match(/^([a-z0-9_-]{1,32})\/?$/i)?.[1];
    if (!fixed && !nick) throw new Problem("Укажи ник FACEIT.");
    if (!key) {
      if (previous)
        throw new Problem("Для загрузки ELO нужен ключ FACEIT Data API.");
      return { id: nick!, name: nick!, via: "public" };
    }
    const url =
      "https://open.faceit.com/data/v4/players" +
      (fixed
        ? "/" + encodeURIComponent(fixed)
        : "?nickname=" + encodeURIComponent(nick!));
    const data = await (
      await remote(url, { headers: { Authorization: "Bearer " + key } })
    ).json();
    if (
      !data.player_id ||
      !data.nickname ||
      (fixed && data.player_id !== fixed)
    )
      throw new Problem("Проверь аккаунт FACEIT.");
    const cs = data.games?.cs2;
    return {
      id: data.player_id,
      name: data.nickname,
      via: previous?.via === "faceit" ? "faceit" : "public",
      rating: Number.isFinite(cs?.faceit_elo)
        ? cs.faceit_elo +
          " ELO" +
          (cs.skill_level ? " · Уровень " + cs.skill_level : "")
        : "Нет рейтинга CS2",
      checked,
    };
  }
  if (p === "dota") {
    const useSteam = !value && steam?.via === "steam";
    const steamId = useSteam ? steam.id : steamProfileID(value);
    const id = steamId ? dotaID(steamId) : value;
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 4294967295)
      throw new Problem("Введи ID игрока Dota 2 или SteamID64.");
    const data = await remote("https://api.opendota.com/api/players/" + id)
      .then((r) => r.json())
      .catch((e) => {
        if (previous || e instanceof Problem) throw e;
        return null;
      });
    if (!data)
      return {
        id,
        name: id,
        via: useSteam ? "steam" : "public",
        rating: "OpenDota недоступна · обнови позже",
      };
    if (!data.profile || String(data.profile.account_id) !== id)
      throw new Problem(
        "OpenDota не видит профиль. Проверь ID и доступ к статистике.",
      );
    return {
      id,
      name: data.profile.personaname || id,
      via: useSteam ? "steam" : "public",
      rating: medal(data.rank_tier, data.leaderboard_rank),
      checked,
    };
  }
  if (p === "lichess") {
    if (!/^[a-zA-Z0-9_-]{2,30}$/.test(value))
      throw new Problem("Введи ник Lichess.");
    const data = await (
      await remote("https://lichess.org/api/user/" + encodeURIComponent(value))
    ).json();
    if (!data.username || data.disabled)
      throw new Problem("Профиль недоступен.");
    const rating = Object.entries({
      blitz: "Блиц",
      rapid: "Рапид",
      bullet: "Пуля",
    })
      .flatMap(([k, title]) => {
        const r = data.perfs?.[k];
        return r?.games && Number.isFinite(r.rating)
          ? [title + " " + r.rating + (r.prov ? "?" : "")]
          : [];
      })
      .join(" · ");
    return {
      id: data.username,
      name: data.username,
      via: "public",
      rating: rating || "Нет рейтинговых партий",
      checked,
    };
  }
  const id = tracker(p, value);
  if (!id) throw new Problem("Нужна ссылка https://" + trackers[p] + "…");
  return {
    id,
    name: decodeURIComponent(
      new URL(id).pathname.split("/").filter(Boolean).at(-1)!,
    ),
    via: "public",
  };
}
