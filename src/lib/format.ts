import { BN } from "@coral-xyz/anchor";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
export function sol(l: BN | number): string {
  const n = typeof l === "number" ? l : l.toNumber();
  return (n / LAMPORTS_PER_SOL).toLocaleString(undefined, { maximumFractionDigits: 3 });
}
export function stateName(s: number): "open" | "scored" | "voided" { return s === 1 ? "scored" : s === 2 ? "voided" : "open"; }
export function timeLeft(closeTs: number): string {
  const ms = closeTs * 1000 - Date.now();
  if (ms <= 0) return "closed";
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  if (h >= 48) return `${Math.floor(h / 24)}d left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}
export function scoreCard(picks: { statKey: number; weight: number; isCaptain: boolean }[], observed: Map<number, number>): number {
  let t = 0;
  for (const p of picks) { const base = (observed.get(p.statKey) ?? 0) * p.weight; t += p.isCaptain ? base * 2 : base; }
  return t;
}
