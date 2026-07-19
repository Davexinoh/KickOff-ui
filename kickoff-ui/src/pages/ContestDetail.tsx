import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { PublicKey } from "@solana/web3.js";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import {
  fetchContest,
  fetchEntries,
  writeProgram,
  vaultPda,
  entryPda,
  SystemProgram,
  type ContestAccount,
  type EntryAccount,
} from "../lib/anchor";
import { MENU, MAX_PICKS, menuByStatKey } from "../lib/menu";
import { fixtureName, fixtureStage } from "../lib/fixtures";
import { sol, stateName, timeLeft, scoreCard } from "../lib/format";

type Draft = { statKey: number; isCaptain: boolean };

export default function ContestDetail() {
  const { pubkey } = useParams<{ pubkey: string }>();
  const wallet = useAnchorWallet();
  const [c, setC] = useState<ContestAccount | null>(null);
  const [entries, setEntries] = useState<EntryAccount[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(() => {
    if (!pubkey) return;
    const pk = new PublicKey(pubkey);
    fetchContest(pk).then(setC).catch((e) => setError(e?.message ?? String(e)));
    fetchEntries(pk).then(setEntries).catch(() => {});
  }, [pubkey]);

  useEffect(load, [load]);

  const observedMap = useMemo(() => {
    const m = new Map<number, number>();
    (c?.observed ?? []).forEach((s) => m.set(s.statKey, s.value));
    return m;
  }, [c]);

  if (error) return <main className="container"><div className="notice err" style={{ marginTop: 40 }}>Contest not found: {error}</div></main>;
  if (!c) return <main className="container"><div className="grid" style={{ paddingTop: 48 }}><div className="skeleton" style={{ gridColumn: "1 / -1", height: 260 }} /></div></main>;

  const st = stateName(c.state);
  const closed = Date.now() / 1000 >= c.closeTs.toNumber();
  const myKey = wallet?.publicKey.toBase58();
  const alreadyEntered = entries.some((e) => e.player.toBase58() === myKey);

  function togglePick(statKey: number) {
    setDraft((d) => {
      const exists = d.find((p) => p.statKey === statKey);
      if (exists) return d.filter((p) => p.statKey !== statKey);
      if (d.length >= MAX_PICKS) return d;
      return [...d, { statKey, isCaptain: d.length === 0 }]; // first pick defaults captain
    });
  }
  function setCaptain(statKey: number) {
    setDraft((d) => d.map((p) => ({ ...p, isCaptain: p.statKey === statKey })));
  }

  async function submitCard() {
    if (!wallet || !c) return;
    setBusy(true); setNotice(null);
    try {
      if (draft.length === 0) throw new Error("Pick at least one outcome.");
      if (!draft.some((p) => p.isCaptain)) throw new Error("Choose a captain.");
      const picks = draft.map((p) => {
        const m = menuByStatKey(p.statKey)!;
        return { statKey: p.statKey, weight: m.weight, isCaptain: p.isCaptain };
      });
      const program = writeProgram(wallet);
      await program.methods
        .enter(picks)
        .accounts({
          contest: c.publicKey,
          vault: vaultPda(c.publicKey),
          entry: entryPda(c.publicKey, wallet.publicKey),
          player: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
      setNotice({ kind: "ok", text: "Card submitted. Locked at kickoff." });
      setDraft([]);
      load();
    } catch (e: unknown) {
      setNotice({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    } finally { setBusy(false); }
  }

  async function claim() {
    if (!wallet || !c) return;
    setBusy(true); setNotice(null);
    try {
      const program = writeProgram(wallet);
      const method = st === "voided" ? "refund" : "claimPrize";
      await program.methods[method]()
        .accounts({
          contest: c.publicKey,
          vault: vaultPda(c.publicKey),
          entry: entryPda(c.publicKey, wallet.publicKey),
          player: wallet.publicKey,
        })
        .rpc();
      setNotice({ kind: "ok", text: st === "voided" ? "Refunded." : "Prize claimed. Check your balance." });
      load();
    } catch (e: unknown) {
      setNotice({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    } finally { setBusy(false); }
  }

  // leaderboard: live projected (open) or final (scored)
  const ranked = entries
    .map((e) => ({ player: e.player.toBase58(), score: st === "scored" ? e.score : scoreCard(e.picks, observedMap), entered: true }))
    .sort((a, b) => b.score - a.score);
  const topScore = c.winningScore;

  return (
    <main className="container">
      <div style={{ padding: "40px 0 8px" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--chalk-60)" }}>
          {fixtureStage(c.fixtureId.toString())} · {fixtureName(c.fixtureId.toString())}
        </p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(30px,4.5vw,52px)", textTransform: "uppercase", lineHeight: 1.02, margin: "8px 0 18px" }}>
          {c.title}
        </h1>
        <div className="poolrow">
          <div className="stat"><div className="n">{sol(c.pool)} SOL</div><div className="l">prize pool</div></div>
          <div className="stat"><div className="n">{c.entryCount}</div><div className="l">entries</div></div>
          <div className="stat"><div className="n">{sol(c.entryFee)} SOL</div><div className="l">entry fee</div></div>
          <div className="stat"><div className="n">{st === "open" ? timeLeft(c.closeTs.toNumber()) : st}</div><div className="l">status</div></div>
        </div>
      </div>

      {st === "open" && !closed && !alreadyEntered && (
        <div className="draft">
          <section className="fade-in">
            <div className="section-head"><h2>Draft your card</h2><span className="count">{draft.length}/{MAX_PICKS} · captain ×2</span></div>
            <div className="menu-grid">
              {MENU.map((m) => {
                const picked = draft.find((p) => p.statKey === m.statKey);
                const cls = picked ? (picked.isCaptain ? "pick captain" : "pick on") : "pick";
                return (
                  <div key={m.id} className={cls} onClick={() => togglePick(m.statKey)}>
                    {picked?.isCaptain && <span className="cap-badge">Captain ×2</span>}
                    <span className="plabel">{m.label}</span>
                    <span className="phint">{m.hint}</span>
                    {picked && !picked.isCaptain && (
                      <button className="cap-toggle" onClick={(e) => { e.stopPropagation(); setCaptain(m.statKey); }}>
                        Make captain
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="panel">
            <h3>Your card</h3>
            {draft.length === 0 ? (
              <div className="slip-empty">Tap outcomes to draft them. One is your captain, scoring double.</div>
            ) : (
              draft.map((p) => {
                const m = menuByStatKey(p.statKey)!;
                return (
                  <div className="slip-row" key={p.statKey}>
                    <span>{m.label}</span>
                    <span>{p.isCaptain ? <span className="cap">CAPTAIN ×2</span> : `${m.weight}/unit`}</span>
                  </div>
                );
              })
            )}
            <div className="kv"><span className="k">Entry fee</span><span className="v">{sol(c.entryFee)} SOL</span></div>
            <button className="cta" onClick={submitCard} disabled={busy || !wallet || draft.length === 0}>
              {wallet ? (busy ? "Submitting…" : "Enter contest") : "Connect wallet"}
            </button>
            {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}
          </aside>
        </div>
      )}

      {(alreadyEntered || closed || st !== "open") && (
        <>
          <div className="section-head">
            <h2>{st === "scored" ? "Final leaderboard" : "Live leaderboard"}</h2>
            <span className="count">{st === "scored" ? "scored from TxLINE" : closed ? "awaiting settlement" : "projected"}</span>
          </div>
          {ranked.length === 0 ? (
            <div className="empty"><span className="big">No entries yet</span></div>
          ) : (
            <div className="board">
              {ranked.map((r, i) => {
                const isWinner = st === "scored" && r.score === topScore;
                const isMe = r.player === myKey;
                return (
                  <div key={r.player} className={`board-row ${isWinner ? "win" : ""} fade-in`} style={{ animationDelay: `${Math.min(i * 40, 240)}ms` }}>
                    <span className="rank">{i + 1}</span>
                    <span className="who">{r.player.slice(0, 8)}…{isMe && <span className="you">YOU</span>}</span>
                    <span className="pts">{r.score}</span>
                  </div>
                );
              })}
            </div>
          )}

          {st === "scored" && alreadyEntered && (
            <button className="cta" style={{ maxWidth: 320 }} onClick={claim} disabled={busy || !wallet}>
              {busy ? "Claiming…" : "Claim prize if you won"}
            </button>
          )}
          {st === "voided" && alreadyEntered && (
            <button className="cta ghost" style={{ maxWidth: 320 }} onClick={claim} disabled={busy || !wallet}>
              {busy ? "Refunding…" : "Claim refund"}
            </button>
          )}
          {notice && <div className="notice" style={{ marginTop: 16, maxWidth: 420 }}>{notice.text}</div>}
        </>
      )}
    </main>
  );
}
