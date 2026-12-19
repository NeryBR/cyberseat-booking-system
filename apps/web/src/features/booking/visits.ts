import { scope } from "../identity/profiles";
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
export function mine(visit: Visit) {
  const { id, original } = scope();
  return (visit.profileId ?? original) === id;
}
export function readBookings(): Visit[] {
  try {
    return load().filter(mine);
  } catch {
    return [];
  }
}

export function occupiedSeats(start: number, end: number) {
  try {
    return busy(load(), start, end);
  } catch {
    return [];
  }
}
