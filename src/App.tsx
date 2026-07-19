import { useMemo } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter, SolflareWalletAdapter } from "@solana/wallet-adapter-wallets";
import Contests from "./pages/Contests";
import ContestDetail from "./pages/ContestDetail";
import CreateContest from "./pages/CreateContest";
import { RPC_URL, PROGRAM_ID, CLUSTER } from "./lib/anchor";

export default function App() {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <nav className="nav">
            <NavLink to="/" className="nav-brand"><span className="bolt" aria-hidden>⚡</span>KickOff</NavLink>
            <div className="nav-links">
              <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Contests</NavLink>
              <NavLink to="/create" className={({ isActive }) => (isActive ? "active" : "")}>Create</NavLink>
              <WalletMultiButton />
            </div>
          </nav>
          <Routes>
            <Route path="/" element={<Contests />} />
            <Route path="/contest/:pubkey" element={<ContestDetail />} />
            <Route path="/create" element={<CreateContest />} />
          </Routes>
          <footer className="site">
            <span>KickOff · fantasy matchday scored by TxODDS onchain oracle</span>
            <a href={`https://explorer.solana.com/address/${PROGRAM_ID.toBase58()}?cluster=${CLUSTER}`} target="_blank" rel="noreferrer">
              program {PROGRAM_ID.toBase58().slice(0, 8)}… ↗
            </a>
          </footer>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
