"use client";
import { AvatarCrop } from "./avatar-crop";
import { useState, useEffect, useRef } from "react";
import { X, ImagePlus } from "lucide-react";
import { setAppearance, type Profile } from "./profiles";
export const covers = {
  mountains: ["Горы", "/ridge.webp"],
  club: ["Клуб", "/arena.webp"],
  player: ["Игрок", "/hero.webp"],
};

const avatarFormats = ["image/jpeg", "image/webp", "image/png"];

export function coverUrl(key = "mountains") {
  if (isCustom(key)) return 'url("' + key + '")';
  const cover = Object.hasOwn(covers, key)
    ? covers[key as keyof typeof covers]
    : covers.mountains;
  return "url(" + cover[1] + ")";
}
export function isCustom(key?: string) {
  return (
    key?.startsWith("data:image/webp;base64,") &&
    !/[^A-Za-z0-9+/=]/.test(key.slice(23))
  );
}
export function CoverPicker({
  cover,
  change,
}: {
  cover: string;
  change: (value: string) => void;
}) {
  const [file, choose] = useState<File>();
  const [source, remember] = useState<File>();
  const [error, warn] = useState("");
  return (
    <>
      <div className="cover-pick">
        <strong>Обложка</strong>
        <label>
          <ImagePlus size={17} />
          {isCustom(cover) ? "Заменить" : "Загрузить свою"}
          <input
            aria-label="Загрузить обложку"
            type="file"
            accept={avatarFormats.join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > 8 * 1024 * 1024 || !avatarFormats.includes(f.type))
                return warn("Выбери PNG, JPG или WebP до 8 МБ.");
              warn("");
              choose(f);
            }}
          />
        </label>
        {isCustom(cover) && (
          <button
            type="button"
            onClick={() => {
              if (source) return choose(source);
              try {
                const data = atob(cover.slice(cover.indexOf(",") + 1));
                choose(
                  new File(
                    [Uint8Array.from(data, (c) => c.charCodeAt(0))],
                    "cover.webp",
                    { type: "image/webp" },
                  ),
                );
              } catch {
                warn("Выбери исходное фото заново.");
              }
            }}
          >
            Подогнать
          </button>
        )}
        {error && <span role="alert">{error}</span>}
      </div>
      <div className="player-covers">
        {Object.entries(covers).map(([key, [label]]) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === cover}
            onClick={() => {
              warn("");
              change(key);
            }}
            style={{ backgroundImage: coverUrl(key) }}
          >
            {label}
          </button>
        ))}
      </div>
      {file && (
        <AvatarCrop
          banner
          file={file}
          finish={(result) => {
            if (result) {
              remember(file);
              change(result);
            }
            choose(undefined);
          }}
        />
      )}
    </>
  );
}
export function Avatar({ src }: { src?: string }) {
  return (
    <span className="player-avatar">
      {src?.startsWith("data:image/webp;base64,") ? (
        <img alt="" src={src} />
      ) : null}
    </span>
  );
}
export function Appearance({
  profile,
  close,
}: {
  profile: Profile;
  close: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [initial] = useState(profile);
  const [avatar, set] = useState(profile.avatar ?? "");
  const [cover, select] = useState(profile.cover ?? "mountains");
  const [error, warn] = useState("");
  const [crop, startCrop] = useState<File>();
  const busy = !!crop;
  useEffect(() => {
    modal.current?.showModal();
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
  return (
    <>
      {crop && (
        <AvatarCrop
          file={crop}
          finish={(value) => {
            if (value) set(value);
            startCrop(undefined);
          }}
        />
      )}
      <dialog
        className="player-custom"
        ref={modal}
        onClose={close}
        aria-labelledby="custom-title"
      >
        <div className="player-heading">
          <h2 id="custom-title">Аватар и обложка</h2>
          <button aria-label="Закрыть" onClick={() => modal.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <div
          className={
            "player-preview" + (isCustom(cover) ? " custom-cover" : "")
          }
          style={{ backgroundImage: coverUrl(cover) }}
        >
          <Avatar src={avatar} />
        </div>
        <div className="player-upload">
          <label className="btn soft">
            Загрузить фото
            <input
              type="file"
              accept={avatarFormats.join(",")}
              disabled={busy}
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {avatar && <button onClick={() => set("")}>Сбросить</button>}
        </div>
        <CoverPicker cover={cover} change={select} />
        <p>Фото и обложка хранятся только в этом браузере.</p>
        {error && <p role="alert">{error}</p>}
        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            try {
              const conflict = setAppearance(initial, avatar, cover);
              if (conflict) return warn(conflict);
              location.reload();
            } catch {
              warn(
                "Не удалось сохранить. Проверь профиль и свободное место в браузере.",
              );
            }
          }}
        >
          Сохранить
        </button>
      </dialog>
    </>
  );
}
