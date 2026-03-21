import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Asset } from "@/app/generated/prisma";

type LicenseMeta = { seats?: number; usedSeats?: number };

function getStatus(seats: number, used: number) {
  if (used > seats) return { label: "Over-allocated", variant: "destructive" as const };
  if (used < seats * 0.5) return { label: "Under-utilized", variant: "outline" as const };
  return { label: "OK", variant: "default" as const };
}

export default async function LicensesPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const licenses = (await prisma.asset.findMany({
    where: { tenantId, type: "SOFTWARE" },
    orderBy: { name: "asc" },
  })) as Asset[];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/assets" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Software Licenses</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{licenses.length} licenses</p>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Seats</TableHead>
            <TableHead>Used</TableHead>
            <TableHead>Available</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {licenses.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                No software licenses found.
              </TableCell>
            </TableRow>
          ) : (
            licenses.map((l) => {
              const meta = (l.meta ?? {}) as LicenseMeta;
              const seats = meta.seats ?? 0;
              const used = meta.usedSeats ?? 0;
              const available = Math.max(seats - used, 0);
              const status = getStatus(seats, used);
              return (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.name}</TableCell>
                  <TableCell>{seats}</TableCell>
                  <TableCell>{used}</TableCell>
                  <TableCell>{available}</TableCell>
                  <TableCell>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
