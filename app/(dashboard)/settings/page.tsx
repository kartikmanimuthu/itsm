import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings } from "lucide-react";
import type { SlaPolicy, Team } from "@/app/generated/prisma";

type TeamWithMembers = Team & {
  members: { user: { name: string | null; email: string; role: string } }[];
};

export default async function SettingsPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: {
      slaPolicies: true,
      teams: { include: { members: { include: { user: { select: { name: true, email: true, role: true } } } } } },
    },
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-5 h-5" />
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Workspace</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-medium">{tenant?.name}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Slug</span><span className="font-mono text-xs">{tenant?.slug}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Plan</span><Badge variant="outline">{tenant?.plan}</Badge></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">SLA Policies ({tenant?.slaPolicies.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {!tenant?.slaPolicies.length ? (
            <p className="text-sm text-muted-foreground">No SLA policies configured.</p>
          ) : (
            <div className="space-y-2">
              {tenant.slaPolicies.map((s: SlaPolicy) => (
                <div key={s.id} className="flex items-center justify-between text-sm">
                  <span>{s.name}</span>
                  <span className="text-muted-foreground text-xs">
                    Response {s.responseMinutes}m · Resolution {s.resolutionMinutes}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">Teams ({tenant?.teams.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {!tenant?.teams.length ? (
            <p className="text-sm text-muted-foreground">No teams configured.</p>
          ) : (
            <div className="space-y-3">
              {(tenant.teams as TeamWithMembers[]).map((t: TeamWithMembers) => (
                <div key={t.id}>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.members.length} members</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
