"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/lib/button-variants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Paperclip, X, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { KedbSuggestions } from "@/components/kedb-suggestions";
import dynamic from "next/dynamic";

const TipTapEditor = dynamic(
  () => import("@/components/tiptap-editor").then((m) => m.TipTapEditor),
  { ssr: false }
);

type Category = { id: string; name: string; parentId: string | null };
type DuplicateTicket = {
  id: string;
  number: number;
  title: string;
  status: string;
  priority: string;
};

const TEMPLATES: { name: string; title: string; description: string; impact: string; urgency: string; categoryName?: string }[] = [
  {
    name: "Password Reset",
    title: "Password reset request",
    description: "User requires a password reset for their account.\n\nAccount email: \nSystem: ",
    impact: "LOW",
    urgency: "MEDIUM",
    categoryName: "Access",
  },
  {
    name: "Hardware Issue",
    title: "Hardware malfunction",
    description: "Hardware device is not functioning correctly.\n\nDevice type: \nSerial number: \nSymptoms: ",
    impact: "MEDIUM",
    urgency: "MEDIUM",
    categoryName: "Hardware",
  },
  {
    name: "Software Installation",
    title: "Software installation request",
    description: "Request to install software on workstation.\n\nSoftware name: \nVersion: \nBusiness justification: ",
    impact: "LOW",
    urgency: "LOW",
    categoryName: "Software",
  },
  {
    name: "Network Connectivity",
    title: "Network connectivity issue",
    description: "Unable to connect to network resources.\n\nAffected location: \nError message: \nNumber of users affected: ",
    impact: "HIGH",
    urgency: "HIGH",
    categoryName: "Network",
  },
];

// Dynamic fields per category
const CATEGORY_FIELDS: Record<string, { label: string; type: "text" | "select"; options?: string[] }[]> = {
  Hardware: [
    { label: "Device Type", type: "select", options: ["Laptop", "Desktop", "Monitor", "Printer", "Phone", "Other"] },
    { label: "Serial Number", type: "text" },
    { label: "Location", type: "text" },
  ],
  Software: [
    { label: "Application Name", type: "text" },
    { label: "Version", type: "text" },
    { label: "Operating System", type: "select", options: ["Windows", "macOS", "Linux", "Other"] },
  ],
  Network: [
    { label: "Affected Location", type: "text" },
    { label: "Connection Type", type: "select", options: ["Wired", "Wireless", "VPN", "Other"] },
    { label: "Users Affected", type: "text" },
  ],
  Access: [
    { label: "System/Application", type: "text" },
    { label: "Access Type", type: "select", options: ["New Access", "Modify", "Revoke", "Password Reset"] },
    { label: "User Email", type: "text" },
  ],
};

export default function NewTicketPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateTicket[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [dynamicFields, setDynamicFields] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "MEDIUM",
    impact: "MEDIUM",
    urgency: "MEDIUM",
    categoryId: "",
  });

  // Fetch categories on mount
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : []))
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Duplicate detection on title change
  const checkDuplicates = useCallback((title: string) => {
    if (dupTimerRef.current) clearTimeout(dupTimerRef.current);
    if (title.length < 5) { setDuplicates([]); return; }
    dupTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/tickets/duplicates?title=${encodeURIComponent(title)}`);
        if (res.ok) setDuplicates(await res.json());
      } catch { /* ignore */ }
    }, 500);
  }, []);

  function handleTitleChange(title: string) {
    setForm((f) => ({ ...f, title }));
    checkDuplicates(title);
  }

  function handleCategoryChange(categoryId: string) {
    setForm((f) => ({ ...f, categoryId }));
    setDynamicFields({});
  }

  function applyTemplate(idx: number) {
    const t = TEMPLATES[idx];
    const cat = categories.find((c) => c.name === t.categoryName);
    setForm({
      title: t.title,
      description: t.description,
      priority: "MEDIUM",
      impact: t.impact,
      urgency: t.urgency,
      categoryId: cat?.id ?? "",
    });
    setDynamicFields({});
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files;
    if (!selected) return;
    const newFiles = Array.from(selected).filter((f) => f.size <= 50 * 1024 * 1024);
    if (newFiles.length < (selected.length)) {
      toast.error("Some files exceeded 50MB limit and were skipped");
    }
    setFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  const selectedCategory = categories.find((c) => c.id === form.categoryId);
  const extraFields = selectedCategory ? CATEGORY_FIELDS[selectedCategory.name] ?? [] : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    // Build description with dynamic fields appended
    let fullDescription = form.description;
    if (Object.keys(dynamicFields).length > 0) {
      fullDescription += "\n\n--- Additional Details ---";
      for (const [key, val] of Object.entries(dynamicFields)) {
        if (val) fullDescription += `\n${key}: ${val}`;
      }
    }

    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        description: fullDescription,
        categoryId: form.categoryId || undefined,
      }),
    });

    if (!res.ok) {
      setLoading(false);
      toast.error("Failed to create ticket");
      return;
    }

    const ticket = await res.json();

    // Upload files if any
    for (const file of files) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("ticketId", ticket.id);
      await fetch("/api/upload", { method: "POST", body: fd });
    }

    setLoading(false);
    toast.success(`Ticket #${ticket.number} created`);
    router.push(`/tickets/${ticket.id}`);
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/tickets" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-2xl font-bold">New Ticket</h1>
      </div>

      {/* Template Selection */}
      <Card>
        <CardHeader><CardTitle className="text-base">Quick Templates</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t, i) => (
              <Button key={t.name} variant="outline" size="sm" type="button" onClick={() => applyTemplate(i)}>
                {t.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Ticket Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Title with duplicate detection */}
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="Brief description of the issue"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
              />
              <KedbSuggestions title={form.title} />

              {/* Duplicate warning */}
              {duplicates.length > 0 && (
                <Card className="border-orange-200 bg-orange-50/50 dark:border-orange-900 dark:bg-orange-950/20">
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-orange-600" />
                      <p className="text-xs font-medium text-orange-700 dark:text-orange-400">
                        Possible duplicate tickets found:
                      </p>
                    </div>
                    <div className="space-y-1">
                      {duplicates.map((d) => (
                        <Link
                          key={d.id}
                          href={`/tickets/${d.id}`}
                          className="flex items-center gap-2 text-sm hover:underline"
                          target="_blank"
                        >
                          <span className="text-xs text-muted-foreground">#{d.number}</span>
                          <span className="truncate">{d.title}</span>
                          <Badge variant="outline" className="text-[10px] shrink-0">{d.status}</Badge>
                        </Link>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.categoryId} onValueChange={(v) => v && handleCategoryChange(v)}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Dynamic fields based on category */}
            {extraFields.length > 0 && (
              <div className="space-y-3 rounded-md border p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {selectedCategory?.name} Details
                </p>
                {extraFields.map((field) => (
                  <div key={field.label} className="space-y-1">
                    <Label className="text-sm">{field.label}</Label>
                    {field.type === "select" ? (
                      <Select
                        value={dynamicFields[field.label] ?? ""}
                        onValueChange={(v) => v && setDynamicFields((prev) => ({ ...prev, [field.label]: v }))}
                      >
                        <SelectTrigger><SelectValue placeholder={`Select ${field.label.toLowerCase()}`} /></SelectTrigger>
                        <SelectContent>
                          {field.options?.map((o) => (
                            <SelectItem key={o} value={o}>{o}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        value={dynamicFields[field.label] ?? ""}
                        onChange={(e) => setDynamicFields((prev) => ({ ...prev, [field.label]: e.target.value }))}
                        placeholder={field.label}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <TipTapEditor
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
                placeholder="Detailed description, steps to reproduce, impact…"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => v && setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Impact</Label>
                <Select value={form.impact} onValueChange={(v) => v && setForm({ ...form, impact: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["HIGH", "MEDIUM", "LOW"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Urgency</Label>
                <Select value={form.urgency} onValueChange={(v) => v && setForm({ ...form, urgency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["HIGH", "MEDIUM", "LOW"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* File Upload */}
            <div className="space-y-2">
              <Label>Attachments</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="w-4 h-4 mr-1" />
                  Attach Files
                </Button>
                <span className="text-xs text-muted-foreground">Max 50MB per file</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>
              {files.length > 0 && (
                <div className="space-y-1">
                  {files.map((f, i) => (
                    <div key={`${f.name}-${i}`} className="flex items-center gap-2 text-sm">
                      <Paperclip className="w-3 h-3 text-muted-foreground" />
                      <span className="truncate">{f.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(f.size / 1024).toFixed(0)} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Creating…" : "Create Ticket"}
              </Button>
              <Link href="/tickets" className={cn(buttonVariants({ variant: "outline" }))}>
                Cancel
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
