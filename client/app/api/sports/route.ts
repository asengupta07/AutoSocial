import { NextRequest, NextResponse } from "next/server";
import * as footballApi from "@/lib/api-football";
import * as nbaBdl from "@/lib/api-balldontlie";

// GET /api/sports — Proxy to sports APIs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sport = searchParams.get("sport") || "football";
    const endpoint = searchParams.get("endpoint");

    if (!endpoint) {
      return NextResponse.json(
        { success: false, error: "endpoint param is required" },
        { status: 400 }
      );
    }

    let data: unknown;

    if (sport === "football") {
      const league = parseInt(searchParams.get("league") || "0");
      const season = parseInt(
        searchParams.get("season") || String(new Date().getFullYear())
      );
      const team = searchParams.get("team")
        ? parseInt(searchParams.get("team")!)
        : undefined;
      const fixtureId = searchParams.get("fixture")
        ? parseInt(searchParams.get("fixture")!)
        : undefined;

      switch (endpoint) {
        case "fixtures":
          data = await footballApi.getFixtures({
            league: league || undefined,
            season,
            team,
            last: parseInt(searchParams.get("last") || "10"),
          });
          break;
        case "standings":
          data = await footballApi.getStandings(league, season);
          break;
        case "topscorers":
          data = await footballApi.getTopScorers(league, season);
          break;
        case "predictions":
          if (!fixtureId)
            return NextResponse.json(
              { success: false, error: "fixture param required" },
              { status: 400 }
            );
          data = await footballApi.getPredictions(fixtureId);
          break;
        case "injuries":
          data = await footballApi.getInjuries({ league, season });
          break;
        default:
          return NextResponse.json(
            { success: false, error: `Unknown endpoint: ${endpoint}` },
            { status: 400 }
          );
      }
    } else if (sport === "basketball") {
      const season = parseInt(
        searchParams.get("season") ||
          String(new Date().getMonth() >= 9 ? new Date().getFullYear() : new Date().getFullYear() - 1)
      );

      switch (endpoint) {
        case "games": {
          const date = searchParams.get("date") || new Date().toISOString().split("T")[0];
          data = await nbaBdl.getNbaGames({ dates: [date], seasons: [season] });
          break;
        }
        case "standings": {
          // BallDontLie standings require GOAT tier (paid)
          data = [];
          break;
        }
        default:
          return NextResponse.json(
            { success: false, error: `Unknown endpoint: ${endpoint}. BallDontLie supports: games, standings` },
            { status: 400 }
          );
      }
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("GET /api/sports error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch sports data" },
      { status: 500 }
    );
  }
}
