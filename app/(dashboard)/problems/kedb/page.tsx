import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Problem } from "@/app/generated/prisma";

export default async function KedbPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const knownErrors = await prisma.problem.findMany({
    where: { tenantId, isKnownError: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  }) as Problem[];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/problems" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Known Error Database</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{knownErrors.length} known errors</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {knownErrors.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No known errors recorded yet.</p>
          ) : (
            <div className="divide-y">
              {knownErrors.map((p: Problem) => (
                <Link key={p.id} href={`/problems/${p.id}`} className="flex items-start gap-4 px-4 py-3 hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.title}</p>
                    {p.workaround && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.workaround}</p>
                    )}
                  </div>
                  <Badge variant="destructive" className="text-xs shrink-0">Known Error</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
