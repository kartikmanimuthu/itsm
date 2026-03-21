import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Asset } from "@/app/generated/prisma";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  ORDERED: "outline", IN_STOCK: "secondary", DEPLOYED: "default",
  IN_REPAIR: "secondary", RETIRED: "outline", DISPOSED: "outline",
};
const TYPE_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  HARDWARE: "default", SOFTWARE: "secondary", VIRTUAL_MACHINE: "outline", CLOUD_RESOURCE: "outline",
};

export default async function AssetsPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const assets = await prisma.asset.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
  }) as Asset[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assets & CMDB</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{assets.length} assets</p>
        </div>
        <Link href="/assets/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="w-4 h-4 mr-1" />Add Asset
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {assets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No assets yet. Add your first asset or import via CSV.</p>
          ) : (
            <div className="divide-y">
              {assets.map((a: Asset) => (
                <div key={a.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.serialNumber ? `S/N: ${a.serialNumber} · ` : ""}
                      {a.location ?? "No location"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={TYPE_COLOR[a.type]} className="text-xs">{a.type.replace("_", " ")}</Badge>
                    <Badge variant={STATUS_COLOR[a.status]} className="text-xs">{a.status.replace("_", " ")}</Badge>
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
