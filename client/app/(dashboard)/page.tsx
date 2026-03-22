"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  CalendarClock,
  Clock,
  Edit3,
  Eye,
  Sparkles,
  Trash2,
  Send,
  Filter,
  List,
  CalendarDays,
} from "lucide-react";
import { PostPreviewModal } from "@/components/post-preview-modal";
import { ScheduleModal } from "@/components/schedule-modal";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, addMonths, subMonths } from "date-fns";

interface Post {
  _id: string;
  asset: string;
  template: string;
  language: string;
  title: string;
  body: string;
  hashtags: string[];
  platform: string;
  status: "draft" | "scheduled" | "published";
  scheduledAt?: string;
  publishedAt?: string;
  createdAt: string;
}

const ASSET_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  netflu: { label: "Netflu", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", emoji: "⚽" },
  "the-playoffs": { label: "The Playoffs", color: "bg-orange-500/15 text-orange-400 border-orange-500/30", emoji: "🏀" },
  "prensa-football": { label: "Prensa Football", color: "bg-blue-500/15 text-blue-400 border-blue-500/30", emoji: "🇨🇱" },
};

const STATUS_CONFIG: Record<string, { label: string; class: string }> = {
  draft: { label: "Draft", class: "status-draft" },
  scheduled: { label: "Scheduled", class: "status-scheduled" },
  published: { label: "Published", class: "status-published" },
};

export default function PostQueuePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [assetFilter, setAssetFilter] = useState<string>("all");
  const [previewPost, setPreviewPost] = useState<Post | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [schedulePost, setSchedulePost] = useState<Post | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const fetchPosts = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (assetFilter !== "all") params.set("asset", assetFilter);

      const res = await fetch(`/api/posts?${params}`);
      const data = await res.json();
      if (data.success) setPosts(data.data);
    } catch {
      toast.error("Failed to fetch posts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [statusFilter, assetFilter]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        toast.success("Post deleted");
        fetchPosts();
      }
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const handlePublishCron = async () => {
    try {
      const res = await fetch("/api/cron/publish");
      const data = await res.json();
      toast.success(data.message || "Publish check complete");
      fetchPosts();
    } catch {
      toast.error("Failed to run publish check");
    }
  };

  const grouped = posts.reduce(
    (acc, post) => {
      const key = post.status;
      if (!acc[key]) acc[key] = [];
      acc[key].push(post);
      return acc;
    },
    {} as Record<string, Post[]>
  );

  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const scheduledPosts = posts.filter((p) => p.status === "scheduled" && p.scheduledAt);
  const postsByDate = scheduledPosts.reduce((acc, post) => {
    const d = new Date(post.scheduledAt!).toISOString().split("T")[0];
    if (!acc[d]) acc[d] = [];
    acc[d].push(post);
    return acc;
  }, {} as Record<string, Post[]>);

  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const padStart = monthStart.getDay();
  const padArray = Array.from({ length: padStart }, (_, i) => null);

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Post Queue</h1>
          <p className="text-muted-foreground mt-1">
            Manage your content pipeline across all assets
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePublishCron}>
            <Send className="w-4 h-4 mr-2" />
            Run Publish Check
          </Button>
          <Link href="/generate">
            <Button size="sm" className="glow-primary">
              <Sparkles className="w-4 h-4 mr-2" />
              Generate New
            </Button>
          </Link>
        </div>
      </div>

      {/* View Tabs */}
      <Tabs defaultValue="list" className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="list" className="gap-2">
              <List className="w-4 h-4" />
              List
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-2">
              <CalendarDays className="w-4 h-4" />
              Calendar
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="list">
      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 h-9">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Select value={assetFilter} onValueChange={setAssetFilter}>
          <SelectTrigger className="w-44 h-9">
            <SelectValue placeholder="Asset" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Assets</SelectItem>
            <SelectItem value="netflu">⚽ Netflu</SelectItem>
            <SelectItem value="the-playoffs">🏀 The Playoffs</SelectItem>
            <SelectItem value="prensa-football">🇨🇱 Prensa Football</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Sparkles className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1">No posts yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Generate your first piece of content to get started
            </p>
            <Link href="/generate">
              <Button>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Content
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {(["draft", "scheduled", "published"] as const).map((status) => {
            const statusPosts = grouped[status];
            if (!statusPosts?.length) return null;
            return (
              <div key={status}>
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      status === "draft"
                        ? "bg-purple-400"
                        : status === "scheduled"
                        ? "bg-blue-400"
                        : "bg-green-400"
                    }`}
                  />
                  <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                    {STATUS_CONFIG[status].label} ({statusPosts.length})
                  </h2>
                </div>
                <div className="space-y-3">
                  {statusPosts.map((post) => {
                    const asset = ASSET_LABELS[post.asset] || {
                      label: post.asset,
                      color: "bg-zinc-500/15 text-zinc-400",
                      emoji: "📄",
                    };
                    return (
                      <Card
                        key={post._id}
                        className="group hover:border-primary/30 transition-colors cursor-pointer"
                        onClick={() => {
                          setPreviewPost(post);
                          setPreviewOpen(true);
                        }}
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant="outline"
                                className={asset.color}
                              >
                                {asset.emoji} {asset.label}
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                {post.template}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {post.language.toUpperCase()}
                              </Badge>
                            </div>
                            <div
                              className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setPreviewPost(post);
                                  setPreviewOpen(true);
                                }}
                                title="Preview post"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                              {post.status !== "published" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSchedulePost(post);
                                    setScheduleOpen(true);
                                  }}
                                  title="Schedule post"
                                >
                                  <CalendarClock className="w-3.5 h-3.5" />
                                </Button>
                              )}
                              <Link href={`/posts/${post._id}`}>
                                <Button variant="ghost" size="sm" title="Edit post">
                                  <Edit3 className="w-3.5 h-3.5" />
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(post._id)}
                                className="text-destructive-foreground hover:text-destructive-foreground"
                                title="Delete post"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                          <CardTitle className="text-base mt-2">
                            {post.title}
                          </CardTitle>
                          <CardDescription className="line-clamp-2">
                            {post.body}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(
                                  new Date(post.createdAt),
                                  "MMM d, yyyy"
                                )}
                              </div>
                              {post.scheduledAt && (
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  Scheduled:{" "}
                                  {format(
                                    new Date(post.scheduledAt),
                                    "MMM d, HH:mm"
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-1">
                              {post.hashtags?.slice(0, 3).map((tag) => (
                                <span key={tag} className="text-primary/70">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <PostPreviewModal
        post={previewPost}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
      <ScheduleModal
        postId={schedulePost?._id ?? null}
        postTitle={schedulePost?.title}
        currentScheduledAt={schedulePost?.scheduledAt}
        open={scheduleOpen}
        onOpenChange={(open) => {
          setScheduleOpen(open);
          if (!open) setSchedulePost(null);
        }}
        onScheduled={fetchPosts}
      />

        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Scheduled posts</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCalendarMonth((d) => subMonths(d, 1))}
                >
                  Previous
                </Button>
                <span className="text-sm font-medium py-2 px-4">
                  {format(calendarMonth, "MMMM yyyy")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCalendarMonth((d) => addMonths(d, 1))}
                >
                  Next
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
                    {d}
                  </div>
                ))}
                {padArray.map((_, i) => (
                  <div key={`pad-${i}`} className="min-h-20 p-1" />
                ))}
                {days.map((day) => {
                  const dateKey = format(day, "yyyy-MM-dd");
                  const dayPosts = postsByDate[dateKey] || [];
                  return (
                    <div
                      key={dateKey}
                      className={`min-h-20 rounded-lg border p-1.5 ${
                        isSameMonth(day, calendarMonth)
                          ? "border-border bg-card"
                          : "border-transparent bg-muted/30"
                      }`}
                    >
                      <span className="text-xs font-medium text-muted-foreground">
                        {format(day, "d")}
                      </span>
                      <div className="mt-1 space-y-1">
                        {dayPosts.map((post) => {
                          const asset = ASSET_LABELS[post.asset];
                          return (
                            <div
                              key={post._id}
                              className="text-xs rounded px-2 py-1 bg-primary/10 border border-primary/20 cursor-pointer hover:bg-primary/20 truncate"
                              onClick={() => {
                                setPreviewPost(post);
                                setPreviewOpen(true);
                              }}
                              title={post.title}
                            >
                              {asset?.emoji} {post.title}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
