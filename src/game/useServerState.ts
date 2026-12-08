import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EMPTY_SERVER, fromRow, liveServer, type ServerRow, type ServerState } from "./server";

/** Live shared state: loaded once, then pushed to every open game the moment the admin changes it. */
export function useServerState() {
  const [server, setServer] = useState<ServerState>(EMPTY_SERVER);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data } = await supabase.from("server_state").select("*").eq("id", 1).maybeSingle();
      if (!alive || !data) return;
      setServer(fromRow(data as ServerRow));
      setReady(true);
    };
    void load();

    const channel = supabase
      .channel(`server-state-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "server_state" }, (payload) => {
        setServer(fromRow(payload.new as ServerRow));
        setReady(true);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void load();
      });

    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const tick = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      alive = false;
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, []);

  const live = useMemo(() => liveServer(server, now), [server, now]);
  return { server, live, ready };
}
