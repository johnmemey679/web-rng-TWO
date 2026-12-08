import { createServerFn } from "@tanstack/react-start";
import type { RareEvent } from "./server";

/** Shared state every open game polls. Read-only for players; only the admin panel writes. */
export const fetchServerState = createServerFn({ method: "GET" }).handler(async () => {
  const { readServerState } = await import("./store.server");
  return readServerState();
});

/**
 * A player reporting a rare roll for the global chat feed. The browser only says what it
 * rolled; the server looks up the aura's real odds, decides whether it belongs in the feed
 * and rate limits bursts, so a forged report cannot invent a rank.
 */
export const reportRareRoll = createServerFn({ method: "POST" })
  .inputValidator((input: { player?: string; aura?: string; chance?: number }) => ({
    player: String(input?.player ?? ""),
    aura: String(input?.aura ?? ""),
    chance: Number(input?.chance ?? 0),
  }))
  .handler(async ({ data }): Promise<{ rares: RareEvent[] }> => {
    const { reportRoll } = await import("./store.server");
    return { rares: reportRoll(data).rares ?? [] };
  });
