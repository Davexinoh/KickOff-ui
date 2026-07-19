import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { BN, SystemProgram, contestPda, vaultPda, writeProgram } from "../lib/anchor";
import { FIXTURES } from "../lib/fixtures";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

export default function CreateContest() {
  const wallet = useAnchorWallet();
  const navigate = useNavigate();
  const [fixtureId, setFixtureId] = useState("");
  const [entry, setEntry] = useState("0.1");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const upcoming = useMemo(
    () => Object.entries(FIXTURES).filter(([, f]) => new Date(f.kickoff).getTime() > Date.now())
      .sort(([, a], [, b]) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime()),
    []
  );

  async function create() {
    if (!wallet) return;
    setBusy(true); setNotice(null);
    try {
      const fx = FIXTURES[fixtureId] ?? (upcoming[0] && FIXTURES[upcoming[0][0]]);
      const fid = fixtureId || upcoming[0]?.[0];
      if (!fid || !fx) throw new Error("Pick a fixture.");
      if (!title.trim() || title.length > 64) throw new Error("Title required, up to 64 chars.");
      const closeTs = Math.floor(new Date(fx.kickoff).getTime() / 1000);
      if (closeTs <= Date.now() / 1000) throw new Error("That fixture has kicked off. Pick an upcoming one.");
      const fee = Math.floor(parseFloat(entry) * LAMPORTS_PER_SOL);
      if (!Number.isFinite(fee) || fee <= 0) throw new Error("Entry fee must be above 0.");

      const program = writeProgram(wallet);
      const contest = contestPda(wallet.publicKey, BigInt(fid));
      await program.methods
        .createContest(new BN(fid), new BN(fee), new BN(closeTs), title.trim())
        .accounts({ contest, vault: vaultPda(contest), creator: wallet.publicKey, systemProgram: SystemProgram.programId })
        .rpc();
      navigate(`/contest/${contest.toBase58()}`);
    } catch (e: unknown) {
      setNotice({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    } finally { setBusy(false); }
  }

  return (
    <main className="container">
      <div className="form fade-in">
        <h1 style={{ fontFamily: "var(--font-display)", textTransform: "uppercase", fontSize: 40 }}>Open a contest</h1>
        <p style={{ color: "var(--chalk-60)", fontSize: 15 }}>
          Set a fixture and an entry fee. Players draft cards until kickoff. At full time every card scores from TxLINE data — the top card takes the pool.
        </p>
        {upcoming.length === 0 ? (
          <div className="notice">No upcoming fixtures available right now.</div>
        ) : (
          <>
            <label>Fixture
              <select value={fixtureId || upcoming[0][0]} onChange={(e) => setFixtureId(e.target.value)}>
                {upcoming.map(([id, f]) => (
                  <option key={id} value={id}>{f.stage} — {f.name} ({new Date(f.kickoff).toUTCString().slice(0, 22)})</option>
                ))}
              </select>
            </label>
            <label>Entry fee (SOL)
              <input type="number" min="0.001" step="0.05" value={entry} onChange={(e) => setEntry(e.target.value)} />
            </label>
            <label>Contest title
              <input type="text" maxLength={64} placeholder="e.g. World Cup Final — draft your matchday" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <button className="cta" onClick={create} disabled={busy || !wallet}>
              {wallet ? (busy ? "Creating…" : "Create contest") : "Connect wallet to create"}
            </button>
          </>
        )}
        {notice && <div className={`notice ${notice.kind}`}>{notice.text}</div>}
      </div>
    </main>
  );
}
