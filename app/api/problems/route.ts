import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const problems = await prisma.problem.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json(problems);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const body = await req.json();
  const { title, description, status, isKnownError, ownerId } = body;

  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const problem = await prisma.problem.create({
    data: {
      tenantId,
      title,
      description: description ?? "",
      status: status ?? "OPEN",
      isKnownError: isKnownError ?? false,
      ownerId: ownerId ?? null,
    },
  });

  return NextResponse.json(problem, { status: 201 });
}
