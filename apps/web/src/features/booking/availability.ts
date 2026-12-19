export const rate = 1200;
export type Visit = {
  profileId?: string;
  id: string;
  start: number;
  end: number;
  seats: number[];
  price: number;
  cancelled: boolean;
};

export function busy(visits: Visit[], start: number, end: number) {
  return [
    ...new Set(
      visits
        .filter((v) => !v.cancelled && v.start < end && v.end > start)
        .flatMap((v) => v.seats),
    ),
  ];
}

export function findRow(count: number, blocked: number[]) {
  for (let row = 0; row <= 5; row += 5) {
    for (let i = 1; i <= 6 - count; i++) {
      const seats = Array.from({ length: count }, (_, j) => j + row + i);
      if (!seats.some((n) => blocked.includes(n))) return seats;
    }
  }
  return [];
}
