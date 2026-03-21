"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  DRAFT: "outline", PENDING_APPROVAL: "secondary", APPROVED: "default",
  IN_PROGRESS: "default", COMPLETED: "outline", FAILED: "destructive", CANCELLED: "outline",
};
const APPROVAL_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  PENDING: "secondary", APPROVED: "default", REJECTED: "destructive",
};

type ApprovalData = {
  id: string;
  status: string;
  comment: string | null;
  approver: { name: string | null; email: string };
};

type ChangeData = {
  id: string;
  title: string;
  type: string;
  status: string;
  description: string;
  riskAssessment: string | null;
  impactAnalysis: string | null;
  rollbackPlan: string | null;
  implementationPlan: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  requestedBy: { name: string | null; email: string };
  approvals: ApprovalData[];
  createdAt: string;
  pirOutcome: string;
  pirNotes: string;
};

function PirSection({ changeId, initialOutcome, initialNotes }: { changeId: string; initialOutcome: string; initialNotes: string }) {
  const [outcome, setOutcome] = useState(initialOutcome);
  const [notes, setNotes] = useState(initialNotes);
  const [saving, setSaving] = useState(false);

  async function savePir() {
    setSaving(true);
    try {
      await fetch(`/api/changes/${changeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, pirNotes: notes }),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">Post-Implementation Review</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label className="text-xs text-muted-foreground mb-1">Outcome</Label>
          <div className="flex gap-2 mt-1">
            {["Successful", "Partial", "Failed"].map((o) => (
              <button
                key={o}
                onClick={() => setOutcome(o)}
                className={cn(
                  "px-3 py-1.5 text-xs rounded-md border transition-colors",
                  outcome === o
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border hover:bg-muted"
                )}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label htmlFor="pir-notes" className="text-xs text-muted-foreground mb-1">Notes</Label>
          <Textarea
            id="pir-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Post-implementation review notes..."
          />
        </div>
        <button
          onClick={savePir}
          disabled={saving}
          className={cn(buttonVariants({ size: "sm" }))}
        >
          {saving ? "Saving..." : "Save PIR"}
        </button>
      </CardContent>
    </Card>
  );
}

export function ChangeDetailClient({ change }: { change: ChangeData }) {
  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/changes" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold">{change.title}</h1>
          <p className="text-sm text-muted-foreground">
            Requested by {change.requestedBy.name ?? change.requestedBy.email} · {new Date(change.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Description</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{change.description || "No description."}</p>
            </CardContent>
          </Card>

          {change.implementationPlan && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Implementation Plan</CardTitle></CardHeader>
              <CardContent><p className="text-sm whitespace-pre-wrap">{change.implementationPlan}</p></CardContent>
            </Card>
          )}

          {change.rollbackPlan && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Rollback Plan</CardTitle></CardHeader>
              <CardContent><p className="text-sm whitespace-pre-wrap">{change.rollbackPlan}</p></CardContent>
            </Card>
          )}

          {/* Approvals */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Approvals</CardTitle></CardHeader>
            <CardContent className="p-0">
              {change.approvals.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No approvals required.</p>
              ) : (
                <div className="divide-y">
                  {change.approvals.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-sm">{a.approver.name ?? a.approver.email}</span>
                      <Badge variant={APPROVAL_COLOR[a.status]} className="text-xs">{a.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* PIR */}
          <PirSection changeId={change.id} initialOutcome={change.pirOutcome} initialNotes={change.pirNotes} />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={STATUS_COLOR[change.status]}>{change.status.replace(/_/g, " ")}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Type</span>
                <span>{change.type}</span>
              </div>
              <Separator />
              <div>
                <span className="text-muted-foreground">Scheduled Start</span>
                <p className="font-medium mt-0.5">{change.scheduledStart ? new Date(change.scheduledStart).toLocaleString() : "—"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Scheduled End</span>
                <p className="font-medium mt-0.5">{change.scheduledEnd ? new Date(change.scheduledEnd).toLocaleString() : "—"}</p>
              </div>
              {change.riskAssessment && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Risk Assessment</span>
                    <p className="mt-0.5 text-xs">{change.riskAssessment}</p>
                  </div>
                </>
              )}
              {change.impactAnalysis && (
                <>
                  <Separator />
                  <div>
                    <span className="text-muted-foreground">Impact Analysis</span>
                    <p className="mt-0.5 text-xs">{change.impactAnalysis}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
