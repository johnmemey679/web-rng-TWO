import { createServerFn } from "@tanstack/react-start";
import { ADMIN_LIMITS } from "./server";
import { WEATHER_BY_ID } from "./weather";
import { validGift, type GiftReward } from "./gifts";

export type AdminCommand =
  | { type: "luck"; mult: number; minutes: number }
  | { type: "speed"; mult: number; minutes: number }
  | { type: "weather"; weather: string | null; minutes: number }
  | { type: "announce"; text: string }
  | { type: "storm"; count: number }
  | { type: "gift"; reward: GiftReward }
  | { type: "reset" };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The code lives only on the server. Wrong guesses are slowed down. */
async function codeOk(code: unknown): Promise<boolean> {
  const real = process.env["ADMIN_CODE"];
  if (!real || typeof code !== "string" || code.length > 64) {
    await sleep(700);
    return false;
  }
  let diff = code.length ^ real.length;
  for (let i = 0; i < real.length; i++) diff |= (code.charCodeAt(i) || 0) ^ real.charCodeAt(i);
  if (diff !== 0) await sleep(700);
  return diff === 0;
}

const clamp = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

const until = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => ({ code: String(input?.code ?? "") }))
  .handler(async ({ data }) => ({ ok: await codeOk(data.code) }));

export const adminCommand = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; command: AdminCommand }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    if (!(await codeOk(data?.code))) return { ok: false, error: "Wrong admin code" };
    const cmd = data.command;
    const now = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const table = () => supabaseAdmin.from("server_state");

    let patch: Record<string, unknown>;
    switch (cmd?.type) {
      case "gift": {
        const reward = validGift(cmd.reward);
        if (!reward) return { ok: false, error: "Invalid gift or amount" };
        const { error } = await supabaseAdmin.rpc("append_server_gift", { event: { ...reward, id: crypto.randomUUID(), at: Date.now() } });
        return error ? { ok: false, error: "Could not send the gift" } : { ok: true };
      }
      case "luck":
      case "speed": {
        const minutes = clamp(cmd.minutes, 0, ADMIN_LIMITS.minutes);
        const mult = clamp(cmd.mult, 1, cmd.type === "luck" ? ADMIN_LIMITS.luck : ADMIN_LIMITS.speed);
        const on = minutes > 0 && mult > 1;
        patch = { [`${cmd.type}_mult`]: on ? mult : 1, [`${cmd.type}_until`]: on ? until(minutes) : null };
        break;
      }
      case "weather": {
        const minutes = clamp(cmd.minutes, 0, ADMIN_LIMITS.minutes);
        const id = typeof cmd.weather === "string" && WEATHER_BY_ID[cmd.weather] ? cmd.weather : null;
        const on = !!id && minutes > 0;
        patch = { weather: on ? id : null, weather_until: on ? until(minutes) : null };
        break;
      }
      case "announce": {
        const text = String(cmd.text ?? "").trim().slice(0, ADMIN_LIMITS.text);
        if (!text) return { ok: false, error: "Type a message first" };
        const { data: row } = await table().select("announcement_seq").eq("id", 1).single();
        patch = { announcement: text, announcement_seq: Number(row?.announcement_seq ?? 0) + 1, announced_at: now };
        break;
      }
      case "storm": {
        const { data: row } = await table().select("storm_seq").eq("id", 1).single();
        patch = {
          storm_seq: Number(row?.storm_seq ?? 0) + 1,
          storm_at: now,
          storm_count: Math.round(clamp(cmd.count, 1, ADMIN_LIMITS.storm)),
        };
        break;
      }
      case "reset":
        patch = { luck_mult: 1, luck_until: null, speed_mult: 1, speed_until: null, weather: null, weather_until: null };
        break;
      default:
        return { ok: false, error: "Unknown command" };
    }

    const { error } = await table().update({ ...patch, updated_at: now }).eq("id", 1);
    if (error) {
      console.error("admin command failed", error);
      return { ok: false, error: "Could not reach the server" };
    }
    return { ok: true };
  });
