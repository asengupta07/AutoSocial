import { NextRequest, NextResponse } from "next/server";
import * as bdl from "@/lib/api-balldontlie";

// GET /api/sports/nba/upcoming — Upcoming NBA games (next 3 days)
// Uses BallDontLie API (BALLDONTLIE_API_KEY in .env.local)
// ?debug=1 returns debug info
export async function GET(request: NextRequest) {
  try {
    if (!process.env.BALLDONTLIE_API_KEY) {
      return NextResponse.json(
        { success: false, error: "BALLDONTLIE_API_KEY not configured" },
        { status: 500 }
      );
    }

    const now = new Date();
    const season = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;
    const dates: string[] = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      dates.push(d.toISOString().split("T")[0]);
    }

    const games = await bdl.getNbaGames({
      dates,
      seasons: [season],
    });

    const debug = request.nextUrl.searchParams.get("debug") === "1";
    const body: Record<string, unknown> = {
      success: true,
      games,
      dates,
    };
    if (debug) {
      const key = process.env.BALLDONTLIE_API_KEY;
      body._debug = {
        season,
        dates,
        count: games.length,
        BALLDONTLIE_API_KEY: key ? `set (${key.length} chars)` : "NOT SET",
      };
    }

    return NextResponse.json(body);
  } catch (error) {
    console.error("GET /api/sports/nba/upcoming error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch NBA games",
      },
      { status: 500 }
    );
  }
}
