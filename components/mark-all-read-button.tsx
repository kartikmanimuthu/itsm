"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCheck } from "lucide-react";

export function MarkAllReadButton({ notificationIds }: { notificationIds: string[] }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleClick() {
    setLoading(true);
    await Promise.all(
      notificationIds.map((id) =>
        fetch(`/api/notifications/${id}`, { method: "PATCH" })
      )
    );
    setLoading(false);
    setDone(true);
    window.location.reload();
  }

  if (notificationIds.length === 0 || done) return null;

  return (
    <Button variant="outline" size="sm" onClick={handleClick} disabled={loading}>
      <CheckCheck className="w-4 h-4 mr-1" />
      {loading ? "Marking…" : "Mark all read"}
    </Button>
  );
}
