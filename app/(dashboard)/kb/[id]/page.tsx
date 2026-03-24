import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/lib/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft, Eye, ThumbsUp, ThumbsDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { notFound } from "next/navigation";
import { KbFeedback } from "@/components/kb-feedback";
import { KbComments } from "@/components/kb-comments";

export default async function KbArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const { id } = await params;

  const article = await prisma.kbArticle.findFirst({
    where: { id, tenantId },
    include: {
      author: { select: { name: true } },
      versions: { orderBy: { version: "desc" }, take: 5 },
    },
  });

  if (!article) return notFound();

  await prisma.kbArticle.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/kb" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold">{article.title}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            By {article.author.name} · {new Date(article.updatedAt).toLocaleDateString()}
          </p>
        </div>
        <Badge variant="secondary">{article.status}</Badge>
      </div>

      <Card>
        <CardContent className="prose prose-sm max-w-none pt-6" style={{ whiteSpace: "pre-wrap" }}>
          {article.body}
        </CardContent>
      </Card>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><Eye className="w-4 h-4" />{article.viewCount + 1} views</span>
        <span className="flex items-center gap-1"><ThumbsUp className="w-4 h-4" />{article.thumbsUp}</span>
        <span className="flex items-center gap-1"><ThumbsDown className="w-4 h-4" />{article.thumbsDown}</span>
      </div>

      <KbFeedback articleId={id} thumbsUp={article.thumbsUp} thumbsDown={article.thumbsDown} />

      {/* Version History */}
      {article.versions.length > 0 && (
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm font-medium mb-2">Version History</p>
            <div className="space-y-1">
              {article.versions.map((v) => (
                <div key={v.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">v{v.version} — {v.title}</span>
                  <span className="text-xs text-muted-foreground">{new Date(v.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comments */}
      <KbComments articleId={id} />
    </div>
  );
}
