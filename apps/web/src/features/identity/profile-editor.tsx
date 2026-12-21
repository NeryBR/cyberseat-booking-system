"use client";
import { AvatarCrop } from "./avatar-crop";
import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  Crosshair,
  MapPin,
  Mountain,
  Store,
  Gamepad2,
} from "lucide-react";
import { Avatar, coverUrl, CoverPicker, isCustom } from "./appearance";
import { games, saveProfile, type Profile } from "./profiles";
import "./profile-editor.css";

export function ProfileEditor({
  profile,
  city,
  cancel,
}: {
  profile: Profile;
  city: string;
  cancel: () => void;
}) {
  const [initial] = useState(profile);
  const [nick, name] = useState(profile.nick);
  const [bio, describe] = useState(profile.bio ?? "");
  const [owner, role] = useState(profile.owner);
  const [avatar, photo] = useState(profile.avatar ?? "");
  const [cover, choose] = useState(profile.cover ?? "mountains");
  const [selected, pick] = useState(profile.games);
  const [crop, startCrop] = useState<File>();
  const busy = !!crop;
  const [error, warn] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  function upload(file?: File) {
    if (!file) return;
    if (
      file.size > 8 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    )
      return warn("Выбери PNG, JPG или WebP до 8 МБ.");
    warn("");
    startCrop(file);
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    try {
      if (JSON.stringify(initial) !== JSON.stringify(profile))
        return warn(
          "Профиль изменён в другой вкладке. Открой редактор заново.",
        );
      const data = new FormData(e.currentTarget);
      data.set("owner", String(owner));
      const message = saveProfile(initial, data, { avatar, cover });
      if (message) return warn(message);
      location.replace("/profile");
    } catch {
      warn(
        "Не удалось сохранить профиль. Проверь доступ к хранилищу браузера.",
      );
    }
  }
  const icons: Record<string, string> = {
    "Dota 2": "dota2",
    Valorant: "valorant",
    PUBG: "pubg",
    Fortnite: "fortnite",
  };
  return (
    <>
      {crop && (
        <AvatarCrop
          file={crop}
          finish={(value) => {
            if (value) photo(value);
            startCrop(undefined);
          }}
        />
      )}
      <div className="cs-account edit-page">
        <div className="edit-title">
          <button aria-label="Вернуться в профиль" onClick={cancel}>
            <ArrowLeft />
          </button>
          <h1 ref={heading} tabIndex={-1}>
            Редактирование профиля
          </h1>
        </div>
        <div className="cs-fields">
          <form onSubmit={submit}>
            <section
              className="edit-portrait"
              aria-label="Предпросмотр профиля"
            >
              <div
                className={
                  "edit-landscape" + (isCustom(cover) ? " custom-cover" : "")
                }
                style={{ backgroundImage: coverUrl(cover) }}
              />
              <div className="edit-preview">
                <div className="edit-picture">
                  <Avatar src={avatar} />
                  <label title="Загрузить фото">
                    <Camera size={19} />
                    <input
                      aria-label="Загрузить фото"
                      disabled={busy}
                      accept="image/png,image/jpeg,image/webp"
                      type="file"
                      onChange={(e) => {
                        upload(e.currentTarget.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
                <strong>{nick.trim() || "Твой ник"}</strong>
                <small>
                  <MapPin size={15} />
                  {city} · {owner ? "Владелец клуба" : "Игрок"}
                </small>
                {bio.trim() && <p>{bio.trim()}</p>}
              </div>
              <div className="edit-art">
                <div className="edit-note">
                  <span>Аватар</span>
                  {avatar && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => photo("")}
                    >
                      Убрать фото
                    </button>
                  )}
                </div>
                <small>
                  {busy
                    ? "Обработка фото…"
                    : "Нажми на камеру, чтобы выбрать JPG, PNG или WebP до 8 МБ."}
                </small>
                <CoverPicker cover={cover} change={choose} />
              </div>
            </section>
            <section className="edit-data">
              <div className="cs-roles" role="group" aria-label="Тип профиля">
                {[false, true].map((v) => (
                  <button
                    type="button"
                    key={String(v)}
                    onClick={() => role(v)}
                    aria-pressed={owner === v}
                  >
                    {v ? <Store size={18} /> : <Gamepad2 size={18} />}
                    {v ? "Владелец клуба" : "Игрок"}
                  </button>
                ))}
              </div>
              <label className="edit-input">
                {owner ? "Имя владельца" : "Никнейм"}
                <small>{nick.length} / 20</small>
                <input
                  name="nick"
                  required
                  maxLength={20}
                  autoComplete="off"
                  value={nick}
                  onChange={(e) => {
                    name(e.target.value);
                    warn("");
                  }}
                />
              </label>
              <label className="edit-input">
                О себе<small>{bio.length} / 120</small>
                <textarea
                  name="bio"
                  maxLength={120}
                  rows={3}
                  placeholder="Во что играешь и когда обычно свободен?"
                  value={bio}
                  onChange={(e) => describe(e.target.value)}
                />
              </label>
              <fieldset>
                <legend>Любимые игры</legend>
                <div className="edit-games">
                  {games.map((g) => (
                    <label key={g}>
                      <input
                        type="checkbox"
                        name="game"
                        value={g}
                        checked={selected.includes(g)}
                        onChange={(e) =>
                          pick(
                            e.target.checked
                              ? [...selected, g]
                              : selected.filter((x) => x !== g),
                          )
                        }
                      />
                      <span>
                        {icons[g] ? (
                          <img src={"/games/" + icons[g] + ".svg"} alt="" />
                        ) : g === "CS2" ? (
                          <Crosshair size={17} />
                        ) : (
                          <Mountain size={17} />
                        )}
                        {g}
                        {selected.includes(g) && <Check size={15} />}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {error && <p role="alert">{error}</p>}
              <div className="edit-save">
                <button className="btn" disabled={busy} type="submit">
                  Сохранить
                </button>
                <button type="button" onClick={cancel}>
                  Отмена
                </button>
              </div>
            </section>
          </form>
        </div>
      </div>
    </>
  );
}
