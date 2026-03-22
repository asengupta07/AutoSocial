// API-NBA v2 service layer
// Base URL: https://v2.nba.api-sports.io/
// Auth: x-apisports-key header (same key as API-Football)

const BASE_URL = "https://v2.nba.api-sports.io";
// API-NBA is a separate subscription from API-Football; use API_NBA_KEY if you have NBA-only key
const API_KEY = process.env.API_NBA_KEY || process.env.API_FOOTBALL_KEY!;

interface ApiNbaResponse<T = unknown> {
  get: string;
  parameters: Record<string, string>;
  errors: Record<string, string> | unknown[];
  results: number;
  response: T[];
}

async function fetchNba<T = unknown>(
  endpoint: string,
  params: Record<string, string | number> = {}
): Promise<ApiNbaResponse<T>> {
  const url = new URL(`${BASE_URL}/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const res = await fetch(url.toString(), {
    headers: { "x-apisports-key": API_KEY },
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`API-NBA error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

// ─── Games ──────────────────────────────────────────────────
export async function getNbaGames(params: {
  date?: string; // YYYY-MM-DD
  live?: string; // "all"
  id?: number;
  league?: string; // "standard"
  season?: number;
  team?: number;
  h2h?: string; // "teamId1-teamId2"
}) {
  return fetchNba("games", params as Record<string, string | number>);
}

// ─── Standings ──────────────────────────────────────────────
export async function getNbaStandings(
  league: string,
  season: number,
  conference?: string
) {
  const params: Record<string, string | number> = { league, season };
  if (conference) params.conference = conference;
  return fetchNba("standings", params);
}

// ─── Teams ──────────────────────────────────────────────────
export async function getNbaTeams(params?: {
  id?: number;
  name?: string;
  conference?: string;
  division?: string;
  league?: string;
  search?: string;
}) {
  return fetchNba("teams", (params ?? {}) as Record<string, string | number>);
}

// ─── Players ────────────────────────────────────────────────
export async function getNbaPlayers(params: {
  id?: number;
  name?: string;
  team?: number;
  season?: number;
  search?: string;
}) {
  return fetchNba("players", params as Record<string, string | number>);
}

// ─── Player Statistics ──────────────────────────────────────
export async function getNbaPlayerStats(params: {
  id?: number;
  game?: number;
  team?: number;
  season?: number;
}) {
  return fetchNba(
    "players/statistics",
    params as Record<string, string | number>
  );
}

// ─── Game Statistics ────────────────────────────────────────
export async function getNbaGameStats(gameId: number) {
  return fetchNba("games/statistics", { id: gameId });
}

// ─── Seasons ────────────────────────────────────────────────
export async function getNbaSeasons() {
  return fetchNba("seasons");
}

// ─── Leagues ────────────────────────────────────────────────
export async function getNbaLeagues() {
  return fetchNba("leagues");
}
