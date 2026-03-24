"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Lightbulb } from "lucide-react";

interface Suggestion {
  id: string;
  title: string;
  viewCount: number;
  thumbsUp: number;
}

export function KbSuggestions({ query }: { query: string }) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  useEffect(() => {
    if (query.length < 5) { setSuggestions([]); return; }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/kb/suggest?q=${encodeURIComponent(query)}`);
      if (res.ok) setSuggestions(await res.json());
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  if (suggestions.length === 0) return null;

  return (
    <div className="rounded-md border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800 p-3 space-y-2">
      <p className="text-xs font-medium text-blue-700 dark:text-blue-300 flex items-center gap-1">
        <Lightbulb className="w-3 h-3" /> Related KB articles
      </p>
      {suggestions.map((s) => (
        <Link key={s.id} href={`/kb/${s.id}`} target="_blank" className="block text-sm text-blue-600 hover:underline dark:text-blue-400">
          {s.title}
        </Link>
      ))}
    </div>
  );
}
