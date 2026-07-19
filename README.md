# KickOff UI — Draft your matchday

Onchain fantasy matchday. Draft match outcomes, captain one for double points,
top card takes the pool. Every point scored from real TxLINE match data.

Program (devnet): 9iJhnQ4nwrJBxeHtwE9tti63zYNUoRPmV4tLnBKCx9XV

## Pages

- `/` contests grid (pool, entries, entry fee, status)
- `/contest/:pubkey` draft screen (pick menu + captain toggle + live slip),
  live/final leaderboard, claim prize / refund
- `/create` open a contest on an upcoming fixture

## Data model

No database. Chain is the store — contests, entries, pools, scores via RPC.
Fixture names static (final + third place). Nothing fabricated: the live
leaderboard is projected from onchain observed stats, final scores come from
the program after settlement.

## Design

Shares Fulltime's chalk-on-turf system. Captain picks glow gold, selected picks
mint. The draft slip mirrors a betslip. One suite, two products.

## Run

npm install
cp .env.example .env
npm run dev

Wallets: Phantom + Solflare. Devnet.

## Deploy (Vercel)

Framework Vite. Env: VITE_PROGRAM_ID, VITE_RPC_URL, VITE_CLUSTER.
