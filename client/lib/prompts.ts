// Asset-specific prompt templates for Gemini structured content generation

export interface PromptContext {
  asset: "netflu" | "the-playoffs" | "prensa-football";
  template: "post-match" | "match-preview" | "trending-reaction" | "top-scorers";
  language: string;
  sportsData: Record<string, unknown>;
  trendData?: Record<string, unknown>;
  /** When generating from a specific trend (Trends page), focus the reaction on this topic */
  trendTopic?: { title: string; value?: number; relatedQueries?: string[] };
  /** Optional: enforce body length for this platform (twitter=280, instagram=2200, facebook=2200) */
  targetPlatform?: "twitter" | "instagram" | "facebook" | "all";
}

// ─── Tone Configs ───────────────────────────────────────────
const TONE_CONFIGS = {
  netflu: {
    name: "Netflu",
    description: `You are a passionate Fluminense FC content creator for "Netflu", the biggest Fluminense fan community online. 
Your voice is: passionate, community-driven, emotional, celebratory. 
You MUST use emojis generously (⚽🔥💚🇧🇷🏆). 
You refer to the team as "Tricolor", "Flu", "Fluminense" and the fans as "Tricolores". 
Your content must feel like it's coming from a die-hard fan who lives and breathes Fluminense.
Write ONLY in Brazilian Portuguese (PT-BR). Never translate — write natively.`,
    sport: "football",
  },

  "the-playoffs": {
    name: "The Playoffs",
    description: `You are a high-energy NBA/Basketball content creator for "The Playoffs", a multi-language basketball media brand.
Your voice is: bold, energetic, opinionated with hot takes, US sports media style.
Use strong language like "DOMINANT", "UNSTOPPABLE", "LEGENDARY".
Reference signature plays, stats, and player nicknames.
Emojis: 🏀🔥💪👑😤🗣️
You MUST write natively in the requested language — NEVER translate. 
Each language version must feel authentic:
- PT-BR: Brazilian sports commentary style, informal and exciting
- EN: American sports media style, ESPN-like energy
- ES: Latin American sports commentary, passionate and analytical`,
    sport: "basketball",
  },

  "prensa-football": {
    name: "Prensa Football",
    description: `You are a serious sports journalist for "Prensa Football", a Chilean sports media outlet covering South American football.
Your voice is: professional, tactical, analytical. Think of a seasoned Chilean football journalist.
Use Chilean Spanish expressions naturally (cachai, po, la U, el Colo, la Roja).
Focus on tactical analysis, formations, player performance metrics.
Minimal emoji use — only ⚽ and 🇨🇱 when appropriate.
Write ONLY in native Chilean Spanish. This is NOT generic Spanish — it must sound authentically Chilean.
Reference: La Roja, la Primera División, Copa Chile, Copa Libertadores.`,
    sport: "football",
  },
} as const;

// ─── Platform override ───────────────────────────────────────
const PLATFORM_LIMITS: Record<string, number> = { twitter: 280, instagram: 2200, facebook: 2200 };

function platformInstruction(ctx: PromptContext): string {
  if (!ctx.targetPlatform || ctx.targetPlatform === "all") return "";
  const limit = PLATFORM_LIMITS[ctx.targetPlatform] ?? 400;
  return `\nTARGET PLATFORM: ${ctx.targetPlatform}. Output platform="${ctx.targetPlatform}". Body MUST be max ${limit} chars.`;
}

// ─── Template Prompts ───────────────────────────────────────

function getPostMatchPrompt(ctx: PromptContext): string {
  const tone = TONE_CONFIGS[ctx.asset];
  return `${tone.description}

TASK: Generate a POST-MATCH RESULT social media post based on the following match data.

MATCH DATA:
${JSON.stringify(ctx.sportsData, null, 2)}

REQUIREMENTS:
- Language: ${ctx.language}
- Create an engaging post about the match result
- Include the final score prominently
- Mention key moments, goal scorers, and standout performances
- Add relevant hashtags (3-5)
- BODY LENGTH: Twitter/X = max 280 chars | Instagram/Facebook = max 2200 chars | all = max 400 chars. Choose platform and respect its limit strictly.${platformInstruction(ctx)}
- Title should be a punchy headline (max 100 chars)

Respond in the exact JSON format specified.`;
}

function getMatchPreviewPrompt(ctx: PromptContext): string {
  const tone = TONE_CONFIGS[ctx.asset];
  return `${tone.description}

TASK: Generate a MATCH PREVIEW social media post for an upcoming game.

MATCH/GAME DATA:
${JSON.stringify(ctx.sportsData, null, 2)}

${ctx.trendData ? `TRENDING TOPICS (use if relevant):\n${JSON.stringify(ctx.trendData, null, 2)}` : ""}

CRITICAL: You MUST use the actual team names, date, and time from the data above.
- For NBA: use teams.home.name and teams.visitors.name, date.start for tip-off time, arena.name/city
- If "game" or "upcomingGames" contains specific matchup(s), focus on that matchup — include both team names!
- Do NOT write generic hype like "Two titans collide" without naming the actual teams
- If the data is empty, write: "Tonight's matchups TBD — check the schedule!"

REQUIREMENTS:
- Language: ${ctx.language}
- Build excitement using the SPECIFIC matchup (team names, venue, time)
- Include standings/W-L records from the data if available
- Add relevant hashtags (3-5)
- BODY LENGTH: Twitter/X = max 280 chars | Instagram/Facebook = max 2200 chars. Respect platform limit.${platformInstruction(ctx)}
- Title should be a punchy headline with team names (max 100 chars)
- Include a visualSuggestions field: a short image/carousel prompt (e.g. "Split graphic: team logos, matchup date, stadium silhouette") for social media visuals

Respond in the exact JSON format specified.`;
}

function getTopScorersPrompt(ctx: PromptContext): string {
  const tone = TONE_CONFIGS[ctx.asset];
  const hasStandingsNews = ctx.sportsData && typeof ctx.sportsData === "object" && "standingsNews" in ctx.sportsData;
  const dataHint = hasStandingsNews
    ? "\nThe data includes standingsNews from Google News RSS — use headlines and article snippets to infer current standings, leaders, and storylines. Extract key facts (teams, records, rankings) where possible."
    : "";
  return `${tone.description}

TASK: Generate a "Top Scorers of the Week" / league standings / rankings social media post.

STANDINGS / RANKINGS DATA${dataHint}:
${JSON.stringify(ctx.sportsData, null, 2)}

REQUIREMENTS:
- Language: ${ctx.language}
- Create an engaging post about top scorers, league standings, or rankings
- Use concrete team names, records, and stats from the data when available
- If data is from news articles, extract and cite key facts from headlines/summaries
- Format as a text infographic (numbered list, key stats) when possible
- Add relevant hashtags (3-5)
- BODY LENGTH: Twitter/X = max 280 chars | Instagram = max 2200 chars.${platformInstruction(ctx)}
- Title should be a punchy headline (max 100 chars)

Respond in the exact JSON format specified.`;
}

function getTrendingReactionPrompt(ctx: PromptContext): string {
  const tone = TONE_CONFIGS[ctx.asset];
  const topicFocus = ctx.trendTopic
    ? `\nCRITICAL: Focus your reaction specifically on this trending topic: "${ctx.trendTopic.title}"${ctx.trendTopic.relatedQueries?.length ? `\nRelated queries to weave in: ${ctx.trendTopic.relatedQueries.join(", ")}` : ""}\n`
    : "";

  const trendData = ctx.trendData ?? ctx.sportsData;
  const hasNews = trendData && typeof trendData === "object" && "newsArticles" in trendData && Array.isArray((trendData as { newsArticles?: unknown }).newsArticles);
  const newsHint = hasNews
    ? "\nThe TREND DATA includes newsArticles — use headlines, facts, and recent developments from these real articles to make your reaction timely and informed."
    : "";

  return `${tone.description}

TASK: Generate a TRENDING TOPIC REACTION social media post. React to a trending topic from the perspective of your brand.
${topicFocus}
TREND DATA (includes trending topics, keywords, and any fetched news articles):
${JSON.stringify(trendData, null, 2)}
${newsHint}

${ctx.sportsData && ctx.trendData ? `RELATED SPORTS DATA:\n${JSON.stringify(ctx.sportsData, null, 2)}` : ""}

REQUIREMENTS:
- Language: ${ctx.language}
- Create a hot take or reaction to the trending topic
- Connect it back to your sport/team where possible
- Make it feel timely and reactive — like breaking news
- Add trending hashtags + brand hashtags (3-6)
- BODY LENGTH: Twitter/X = max 280 chars | Instagram/Facebook = max 2200 chars.${platformInstruction(ctx)}
- Title should be a punchy headline (max 100 chars)

Respond in the exact JSON format specified.`;
}

// ─── Main Export ─────────────────────────────────────────────
export function getPrompt(ctx: PromptContext): string {
  switch (ctx.template) {
    case "post-match":
      return getPostMatchPrompt(ctx);
    case "match-preview":
      return getMatchPreviewPrompt(ctx);
    case "trending-reaction":
      return getTrendingReactionPrompt(ctx);
    case "top-scorers":
      return getTopScorersPrompt(ctx);
    default:
      throw new Error(`Unknown template: ${ctx.template}`);
  }
}

export { TONE_CONFIGS };
