"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const STATUSES = ["OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"];

interface TicketStatusFormProps {
  ticketId: string;
  currentStatus: string;
  onHoldUntil: Date | null;
  onHoldReason: string | null;
}

export function TicketStatusForm({ ticketId, currentStatus, onHoldUntil, onHoldReason }: TicketStatusFormProps) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [holdUntil, setHoldUntil] = useState(
    onHoldUntil ? new Date(onHoldUntil).toISOString().slice(0, 16) : ""
  );
  const [holdReason, setHoldReason] = useState(onHoldReason ?? "");
  const [loading, setLoading] = useState(false);

  const isPending = status === "PENDING";
  const isResumePending = currentStatus === "PENDING" && onHoldUntil && new Date() > new Date(onHoldUntil);

  async function save() {
    setLoading(true);
    const body: Record<string, unknown> = { status };
    if (isPending) {
      if (holdUntil) body.onHoldUntil = new Date(holdUntil).toISOString();
      if (holdReason) body.onHoldReason = holdReason;
    } else {
      body.onHoldUntil = null;
      body.onHoldReason = null;
    }
    const res = await fetch(`/api/tickets/${ticketId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!res.ok) { toast.error("Failed to update status"); return; }
    toast.success("Status updated");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {isResumePending && (
        <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-400">
          Resume pending — on-hold timer has elapsed
        </div>
      )}
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Status</Label>
        <Select value={status} onValueChange={(v) => v !== null && setStatus(v)}>
          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isPending && (
        <>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">On-hold reason</Label>
            <Input
              className="h-8 text-sm"
              placeholder="Waiting for vendor, user response…"
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Auto-resume at</Label>
            <Input
              type="datetime-local"
              className="h-8 text-sm"
              value={holdUntil}
              onChange={(e) => setHoldUntil(e.target.value)}
            />
          </div>
        </>
      )}

      <Button size="sm" className="w-full" onClick={save} disabled={loading || status === currentStatus}>
        {loading ? "Saving…" : "Update Status"}
      </Button>
    </div>
  );
}
