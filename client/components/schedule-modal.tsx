"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ScheduleModalProps {
  postId: string | null;
  postTitle?: string;
  currentScheduledAt?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScheduled: () => void;
}

function getDefaultDateTime() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export function ScheduleModal({
  postId,
  postTitle,
  currentScheduledAt,
  open,
  onOpenChange,
  onScheduled,
}: ScheduleModalProps) {
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    if (open && postId) {
      if (currentScheduledAt) {
        const d = new Date(currentScheduledAt);
        setScheduleDate(d.toISOString().split("T")[0]);
        setScheduleTime(
          `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
        );
      } else {
        const defaultD = getDefaultDateTime();
        setScheduleDate(defaultD.toISOString().split("T")[0]);
        setScheduleTime(
          `${String(defaultD.getHours()).padStart(2, "0")}:${String(defaultD.getMinutes()).padStart(2, "0")}`
        );
      }
    }
  }, [open, postId, currentScheduledAt]);

  const handleSchedule = async () => {
    if (!postId || !scheduleDate || !scheduleTime) return;
    setScheduling(true);
    try {
      const scheduledAt = new Date(`${scheduleDate}T${scheduleTime}`);
      const res = await fetch(`/api/posts/${postId}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: scheduledAt.toISOString() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Post scheduled!");
        onScheduled();
        onOpenChange(false);
      } else {
        toast.error(data.error || "Failed to schedule");
      }
    } catch {
      toast.error("Failed to schedule");
    } finally {
      setScheduling(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5" />
            Schedule post
          </DialogTitle>
        </DialogHeader>
        {postTitle && (
          <p className="text-sm text-muted-foreground line-clamp-1">
            {postTitle}
          </p>
        )}
        <div className="grid gap-4 py-2">
          <div>
            <Label htmlFor="schedule-date">Date</Label>
            <Input
              id="schedule-date"
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="mt-1.5"
              min={new Date().toISOString().split("T")[0]}
            />
          </div>
          <div>
            <Label htmlFor="schedule-time">Time</Label>
            <Input
              id="schedule-time"
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Best times: X/Twitter 8–10am, 12–1pm • Instagram 6–8pm
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={scheduling}
          >
            Cancel
          </Button>
          <Button onClick={handleSchedule} disabled={scheduling}>
            {scheduling ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scheduling…
              </>
            ) : (
              <>
                <CalendarClock className="w-4 h-4 mr-2" />
                Schedule
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
