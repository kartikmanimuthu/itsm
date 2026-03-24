import { prisma } from "@/lib/prisma";

export async function createNotification(
  tenantId: string,
  userId: string,
  title: string,
  body: string,
  link?: string
) {
  return prisma.notification.create({
    data: { tenantId, userId, title, body, link: link ?? null },
  });
}
