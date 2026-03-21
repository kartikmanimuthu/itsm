"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ThumbsDown } from "lucide-react";

export function KbFeedback({
  articleId,
  thumbsUp: initialUp,
  thumbsDown: initialDown,
}: {
  articleId: string;
  thumbsUp: number;
  thumbsDown: number;
}) {
  const [thumbsUp, setThumbsUp] = useState(initialUp);
  const [thumbsDown, setThumbsDown] = useState(initialDown);
  const [voted, setVoted] = useState<"up" | "down" | null>(null);

  async function vote(type: "up" | "down") {
    if (voted) return;
    setVoted(type);
    if (type === "up") setThumbsUp((v) => v + 1);
    else setThumbsDown((v) => v + 1);

    await fetch(`/api/kb/${articleId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Was this helpful?</span>
      <Button
        variant={voted === "up" ? "default" : "outline"}
        size="sm"
        onClick={() => vote("up")}
        disabled={voted !== null}
      >
        <ThumbsUp className="w-4 h-4 mr-1" />{thumbsUp}
      </Button>
      <Button
        variant={voted === "down" ? "destructive" : "outline"}
        size="sm"
        onClick={() => vote("down")}
        disabled={voted !== null}
      >
        <ThumbsDown className="w-4 h-4 mr-1" />{thumbsDown}
      </Button>
    </div>
  );
}
