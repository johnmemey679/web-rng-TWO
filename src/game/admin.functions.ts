import { createServerFn } from "@tanstack/react-start";
import type { AdminCommand } from "./store.server";

export type { AdminCommand } from "./store.server";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Used only when no ADMIN_CODE is configured for the deployment. */
const DEFAULT_ADMIN_CODE = "auraadmin";

/** The code lives only on the server. Wrong guesses are slowed down. */
async function codeOk(code: unknown): Promise<boolean> {
  const real = process.env["ADMIN_CODE"] || DEFAULT_ADMIN_CODE;
  if (typeof code !== "string" || code.length === 0 || code.length > 64) {
    await sleep(700);
    return false;
  }
  let diff = code.length ^ real.length;
  for (let i = 0; i < real.length; i++) diff |= (code.charCodeAt(i) || 0) ^ real.charCodeAt(i);
  if (diff !== 0) await sleep(700);
  return diff === 0;
}

/** True while the deployment has no ADMIN_CODE secret, so the panel can say so. */
const usingDefaultCode = () => !process.env["ADMIN_CODE"];

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => ({ code: String(input?.code ?? "") }))
  .handler(async ({ data }) => ({ ok: await codeOk(data.code), defaultCode: usingDefaultCode() }));

export const adminCommand = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; command: AdminCommand }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    if (!(await codeOk(data?.code))) return { ok: false, error: "Wrong admin code" };
    const { applyCommand } = await import("./store.server");
    try {
      return applyCommand(data.command);
    } catch (error) {
      console.error("admin command failed", error);
      return { ok: false, error: "Could not reach the server" };
    }
  });
