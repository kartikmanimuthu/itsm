import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { Plus, ThumbsUp, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import type { KbArticle } from "@/app/generated/prisma";

const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  DRAFT: "outline", UNDER_REVIEW: "secondary", PUBLISHED: "default", ARCHIVED: "outline",
};

type KbRow = KbArticle & { author: { name: string | null } };

export default async function KbPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const { q } = await searchParams;

  const articles = await prisma.kbArticle.findMany({
    where: {
      tenantId,
      status: "PUBLISHED",
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    },
    orderBy: { viewCount: "desc" },
    take: 50,
    include: { author: { select: { name: true } } },
  }) as KbRow[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Knowledge Base</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{articles.length} articles</p>
        </div>
        <Link href="/kb/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="w-4 h-4 mr-1" />New Article
        </Link>
      </div>

      <form method="GET">
        <Input name="q" placeholder="Search articles…" defaultValue={q} className="max-w-sm" />
      </form>

      <Card>
        <CardContent className="p-0">
          {articles.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">
              {q ? `No articles matching "${q}"` : "No published articles yet."}
            </p>
          ) : (
            <div className="divide-y">
              {articles.map((a: KbRow) => (
                <div key={a.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.author.name} · {new Date(a.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{a.viewCount}</span>
                    <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" />{a.thumbsUp}</span>
                    <Badge variant={STATUS_COLOR[a.status]} className="text-xs">{a.status}</Badge>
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
