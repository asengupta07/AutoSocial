# AutoSocial

Sports social media automation platform for multi-asset, multilingual content creation.

Aggregates real-time sports data, scrapes trends, and generates AI-adapted posts (captions, hashtags, tone) for Instagram, X, and Facebook. Content flows through a queue with manual review, scheduling, and simulated publishing.

---

## Features

- **Sports data ingestion** — API-Football (fixtures, standings, top scorers, events) for football; BallDontLie for NBA games
- **Trend scraping** — Google Trends (pytrends) and Google News RSS by asset and region, via a Python FastAPI microservice
- **AI content generation** — Gemini-powered posts with per-asset tone (Netflu, The Playoffs, Prensa Football), platform-specific character limits (280 X, 2200 Instagram)
- **Content templates** — Post-Match, Match Preview, Trending Reaction, Top Scorers
- **Scheduling & queue** — Draft → scheduled → published, optimal time hints, manual override
- **Control interface** — Post Queue (list + calendar), Generate, Trends, Post Editor with visual suggestions

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Client | Next.js 16, React 19, Tailwind CSS, MongoDB (Mongoose) |
| APIs | Next.js Route Handlers (REST) |
| AI | Google Gemini (structured JSON output) |
| Sports | API-Football v3, BallDontLie |
| Trends | Python FastAPI, pytrends, feedparser |

---

## Project Structure

```
autosocial/
├── client/          # Next.js app (dashboard, API routes)
│   ├── app/         # App Router, pages, API
│   ├── components/  # UI components
│   ├── lib/         # API clients, prompts, Gemini
│   └── models/      # Mongoose schemas
├── server/          # Python trends microservice
│   └── main.py      # FastAPI + pytrends + feedparser
└── docs/            # Architecture, technical note, examples
    ├── architecture.md
    ├── TECHNICAL_NOTE.md
    └── examples/    # Sample generated posts
```

---

## Prerequisites

- Node.js 18+
- Python 3.11+
- MongoDB (Atlas or local)
- API keys: [API-Football](https://www.api-football.com/), [BallDontLie](https://www.balldontlie.io/), [Google AI Studio](https://aistudio.google.com/)

---

## Installation

### 1. Clone and install client

```bash
cd client
npm install
```

Copy `.env.example` to `.env.local` and fill in:

```
MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/autosocial
API_FOOTBALL_KEY=your_api_football_key
BALLDONTLIE_API_KEY=your_balldontlie_api_key
GEMINI_API_KEY=your_gemini_api_key
TRENDS_API_URL=http://localhost:8000
```

### 2. Start the trends server (Python)

```bash
cd server
uv sync
uv run uvicorn main:app --reload --port 8000
```

Or with pip:

```bash
pip install fastapi uvicorn pytrends feedparser httpx
uvicorn main:app --reload --port 8000
```

### 3. Start the Next.js client

```bash
cd client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key |
| `API_FOOTBALL_KEY` | Yes | API-Football v3 key |
| `BALLDONTLIE_API_KEY` | Yes | BallDontLie key (games only on free tier; standings require paid) |
| `TRENDS_API_URL` | No | Base URL for trends server (default: `http://localhost:8000`) |

> **Security:** Never commit `.env.local` or any file containing real credentials. Use `.env.example` as a template only. If credentials were ever pushed, rotate all keys and passwords immediately.

---

## Assets & Templates

| Asset | Language(s) | Sport |
|-------|-------------|-------|
| Netflu | PT (Brazilian) | Football / Fluminense |
| The Playoffs | PT, EN, ES | NBA |
| Prensa Football | ES (Chilean) | Football |

| Template | Description | Data Source |
|----------|-------------|-------------|
| Post-Match | Match result summary | API-Football / BallDontLie |
| Match Preview | Upcoming game hype | Fixtures, standings |
| Trending Reaction | Hot take on trend | Google Trends + News RSS |
| Top Scorers | Weekly rankings | API-Football (football); Google News RSS (NBA) |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate` | Generate post (asset, template, language, optional game/fixture/trend) |
| GET | `/api/posts` | List posts (`?status=draft|scheduled|published`, `?asset=...`) |
| GET | `/api/posts/:id` | Get post |
| PATCH | `/api/posts/:id` | Update post |
| PATCH | `/api/posts/:id/schedule` | Schedule post |
| DELETE | `/api/posts/:id` | Delete post |
| GET | `/api/trends` | Trends (`?asset=netflu|the-playoffs|prensa-football`) |
| GET | `/api/cron/publish` | Publish due posts (simulated) |

---

## Documentation

- [Architecture](docs/architecture.md) — Data flow, components, Mermaid diagrams
- [Technical Note](docs/TECHNICAL_NOTE.md) — Tech choices, limitations, roadmap
- [Generated Examples](docs/examples/) — Sample posts (2+ assets, 2+ languages, 2+ platforms). Run `cd client && npm run export-examples` to refresh from DB.

---

## Limitations

- **Simulated publishing** — No Twitter/Instagram API; cron updates DB status only
- **BallDontLie** — Standings require paid GOAT tier; NBA top-scorers uses Google News RSS
- **Twitter/X trends** — Not implemented (Google Trends + News only)

---

## License

MIT
