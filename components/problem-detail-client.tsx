"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", INVESTIGATION: "default", KNOWN_ERROR: "destructive",
  RESOLVED: "outline", CLOSED: "outline",
};

type ProblemData = {
  id: string;
  title: string;
  status: string;
  description: string;
  rootCause: string | null;
  workaround: string | null;
  isKnownError: boolean;
  createdAt: string;
};

function RcaSection({ problemId, initialRootCause }: { problemId: string; initialRootCause: string | null }) {
  const parsed = parseRca(initialRootCause);
  const [mode, setMode] = useState<"whys" | "fishbone">(parsed.mode);
  const [whys, setWhys] = useState<string[]>(parsed.whys);
  const [fishbone, setFishbone] = useState<Record<string, string>>(parsed.fishbone);
  const [saving, setSaving] = useState(false);

  const FISHBONE_CATEGORIES = ["People", "Process", "Technology", "Environment", "Materials", "Management"];

  function parseRca(rc: string | null): { mode: "whys" | "fishbone"; whys: string[]; fishbone: Record<string, string> } {
    const defaults = { mode: "whys" as const, whys: ["", "", "", "", ""], fishbone: Object.fromEntries(FISHBONE_CATEGORIES.map((c) => [c, ""])) };
    if (!rc) return defaults;
    try {
      const obj = JSON.parse(rc);
      if (obj.fishbone) return { mode: "fishbone", whys: defaults.whys, fishbone: { ...defaults.fishbone, ...obj.fishbone } };
      if (Array.isArray(obj)) return { ...defaults, whys: [...obj, ...Array(5).fill("")].slice(0, 5) };
    } catch { /* plain text */ }
    return { ...defaults, whys: [rc, "", "", "", ""] };
  }

  async function saveRca() {
    setSaving(true);
    try {
      const rootCause = mode === "whys" ? JSON.stringify(whys) : JSON.stringify({ fishbone });
      await fetch(`/api/problems/${problemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rootCause }),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Root Cause Analysis</CardTitle>
          <div className="flex gap-1">
            {(["whys", "fishbone"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "px-2 py-1 text-xs rounded-md border transition-colors",
                  mode === m
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border hover:bg-muted"
                )}
              >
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
              <Label htmlFor={`why-${i}`} className="text-xs text-muted-foreground mb-1">Why {i + 1}</Label>
              <Textarea
                id={`why-${i}`}
                value={w}
                onChange={(e) => {
                  const next = [...whys];
                  next[i] = e.target.value;
                  setWhys(next);
                }}
                rows={2}
                placeholder={`Why ${i + 1}...`}
              />
            </div>
          ))
        ) : (
          FISHBONE_CATEGORIES.map((cat) => (
            <div key={cat}>
              <Label htmlFor={`fb-${cat}`} className="text-xs text-muted-foreground mb-1">{cat}</Label>
              <Textarea
                id={`fb-${cat}`}
                value={fishbone[cat] ?? ""}
                onChange={(e) => setFishbone({ ...fishbone, [cat]: e.target.value })}
                rows={2}
                placeholder={`${cat} factors...`}
              />
            </div>
          ))
        )}
        <button
          onClick={saveRca}
          disabled={saving}
          className={cn(buttonVariants({ size: "sm" }), "mt-2")}
        >
          {saving ? "Saving..." : "Save RCA"}
        </button>
      </CardContent>
    </Card>
  );
}

export function ProblemDetailClient({ problem }: { problem: ProblemData }) {
  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/problems" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold">{problem.title}</h1>
          <p className="text-sm text-muted-foreground">{new Date(problem.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Description</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{problem.description || "No description."}</p>
            </CardContent>
          </Card>

          {problem.workaround && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Workaround</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{problem.workaround}</p>
              </CardContent>
            </Card>
          )}

          <RcaSection problemId={problem.id} initialRootCause={problem.rootCause} />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={STATUS_COLOR[problem.status]}>{problem.status.replace("_", " ")}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Known Error</span>
                <span>{problem.isKnownError ? "Yes" : "No"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
