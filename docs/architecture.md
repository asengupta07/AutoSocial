# AutoSocial — Architecture

## Overview

AutoSocial is a sports social media automation platform that generates, schedules, and publishes content across multiple assets (Netflu, The Playoffs, Prensa Football).

## High-Level Data Flow

```mermaid
flowchart TB
    subgraph client [Next.js Client]
        Dashboard[Post Queue / Dashboard]
        Generate[Generate Page]
        Trends[Trends Page]
        Editor[Post Editor]
    end

    subgraph api [Next.js API Routes]
        GenAPI[/api/generate]
        PostsAPI[/api/posts]
        CronAPI[/api/cron/publish]
        SportsAPI[/api/sports/*]
    end

    subgraph external [External Services]
        Mongo[(MongoDB)]
        Gemini[Gemini AI]
        Football[API-Football]
        BDL[BallDontLie]
        TrendsServer[Trends Server]
    end

    Dashboard --> PostsAPI
    Generate --> GenAPI
    Trends --> GenAPI
    Editor --> PostsAPI

    GenAPI --> Gemini
    GenAPI --> Football
    GenAPI --> BDL
    GenAPI --> TrendsServer
    GenAPI --> Mongo

    PostsAPI --> Mongo
    CronAPI --> Mongo

    SportsAPI --> Football
    SportsAPI --> BDL
```

## Components

| Layer | Technology | Role |
|-------|------------|------|
| Client | Next.js App Router, React | Dashboard, Generate, Trends, Post Editor |
| API | Next.js Route Handlers | REST endpoints for generate, posts, cron |
| Database | MongoDB (Mongoose) | Posts, Assets, credentials |
| AI | Google Gemini | Structured post generation |
| Sports | API-Football, BallDontLie | Live data for football and NBA |
| Trends | Python server (pytrends, feedparser) | Google Trends, news RSS |

## Generate Flow

```mermaid
sequenceDiagram
    participant User
    participant Generate as Generate Page
    participant GenAPI as /api/generate
    participant SportsAPI as Sports APIs
    participant Trends as Trends Server
    participant Gemini as Gemini AI
    participant Mongo as MongoDB

    User->>Generate: Select asset, template, language
    Generate->>GenAPI: POST { asset, template, language, ... }
    GenAPI->>SportsAPI: Fetch fixtures / standings / top scorers
    alt trending-reaction
        GenAPI->>Trends: Fetch trends + news
    end
    GenAPI->>Gemini: Prompt + sports/trend data
    Gemini-->>GenAPI: { title, body, hashtags, platform }
    GenAPI->>Mongo: Create post (draft)
    GenAPI-->>Generate: 201 { data: post }
```

## Publish Flow (Cron)

```mermaid
flowchart LR
    Cron[/api/cron/publish] --> Query[Find scheduled posts due now]
    Query --> Update[Update status = published]
    Update --> Log[Log publishedAt timestamp]
```

The cron job checks for posts with `status: scheduled` and `scheduledAt <= now`, then marks them as `published` and sets `publishedAt`. Actual social API publishing (Twitter, Instagram) is not yet implemented.

## Environment

- `MONGODB_URI` — MongoDB connection string
- `GEMINI_API_KEY` — Google AI Studio key
- `API_FOOTBALL_KEY` — API-Football v3 key
- `BALLDONTLIE_API_KEY` — BallDontLie API key
- `TRENDS_API_URL` — Base URL for Python trends server (default: http://localhost:8000)
