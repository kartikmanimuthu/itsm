"use client";

import { useEffect, useState } from "react";
import { getSlaStatus } from "@/lib/sla";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "0m";
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

export function SlaCountdown({ slaDueAt, status }: { slaDueAt: Date | null; status: string }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const slaStatus = getSlaStatus(slaDueAt, status);

  if (!slaDueAt || slaStatus === "ok") {
    if (!slaDueAt) return null;
    const remaining = new Date(slaDueAt).getTime() - now;
    if (remaining < 60 * 60 * 1000) {
      // warning threshold — handled below
    } else {
      return <span className="text-xs text-green-600 font-medium">On track</span>;
    }
  }

  if (slaStatus === "breached") {
    return <span className="text-xs text-red-600 font-medium">SLA Breached</span>;
  }

  const remaining = new Date(slaDueAt!).getTime() - now;
  return <span className="text-xs text-amber-600 font-medium">{formatRemaining(remaining)}</span>;
}
