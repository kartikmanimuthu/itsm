import { prisma } from "@/lib/prisma";

interface AssignmentResult {
  assignedToId: string | null;
  teamId: string | null;
}

export async function autoAssignTicket(
  tenantId: string,
  categoryId: string | null
): Promise<AssignmentResult> {
  // Try category-based assignment first
  if (categoryId) {
    const teamsWithCategory = await prisma.team.findMany({
      where: { tenantId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, active: true, lastAssignedAt: true },
            },
          },
        },
      },
    });

    if (teamsWithCategory.length > 0) {
      const team = teamsWithCategory[0];
      const activeMembers = team.members
        .filter((m) => m.user.active)
        .sort((a, b) => {
          const aTime = a.user.lastAssignedAt?.getTime() ?? 0;
          const bTime = b.user.lastAssignedAt?.getTime() ?? 0;
          return aTime - bTime;
        });

      if (activeMembers.length > 0) {
        const assignee = activeMembers[0].user;
        await prisma.user.update({
          where: { id: assignee.id },
          data: { lastAssignedAt: new Date() },
        });
        return { assignedToId: assignee.id, teamId: team.id };
      }
      return { assignedToId: null, teamId: team.id };
    }
  }

  // Fallback: round-robin across all teams by lastAssignedAt
  const teams = await prisma.team.findMany({
    where: { tenantId },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, active: true, lastAssignedAt: true },
          },
        },
      },
    },
  });

  for (const team of teams) {
    const activeMembers = team.members
      .filter((m) => m.user.active)
      .sort((a, b) => {
        const aTime = a.user.lastAssignedAt?.getTime() ?? 0;
        const bTime = b.user.lastAssignedAt?.getTime() ?? 0;
        return aTime - bTime;
      });

    if (activeMembers.length > 0) {
      const assignee = activeMembers[0].user;
      await prisma.user.update({
        where: { id: assignee.id },
        data: { lastAssignedAt: new Date() },
      });
      return { assignedToId: assignee.id, teamId: team.id };
    }
  }

  return { assignedToId: null, teamId: null };
}
