import { AnchorProvider, BN, Program } from "@coral-xyz/anchor";
import { Connection, PublicKey, SystemProgram } from "@solana/web3.js";
import type { AnchorWallet } from "@solana/wallet-adapter-react";
import idl from "../idl/kickoff.json";

export const PROGRAM_ID = new PublicKey(
  import.meta.env.VITE_PROGRAM_ID ?? "9iJhnQ4nwrJBxeHtwE9tti63zYNUoRPmV4tLnBKCx9XV"
);
export const RPC_URL: string = import.meta.env.VITE_RPC_URL ?? "https://api.devnet.solana.com";
export const CLUSTER: string = import.meta.env.VITE_CLUSTER ?? "devnet";
export const connection = new Connection(RPC_URL, "confirmed");

export type Pick = { statKey: number; weight: number; isCaptain: boolean };
export type StatValue = { statKey: number; value: number };

export type ContestAccount = {
  publicKey: PublicKey;
  creator: PublicKey; settler: PublicKey;
  fixtureId: BN; entryFee: BN; closeTs: BN; pool: BN;
  entryCount: number; state: number;
  winner: PublicKey; winningScore: number; winnerCount: number;
  title: string; observed: StatValue[];
};
export type EntryAccount = {
  publicKey: PublicKey; contest: PublicKey; player: PublicKey;
  picks: Pick[]; score: number; scored: boolean; claimed: boolean;
};

const ro = new AnchorProvider(
  connection,
  { publicKey: PublicKey.default, signTransaction: async (t: any) => t, signAllTransactions: async (t: any) => t } as any,
  { commitment: "confirmed" }
);
export const readProgram: any = new Program(idl as any, PROGRAM_ID, ro as any);
export function writeProgram(wallet: AnchorWallet): any {
  return new Program(idl as any, PROGRAM_ID, new AnchorProvider(connection, wallet, { commitment: "confirmed" }));
}

export async function fetchContests(): Promise<ContestAccount[]> {
  const rows: any[] = await readProgram.account.contest.all();
  return rows.map((r) => ({ publicKey: r.publicKey, ...r.account }));
}
export async function fetchContest(pk: PublicKey): Promise<ContestAccount> {
  const a: any = await readProgram.account.contest.fetch(pk);
  return { publicKey: pk, ...a };
}
export async function fetchEntries(contest: PublicKey): Promise<EntryAccount[]> {
  const rows: any[] = await readProgram.account.entry.all([
    { memcmp: { offset: 8, bytes: contest.toBase58() } },
  ]);
  return rows.map((r) => ({ publicKey: r.publicKey, ...r.account }));
}

export function contestPda(creator: PublicKey, fixtureId: bigint): PublicKey {
  const f = Buffer.alloc(8); f.writeBigUInt64LE(fixtureId);
  return PublicKey.findProgramAddressSync([Buffer.from("contest"), creator.toBuffer(), f], PROGRAM_ID)[0];
}
export function vaultPda(contest: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("kvault"), contest.toBuffer()], PROGRAM_ID)[0];
}
export function entryPda(contest: PublicKey, player: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("entry"), contest.toBuffer(), player.toBuffer()], PROGRAM_ID)[0];
}

export { BN, SystemProgram };
