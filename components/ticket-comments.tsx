"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Lock, Globe } from "lucide-react";

interface Comment {
  id: string;
  authorId: string;
  body: string;
  internal: boolean;
  createdAt: Date;
}

interface User {
  id: string;
  name: string | null;
}

export function TicketComments({
  ticketId,
  comments: initial,
  users = [],
}: {
  ticketId: string;
  comments: Comment[];
  users?: User[];
}) {
  const [comments, setComments] = useState(initial);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStart, setMentionStart] = useState<number>(-1);

  const mentionMatches = mentionQuery !== null
    ? users.filter((u) => u.name?.toLowerCase().includes(mentionQuery.toLowerCase())).slice(0, 5)
    : [];

  function handleBodyChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = e.target.value;
    setBody(val);

    // Detect @mention trigger
    const cursor = e.target.selectionStart ?? val.length;
    const textBefore = val.slice(0, cursor);
    const atIdx = textBefore.lastIndexOf("@");
    if (atIdx !== -1 && !textBefore.slice(atIdx).includes(" ")) {
      setMentionQuery(textBefore.slice(atIdx + 1));
      setMentionStart(atIdx);
    } else {
      setMentionQuery(null);
      setMentionStart(-1);
    }
  }

  function insertMention(name: string) {
    const before = body.slice(0, mentionStart);
    const after = body.slice(mentionStart + 1 + (mentionQuery?.length ?? 0));
    setBody(`${before}@${name} ${after}`);
    setMentionQuery(null);
    setMentionStart(-1);
  }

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
          <div className="relative">
            <Textarea
              placeholder="Write a comment… Use @name to mention someone"
              rows={3}
              value={body}
              onChange={handleBodyChange}
            />
            {mentionMatches.length > 0 && (
              <div className="absolute z-10 left-0 mt-1 w-48 rounded-md border bg-popover shadow-md">
                {mentionMatches.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="w-full px-3 py-1.5 text-left text-sm hover:bg-muted"
                    onClick={() => insertMention(u.name ?? u.id)}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            )}
          </div>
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
