import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

/**
 * Desktop-only thermal printer setup. Hidden in the browser/SaaS build.
 * The chosen printer + silent mode are stored by the Electron main process
 * and used by the one-click "Print (Thermal)" button after each sale.
 */
export function PrinterSettings() {
  const isDesktop = typeof window !== "undefined" && !!window.pharmacy?.isDesktop;
  const [printers, setPrinters] = useState<{ name: string; isDefault?: boolean }[]>([]);
  const [deviceName, setDeviceName] = useState("");
  const [silent, setSilent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isDesktop) return;
    Promise.all([window.pharmacy!.listPrinters(), window.pharmacy!.getPrintSettings()])
      .then(([list, saved]) => {
        setPrinters(list);
        setDeviceName(saved.deviceName || list.find((p) => p.isDefault)?.name || "");
        setSilent(saved.silent);
      })
      .catch(() => toast.error("Could not load printers"))
      .finally(() => setLoading(false));
  }, [isDesktop]);

  if (!isDesktop) return null;

  const save = async () => {
    setSaving(true);
    try {
      await window.pharmacy!.setPrintSettings({ deviceName, silent });
      toast.success("Printer settings saved");
    } catch {
      toast.error("Failed to save printer settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Printer className="h-5 w-5" />
          Thermal Printer
        </CardTitle>
        <CardDescription>
          Pick the receipt printer once. Silent mode prints straight to it with no dialog.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading printers…</p>
        ) : printers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No printers found. Connect the thermal printer, install its driver (match the
            80mm / 58mm paper size above), then reopen this page.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="printerDevice">Receipt printer</Label>
              <select
                id="printerDevice"
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
              >
                <option value="">System default</option>
                {printers.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                    {p.isDefault ? " (default)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary"
                checked={silent}
                onChange={(e) => setSilent(e.target.checked)}
              />
              Print silently (no dialog after each sale)
            </label>
            <Button onClick={save} disabled={saving} className="w-full">
              {saving ? "Saving…" : "Save Printer Settings"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
