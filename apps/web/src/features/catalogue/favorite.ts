import { scope } from "../identity/profiles";
const key = "cyberseat-favorite-orbit-v1";

export function favoriteKey() {
  const { id, original } = scope();
  return id === original ? key : key + "-" + id;
}
