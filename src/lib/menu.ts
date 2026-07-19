// Draft menu. Each pick tracks a real TxLINE stat; score = value × weight, ×2 if captain.
// Stat keys verified against live WC 2026 finalised data.
export type MenuPick = { id: string; label: string; statKey: number; weight: number; hint: string };
export const MENU: MenuPick[] = [
  { id: "p1_goals", label: "Home goals", statKey: 1, weight: 25, hint: "25 pts / goal" },
  { id: "p2_goals", label: "Away goals", statKey: 2, weight: 25, hint: "25 pts / goal" },
  { id: "p1_corners", label: "Home corners", statKey: 7, weight: 4, hint: "4 pts / corner" },
  { id: "p2_corners", label: "Away corners", statKey: 8, weight: 4, hint: "4 pts / corner" },
  { id: "p1_cards", label: "Home yellows", statKey: 3, weight: 8, hint: "8 pts / yellow" },
  { id: "p2_cards", label: "Away yellows", statKey: 4, weight: 8, hint: "8 pts / yellow" },
  { id: "p1_reds", label: "Home reds", statKey: 5, weight: 40, hint: "40 pts / red" },
  { id: "p2_reds", label: "Away reds", statKey: 6, weight: 40, hint: "40 pts / red" },
];
export function menuByStatKey(k: number): MenuPick | undefined { return MENU.find((m) => m.statKey === k); }
export const MAX_PICKS = 6;
