"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import "./avatar-crop.css";

type Point = { x: number; y: number };
const initial = { x: 0, y: 0, zoom: 1 };
const clamp = (n: number, limit: number) =>
  Math.min(limit, Math.max(-limit, n));

export function AvatarCrop({
  file,
  banner = false,
  finish,
}: {
  file: File;
  banner?: boolean;
  finish: (value?: string) => void;
}) {
  const diameter = banner ? 0.9 : 0.8;
  const aspect = banner ? 5.5 : 1;
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<ImageBitmap>();
  const [error, warn] = useState("");
  const [view, set] = useState(initial);
  const pointers = useRef(new Map<number, Point>());
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let disposed = false,
      bitmap: ImageBitmap | undefined;
    createImageBitmap(file)
      .then((img) => {
        if (disposed) {
          img.close();
          return;
        }
        bitmap = img;
        setImage(img);
      })
      .catch(() => {
        if (!disposed)
          warn("Не удалось открыть изображение. Выбери другое фото.");
      });
    return () => {
      disposed = true;
      bitmap?.close();
      el.close();
    };
  }, [file]);
  // Offsets use fractions of the crop width, independent of the screen size.
  function move(dx: number, dy: number, factor = 1) {
    if (!image) return;
    const size = Math.min(image.width, image.height * aspect);
    set((old) => {
      const zoom = Math.max(1, Math.min(4, old.zoom * factor));
      const ratio = zoom / old.zoom;
      return {
        zoom,
        x: clamp(old.x * ratio + dx, ((image.width * zoom) / size - 1) / 2),
        y: clamp(
          old.y * ratio + dy,
          ((image.height * zoom) / size - 1 / aspect) / 2,
        ),
      };
    });
  }
  function drag(e: React.PointerEvent<HTMLCanvasElement>) {
    const pts = pointers.current;
    const prev = pts.get(e.pointerId);
    if (!prev) return;
    const side = e.currentTarget.getBoundingClientRect().width * diameter;
    const next = { x: e.clientX, y: e.clientY };
    pts.set(e.pointerId, next);
    const other = [...pts].find(([id]) => id !== e.pointerId)?.[1];
    const dx = (next.x - prev.x) / side,
      dy = (next.y - prev.y) / side;
    if (!other) return move(dx, dy);
    const dist = (a: Point) => Math.hypot(other.x - a.x, other.y - a.y);
    move(dx / 2, dy / 2, dist(next) / Math.max(1, dist(prev)));
  }
  useEffect(() => {
    if (!image || !preview.current) return;
    const canvas = preview.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const side = canvas.width * diameter,
      scale = (side * view.zoom) / Math.min(image.width, image.height * aspect);
    const w = image.width * scale,
      h = image.height * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      (canvas.width - w) / 2 + view.x * side,
      (canvas.height - h) / 2 + view.y * side,
      w,
      h,
    );
  }, [image, view, aspect, diameter]);
  function apply() {
    if (!image) return;
    const out = document.createElement("canvas");
    out.width = banner ? 1650 : 320;
    out.height = banner ? 300 : 320;
    const ctx = out.getContext("2d");
    if (!ctx) return warn("Не удалось обработать фото.");
    const side = Math.min(image.width, image.height * aspect) / view.zoom;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image,
      (image.width - side) / 2 - view.x * side,
      (image.height - side / aspect) / 2 - view.y * side,
      side,
      side / aspect,
      0,
      0,
      out.width,
      out.height,
    );
    const result = out.toDataURL("image/webp", banner ? 0.84 : 0.9);
    if (!result.startsWith("data:image/webp;"))
      return warn("Браузер не поддерживает сохранение в WebP.");
    finish(result);
  }
  return (
    <dialog
      ref={dialog}
      className={banner ? "avatar-crop banner-crop" : "avatar-crop"}
      onClose={(e) => e.stopPropagation()}
      aria-labelledby="crop-title"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <h2 id="crop-title">
        {banner ? "Настрой обложку" : "Подгони фото под круг"}
      </h2>
      <p>
        Перетащи фото и выбери масштаб.
        {banner && " На телефоне видна центральная часть баннера."}
      </p>
      <div className="crop-stage">
        <canvas
          width={banner ? 1320 : 800}
          height={banner ? 600 : 800}
          ref={preview}
          tabIndex={0}
          aria-label="Перемещение фото стрелками"
          onKeyDown={(e) => {
            const steps: Record<string, number[]> = {
              ArrowUp: [0, -1],
              ArrowDown: [0, 1],
              ArrowLeft: [-1, 0],
              ArrowRight: [1, 0],
            };
            const delta = steps[e.key];
            if (delta) {
              e.preventDefault();
              move(delta[0] * 0.025, delta[1] * 0.025);
            }
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || pointers.current.size >= 2) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={drag}
          onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        />
      </div>
      <div className="crop-tools">
        <button
          type="button"
          aria-label="Уменьшить"
          disabled={view.zoom <= 1}
          onClick={() => move(0, 0, 1 / 1.15)}
        >
          <Minus size={18} />
        </button>
        <input
          type="range"
          aria-label="Масштаб"
          min="1"
          max="4"
          step=".01"
          value={view.zoom}
          onChange={(e) => move(0, 0, Number(e.target.value) / view.zoom)}
        />
        <button
          type="button"
          aria-label="Увеличить"
          disabled={view.zoom >= 4}
          onClick={() => move(0, 0, 1.15)}
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          aria-label="Сбросить кадр"
          onClick={() => set(initial)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="crop-actions">
        <button className="btn soft" type="button" onClick={() => finish()}>
          Отмена
        </button>
        <button type="button" className="btn" disabled={!image} onClick={apply}>
          Применить
        </button>
      </div>
    </dialog>
  );
}
