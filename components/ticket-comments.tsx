"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Lock, Globe } from "lucide-react";

interface Comment {
  id: string;
  authorId: string;
  body: string;
  internal: boolean;
  createdAt: Date;
}

export function TicketComments({ ticketId, comments: initial }: { ticketId: string; comments: Comment[] }) {
  const [comments, setComments] = useState(initial);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/tickets/${ticketId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, internal }),
    });
    setLoading(false);
    if (!res.ok) { toast.error("Failed to post comment"); return; }
    const comment = await res.json();
    setComments((prev) => [...prev, comment]);
    setBody("");
    toast.success("Comment posted");
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">Comments</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {comments.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No comments yet.</p>
        )}
        {comments.map((c) => (
          <div key={c.id} className={`rounded-md p-3 text-sm ${c.internal ? "bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-800" : "bg-muted"}`}>
            <div className="flex items-center gap-2 mb-1">
              {c.internal
                ? <><Lock className="w-3 h-3 text-amber-600" /><span className="text-xs text-amber-600 font-medium">Internal note</span></>
                : <><Globe className="w-3 h-3 text-muted-foreground" /><span className="text-xs text-muted-foreground">Public reply</span></>
              }
              <span className="text-xs text-muted-foreground ml-auto">
                {new Date(c.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="whitespace-pre-wrap">{c.body}</p>
          </div>
        ))}

        <form onSubmit={submit} className="space-y-3 pt-2 border-t">
          <Textarea
            placeholder="Write a comment…"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch id="internal" checked={internal} onCheckedChange={setInternal} />
              <Label htmlFor="internal" className="text-sm cursor-pointer">Internal note</Label>
            </div>
            <Button type="submit" size="sm" disabled={loading || !body.trim()}>
              {loading ? "Posting…" : "Post"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
