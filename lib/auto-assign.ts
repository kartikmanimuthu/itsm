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
              select: {
                id: true,
                active: true,
                _count: { select: { assignedTickets: { where: { status: { in: ["OPEN", "IN_PROGRESS"] } } } } },
              },
            },
          },
        },
      },
    });

    if (teamsWithCategory.length > 0) {
      const team = teamsWithCategory[0];
      const activeMembers = team.members
        .filter((m) => m.user.active)
        .sort((a, b) => a.user._count.assignedTickets - b.user._count.assignedTickets);

      if (activeMembers.length > 0) {
        return {
          assignedToId: activeMembers[0].user.id,
          teamId: team.id,
        };
      }
      return { assignedToId: null, teamId: team.id };
    }
  }

  // Fallback: round-robin across all teams
  const teams = await prisma.team.findMany({
    where: { tenantId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              active: true,
              _count: { select: { assignedTickets: { where: { status: { in: ["OPEN", "IN_PROGRESS"] } } } } },
            },
          },
        },
      },
    },
  });

  for (const team of teams) {
    const activeMembers = team.members
      .filter((m) => m.user.active)
      .sort((a, b) => a.user._count.assignedTickets - b.user._count.assignedTickets);

    if (activeMembers.length > 0) {
      return {
        assignedToId: activeMembers[0].user.id,
        teamId: team.id,
      };
    }
  }

  return { assignedToId: null, teamId: null };
}
