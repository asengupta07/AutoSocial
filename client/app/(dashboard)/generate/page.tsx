"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkles, Loader2, CheckCircle, Zap, FileText, Eye, Trophy, Award } from "lucide-react";
import { toast } from "sonner";

const ASSETS = [
  {
    slug: "netflu",
    name: "Netflu",
    sport: "football",
    emoji: "⚽",
    description: "Fluminense FC • Brazilian Portuguese",
    gradient: "from-emerald-500/20 to-green-600/10",
    border: "border-emerald-500/20 hover:border-emerald-500/40",
    languages: ["pt"],
  },
  {
    slug: "the-playoffs",
    name: "The Playoffs",
    sport: "basketball",
    emoji: "🏀",
    description: "NBA • PT / EN / ES",
    gradient: "from-orange-500/20 to-amber-600/10",
    border: "border-orange-500/20 hover:border-orange-500/40",
    languages: ["pt", "en", "es"],
  },
  {
    slug: "prensa-football",
    name: "Prensa Football",
    sport: "football",
    emoji: "🇨🇱",
    description: "Chilean Football • Spanish",
    gradient: "from-blue-500/20 to-indigo-600/10",
    border: "border-blue-500/20 hover:border-blue-500/40",
    languages: ["es"],
  },
];

const TEMPLATES = [
  {
    id: "post-match",
    name: "Post-Match Result",
    description: "Recap a completed match with scores, key moments, and reactions",
    icon: Trophy,
    color: "text-emerald-400",
  },
  {
    id: "match-preview",
    name: "Match Preview",
    description: "Build anticipation for an upcoming game with stats and analysis",
    icon: Eye,
    color: "text-blue-400",
  },
  {
    id: "trending-reaction",
    name: "Trending Reaction",
    description: "React to a trending sports topic with a hot take",
    icon: Zap,
    color: "text-orange-400",
  },
  {
    id: "top-scorers",
    name: "Top Scorers",
    description: "Weekly rankings, top scorers, or league standings",
    icon: Award,
    color: "text-amber-400",
  },
];

// NBA game from API (api-sports structure)
interface NbaGame {
  id?: number;
  date?: { start?: string; end?: string; duration?: string };
  status?: { short?: number; long?: string };
  teams?: {
    home?: { id?: number; name?: string; nickname?: string; code?: string };
    visitors?: { id?: number; name?: string; nickname?: string; code?: string };
  };
}

function GenerateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedAsset, setSelectedAsset] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedGameId, setSelectedGameId] = useState<string>("");
  const [trendTopic, setTrendTopic] = useState<{ title: string; relatedQueries?: string[] } | null>(null);
  const [upcomingGames, setUpcomingGames] = useState<NbaGame[]>([]);
  const [gamesLoading, setGamesLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{
    title: string;
    body: string;
    hashtags: string[];
    platform: string;
    _id: string;
  } | null>(null);

  const currentAsset = ASSETS.find((a) => a.slug === selectedAsset);

  // Pre-fill from URL when coming from Trends page
  useEffect(() => {
    const asset = searchParams.get("asset");
    const template = searchParams.get("template");
    const topic = searchParams.get("topic");
    const related = searchParams.get("related");
    if (asset) {
      setSelectedAsset(asset);
      const a = ASSETS.find((x) => x.slug === asset);
      if (a) setSelectedLanguage(a.languages[0]);
    }
    if (template) setSelectedTemplate(template);
    if (topic) {
      setTrendTopic({
        title: decodeURIComponent(topic),
        relatedQueries: related ? related.split(",").map((q) => q.trim()) : undefined,
      });
    }
  }, [searchParams]);
  const showGamePicker =
    currentAsset?.sport === "basketball" &&
    selectedTemplate === "match-preview";

  useEffect(() => {
    if (!showGamePicker) {
      setUpcomingGames([]);
      setSelectedGameId("");
      return;
    }
    setGamesLoading(true);
    fetch("/api/sports/nba/upcoming")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.games?.length) {
          setUpcomingGames(data.games);
          if (!selectedGameId) setSelectedGameId(String(data.games[0]?.id ?? ""));
        } else {
          setUpcomingGames([]);
          setSelectedGameId("");
        }
      })
      .catch(() => setUpcomingGames([]))
      .finally(() => setGamesLoading(false));
  }, [showGamePicker]);

  function formatGameLabel(g: NbaGame): string {
    const home = g.teams?.home?.name ?? g.teams?.home?.nickname ?? "TBD";
    const visitors = g.teams?.visitors?.name ?? g.teams?.visitors?.nickname ?? "TBD";
    const dateStr = g.date?.start
      ? new Date(g.date.start).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "";
    return `${visitors} @ ${home}${dateStr ? ` • ${dateStr}` : ""}`;
  }

  const handleGenerate = async () => {
    if (!selectedAsset || !selectedTemplate) {
      toast.error("Please select an asset and template");
      return;
    }

    setGenerating(true);
    setResult(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asset: selectedAsset,
          template: selectedTemplate,
          language: selectedLanguage || currentAsset?.languages[0],
          targetPlatform: selectedPlatform !== "all" ? selectedPlatform : undefined,
          gameId: showGamePicker && selectedGameId ? parseInt(selectedGameId, 10) : undefined,
          trendTopic:
            selectedTemplate === "trending-reaction" && trendTopic
              ? { title: trendTopic.title, relatedQueries: trendTopic.relatedQueries }
              : undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setResult(data.data);
        toast.success("Content generated successfully!");
      } else {
        toast.error(data.error || "Generation failed");
      }
    } catch {
      toast.error("Failed to generate content");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-primary" />
          Generate Content
        </h1>
        <p className="text-muted-foreground mt-1">
          Create AI-powered social media posts from live sports data and trends
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Asset Selection */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              1. Select Asset
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ASSETS.map((asset) => (
                <Card
                  key={asset.slug}
                  className={`cursor-pointer transition-all ${asset.border} ${
                    selectedAsset === asset.slug
                      ? `bg-gradient-to-br ${asset.gradient} ring-1 ring-primary/30`
                      : "hover:bg-accent/30"
                  }`}
                  onClick={() => {
                    setSelectedAsset(asset.slug);
                    setSelectedLanguage(asset.languages[0]);
                  }}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <span className="text-2xl">{asset.emoji}</span>
                      {asset.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {asset.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>

          {/* Step 2: Template Selection */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              2. Select Template
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {TEMPLATES.map((tmpl) => (
                <Card
                  key={tmpl.id}
                  className={`cursor-pointer transition-all ${
                    selectedTemplate === tmpl.id
                      ? "bg-primary/5 ring-1 ring-primary/30 border-primary/20"
                      : "hover:bg-accent/30"
                  }`}
                  onClick={() => setSelectedTemplate(tmpl.id)}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <tmpl.icon className={`w-4 h-4 ${tmpl.color}`} />
                      {tmpl.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {tmpl.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>

          {/* Step 2b: Selected trend (when coming from Trends page) */}
          {trendTopic && selectedTemplate === "trending-reaction" && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                Reacting to
              </p>
              <p className="font-medium">{trendTopic.title}</p>
              {trendTopic.relatedQueries?.length ? (
                <div className="flex flex-wrap gap-1 mt-2">
                  {trendTopic.relatedQueries.map((q) => (
                    <span key={q} className="text-xs text-muted-foreground bg-accent/50 px-2 py-0.5 rounded">
                      {q}
                    </span>
                  ))}
                </div>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 text-xs"
                onClick={() => setTrendTopic(null)}
              >
                Clear topic
              </Button>
            </div>
          )}

          {/* Step 3a: Pick NBA game (match-preview + basketball only) */}
          {showGamePicker && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                3. Pick a Game
              </h2>
              {gamesLoading ? (
                <p className="text-sm text-muted-foreground">Loading upcoming games…</p>
              ) : upcomingGames.length > 0 ? (
                <Select value={selectedGameId} onValueChange={setSelectedGameId}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue placeholder="Select a game" />
                  </SelectTrigger>
                  <SelectContent>
                    {upcomingGames.map((g) => (
                      <SelectItem key={g.id ?? Math.random()} value={String(g.id)}>
                        {formatGameLabel(g)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-amber-500/90">
                    No upcoming NBA games in the next 3 days.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Ensure BALLDONTLIE_API_KEY is set in .env.local.{" "}
                    <a href="/api/sports/nba/upcoming?debug=1" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Debug
                    </a>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3c: Platform (X vs Instagram) */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Platform (optional)
            </h2>
            <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
              <SelectTrigger className="w-56">
                <SelectValue placeholder="Let AI choose" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Auto (AI chooses)</SelectItem>
                <SelectItem value="twitter">X / Twitter (280 chars)</SelectItem>
                <SelectItem value="instagram">Instagram (up to 2200 chars)</SelectItem>
                <SelectItem value="facebook">Facebook (up to 2200 chars)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Step 3d: Language (if multi-language asset) */}
          {currentAsset && currentAsset.languages.length > 1 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                3. Select Language
              </h2>
              <Select
                value={selectedLanguage}
                onValueChange={setSelectedLanguage}
              >
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent>
                  {currentAsset.languages.map((lang) => (
                    <SelectItem key={lang} value={lang}>
                      {lang === "pt"
                        ? "🇧🇷 Portuguese"
                        : lang === "en"
                        ? "🇺🇸 English"
                        : lang === "es"
                        ? "🇪🇸 Spanish"
                        : lang.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Generate Button */}
          <Button
            size="lg"
            className="w-full h-14 text-lg glow-primary"
            disabled={!selectedAsset || !selectedTemplate || generating}
            onClick={handleGenerate}
          >
            {generating ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Generating with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                Generate Content
              </>
            )}
          </Button>
        </div>

        {/* Preview Panel */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Preview
          </h2>
          <Card className="h-fit">
            {result ? (
              <>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-xs text-green-400 font-medium">
                        Generated Successfully
                      </span>
                    </div>
                    {result.platform && (
                      <Badge variant="outline" className="text-xs capitalize">
                        {result.platform === "twitter" ? "X" : result.platform}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">{result.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                    {result.body}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags?.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="text-xs"
                      >
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/posts/${result._id}`)}
                    >
                      <FileText className="w-3.5 h-3.5 mr-1" />
                      Edit & Schedule
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setResult(null);
                        setSelectedTemplate("");
                      }}
                    >
                      Generate Another
                    </Button>
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center mb-4">
                  <Sparkles className="w-7 h-7 text-primary/40" />
                </div>
                <h3 className="font-medium text-sm mb-1">Ready to create</h3>
                <p className="text-xs text-muted-foreground max-w-48">
                  Select an asset and template, then hit generate to create
                  AI-powered content
                </p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse">
          <div className="h-8 w-64 bg-muted rounded mb-2" />
          <div className="h-4 w-96 bg-muted rounded mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-24 bg-muted rounded" />
              <div className="h-32 bg-muted rounded" />
              <div className="h-14 bg-muted rounded" />
            </div>
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      }
    >
      <GenerateContent />
    </Suspense>
  );
}
