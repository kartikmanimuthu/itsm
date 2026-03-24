"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

type KbCommentData = {
  id: string;
  body: string;
  authorId: string;
  createdAt: string;
};

export function KbComments({ articleId }: { articleId: string }) {
  const [comments, setComments] = useState<KbCommentData[]>([]);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetch(`/api/kb/${articleId}/comments`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setComments)
      .catch(() => {});
  }, [articleId]);

  async function handlePost() {
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/kb/${articleId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (res.ok) {
        const comment = await res.json();
        setComments((prev) => [...prev, comment]);
        setBody("");
      } else {
        toast.error("Failed to post comment");
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">Comments</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet.</p>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="border-l-2 border-muted pl-3">
                <p className="text-sm whitespace-pre-wrap">{c.body}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(c.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2 pt-2 border-t">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Add a comment..."
            rows={3}
          />
          <Button size="sm" onClick={handlePost} disabled={posting || !body.trim()}>
            {posting ? "Posting..." : "Post Comment"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
