import { createServerFn } from "@tanstack/react-start";

/** Shared state every open game polls. Read-only for players; only the admin panel writes. */
export const fetchServerState = createServerFn({ method: "GET" }).handler(async () => {
  const { readServerState } = await import("./store.server");
  return readServerState();
});
