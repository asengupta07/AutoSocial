// BallDontLie NBA API - https://www.balldontlie.io/
// Env: BALLDONTLIE_API_KEY (add to .env.local)
// Auth: Authorization: <your_key> (raw key, no Bearer prefix)

const BASE_URL = "https://api.balldontlie.io";
const API_KEY = (process.env.BALLDONTLIE_API_KEY || "").trim();

interface BallDontLieResponse<T> {
  data: T[];
  meta?: { next_cursor?: number; prev_cursor?: number | null; per_page?: number };
}

interface BDLTeam {
  id: number;
  city?: string;
  name?: string;
  full_name?: string;
  abbreviation?: string;
}

interface BDLGame {
  id: number;
  date: string;
  season: number;
  status?: string | null;
  period?: number | null;
  time?: string | null;
  datetime?: string | null;
  postseason: boolean;
  home_team_score: number;
  visitor_team_score: number;
  home_team: BDLTeam;
  visitor_team: BDLTeam;
}

async function fetchBDL<T = unknown>(
  endpoint: string,
  params: Record<string, string | number | string[] | number[] | undefined> = {}
): Promise<BallDontLieResponse<T>> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined) return;
    if (Array.isArray(value)) {
      value.forEach((v) => url.searchParams.append(key, String(v)));
    } else {
      url.searchParams.set(key, String(value));
    }
  });

  if (!API_KEY) {
    throw new Error("BALLDONTLIE_API_KEY is not set in .env.local. Get a key at app.balldontlie.io");
  }

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: API_KEY,
      "Content-Type": "application/json",
    },
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 401) {
      const keyLoaded = API_KEY ? `yes (${API_KEY.length} chars)` : "NO - not in process.env";
      console.warn(`BallDontLie 401: BALLDONTLIE_API_KEY loaded: ${keyLoaded} | API body: ${err.slice(0, 200)}`);
      throw new Error("BallDontLie 401: Invalid key or standings requires GOAT tier. Check BALLDONTLIE_API_KEY in .env.local.");
    }
    throw new Error(`BallDontLie API error ${res.status}: ${err}`);
  }

  return res.json();
}

/** Get NBA games by date(s). Returns normalized format for our app. */
export async function getNbaGames(params: {
  dates: string[];
  seasons?: number[];
  team_ids?: number[];
}) {
  const searchParams: Record<string, string | string[] | number[]> = {
    "dates[]": params.dates,
  };
  if (params.seasons?.length) searchParams["seasons[]"] = params.seasons;
  if (params.team_ids?.length) searchParams["team_ids[]"] = params.team_ids;

  const res = await fetchBDL<BDLGame>("/nba/v1/games", searchParams);

  return res.data.map(normalizeGame);
}

/** Get single game by ID — GET /v1/games/{id} */
export async function getNbaGameById(gameId: number) {
  if (!API_KEY) {
    throw new Error("BALLDONTLIE_API_KEY is not set in .env.local");
  }
  const res = await fetch(`${BASE_URL}/v1/games/${gameId}`, {
    headers: { Authorization: API_KEY },
    next: { revalidate: 3600 },
  });
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("BallDontLie 401: Invalid API key. Check BALLDONTLIE_API_KEY.");
    }
    throw new Error(`BallDontLie API error ${res.status}`);
  }
  const json = await res.json();
  // Response: { data: { id, date, home_team, visitor_team, ... } }
  return normalizeGame(json.data);
}

/** Normalize BallDontLie game to our internal format (compatible with api-sports shape) */
function normalizeGame(g: BDLGame) {
  return {
    id: g.id,
    date: { start: g.datetime || g.date },
    status: { short: g.status === "Final" ? 3 : 1, long: g.status || "Scheduled" },
    teams: {
      home: {
        id: g.home_team.id,
        name: g.home_team.full_name || g.home_team.name,
        nickname: g.home_team.name,
      },
      visitors: {
        id: g.visitor_team.id,
        name: g.visitor_team.full_name || g.visitor_team.name,
        nickname: g.visitor_team.name,
      },
    },
    scores: { home: g.home_team_score, visitors: g.visitor_team_score },
    season: g.season,
  };
}
