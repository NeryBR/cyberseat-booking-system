"use client";
import { SeatPreview } from "./seat-preview";
import { useEffect, useState } from "react";
export default function Owner() {
  const [data, preview] = useState<FormData | null>(null);
  const [zones, update] = useState([0]);
  const [photo, setPhoto] = useState("");
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const get = (key: string) => String(data?.get(key) || "");
  return (
    <div className="wrap panel slim wide-form">
      <section hidden={!data}>
        {photo && (
          <figure className="club-photo">
            <img alt={get("name")} src={photo} />
          </figure>
        )}
        <h1>{get("name")}</h1>
        <p>{get("address")}</p>
        <p>{get("about")}</p>
        <a
          className="inline"
          target="_blank"
          rel="noopener"
          href={"https://2gis.kz/search/" + encodeURIComponent(get("address"))}
        >
          Открыть в 2ГИС ↗
        </a>
        {zones.map((i) => (
          <div key={i} className="my-6">
            <h2>{get("zone" + i)}</h2>
            <p>
              {get("spec" + i)} · {get("count" + i)} ПК · {get("price" + i)} ₸/ч
            </p>
          </div>
        ))}
        {data && (
          <SeatPreview
            zones={zones.map((id) => ({
              id,
              name: get("zone" + id),
              spec: get("spec" + id),
              price: get("price" + id),
              count: Number(get("count" + id)),
            }))}
          />
        )}
        <button className="btn soft" onClick={() => preview(null)}>
          Вернуться к редактированию
        </button>
      </section>
      <section hidden={!!data}>
        <h1>Кабинет клуба</h1>
        <p>
          Локальный предпросмотр. Заявка не отправляется, при перезагрузке
          данные сотрутся.
        </p>
        <form
          className="formgrid"
          onSubmit={(e) => {
            e.preventDefault();
            preview(new FormData(e.currentTarget));
            window.scrollTo(0, 0);
          }}
        >
          <label>
            Фото клуба · только на устройстве
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                setPhoto(file ? URL.createObjectURL(file) : "");
              }}
            />
          </label>
          <label>
            Название клуба
            <input required name="name" maxLength={100} />
          </label>
          <label>
            Город и адрес
            <input required name="address" />
          </label>
          <label>
            Описание, график и удобства
            <textarea required name="about" rows={4} />
          </label>
          {zones.map((i, j) => (
            <fieldset key={i} className="grid gap-3">
              <legend>Зона {j + 1}</legend>
              <label>
                Название зоны
                <input required name={"zone" + i} />
              </label>
              <label>
                Оборудование
                <input required name={"spec" + i} />
              </label>
              <label>
                Количество ПК
                <input
                  required
                  type="number"
                  min={1}
                  max={9999}
                  name={"count" + i}
                />
              </label>
              <label>
                Цена в тенге за час
                <input required type="number" min={1} name={"price" + i} />
              </label>
              {zones.length > 1 && (
                <button
                  type="button"
                  className="inline"
                  onClick={() => update(zones.filter((z) => z !== i))}
                >
                  Удалить зону
                </button>
              )}
            </fieldset>
          ))}
          <button
            type="button"
            className="btn soft"
            onClick={() => update([...zones, Math.max(...zones) + 1])}
          >
            Добавить зону
          </button>
          <button className="btn">Посмотреть страницу клуба</button>
        </form>
      </section>
    </div>
  );
}
