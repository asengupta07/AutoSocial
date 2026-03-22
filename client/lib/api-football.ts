// API-Football v3 service layer
// Base URL: https://v3.football.api-sports.io/
// Auth: x-apisports-key header

const BASE_URL = "https://v3.football.api-sports.io";
const API_KEY = process.env.API_FOOTBALL_KEY!;

interface ApiFootballResponse<T = unknown> {
  get: string;
  parameters: Record<string, string>;
  errors: Record<string, string> | unknown[];
  results: number;
  paging: { current: number; total: number };
  response: T[];
}

async function fetchFootball<T = unknown>(
  endpoint: string,
  params: Record<string, string | number> = {}
): Promise<ApiFootballResponse<T>> {
  const url = new URL(`${BASE_URL}/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const res = await fetch(url.toString(), {
    headers: { "x-apisports-key": API_KEY },
    next: { revalidate: 3600 }, // Cache for 1 hour in Next.js
  });

  if (!res.ok) {
    throw new Error(`API-Football error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

// ─── Fixtures ───────────────────────────────────────────────
export async function getFixtures(params: {
  league?: number;
  season?: number;
  team?: number;
  date?: string; // YYYY-MM-DD
  live?: string; // "all"
  last?: number;
  next?: number;
  from?: string;
  to?: string;
  status?: string;
}) {
  return fetchFootball("fixtures", params as Record<string, string | number>);
}

export async function getFixtureById(id: number) {
  return fetchFootball("fixtures", { id });
}

export async function getFixtureEvents(fixtureId: number) {
  return fetchFootball("fixtures/events", { fixture: fixtureId });
}

export async function getFixtureLineups(fixtureId: number) {
  return fetchFootball("fixtures/lineups", { fixture: fixtureId });
}

export async function getFixtureStatistics(fixtureId: number) {
  return fetchFootball("fixtures/statistics", { fixture: fixtureId });
}

// ─── Standings ──────────────────────────────────────────────
export async function getStandings(leagueId: number, season: number) {
  return fetchFootball("standings", { league: leagueId, season });
}

// ─── Top Scorers ────────────────────────────────────────────
export async function getTopScorers(leagueId: number, season: number) {
  return fetchFootball("players/topscorers", { league: leagueId, season });
}

// ─── Predictions ────────────────────────────────────────────
export async function getPredictions(fixtureId: number) {
  return fetchFootball("predictions", { fixture: fixtureId });
}

// ─── Injuries ───────────────────────────────────────────────
export async function getInjuries(params: {
  league?: number;
  season?: number;
  fixture?: number;
  team?: number;
  player?: number;
  date?: string;
}) {
  return fetchFootball("injuries", params as Record<string, string | number>);
}

// ─── Teams ──────────────────────────────────────────────────
export async function getTeam(teamId: number) {
  return fetchFootball("teams", { id: teamId });
}

export async function getTeamStatistics(
  teamId: number,
  leagueId: number,
  season: number
) {
  return fetchFootball("teams/statistics", {
    team: teamId,
    league: leagueId,
    season,
  });
}

// ─── Leagues ────────────────────────────────────────────────
export async function getLeagues(params?: {
  id?: number;
  season?: number;
  country?: string;
  current?: string;
}) {
  return fetchFootball("leagues", params as Record<string, string | number>);
}
