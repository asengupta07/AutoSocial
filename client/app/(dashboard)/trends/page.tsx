"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  RefreshCw,
  Sparkles,
  BarChart3,
  Search,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface TrendTopic {
  title: string;
  value: number;
  relatedQueries?: string[];
  related_keyword?: string;
}

interface TrendData {
  asset: string;
  region: string;
  keywords: string[];
  trending_topics?: TrendTopic[];
  trendingTopics?: TrendTopic[];
  interest_over_time?: Record<string, number[]>;
  interestOverTime?: Record<string, number[]>;
}

const ASSET_DISPLAY: Record<string, { name: string; emoji: string; gradient: string }> = {
  netflu: { name: "Netflu", emoji: "⚽", gradient: "from-emerald-500/20 to-green-600/5" },
  "the-playoffs": { name: "The Playoffs", emoji: "🏀", gradient: "from-orange-500/20 to-amber-600/5" },
  "prensa-football": { name: "Prensa Football", emoji: "🇨🇱", gradient: "from-blue-500/20 to-indigo-600/5" },
};

export default function TrendsPage() {
  const router = useRouter();
  const [selectedAsset, setSelectedAsset] = useState<string>("netflu");
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [loading, setLoading] = useState(false);
  const [allTrends, setAllTrends] = useState<TrendData[]>([]);
  const [loadingAll, setLoadingAll] = useState(true);

  const fetchAllTrends = async () => {
    setLoadingAll(true);
    try {
      const res = await fetch("/api/trends");
      const data = await res.json();
      if (data.success && data.data) {
        setAllTrends(Array.isArray(data.data) ? data.data : [data.data]);
      }
    } catch {
      // Silently fail — microservice might not be running
    } finally {
      setLoadingAll(false);
    }
  };

  const fetchTrends = async (asset: string) => {
    setLoading(true);
    setTrendData(null);
    try {
      const res = await fetch(`/api/trends?asset=${asset}`);
      const data = await res.json();
      if (data.success && data.data) {
        setTrendData(data.data);
        if (data.cached) {
          toast.info("Showing cached trends data");
        }
      } else {
        toast.error("No trends data available");
      }
    } catch {
      toast.error("Failed to fetch trends. Is the FastAPI server running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllTrends();
  }, []);

  useEffect(() => {
    if (selectedAsset) {
      fetchTrends(selectedAsset);
    }
  }, [selectedAsset]);

  const topics = trendData?.trending_topics || trendData?.trendingTopics || [];
  const interest = trendData?.interest_over_time || trendData?.interestOverTime || {};

  const handleGenerateFromTrend = (topic: TrendTopic) => {
    const params = new URLSearchParams({
      asset: selectedAsset,
      template: "trending-reaction",
      topic: topic.title,
    });
    if (topic.relatedQueries?.length) {
      params.set("related", topic.relatedQueries.slice(0, 5).join(","));
    }
    router.push(`/generate?${params.toString()}`);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-primary" />
            Trends
          </h1>
          <p className="text-muted-foreground mt-1">
            Live Google Trends data for your sports assets
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchTrends(selectedAsset)}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      {/* Asset Selector */}
      <div className="flex items-center gap-3 mb-6">
        <Search className="w-4 h-4 text-muted-foreground" />
        <Select value={selectedAsset} onValueChange={setSelectedAsset}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Select asset" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="netflu">⚽ Netflu (Brazil)</SelectItem>
            <SelectItem value="the-playoffs">🏀 The Playoffs (USA)</SelectItem>
            <SelectItem value="prensa-football">
              🇨🇱 Prensa Football (Chile)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Keywords being tracked */}
          {trendData?.keywords && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  Tracked Keywords
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {trendData.keywords.map((kw) => (
                    <Badge key={kw} variant="secondary">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Trending Topics */}
          {topics.length > 0 ? (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Rising Topics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topics.map((topic, i) => {
                  const display = ASSET_DISPLAY[selectedAsset];
                  return (
                    <Card
                      key={`${topic.title}-${i}`}
                      className="group hover:border-primary/30 transition-colors"
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge variant="outline" className="text-xs mb-2">
                              {topic.related_keyword || display?.name}
                            </Badge>
                            <CardTitle className="text-base">
                              {topic.title}
                            </CardTitle>
                          </div>
                          {topic.value > 0 && (
                            <Badge
                              className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              variant="outline"
                            >
                              +{topic.value}%
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        {topic.relatedQueries && topic.relatedQueries.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-3">
                            {topic.relatedQueries.slice(0, 3).map((q) => (
                              <span
                                key={q}
                                className="text-xs text-muted-foreground bg-accent/50 px-2 py-0.5 rounded"
                              >
                                {q}
                              </span>
                            ))}
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleGenerateFromTrend(topic)}
                        >
                          <Sparkles className="w-3.5 h-3.5 mr-1" />
                          Generate from trend
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            !loading && (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <TrendingUp className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-1">
                    No trends data yet
                  </h3>
                  <p className="text-muted-foreground text-sm text-center max-w-sm">
                    Make sure the FastAPI trends server is running at{" "}
                    <code className="text-xs bg-accent px-1.5 py-0.5 rounded">
                      localhost:8000
                    </code>
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                    <ExternalLink className="w-3 h-3" />
                    <code>cd server && uv run uvicorn main:app --port 8000</code>
                  </div>
                </CardContent>
              </Card>
            )
          )}

          {/* Interest Over Time Chart (simplified) */}
          {Object.keys(interest).length > 0 &&
            interest.dates &&
            (interest.dates as unknown as string[]).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary" />
                    Interest Over Time (Last 7 Days)
                  </CardTitle>
                  <CardDescription>
                    Relative search interest (0-100)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {trendData?.keywords?.map((kw) => {
                      const values = interest[kw] as unknown as number[] | undefined;
                      if (!values || values.length === 0) return null;
                      const max = Math.max(...values);
                      const latest = values[values.length - 1];
                      const prev = values[values.length - 2] || latest;
                      const trend = latest - prev;

                      return (
                        <div key={kw} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium">{kw}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                {latest}/100
                              </span>
                              <span
                                className={`text-xs ${
                                  trend > 0
                                    ? "text-emerald-400"
                                    : trend < 0
                                    ? "text-red-400"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {trend > 0 ? "↑" : trend < 0 ? "↓" : "→"}
                                {Math.abs(trend)}
                              </span>
                            </div>
                          </div>
                          {/* Mini bar chart */}
                          <div className="flex items-end gap-0.5 h-8">
                            {values.slice(-20).map((v, i) => (
                              <div
                                key={i}
                                className="flex-1 bg-primary/30 rounded-t-sm min-w-1"
                                style={{
                                  height: `${max > 0 ? (v / max) * 100 : 0}%`,
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
        </div>
      )}
    </div>
  );
}
