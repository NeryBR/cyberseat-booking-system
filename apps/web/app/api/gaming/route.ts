import { NextRequest, NextResponse } from "next/server";
import {
  randomBytes,
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import {
  providers,
  steamID,
  type Provider,
  type Account,
  type Accounts,
} from "@/features/identity/game-data";
import { lookup, remote, Problem } from "./players";
export const runtime = "nodejs";
function configuredOrigin(value: string) {
  try {
    const url = new URL(value);
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username && !url.password &&
      url.pathname === "/" && !url.search && !url.hash
    ) return url.origin;
  } catch {
    // Fail closed instead of redirecting to the default host on a typo.
  }
}
const defaultOrigin = configuredOrigin(
  process.env.GAMING_ORIGIN || "http://127.0.0.1:3092",
);
function localOrigin(req: NextRequest) {
  return !process.env.GAMING_ORIGIN &&
    req.headers.get("host") === "localhost:3092"
    ? "http://localhost:3092"
    : defaultOrigin;
}
// Browser-scoped demo. Never use a linked identity to grant CyberSeat permissions.
function mac(key: string, body: string) {
  const secret = process.env.GAMING_COOKIE_SECRET;
  if (!secret || secret.length < 32)
    throw new Problem("Не настроена подпись игровых профилей.");
  return createHmac("sha256", secret)
    .update(key + "." + body)
    .digest("base64url");
}
function pack(key: string, value: object, ttl: number) {
  const body = Buffer.from(
    JSON.stringify({ expires: Date.now() + ttl * 1000, value }),
  ).toString("base64url");
  return body + "." + mac(key, body);
}
function unpack(key: string, raw: string) {
  const [body, sig] = raw.split(".");
  if (!body || !sig) return;
  const expected = Buffer.from(mac(key, body)),
    given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given))
    return;
  const obj = JSON.parse(Buffer.from(body, "base64url").toString());
  if (obj.expires > Date.now()) return obj.value;
}
const path = "/api/gaming";

const steam = "https://steamcommunity.com/openid/login";
const ns = "http://specs.openid.net/auth/2.0";
const client = process.env.FACEIT_CLIENT_ID,
  secret = process.env.FACEIT_CLIENT_SECRET;
const opts = {
  httpOnly: true,
  secure: defaultOrigin?.startsWith("https:") ?? false,
  sameSite: "lax" as const,
  path,
};
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};
function unavailable() {
  return NextResponse.json(
    { error: "Подключение игровых аккаунтов не настроено. Обратись к администратору." },
    { status: 503, headers },
  );
}
const key = (id: string, p: Provider) => "csGame92_" + id + "_" + p;
const random = () => randomBytes(32).toString("base64url");
const valid = (id: string) => /^(legacy|[a-f0-9-]{36})$/.test(id);
function save(r: NextResponse, id: string, p: Provider, account?: Account) {
  r.cookies.set(
    key(id, p),
    account ? pack(key(id, p), account, 90 * 86400) : "",
    {
      ...opts,
      maxAge: account ? 60 * 60 * 24 * 90 : 0,
    },
  );
}
export async function POST(req: NextRequest) {
  const origin = localOrigin(req);
  if (!origin || (process.env.GAMING_COOKIE_SECRET?.length ?? 0) < 32)
    return unavailable();
  const callback = origin + path;
  const json = (v: object, status = 200) =>
    NextResponse.json(v, { status, headers });
  if (
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return json({ error: "Открой профиль на " + origin }, 403);
  try {
    const {
      id,
      action,
      provider: p,
      value = "",
    } = (await req.json()) as {
      id: string;
      action: string;
      provider: Provider;
      value: string;
    };
    if (
      !valid(id) ||
      typeof value !== "string" ||
      value.length > 300 ||
      !providers.includes(p)
    )
      return json({ error: "Проверь данные профиля." }, 400);
    const accounts: Accounts = {};
    for (const game of providers) {
      const raw = req.cookies.get(key(id, game))?.value;
      if (raw) accounts[game] = unpack(key(id, game), raw);
    }
    const status = () =>
      json({
        accounts,
        connect: !!(client && secret),
        data: !!process.env.FACEIT_API_KEY,
      });
    if (action === "list") return status();
    if (action === "connect") {
      if (
        (p !== "steam" && p !== "faceit") ||
        (p === "faceit" && !(client && secret))
      )
        throw new Problem("Подключение пока не настроено.");
      if (accounts[p]) throw new Problem("Сначала отключи текущий аккаунт.");
      const state = random(),
        verifier = random();
      const url = new URL(
        p === "steam" ? steam : "https://accounts.faceit.com",
      );
      url.search = new URLSearchParams(
        p === "steam"
          ? {
              "openid.ns": ns,
              "openid.mode": "checkid_setup",
              "openid.realm": origin + "/",
              "openid.return_to": callback + "?state=" + state,
              "openid.identity": ns + "/identifier_select",
              "openid.claimed_id": ns + "/identifier_select",
            }
          : {
              client_id: client!,
              response_type: "code",
              scope: "openid profile",
              redirect_uri: callback,
              state,
              code_challenge_method: "S256",
              code_challenge: createHash("sha256")
                .update(verifier)
                .digest("base64url"),
            },
      ).toString();
      const r = json({ url: url.toString() });
      const flow = "csGameFlow92_" + state;
      r.cookies.set(flow, pack(flow, { state, verifier, id, p }, 600), {
        ...opts,
        maxAge: 600,
      });
      return r;
    }
    if (action === "remove") {
      delete accounts[p];
      const clearDota = p === "steam" && accounts.dota?.via === "steam";
      if (clearDota) delete accounts.dota;
      const r = status();
      save(r, id, p);
      if (clearDota) save(r, id, "dota");
      return r;
    }
    const old = accounts[p];
    if (
      (action === "add" && old) ||
      (action === "refresh" && !old) ||
      !["add", "refresh"].includes(action)
    )
      throw new Problem("Обнови страницу профиля.");
    const input = old
      ? p === "faceit"
        ? old.name
        : old.via === "steam"
          ? ""
          : old.id
      : value;
    if (old && p !== "faceit" && p !== "lichess" && p !== "dota")
      throw new Problem("Рейтинг доступен на сайте игры.");
    const account = await lookup(p, input, old, accounts.steam);
    accounts[p] = account;
    const r = status();
    save(r, id, p, account);
    return r;
  } catch (e) {
    return json(
      {
        error:
          e instanceof Problem
            ? e.message
            : "Не удалось получить данные. Повтори позже.",
      },
      400,
    );
  }
}
async function checkSteam(q: URLSearchParams, state: string, callback: string) {
  const get = (s: string) => q.get("openid." + s);
  const claimed = get("claimed_id") || "";
  const signed = get("signed")?.split(",") || [];
  const nonce = Date.parse((get("response_nonce") || "").slice(0, 20));
  if (
    get("mode") !== "id_res" ||
    get("ns") !== ns ||
    get("op_endpoint") !== steam ||
    get("return_to") !== callback + "?state=" + state ||
    get("identity") !== claimed ||
    !/^https?:\/\/steamcommunity\.com\/openid\/id\/\d{17}$/.test(claimed) ||
    !Number.isFinite(nonce) ||
    Math.abs(Date.now() - nonce) > 600000 ||
    ![
      "op_endpoint",
      "claimed_id",
      "identity",
      "return_to",
      "response_nonce",
      "assoc_handle",
    ].every((k) => signed.includes(k))
  )
    throw Error();
  const fields = new URLSearchParams();
  for (const [k, v] of q) {
    if (!k.startsWith("openid.")) continue;
    if (fields.has(k)) throw Error();
    fields.set(k, v);
  }
  fields.set("openid.mode", "check_authentication");
  const answer = await (
    await remote(steam, { method: "POST", body: fields })
  ).text();
  const id = steamID(claimed.split("/").pop()!);
  if (!id || !/^is_valid:true\r?$/m.test(answer)) throw Error();
  return { id, name: id, via: "steam" as const };
}
async function checkFaceit(
  code: string,
  verifier: string,
  callback: string,
): Promise<Account> {
  if (!client || !secret || !code) throw Error();
  const token = await (
    await remote("https://api.faceit.com/auth/v1/oauth/token", {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + Buffer.from(client + ":" + secret).toString("base64"),
      },
      body: new URLSearchParams({
        code,
        redirect_uri: callback,
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
    })
  ).json();
  if (!token.access_token) throw Error();
  const info = await (
    await remote("https://api.faceit.com/auth/v1/resources/userinfo", {
      headers: { Authorization: "Bearer " + token.access_token },
    })
  ).json();
  if (!/^[0-9a-f-]{36}$/i.test(info.sub)) throw Error();
  const a: Account = {
    id: info.sub,
    name: info.nickname || info.preferred_username || info.sub,
    via: "faceit",
  };
  if (process.env.FACEIT_API_KEY)
    try {
      return await lookup("faceit", a.name, a);
    } catch {}
  return a;
}
export async function GET(req: NextRequest) {
  const origin = localOrigin(req);
  if (!origin || (process.env.GAMING_COOKIE_SECRET?.length ?? 0) < 32)
    return unavailable();
  const callback = origin + path;
  const input = req.nextUrl.searchParams.get("state") || "";
  const flow = /^[a-zA-Z0-9_-]{43}$/.test(input) ? "csGameFlow92_" + input : "";
  function finish(ok: boolean) {
    const r = NextResponse.redirect(
      origin + "/profile?gaming=" + (ok ? "linked" : "failed"),
      { status: 303, headers },
    );
    if (flow) r.cookies.set(flow, "", { ...opts, maxAge: 0 });
    return r;
  }
  try {
    const q = req.nextUrl.searchParams;
    const { state, id, p, verifier } =
      unpack(flow, req.cookies.get(flow)?.value || "") || {};
    if (
      !state ||
      q.get("state") !== state ||
      !valid(id) ||
      !["steam", "faceit"].includes(p) ||
      q.has("error") ||
      unpack(key(id, p), req.cookies.get(key(id, p))?.value || "")
    )
      return finish(false);
    const a =
      p === "steam"
        ? await checkSteam(q, state, callback)
        : await checkFaceit(q.get("code") || "", verifier, callback);
    const r = finish(true);
    save(r, id, p, a);
    return r;
  } catch {
    return finish(false);
  }
}
