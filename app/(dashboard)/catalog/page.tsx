import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/lib/button-variants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Plus, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CatalogItem } from "@/app/generated/prisma";

export default async function CatalogPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const userRole = (session?.user as any)?.role as string;

  const allItems = await prisma.catalogItem.findMany({
    where: { tenantId, active: true },
    orderBy: { name: "asc" },
  }) as CatalogItem[];

  // Filter by visibility roles - show item if visibilityRoles is empty (visible to all) or includes user's role
  const items = allItems.filter((item) =>
    item.visibilityRoles.length === 0 || item.visibilityRoles.includes(userRole as any)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Service Catalog</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Request IT services</p>
        </div>
        <Link href="/catalog/new" className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
          <Plus className="w-4 h-4 mr-1" />Add Item
        </Link>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">No catalog items yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: CatalogItem) => (
            <Card key={item.id} className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-2xl">{item.icon ?? "📦"}</div>
                  {item.requiresApproval && (
                    <Badge variant="outline" className="text-xs">Approval required</Badge>
                  )}
                </div>
                <CardTitle className="text-sm mt-2">{item.name}</CardTitle>
                <CardDescription className="text-xs line-clamp-2">{item.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  <span>{item.estimatedDays}d estimated</span>
                </div>
                <Link href={`/tickets/new?catalogItem=${item.id}`} className={cn(buttonVariants({ size: "sm" }), "w-full mt-3 justify-center")}>
                  Request
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
