# AutoSocial — Technical Note

## Tech Choices

### Next.js + MongoDB
- App Router and Route Handlers for a simple, file-based API
- Mongoose for schema validation and ODM
- Single codebase for client and server

### Gemini for Content Generation
- Structured JSON output via `responseSchema`
- Per-asset tone configs (Netflu, The Playoffs, Prensa Football)
- Platform-aware prompts (280 chars for X, 2200 for Instagram)

### Sports APIs
- **API-Football (v3)**: Fixtures, standings, top scorers, events, statistics
- **BallDontLie**: NBA games, standings (no top scorers on free tier)

### Trends Server (Python)
- `pytrends` for Google Trends
- `feedparser` for Google News RSS
- Separate process for rate limits and API constraints

## Limitations

1. **No real social publishing** — Cron only updates `status` to `published`; no Twitter/Instagram API integration.
2. **No optimal timing logic** — Scheduling is manual; no algorithm for “best time to post.”
3. **Twitter/X trends not implemented** — Only Google Trends and News.
4. **Sportmonks not integrated** — Additional sports data source planned.
5. **BallDontLie limits** — No league leaders (top scorers) on free tier; NBA uses standings only for top-scorers template.
6. **Single-region trends** — Trend regions are per-asset but not multi-region at once.

## Roadmap

- [ ] Real publishing: Twitter API, Meta Graph API
- [ ] Optimal posting time suggestions (engagement-based)
- [ ] Twitter/X trends integration
- [ ] Timeline/calendar view for scheduled posts
- [ ] Visual suggestion field (image prompts) for match preview
- [ ] Live scores / match-day automations
- [ ] Sportmonks for additional leagues
