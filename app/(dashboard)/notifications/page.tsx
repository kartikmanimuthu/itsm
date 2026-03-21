import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Bell } from "lucide-react";
import type { Notification } from "@/app/generated/prisma";
import { MarkAllReadButton } from "@/components/mark-all-read-button";

export default async function NotificationsPage() {
  const session = await auth();
  const userId = (session?.user as any)?.id as string;

  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  }) as Notification[];

  const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <Bell className="w-5 h-5" />
        <h1 className="text-2xl font-bold">Notifications</h1>
        <div className="ml-auto">
          <MarkAllReadButton notificationIds={unreadIds} />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">You&apos;re all caught up.</p>
          ) : (
            <div className="divide-y">
              {notifications.map((n: Notification) => (
                <div key={n.id} className={`flex items-start gap-3 px-4 py-3 ${!n.read ? "bg-muted/40" : ""}`}>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleString()}</p>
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
