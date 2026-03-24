"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/lib/button-variants";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const ASSET_TYPES = ["HARDWARE", "SOFTWARE", "VIRTUAL_MACHINE", "CLOUD_RESOURCE"];
const ASSET_STATUSES = ["ORDERED", "IN_STOCK", "DEPLOYED", "IN_REPAIR", "RETIRED", "DISPOSED"];
const DEPRECIATION_METHODS = ["STRAIGHT_LINE", "DECLINING_BALANCE", "NONE"];
const LICENSE_TYPES = ["PER_SEAT", "PER_DEVICE", "VOLUME", "SUBSCRIPTION", "OEM"];

interface AssetData {
  id: string;
  name: string;
  type: string;
  status: string;
  serialNumber: string | null;
  location: string | null;
  department: string | null;
  purchaseDate: string | null;
  warrantyEnd: string | null;
  cost: number | null;
  salvageValue: number | null;
  depreciationMethod: string;
  licenseType: string | null;
  licenseTotalSeats: number | null;
  licenseUsedSeats: number | null;
  licenseExpiryDate: string | null;
  meta: Record<string, unknown> | null;
  sourceRelations: { id: string; relationshipType: string; target: { id: string; name: string; type: string } }[];
  targetRelations: { id: string; relationshipType: string; source: { id: string; name: string; type: string } }[];
}

function calculateDepreciation(cost: number, salvageValue: number, purchaseDate: string, method: string): { currentValue: number; annualDep: number } {
  const years = Math.max(1, (Date.now() - new Date(purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  const usefulLife = 5; // 5-year default
  if (method === "STRAIGHT_LINE") {
    const annualDep = (cost - salvageValue) / usefulLife;
    const totalDep = Math.min(annualDep * years, cost - salvageValue);
    return { currentValue: Math.max(salvageValue, cost - totalDep), annualDep };
  }
  if (method === "DECLINING_BALANCE") {
    const rate = 2 / usefulLife;
    let value = cost;
    for (let i = 0; i < Math.floor(years); i++) {
      value = Math.max(salvageValue, value * (1 - rate));
    }
    return { currentValue: value, annualDep: cost * rate };
  }
  return { currentValue: cost, annualDep: 0 };
}

export default function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [asset, setAsset] = useState<AssetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assetId, setAssetId] = useState("");

  useEffect(() => {
    params.then((p) => {
      setAssetId(p.id);
      fetch(`/api/assets/${p.id}`)
        .then((r) => r.ok ? r.json() : null)
        .then((data) => { setAsset(data); setLoading(false); })
        .catch(() => setLoading(false));
    });
  }, [params]);

  async function save(updates: Record<string, unknown>) {
    if (!assetId) return;
    setSaving(true);
    const res = await fetch(`/api/assets/${assetId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    setSaving(false);
    if (res.ok) {
      const updated = await res.json();
      setAsset((prev) => prev ? { ...prev, ...updated } : prev);
      toast.success("Saved");
    } else toast.error("Failed to save");
  }

  async function deleteAsset() {
    if (!confirm("Delete this asset?")) return;
    await fetch(`/api/assets/${assetId}`, { method: "DELETE" });
    toast.success("Asset deleted");
    router.push("/assets");
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!asset) return <p className="text-sm text-muted-foreground">Asset not found.</p>;

  const dep = asset.cost && asset.purchaseDate
    ? calculateDepreciation(asset.cost, asset.salvageValue ?? 0, asset.purchaseDate, asset.depreciationMethod)
    : null;

  const warrantyExpired = asset.warrantyEnd && new Date(asset.warrantyEnd) < new Date();

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/assets" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold">{asset.name}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary">{asset.type.replace("_", " ")}</Badge>
            <Badge variant={asset.status === "DEPLOYED" ? "default" : "outline"}>{asset.status.replace("_", " ")}</Badge>
            {warrantyExpired && <Badge variant="destructive">Warranty Expired</Badge>}
          </div>
        </div>
        <Button variant="destructive" size="sm" onClick={deleteAsset}><Trash2 className="w-4 h-4" /></Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <Label>Name</Label>
                <Input defaultValue={asset.name} onBlur={(e) => { if (e.target.value !== asset.name) save({ name: e.target.value }); }} />
              </div>
              <div>
                <Label>Serial Number</Label>
                <Input defaultValue={asset.serialNumber ?? ""} onBlur={(e) => save({ serialNumber: e.target.value || null })} />
              </div>
              <div>
                <Label>Location</Label>
                <Input defaultValue={asset.location ?? ""} onBlur={(e) => save({ location: e.target.value || null })} />
              </div>
              <div>
                <Label>Department</Label>
                <Input defaultValue={asset.department ?? ""} onBlur={(e) => save({ department: e.target.value || null })} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={asset.type} onValueChange={(v) => save({ type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ASSET_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={asset.status} onValueChange={(v) => save({ status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ASSET_STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {dep && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Depreciation</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Purchase Cost</p>
                  <p className="text-lg font-bold">${asset.cost?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current Value</p>
                  <p className="text-lg font-bold">${dep.currentValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Annual Depreciation</p>
                  <p className="text-lg font-bold">${dep.annualDep.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {asset.type === "SOFTWARE" && (
            <Card>
              <CardHeader><CardTitle className="text-sm">License Info</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <Label>License Type</Label>
                  <Select value={asset.licenseType ?? ""} onValueChange={(v) => save({ licenseType: v })}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>{LICENSE_TYPES.map((t) => <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Total Seats</Label>
                  <Input type="number" defaultValue={asset.licenseTotalSeats ?? ""} onBlur={(e) => save({ licenseTotalSeats: e.target.value ? parseInt(e.target.value) : null })} />
                </div>
                <div>
                  <Label>Used Seats</Label>
                  <Input type="number" defaultValue={asset.licenseUsedSeats ?? ""} onBlur={(e) => save({ licenseUsedSeats: e.target.value ? parseInt(e.target.value) : null })} />
                </div>
                <div>
                  <Label>Expiry Date</Label>
                  <Input type="date" defaultValue={asset.licenseExpiryDate?.split("T")[0] ?? ""} onBlur={(e) => save({ licenseExpiryDate: e.target.value || null })} />
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-sm">CI Relationships ({(asset.sourceRelations?.length ?? 0) + (asset.targetRelations?.length ?? 0)})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {asset.sourceRelations?.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-2 rounded bg-muted text-sm">
                  <span>{asset.name} <Badge variant="outline" className="mx-2">{r.relationshipType.replace("_", " ")}</Badge> {r.target.name}</span>
                </div>
              ))}
              {asset.targetRelations?.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-2 rounded bg-muted text-sm">
                  <span>{r.source.name} <Badge variant="outline" className="mx-2">{r.relationshipType.replace("_", " ")}</Badge> {asset.name}</span>
                </div>
              ))}
              {(asset.sourceRelations?.length ?? 0) + (asset.targetRelations?.length ?? 0) === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No relationships defined.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div>
                <Label className="text-muted-foreground">Purchase Date</Label>
                <Input type="date" className="mt-1" defaultValue={asset.purchaseDate?.split("T")[0] ?? ""} onBlur={(e) => save({ purchaseDate: e.target.value || null })} />
              </div>
              <Separator />
              <div>
                <Label className="text-muted-foreground">Warranty End</Label>
                <Input type="date" className="mt-1" defaultValue={asset.warrantyEnd?.split("T")[0] ?? ""} onBlur={(e) => save({ warrantyEnd: e.target.value || null })} />
                {warrantyExpired && <p className="text-xs text-destructive mt-1">Warranty has expired</p>}
              </div>
              <Separator />
              <div>
                <Label className="text-muted-foreground">Cost ($)</Label>
                <Input type="number" className="mt-1" defaultValue={asset.cost ?? ""} onBlur={(e) => save({ cost: e.target.value ? parseFloat(e.target.value) : null })} />
              </div>
              <div>
                <Label className="text-muted-foreground">Salvage Value ($)</Label>
                <Input type="number" className="mt-1" defaultValue={asset.salvageValue ?? ""} onBlur={(e) => save({ salvageValue: e.target.value ? parseFloat(e.target.value) : null })} />
              </div>
              <div>
                <Label className="text-muted-foreground">Depreciation Method</Label>
                <Select value={asset.depreciationMethod} onValueChange={(v) => save({ depreciationMethod: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{DEPRECIATION_METHODS.map((m) => <SelectItem key={m} value={m}>{m.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
