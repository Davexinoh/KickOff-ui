export type FixtureInfo = { name: string; stage: string; kickoff: string };
export const FIXTURES: Record<string, FixtureInfo> = {
  "18257739": { name: "Spain vs Argentina", stage: "Final", kickoff: "2026-07-19T19:00:00Z" },
  "18257865": { name: "France vs England", stage: "Third place", kickoff: "2026-07-18T21:00:00Z" },
};
export function fixtureName(id: string | number): string { return FIXTURES[String(id)]?.name ?? `Fixture #${id}`; }
export function fixtureStage(id: string | number): string { return FIXTURES[String(id)]?.stage ?? "World Cup 2026"; }
