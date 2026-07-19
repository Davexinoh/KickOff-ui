import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchContests, type ContestAccount } from "../lib/anchor";
import { fixtureName, fixtureStage } from "../lib/fixtures";
import { sol, stateName, timeLeft } from "../lib/format";

export default function Contests() {
  const [contests, setContests] = useState<ContestAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchContests().then((c) => setContests(c.sort((a, b) => a.state - b.state))).catch((e) => setError(e?.message ?? String(e)));
  }, []);
  return (
    <>
      <header className="hero">
        <span className="kicker">World Cup 2026 · scored by TxODDS oracle</span>
        <h1><span className="stroke">Draft your</span><br /><span className="volt">matchday</span></h1>
        <p>Pick match outcomes. Captain one for double points. Top card takes the pool. Every point scored from real, Merkle-proven TxLINE match data.</p>
        {contests && contests.length > 0 && (
          <div className="scorebug fade-in">
            <div className="cell"><span className="n">{contests.length}</span><span className="l">contests</span></div>
            <div className="cell"><span className="n">{contests.reduce((a, x) => a + x.entryCount, 0)}</span><span className="l">entries</span></div>
            <div className="cell"><span className="n">{contests.filter((x) => x.state === 1).length}</span><span className="l">scored</span></div>
          </div>
        )}
      </header>
      <main className="container">
        {error && <div className="notice err" style={{ marginTop: 24 }}>Could not load contests: {error}</div>}
        {!contests && !error && <div className="grid" style={{ paddingTop: 40 }}><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>}
        {contests && (
          <>
            <div className="section-head"><h2>Contests</h2><span className="count">{contests.length} onchain</span></div>
            {contests.length === 0 ? (
              <div className="empty fade-in">
                <span className="big">No contests yet</span>
                <span>Open one on the next fixture and draft your card.</span>
                <Link to="/create" className="cta ghost" style={{ marginTop: 8, padding: "12px 22px" }}>Create a contest</Link>
              </div>
            ) : (
              <div className="grid">
                {contests.map((c, i) => {
                  const st = stateName(c.state);
                  return (
                    <Link key={c.publicKey.toBase58()} to={`/contest/${c.publicKey.toBase58()}`} className="card fade-in" style={{ animationDelay: `${Math.min(i * 60, 300)}ms` }}>
                      <span className="fixture">{fixtureStage(c.fixtureId.toString())} · {fixtureName(c.fixtureId.toString())}</span>
                      <span className="title">{c.title}</span>
                      <div className="poolrow">
                        <div className="stat"><div className="n">{sol(c.pool)}</div><div className="l">SOL pool</div></div>
                        <div className="stat"><div className="n">{c.entryCount}</div><div className="l">entries</div></div>
                        <div className="stat"><div className="n">{sol(c.entryFee)}</div><div className="l">entry</div></div>
                      </div>
                      <div className="meta">
                        <span className={`status ${st}`}>{st}</span>
                        <span>{st === "open" ? timeLeft(c.closeTs.toNumber()) : ""}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
