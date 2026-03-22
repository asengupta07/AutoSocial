import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Asset } from "@/models/Asset";
import { Post } from "@/models/Post";
import { generatePost } from "@/lib/gemini";
import * as footballApi from "@/lib/api-football";
import * as nbaBdl from "@/lib/api-balldontlie";
import type { PromptContext } from "@/lib/prompts";

// POST /api/generate — Generate AI content
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const {
      asset: assetSlug,
      template,
      language,
      targetPlatform,
      fixtureId,
      gameId,
      trendTopic,
    } = await request.json();

    if (!assetSlug || !template) {
      return NextResponse.json(
        { success: false, error: "asset and template are required" },
        { status: 400 }
      );
    }

    // Get asset config
    const asset = await Asset.findOne({ slug: assetSlug }).lean();
    if (!asset) {
      return NextResponse.json(
        { success: false, error: `Asset '${assetSlug}' not found` },
        { status: 404 }
      );
    }

    const lang = language || (asset as Record<string, unknown[] | string>).languages?.[0] || "en";

    // Fetch sports data based on asset type
    let sportsData: Record<string, unknown> = {};

    if ((asset as Record<string, unknown>).sport === "football") {
      sportsData = await getFootballData(asset as Record<string, unknown>, template, fixtureId);
    } else if ((asset as Record<string, unknown>).sport === "basketball") {
      sportsData = await getNbaData(template, gameId);
      // NBA top-scorers: BallDontLie standings need paid tier — use Google News RSS instead
      if (template === "top-scorers") {
        const trendsUrl = process.env.TRENDS_API_URL || "http://localhost:8000";
        const langMap: Record<string, string> = { pt: "pt-BR", en: "en-US", es: "es" };
        const langCode = langMap[lang?.slice(0, 2)] || "en-US";
        const season = new Date().getMonth() >= 9 ? new Date().getFullYear() : new Date().getFullYear() - 1;
        try {
          const newsRes = await fetch(
            `${trendsUrl}/trend-news?topic=${encodeURIComponent(`NBA standings ${season}`)}&lang=${langCode}&country=US&limit=8`
          );
          if (newsRes.ok) {
            const newsData = await newsRes.json();
            sportsData = { ...sportsData, standingsNews: newsData.articles, _source: "Google News RSS" };
          }
        } catch {
          console.warn("Could not fetch NBA standings news — continuing with empty context");
        }
      }
    }

    // Fetch trends data + news/articles for the topic (trending-reaction template)
    let trendData: Record<string, unknown> | undefined;
    if (template === "trending-reaction") {
      const trendsUrl = process.env.TRENDS_API_URL || "http://localhost:8000";
      const region = ((asset as Record<string, unknown>).trendRegions as string[])?.[0] || "US";
      const regionToCountry: Record<string, string> = { BR: "BR", US: "US", MX: "MX", CL: "CL" };
      const country = regionToCountry[region] || "US";
      const langMap: Record<string, string> = { pt: "pt-BR", en: "en-US", es: "es" };
      const langCode = langMap[lang?.slice(0, 2)] || "en-US";

      try {
        const trendRes = await fetch(`${trendsUrl}/trends?asset=${assetSlug}&region=${region}`);
        if (trendRes.ok) trendData = await trendRes.json();
      } catch {
        console.warn("Could not fetch trends data — continuing without it");
      }

      // Fetch real news/articles for the specific trend topic (Google News RSS)
      if (trendTopic?.title) {
        try {
          const newsRes = await fetch(
            `${trendsUrl}/trend-news?topic=${encodeURIComponent(trendTopic.title)}&lang=${langCode}&country=${country}&limit=8`
          );
          if (newsRes.ok) {
            const newsData = await newsRes.json();
            trendData = { ...trendData, newsArticles: newsData.articles, newsTopic: newsData.topic };
          }
        } catch {
          console.warn("Could not fetch trend news — continuing without articles");
        }
      }
    }

    // Generate content with Gemini
    const promptCtx: PromptContext = {
      asset: assetSlug as PromptContext["asset"],
      template: template as PromptContext["template"],
      language: lang,
      sportsData,
      trendData,
      trendTopic: trendTopic || undefined,
      targetPlatform: targetPlatform || undefined,
    };

    const generated = await generatePost(promptCtx);

    // Save as draft (use targetPlatform if user selected, else Gemini's choice)
    const post = await Post.create({
      asset: assetSlug,
      template,
      language: lang,
      title: generated.title,
      body: generated.body,
      hashtags: generated.hashtags,
      platform: targetPlatform || generated.platform,
      visualSuggestions: generated.visualSuggestions,
      status: "draft",
      sourceData: { sportsData, trendData, trendTopic },
      generatedBy: "gemini",
    });

    return NextResponse.json({ success: true, data: post }, { status: 201 });
  } catch (error) {
    console.error("POST /api/generate error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate content";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

// ─── Helper: Fetch football data based on template ──────────
async function getFootballData(
  asset: Record<string, unknown>,
  template: string,
  fixtureId?: number
): Promise<Record<string, unknown>> {
  const leagues = (asset.leagues as { id: number; name: string }[]) || [];
  const leagueId = leagues[0]?.id;
  const teamIds = (asset.teamIds as number[]) || [];
  const season = new Date().getFullYear();

  if (template === "post-match" && fixtureId) {
    // Get completed fixture data
    const [fixture, events, stats] = await Promise.all([
      footballApi.getFixtureById(fixtureId),
      footballApi.getFixtureEvents(fixtureId),
      footballApi.getFixtureStatistics(fixtureId),
    ]);
    return {
      fixture: fixture.response?.[0],
      events: events.response,
      statistics: stats.response,
    };
  }

  if (template === "post-match" && !fixtureId) {
    // Get recent completed fixtures
    const params: Record<string, number | string> = { season, last: 3 };
    if (teamIds[0]) params.team = teamIds[0];
    else if (leagueId) params.league = leagueId;
    const fixtures = await footballApi.getFixtures(params);
    return { fixtures: fixtures.response };
  }

  if (template === "match-preview") {
    // Get upcoming fixtures + standings
    const params: Record<string, number | string> = { season, next: 3 };
    if (teamIds[0]) params.team = teamIds[0];
    else if (leagueId) params.league = leagueId;

    const [fixtures, standings] = await Promise.all([
      footballApi.getFixtures(params),
      leagueId
        ? footballApi.getStandings(leagueId, season)
        : Promise.resolve({ response: [] }),
    ]);
    return {
      upcomingFixtures: fixtures.response,
      standings: standings.response,
    };
  }

  if (template === "top-scorers" && leagueId) {
    const [topScorers, standings] = await Promise.all([
      footballApi.getTopScorers(leagueId, season),
      footballApi.getStandings(leagueId, season),
    ]);
    return {
      topScorers: topScorers.response,
      standings: standings.response,
    };
  }

  // Default: get recent fixtures + standings
  const params: Record<string, number | string> = { season, last: 5 };
  if (leagueId) params.league = leagueId;
  const fixtures = await footballApi.getFixtures(params);
  return { fixtures: fixtures.response };
}

// ─── Helper: Fetch NBA data via BallDontLie ───────────────────
async function getNbaData(
  template: string,
  gameId?: number
): Promise<Record<string, unknown>> {
  const now = new Date();
  const season = now.getMonth() >= 9 ? now.getFullYear() : now.getFullYear() - 1;
  const dates: string[] = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }

  if (template === "post-match" && gameId) {
    const game = await nbaBdl.getNbaGameById(gameId);
    return { game, upcomingGames: [game] };
  }

  if (template === "post-match") {
    const games = await nbaBdl.getNbaGames({ dates: [dates[0]], seasons: [season] });
    return { games };
  }

  if (template === "top-scorers") {
    // Standings require BallDontLie GOAT tier (paid) — free tier returns []
    return { standings: [] };
  }

  if (template === "match-preview") {
    const allGames = await nbaBdl.getNbaGames({ dates, seasons: [season] });
    let games = gameId
      ? allGames.filter((g: { id?: number }) => g.id === gameId)
      : allGames;
    if (gameId && games.length === 0) {
      try {
        const single = await nbaBdl.getNbaGameById(gameId);
        games = [single];
      } catch {
        games = allGames.length > 0 ? allGames : [];
      }
    }
    return {
      game: gameId ? games[0] : undefined,
      upcomingGames: games,
      standings: [], // Standings require BallDontLie GOAT tier
    };
  }

  return { standings: [] };
}
