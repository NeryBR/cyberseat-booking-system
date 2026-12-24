"use client";
import { useEffect, useState } from "react";
import { read } from "./profiles";

// Lobby invitations carry nicknames only. Never impersonate another captain.
export function useCaptainAvatar() {
  const [avatar, setAvatar] = useState("");
  useEffect(() => {
    function sync() {
      const lobby = sessionStorage.getItem("lobby");
      const guest = lobby && sessionStorage.getItem("guest") === lobby;
      const src = guest ? "" : read()?.avatar;
      setAvatar(src?.startsWith("data:image/webp;base64,") ? src : "");
    }
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  return avatar;
}
