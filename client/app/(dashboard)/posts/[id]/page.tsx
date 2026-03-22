"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  Save,
  Send,
  Trash2,
  FileJson,
  Image,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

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
  sourceData?: Record<string, unknown>;
  visualSuggestions?: string;
}

export default function PostEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [showSource, setShowSource] = useState(false);

  // Editable fields
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [visualSuggestions, setVisualSuggestions] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");

  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    try {
      const res = await fetch(`/api/posts/${id}`);
      const data = await res.json();
      if (data.success) {
        setPost(data.data);
        setTitle(data.data.title);
        setBody(data.data.body);
        setHashtags(data.data.hashtags?.join(", ") || "");
        setVisualSuggestions(data.data.visualSuggestions || "");
      } else {
        toast.error("Post not found");
        router.push("/");
      }
    } catch {
      toast.error("Failed to load post");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          hashtags: hashtags.split(",").map((t) => t.trim()).filter(Boolean),
          visualSuggestions: visualSuggestions.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Post saved");
        setPost(data.data);
      }
    } catch {
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleSchedule = async () => {
    if (!scheduleDate || !scheduleTime) {
      toast.error("Please select date and time");
      return;
    }

    setScheduling(true);
    try {
      const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`);
      const res = await fetch(`/api/posts/${id}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: scheduledAt.toISOString() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Post scheduled!");
        setPost(data.data);
      }
    } catch {
      toast.error("Failed to schedule");
    } finally {
      setScheduling(false);
    }
  };

  const handleDelete = async () => {
    try {
      await fetch(`/api/posts/${id}`, { method: "DELETE" });
      toast.success("Post deleted");
      router.push("/");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!post) return null;

  const ASSET_LABELS: Record<string, string> = {
    netflu: "⚽ Netflu",
    "the-playoffs": "🏀 The Playoffs",
    "prensa-football": "🇨🇱 Prensa Football",
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <Separator orientation="vertical" className="h-6" />
        <div className="flex items-center gap-2">
          <Badge variant="outline">{ASSET_LABELS[post.asset] || post.asset}</Badge>
          <Badge variant="secondary">{post.template}</Badge>
          <Badge variant="outline">{post.language.toUpperCase()}</Badge>
          <Badge
            className={
              post.status === "draft"
                ? "bg-purple-500/15 text-purple-400 border-purple-500/30"
                : post.status === "scheduled"
                ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
                : "bg-green-500/15 text-green-400 border-green-500/30"
            }
            variant="outline"
          >
            {post.status}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Editor */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Edit Post</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5"
                  placeholder="Post title..."
                />
              </div>
              <div>
                <Label htmlFor="body">Body</Label>
                <Textarea
                  id="body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="mt-1.5 min-h-40"
                  placeholder="Post content..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {body.length} characters
                </p>
              </div>
              <div>
                <Label htmlFor="hashtags">Hashtags (comma-separated)</Label>
                <Input
                  id="hashtags"
                  value={hashtags}
                  onChange={(e) => setHashtags(e.target.value)}
                  className="mt-1.5"
                  placeholder="hashtag1, hashtag2, ..."
                />
              </div>
              {(post.template === "match-preview" || post.visualSuggestions) && (
                <div>
                  <Label htmlFor="visualSuggestions" className="flex items-center gap-2">
                    <Image className="w-3.5 h-3.5" />
                    Visual suggestions (image prompt)
                  </Label>
                  <Textarea
                    id="visualSuggestions"
                    value={visualSuggestions}
                    onChange={(e) => setVisualSuggestions(e.target.value)}
                    className="mt-1.5 min-h-20"
                    placeholder="e.g. Split graphic: team logos, matchup date..."
                  />
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button onClick={handleSave} disabled={saving}>
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button variant="outline" onClick={() => setShowSource(!showSource)}>
                  <FileJson className="w-4 h-4 mr-2" />
                  {showSource ? "Hide Source" : "View Source Data"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Source Data */}
          {showSource && post.sourceData && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Source Data (from API)</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs text-muted-foreground overflow-auto max-h-80 bg-background/50 p-4 rounded-lg">
                  {JSON.stringify(post.sourceData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions Panel */}
        <div className="space-y-4">
          {/* Schedule Card */}
          {post.status === "draft" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  Schedule Post
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label htmlFor="date" className="text-xs">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="time" className="text-xs">Time</Label>
                  <Input
                    id="time"
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleSchedule}
                  disabled={scheduling}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {scheduling ? "Scheduling..." : "Approve & Schedule"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Status Info */}
          {post.status === "scheduled" && post.scheduledAt && (
            <Card className="border-blue-500/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span className="font-medium text-sm">Scheduled</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(post.scheduledAt), "PPp")}
                </p>
              </CardContent>
            </Card>
          )}

          {post.status === "published" && (
            <Card className="border-green-500/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="font-medium text-sm">Published</span>
                </div>
                {post.publishedAt && (
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(post.publishedAt), "PPp")}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{format(new Date(post.createdAt), "PPp")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform</span>
                <span className="capitalize">{post.platform}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Generated by</span>
                <Badge variant="secondary" className="text-xs">
                  Gemini AI
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Delete */}
          <Button
            variant="outline"
            className="w-full text-destructive-foreground hover:bg-destructive/10"
            onClick={handleDelete}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Post
          </Button>
        </div>
      </div>
    </div>
  );
}
