import { createServerFn } from "@tanstack/react-start";
import type { AdminCommand } from "./store.server";

export type { AdminCommand } from "./store.server";

/**
 * The admin code and its comparison live in store.server.ts, which never reaches the
 * browser. This module only forwards the request so the code cannot be read out of the
 * client bundle. A deployment can override it with the ADMIN_CODE environment variable.
 */
const serverStore = () => import("./store.server");

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string }) => ({ code: String(input?.code ?? "") }))
  .handler(async ({ data }) => {
    const { checkAdminCode, usingDefaultAdminCode } = await serverStore();
    return { ok: await checkAdminCode(data.code), defaultCode: usingDefaultAdminCode() };
  });

export const adminCommand = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; command: AdminCommand }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const { checkAdminCode, applyCommand } = await serverStore();
    if (!(await checkAdminCode(data?.code))) return { ok: false, error: "Wrong admin code" };
    try {
      return applyCommand(data.command);
    } catch (error) {
      console.error("admin command failed", error);
      return { ok: false, error: "Could not reach the server" };
    }
  });
