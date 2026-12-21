"use client";
import { SubmitDemo } from "./review";
import { Store } from "lucide-react";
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
  const zoneFields = zones.map((i) => [
    get("zone" + i),
    get("spec" + i),
    get("count" + i) + " ПК",
    get("price" + i) + " ₸/ч",
  ]);
  return (
    <div className="wrap panel slim wide-form cs-owner">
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
        {data && (
          <SubmitDemo
            listing={{
              name: get("name"),
              address: get("address"),
              about: get("about"),
              zoneFields,
              zones: zoneFields.map((fields) => fields.join(" · ")),
            }}
          />
        )}
        <button className="btn soft" onClick={() => preview(null)}>
          Вернуться к редактированию
        </button>
      </section>
      <section hidden={!!data}>
        <header>
          <div>
            <Store size={18} /> Кабинет клуба
          </div>
          <h1>Страница клуба</h1>
          <p>
            Добавь описание, оборудование и тарифы. Проверь, как игроки увидят
            зал.
          </p>
        </header>
        <p>
          Черновик сбросится при обновлении страницы. Из предпросмотра можно
          сохранить заявку в тестовую очередь.
        </p>
        <form
          className="formgrid"
          onInput={(e) => {
            const field = e.target;
            if (
              field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement
            )
              field.setCustomValidity("");
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const values = new FormData(form);
            for (const field of form.querySelectorAll<
              HTMLInputElement | HTMLTextAreaElement
            >("input[required], textarea[required]")) {
              const value = field.value.trim();
              if (!value) {
                field.setCustomValidity(
                  "Заполни поле. Одних пробелов недостаточно.",
                );
                field.reportValidity();
                return;
              }
              values.set(field.name, value);
            }
            preview(values);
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
