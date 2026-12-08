import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { fetchServerState } from "./state.functions";
import { EMPTY_SERVER, liveServer, type ServerState } from "./server";

/** How often open games pick up admin events (boosts, weather, gifts, announcements). */
const POLL_MS = 2500;

/**
 * Shared state is server-owned; the browser only polls it. Everything that must
 * survive a refresh (auras, coins, potions) lives in the local save instead.
 */
export function useServerState() {
  const [server, setServer] = useState<ServerState>(EMPTY_SERVER);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const fetchState = useServerFn(fetchServerState);

  useEffect(() => {
    let alive = true;
    let last = "";

    const load = async () => {
      try {
        const data = await fetchState();
        if (!alive || !data) return;
        // Polling returns an identical payload most of the time; skip the re-render.
        const key = JSON.stringify(data);
        if (key !== last) {
          last = key;
          setServer(data);
        }
        setReady(true);
      } catch {
        // Server unreachable: the game keeps running on its local save.
      }
    };

    void load();
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);

    return () => {
      alive = false;
      window.clearInterval(poll);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchState]);

  const live = useMemo(() => liveServer(server, now), [server, now]);

  return { server, live, ready };
}
