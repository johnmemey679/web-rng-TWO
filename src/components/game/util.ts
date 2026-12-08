import type { CSSProperties } from "react";

export const fmt = (n: number) => Math.floor(n).toLocaleString("en-US");

export const mmss = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export const mult = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2)}x`;

export const auraVar = (color: string, extra?: CSSProperties): CSSProperties =>
  ({ "--aura": color, ...extra }) as CSSProperties;
