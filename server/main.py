"""
AutoSocial — Trend Scraping Microservice
FastAPI server using pytrends for Google Trends data.
Fetches news/RSS for specific trends.

Run with: uv run uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pytrends.request import TrendReq
from typing import Optional
import traceback
import feedparser
import httpx
from urllib.parse import quote_plus

app = FastAPI(
    title="AutoSocial Trends API",
    description="Google Trends scraping microservice for AutoSocial",
    version="0.1.0",
)

# Allow CORS from Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Asset keyword configs ───────────────────────────────────
ASSET_KEYWORDS = {
    "netflu": {
        "keywords": ["Fluminense", "Brasileirão", "Campeonato Carioca", "Flu Tricolor"],
        "region": "BR",
        "language": "pt-BR",
    },
    "the-playoffs": {
        "keywords": ["NBA", "NBA Playoffs", "Basketball", "NBA Finals"],
        "region": "US",
        "language": "en-US",
    },
    "prensa-football": {
        "keywords": [
            "La Roja Chile",
            "Campeonato Nacional Chile",
            "Copa Libertadores",
            "Colo Colo",
        ],
        "region": "CL",
        "language": "es",
    },
}


@app.get("/health")
async def health():
    return {"status": "ok", "service": "autosocial-trends"}


@app.get("/trends")
async def get_trends(
    asset: str = Query(..., description="Asset slug: netflu, the-playoffs, prensa-football"),
    region: Optional[str] = Query(None, description="Override region code (e.g., BR, US, CL)"),
):
    """Fetch current Google Trends for an asset's keywords."""
    config = ASSET_KEYWORDS.get(asset)
    if not config:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown asset: {asset}. Valid: {list(ASSET_KEYWORDS.keys())}",
        )

    geo = region or config["region"]
    keywords = config["keywords"]

    try:
        pytrends = TrendReq(hl=config["language"], tz=360)

        # Build payload — pytrends max 5 keywords
        kw_list = keywords[:5]
        pytrends.build_payload(kw_list, cat=0, timeframe="now 7-d", geo=geo)

        # Interest over time
        interest_df = pytrends.interest_over_time()
        interest_data = {}
        if not interest_df.empty:
            # Convert to serializable format
            interest_data = {
                col: interest_df[col].tolist()
                for col in interest_df.columns
                if col != "isPartial"
            }
            interest_data["dates"] = [
                d.isoformat() for d in interest_df.index.tolist()
            ]

        # Related queries
        related = pytrends.related_queries()
        trending_topics = []

        for kw in kw_list:
            if kw in related and related[kw].get("rising") is not None:
                rising_df = related[kw]["rising"]
                if rising_df is not None and not rising_df.empty:
                    for _, row in rising_df.head(5).iterrows():
                        trending_topics.append(
                            {
                                "title": row.get("query", ""),
                                "value": int(row.get("value", 0)) if row.get("value") is not None else 0,
                                "related_keyword": kw,
                            }
                        )

            if kw in related and related[kw].get("top") is not None:
                top_df = related[kw]["top"]
                if top_df is not None and not top_df.empty:
                    related_queries = top_df["query"].head(5).tolist()
                    for topic in trending_topics:
                        if topic["related_keyword"] == kw:
                            topic["relatedQueries"] = related_queries

        return {
            "asset": asset,
            "region": geo,
            "keywords": kw_list,
            "trending_topics": trending_topics,
            "interest_over_time": interest_data,
        }

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch trends: {str(e)}",
        )


@app.get("/trend-news")
async def get_trend_news(
    topic: str = Query(..., description="Trend topic to fetch news for (e.g. LeBron James trade)"),
    lang: str = Query("en-US", description="Language (e.g. en-US, pt-BR)"),
    country: str = Query("US", description="Country code (e.g. US, BR, CL)"),
    limit: int = Query(8, ge=1, le=20, description="Max number of articles to return"),
):
    """Fetch recent news/articles for a trend topic via Google News RSS."""
    try:
        encoded = quote_plus(topic)
        ceid = f"{country}:{lang.split('-')[0]}"
        url = f"https://news.google.com/rss/search?q={encoded}&hl={lang}&gl={country}&ceid={ceid}"
        headers = {"User-Agent": "AutoSocial/1.0 (News Aggregator)"}
        async with httpx.AsyncClient(timeout=15.0, headers=headers, follow_redirects=True) as client:
            resp = await client.get(url)
        resp.raise_for_status()
        feed = feedparser.parse(resp.text)
        articles = []
        for entry in feed.entries[:limit]:
            articles.append({
                "title": entry.get("title", ""),
                "link": entry.get("link", ""),
                "published": entry.get("published", ""),
                "source": entry.get("source", {}).get("title", "") if isinstance(entry.get("source"), dict) else "",
                "summary": (entry.get("summary", "") or "")[:500],
            })
        return {"topic": topic, "articles": articles}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to fetch trend news: {str(e)}")


@app.get("/trending-searches")
async def get_trending_searches(
    region: str = Query("united_states", description="Region for trending searches"),
):
    """Fetch today's trending searches from Google Trends."""
    try:
        pytrends = TrendReq(hl="en-US", tz=360)
        trending = pytrends.trending_searches(pn=region)
        results = trending[0].tolist()[:20]
        return {"region": region, "trending": results}
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch trending searches: {str(e)}",
        )
