"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Star } from "lucide-react";

export function CsatSurvey({ ticketId, status }: { ticketId: string; status: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!["RESOLVED", "CLOSED"].includes(status) || submitted) return null;

  async function handleSubmit() {
    if (rating === 0) { toast.error("Please select a rating"); return; }
    setLoading(true);
    const res = await fetch(`/api/tickets/${ticketId}/csat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, comment: comment || undefined }),
    });
    setLoading(false);
    if (res.status === 409) { setSubmitted(true); return; }
    if (!res.ok) { toast.error("Failed to submit survey"); return; }
    setSubmitted(true);
    toast.success("Thank you for your feedback!");
  }

  return (
    <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">How satisfied are you with the resolution?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              className="p-1"
            >
              <Star
                className={`w-6 h-6 ${(hover || rating) >= n ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
              />
            </button>
          ))}
          <span className="text-sm text-muted-foreground ml-2 self-center">
            {rating > 0 ? `${rating}/5` : ""}
          </span>
        </div>
        <Textarea
          placeholder="Any additional feedback? (optional)"
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <Button size="sm" onClick={handleSubmit} disabled={loading}>
          {loading ? "Submitting..." : "Submit Feedback"}
        </Button>
      </CardContent>
    </Card>
  );
}
