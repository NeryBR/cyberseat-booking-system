// Only the current tab chooses a lobby. Tabs sharing its ID see the same roster.
export const rosterKey = (id: string) => "squad-v1:" + id;
export const newRoster = () => ["", "", "Ты", "", ""];

export function validPlayers(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length === 5 &&
    value.every((name) => typeof name === "string" && name.length <= 18)
  );
}

export function readRoster(id?: string): string[] | null {
  try {
    const room = id ?? sessionStorage.getItem("lobby");
    if (!room) return null;
    const data: unknown = JSON.parse(
      localStorage.getItem(rosterKey(room)) || "null",
    );
    return validPlayers(data) && data[2].trim() ? data : null;
  } catch {
    return null;
  }
}

export function saveRoster(id: string, roster: string[]) {
  localStorage.setItem(rosterKey(id), JSON.stringify(roster));
}
