import { busy, type Visit } from "./availability";
export const KEY = "orbit-bookings-v1";
export function saveVisits(visits: Visit[]) {
  localStorage.setItem(KEY, JSON.stringify(visits));
}
export function load(): Visit[] {
  const data = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (v) =>
        v &&
        typeof v.id === "string" &&
        Number.isFinite(v.start) &&
        Number.isFinite(v.end) &&
        Number.isFinite(v.price) &&
        Array.isArray(v.seats) &&
        v.seats.every(Number.isInteger),
    )
  )
    throw Error("Invalid data");
  return data;
}
export function readBookings(): Visit[] {
  try {
    return load();
  } catch {
    return [];
  }
}

export function occupiedSeats(start: number, end: number) {
  return busy(readBookings(), start, end);
}
