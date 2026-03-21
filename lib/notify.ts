import { prisma } from "@/lib/prisma";

export async function createNotification(
  userId: string,
  title: string,
  body: string,
  link?: string
) {
  return prisma.notification.create({
    data: { userId, title, body, link: link ?? null },
  });
}
