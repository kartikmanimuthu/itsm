"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { buttonVariants } from "@/lib/button-variants";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { ArrowLeft, BookOpen, ExternalLink, LinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", INVESTIGATION: "default", KNOWN_ERROR: "destructive",
  RESOLVED: "outline", CLOSED: "outline",
};
const STATUS_OPTIONS = ["OPEN", "INVESTIGATION", "KNOWN_ERROR", "RESOLVED", "CLOSED"];
const IMPACT_OPTIONS = ["HIGH", "MEDIUM", "LOW"];

type ProblemData = {
  id: string;
  title: string;
  status: string;
  impact: string;
  description: string;
  rootCause: string | null;
  workaround: string | null;
  isKnownError: boolean;
  expiryDate: string | null;
  createdAt: string;
  owner?: { id: string; name: string | null; email: string } | null;
  tickets?: { id: string; number: number; title: string; status: string; priority: string; createdAt: string }[];
  attachments?: { id: string; filename: string; url: string; size: number }[];
};

function RcaSection({ problemId, initialRootCause }: { problemId: string; initialRootCause: string | null }) {
  const FISHBONE_CATEGORIES = ["People", "Process", "Technology", "Environment", "Materials", "Management"];

  function parseRca(rc: string | null) {
    const defaults = { mode: "whys" as const, whys: ["", "", "", "", ""], fishbone: Object.fromEntries(FISHBONE_CATEGORIES.map((c) => [c, ""])) };
    if (!rc) return defaults;
    try {
      const obj = JSON.parse(rc);
      if (obj.fishbone) return { mode: "fishbone" as const, whys: defaults.whys, fishbone: { ...defaults.fishbone, ...obj.fishbone } };
      if (Array.isArray(obj)) return { ...defaults, whys: [...obj, ...Array(5).fill("")].slice(0, 5) };
    } catch { /* plain text */ }
    return { ...defaults, whys: [rc, "", "", "", ""] };
  }

  const parsed = parseRca(initialRootCause);
  const [mode, setMode] = useState<"whys" | "fishbone">(parsed.mode);
  const [whys, setWhys] = useState<string[]>(parsed.whys);
  const [fishbone, setFishbone] = useState<Record<string, string>>(parsed.fishbone);
  const [saving, setSaving] = useState(false);

  async function saveRca() {
    setSaving(true);
    const rootCause = mode === "whys" ? JSON.stringify(whys) : JSON.stringify({ fishbone });
    const res = await fetch(`/api/problems/${problemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rootCause }),
    });
    setSaving(false);
    if (res.ok) toast.success("RCA saved");
    else toast.error("Failed to save");
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Root Cause Analysis</CardTitle>
          <div className="flex gap-1">
            {(["whys", "fishbone"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={cn("px-2 py-1 text-xs rounded-md border transition-colors",
                  mode === m ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:bg-muted"
                )}>
                {m === "whys" ? "5 Whys" : "Fishbone"}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {mode === "whys" ? (
          whys.map((w, i) => (
            <div key={i}>
              <Label className="text-xs text-muted-foreground mb-1">Why {i + 1}</Label>
              <Textarea value={w} onChange={(e) => { const next = [...whys]; next[i] = e.target.value; setWhys(next); }} rows={2} placeholder={`Why ${i + 1}...`} />
            </div>
          ))
        ) : (
          FISHBONE_CATEGORIES.map((cat) => (
            <div key={cat}>
              <Label className="text-xs text-muted-foreground mb-1">{cat}</Label>
              <Textarea value={fishbone[cat] ?? ""} onChange={(e) => setFishbone({ ...fishbone, [cat]: e.target.value })} rows={2} placeholder={`${cat} factors...`} />
            </div>
          ))
        )}
        <Button size="sm" onClick={saveRca} disabled={saving}>{saving ? "Saving..." : "Save RCA"}</Button>
      </CardContent>
    </Card>
  );
}

export function ProblemDetailClient({ problem: initial }: { problem: ProblemData }) {
  const [problem, setProblem] = useState(initial);
  const [linkTicketId, setLinkTicketId] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(updates: Record<string, unknown>) {
    setSaving(true);
    const res = await fetch(`/api/problems/${problem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Saved");
      reload();
    } else toast.error("Failed to save");
  }

  async function reload() {
    const res = await fetch(`/api/problems/${problem.id}`);
    if (res.ok) setProblem(await res.json());
  }

  async function linkTicket() {
    if (!linkTicketId.trim()) return;
    await save({ addTicketIds: [linkTicketId.trim()] });
    setLinkTicketId("");
  }

  async function unlinkTicket(ticketId: string) {
    await save({ removeTicketIds: [ticketId] });
  }

  async function publishToKb() {
    const res = await fetch(`/api/problems/${problem.id}/publish-kb`, { method: "POST" });
    if (res.ok) toast.success("Published to Knowledge Base");
    else { const err = await res.json(); toast.error(err.error || "Failed to publish"); }
  }

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/problems" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold">{problem.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={STATUS_COLOR[problem.status]}>{problem.status.replace("_", " ")}</Badge>
            {problem.isKnownError && <Badge variant="destructive">Known Error</Badge>}
            <span className="text-xs text-muted-foreground">{new Date(problem.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Description</CardTitle></CardHeader>
            <CardContent>
              <Textarea defaultValue={problem.description} rows={4}
                onBlur={(e) => { if (e.target.value !== problem.description) save({ description: e.target.value }); }} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Workaround</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Textarea defaultValue={problem.workaround ?? ""} rows={3} placeholder="Describe the workaround..."
                onBlur={(e) => save({ workaround: e.target.value || null })} />
              {problem.workaround && (
                <Button variant="outline" size="sm" onClick={publishToKb}>
                  <BookOpen className="w-4 h-4 mr-2" /> Publish to KB
                </Button>
              )}
            </CardContent>
          </Card>

          <RcaSection problemId={problem.id} initialRootCause={problem.rootCause} />

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <LinkIcon className="w-4 h-4" /> Linked Incidents ({problem.tickets?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {problem.tickets?.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-2 rounded bg-muted text-sm">
                  <div><span className="font-medium">#{t.number}</span> {t.title}</div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{t.status}</Badge>
                    <Link href={`/tickets/${t.id}`}><ExternalLink className="w-3 h-3" /></Link>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => unlinkTicket(t.id)}>Unlink</Button>
                  </div>
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <Input placeholder="Ticket ID to link..." value={linkTicketId} onChange={(e) => setLinkTicketId(e.target.value)} className="flex-1" />
                <Button size="sm" onClick={linkTicket}>Link</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div>
                <Label className="text-muted-foreground">Status</Label>
                <Select value={problem.status} onValueChange={(v) => save({ status: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div>
                <Label className="text-muted-foreground">Impact</Label>
                <Select value={problem.impact ?? "MEDIUM"} onValueChange={(v) => save({ impact: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {IMPACT_OPTIONS.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Known Error</span>
                <span>{problem.isKnownError ? "Yes" : "No"}</span>
              </div>
              <Separator />
              <div>
                <Label className="text-muted-foreground">Owner</Label>
                <p className="font-medium mt-1">{problem.owner?.name ?? "Unassigned"}</p>
              </div>
              {problem.expiryDate && (
                <>
                  <Separator />
                  <div>
                    <Label className="text-muted-foreground">Expiry Date</Label>
                    <p className="mt-1">{new Date(problem.expiryDate).toLocaleDateString()}</p>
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
