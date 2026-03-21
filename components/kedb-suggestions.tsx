"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type KedbSuggestion = {
  id: string;
  title: string;
  workaround: string | null;
};

export function KedbSuggestions({ title }: { title: string }) {
  const [suggestions, setSuggestions] = useState<KedbSuggestion[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (title.length < 3) {
      setSuggestions([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      const res = await fetch(`/api/kedb?q=${encodeURIComponent(title)}`);
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.slice(0, 5));
      }
    }, 400);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [title]);

  if (suggestions.length === 0) return null;

  return (
    <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
      <CardContent className="py-3 px-4">
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-2">
          Known errors that may be related:
        </p>
        <div className="space-y-2">
          {suggestions.map((s) => (
            <div key={s.id} className="text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] shrink-0">KEDB</Badge>
                <span className="font-medium truncate">{s.title}</span>
              </div>
              {s.workaround && (
                <p className="text-xs text-muted-foreground mt-0.5 ml-12 line-clamp-2">{s.workaround}</p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
