"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Heart, Repeat2, MessageCircle, BarChart3 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Edit3 } from "lucide-react";

const ASSET_LABELS: Record<string, { label: string; handle: string }> = {
  netflu: { label: "Netflu", handle: "netflu" },
  "the-playoffs": { label: "The Playoffs", handle: "theplayoffs" },
  "prensa-football": { label: "Prensa Football", handle: "prensafootball" },
};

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
  visualSuggestions?: string;
}

interface PostPreviewModalProps {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PostPreviewModal({ post, open, onOpenChange }: PostPreviewModalProps) {
  if (!post) return null;

  const asset = ASSET_LABELS[post.asset] || {
    label: post.asset,
    handle: post.asset.replace(/\s+/g, "").toLowerCase(),
  };

  const platformLabel = post.platform === "twitter" ? "X (Twitter)" : post.platform;
  const handle = `@${asset.handle}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-4 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-medium">
              Preview
            </DialogTitle>
            <Badge variant="outline" className="text-xs capitalize">
              {platformLabel}
            </Badge>
          </div>
        </DialogHeader>
        <div className="px-6 pb-6">
          {/* Twitter/X-style post card */}
          <div className="rounded-xl border border-zinc-700/80 overflow-hidden bg-zinc-900/50">
            <div className="p-4">
              <div className="flex gap-3">
                {/* Avatar */}
                <div className="shrink-0 w-12 h-12 rounded-full bg-linear-to-br from-primary/40 to-primary/10 flex items-center justify-center text-xl font-bold text-primary">
                  {asset.label.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  {/* Header row */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-foreground">{asset.label}</span>
                    <span className="text-muted-foreground text-sm">{handle}</span>
                    <span className="text-muted-foreground/70">·</span>
                    <span className="text-muted-foreground text-sm">
                      {format(new Date(post.createdAt), "MMM d")}
                    </span>
                  </div>
                  {/* Title (if exists) - subtle */}
                  {post.title && (
                    <p className="font-semibold text-sm text-foreground/90 mt-1">
                      {post.title}
                    </p>
                  )}
                  {/* Body */}
                  <div className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap wrap-break-word">
                    {post.body}
                    {post.hashtags?.length > 0 && (
                      <span className="text-primary">
                        {" "}
                        {post.hashtags.map((tag) => (
                          <span key={tag} className="hover:underline cursor-default">
                            #{tag}{" "}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  {post.visualSuggestions && (
                    <div className="mt-3 p-2 rounded-lg bg-muted/50 border border-border/50">
                      <p className="text-xs text-muted-foreground font-medium mb-1">Visual suggestion</p>
                      <p className="text-xs text-foreground/80">{post.visualSuggestions}</p>
                    </div>
                  )}
                  {/* Engagement bar - decorative */}
                  <div className="flex items-center gap-6 mt-4 text-muted-foreground">
                    <div className="flex items-center gap-2 hover:text-primary transition-colors cursor-default">
                      <MessageCircle className="w-4 h-4" />
                      <span className="text-xs">0</span>
                    </div>
                    <div className="flex items-center gap-2 hover:text-green-500 transition-colors cursor-default">
                      <Repeat2 className="w-4 h-4" />
                      <span className="text-xs">0</span>
                    </div>
                    <div className="flex items-center gap-2 hover:text-pink-500 transition-colors cursor-default">
                      <Heart className="w-4 h-4" />
                      <span className="text-xs">0</span>
                    </div>
                    <div className="flex items-center gap-2 hover:text-primary transition-colors cursor-default">
                      <BarChart3 className="w-4 h-4" />
                      <span className="text-xs">0</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <Link href={`/posts/${post._id}`} onClick={() => onOpenChange(false)}>
              <Button size="sm" variant="outline">
                <Edit3 className="w-3.5 h-3.5 mr-2" />
                Edit post
              </Button>
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
