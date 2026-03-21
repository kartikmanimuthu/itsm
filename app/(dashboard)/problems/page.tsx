import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Problem } from "@/app/generated/prisma";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", INVESTIGATION: "default", KNOWN_ERROR: "destructive",
  RESOLVED: "outline", CLOSED: "outline",
};

export default async function ProblemsPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const problems = await prisma.problem.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
  }) as Problem[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Problems</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{problems.length} records</p>
        </div>
        <Link href="/problems/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="w-4 h-4 mr-1" />New Problem
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {problems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No problem records yet.</p>
          ) : (
            <div className="divide-y">
              {problems.map((p: Problem) => (
                <div key={p.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.isKnownError ? "Known Error · " : ""}
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={STATUS_COLOR[p.status]} className="text-xs shrink-0">
                    {p.status.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
