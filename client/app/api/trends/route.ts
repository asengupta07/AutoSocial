import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Trend } from "@/models/Trend";
import { Asset } from "@/models/Asset";

// GET /api/trends — Proxy trends from FastAPI + cache to MongoDB
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const assetSlug = searchParams.get("asset");

    // If no asset specified, return all cached trends
    if (!assetSlug) {
      const trends = await Trend.find()
        .sort({ fetchedAt: -1 })
        .limit(20)
        .lean();
      return NextResponse.json({ success: true, data: trends });
    }

    // Check for recent cached trends (less than 1 hour old)
    const oneHourAgo = new Date(Date.now() - 3600_000);
    const cached = await Trend.findOne({
      asset: assetSlug,
      fetchedAt: { $gte: oneHourAgo },
    }).lean();

    if (cached) {
      return NextResponse.json({ success: true, data: cached, cached: true });
    }

    // Fetch from FastAPI microservice
    const asset = await Asset.findOne({ slug: assetSlug }).lean();
    const region =
      (asset as Record<string, unknown>)?.trendRegions?.[0 as keyof object] || "US";
    const trendsUrl = process.env.TRENDS_API_URL || "http://localhost:8000";

    try {
      const res = await fetch(
        `${trendsUrl}/trends?asset=${assetSlug}&region=${region}`,
        { next: { revalidate: 0 } }
      );

      if (res.ok) {
        const trendData = await res.json();

        // Cache to MongoDB
        const trend = await Trend.create({
          asset: assetSlug,
          keywords: trendData.keywords || [],
          region: trendData.region || region,
          trendingTopics: trendData.trending_topics || [],
          interestOverTime: trendData.interest_over_time || {},
          fetchedAt: new Date(),
        });

        return NextResponse.json({ success: true, data: trend });
      }
    } catch {
      console.warn("FastAPI trends service unavailable");
    }

    // Fallback: return most recent cached trends
    const fallback = await Trend.findOne({ asset: assetSlug })
      .sort({ fetchedAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: fallback,
      cached: true,
      warning: "Trends service unavailable, showing cached data",
    });
  } catch (error) {
    console.error("GET /api/trends error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch trends" },
      { status: 500 }
    );
  }
}
