"use client";

import type { Ref } from "react";
import { ArrowRight, CheckCircle2, Info, Ticket, X } from "lucide-react";
import type { Visit } from "./availability";
import "./receipt.css";

const date = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Almaty",
});
const time = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Almaty",
});

export function Receipt({
  dialog,
  pending,
  saving,
  commit,
  close,
}: {
  dialog: Ref<HTMLDialogElement>;
  pending: Visit | null;
  saving: boolean;
  commit: () => void;
  close: () => void;
}) {
  const cancel = Boolean(pending?.id);
  return (
    <dialog
      className="cs-receipt"
      ref={dialog}
      aria-labelledby="cs-receipt-title"
      onCancel={(e) => {
        if (saving) e.preventDefault();
        else close();
      }}
    >
      {pending && (
        <>
          <header>
            <span>
              <Ticket size={18} /> Orbit Arena · Алматы
            </span>
            <button
              type="button"
              disabled={saving}
              aria-label="Закрыть"
              onClick={close}
            >
              <X size={20} />
            </button>
          </header>
          <h2 id="cs-receipt-title">
            {cancel ? "Отменить бронь?" : "Подтвердить бронь?"}
          </h2>
          <section className="cr-pass" aria-label="Детали сеанса">
            <div className="cr-times">
              <div>
                <span>Начало · {date.format(pending.start)}</span>
                <strong>{time.format(pending.start)}</strong>
              </div>
              <ArrowRight size={20} />
              <div>
                <span>Конец · {date.format(pending.end)}</span>
                <strong>{time.format(pending.end)}</strong>
              </div>
            </div>
            <div className="cr-row">
              <span>Основной зал · ПК</span>
              <div className="cr-seats">
                {pending.seats.map((n) => (
                  <b key={n}>{String(n).padStart(2, "0")}</b>
                ))}
              </div>
            </div>
            <div className="cr-row cr-price">
              <span>Стоимость сеанса</span>
              <strong>{pending.price.toLocaleString("ru-RU")} ₸</strong>
            </div>
          </section>
          <p>
            {cancel
              ? "Все места этой брони освободятся. Чтобы вернуть их, придётся забронировать заново."
              : "Тестовая бронь сохранится только в этом браузере. Без оплаты и передачи данных в клуб."}
          </p>
          <div className="cr-actions">
            <button
              className={cancel ? "btn cr-cancel" : "btn"}
              disabled={saving}
              onClick={commit}
            >
              {saving
                ? "Сохраняем…"
                : cancel
                  ? "Отменить бронь"
                  : "Подтвердить"}
            </button>
            <button className="btn soft" disabled={saving} onClick={close}>
              Назад
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export function BookingNotice({
  notice,
  error,
  historyOnly,
  clear,
  ticketId,
}: {
  notice: string;
  error: string;
  historyOnly: boolean;
  clear: () => void;
  ticketId: string;
}) {
  const created = !error && !historyOnly && notice.startsWith("Тестовая бронь");
  const success = created || (!error && notice.startsWith("Бронь отменена"));
  return (
    <div aria-live="polite" aria-atomic="true" className="ob-notice">
      {(notice || error) && (
        <div className="cr-message" data-success={success}>
          {success ? <CheckCircle2 size={22} /> : <Info size={22} />}
          <span>{error || notice}</span>
          {created && (
            <a
              href={
                ticketId
                  ? "/bookings#ticket-" + encodeURIComponent(ticketId)
                  : "/bookings"
              }
            >
              <Ticket size={17} />
              Мои брони
              <ArrowRight size={16} />
            </a>
          )}
          <button aria-label="Закрыть уведомление" onClick={clear}>
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
