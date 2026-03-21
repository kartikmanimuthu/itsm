import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChangeRequest } from "@/app/generated/prisma";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  DRAFT: "outline", PENDING_APPROVAL: "secondary", APPROVED: "default",
  IN_PROGRESS: "default", COMPLETED: "outline", FAILED: "destructive", CANCELLED: "outline",
};
const TYPE_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  STANDARD: "outline", NORMAL: "secondary", EMERGENCY: "destructive",
};

type ChangeRow = ChangeRequest & { requestedBy: { name: string | null }; approvals: { status: string }[] };

export default async function ChangesPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const changes = await prisma.changeRequest.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { requestedBy: { select: { name: true } }, approvals: { select: { status: true } } },
  }) as ChangeRow[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Change Requests</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{changes.length} requests</p>
        </div>
        <Link href="/changes/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="w-4 h-4 mr-1" />New Change
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {changes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No change requests yet.</p>
          ) : (
            <div className="divide-y">
              {changes.map((c: ChangeRow) => (
                <div key={c.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.requestedBy.name} · {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={TYPE_COLOR[c.type]} className="text-xs">{c.type}</Badge>
                    <Badge variant={STATUS_COLOR[c.status]} className="text-xs">{c.status.replace("_", " ")}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
