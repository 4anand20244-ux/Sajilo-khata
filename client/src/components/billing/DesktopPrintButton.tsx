import { getProfile } from "@/api/settings";
import { blobToDataUrl, drawReceiptImage, type ReceiptSale } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

/**
 * Desktop-only one-click thermal print. Rendered only when the app runs
 * inside Electron AND silent printing is configured in Settings → Thermal
 * Printer. Falls back to nothing (the dialog-print button covers the rest).
 */
export function DesktopPrintButton({ sale }: { sale: ReceiptSale | null | undefined }) {
  const isDesktop = typeof window !== "undefined" && !!window.pharmacy?.isDesktop;
  const [silent, setSilent] = useState(false);
  const [deviceName, setDeviceName] = useState("");
  const [printing, setPrinting] = useState(false);
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: getProfile });

  useEffect(() => {
    if (!isDesktop) return;
    window.pharmacy!.getPrintSettings()
      .then((s) => {
        setSilent(s.silent && !!s.deviceName);
        setDeviceName(s.deviceName);
      })
      .catch(() => {});
  }, [isDesktop]);

  if (!isDesktop || !sale || !silent) return null;

  const shop = {
    name: profile?.shop?.name ?? JSON.parse(localStorage.getItem("shop") || "null")?.name,
    address: profile?.shop?.address,
    phone: profile?.shop?.phone,
    ddaRegNo: (profile?.shop as any)?.ddaRegNo,
    pharmacistName: (profile?.shop as any)?.pharmacistName,
    panNo: (profile?.shop as any)?.panNo,
  };

  const handleSilentPrint = async () => {
    setPrinting(true);
    try {
      const blob = await drawReceiptImage(sale, shop);
      const dataUrl = await blobToDataUrl(blob);
      await window.pharmacy!.printImage(dataUrl, { silent: true, deviceName });
      toast.success("Sent to thermal printer");
    } catch (err: any) {
      toast.error(err?.message ?? "Silent print failed — use the dialog instead");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Button
      className="bg-gradient-primary w-full text-primary-foreground"
      disabled={printing}
      onClick={handleSilentPrint}
    >
      <Printer className="mr-2 h-4 w-4" />
      {printing ? "Printing…" : "Print (Thermal — no dialog)"}
    </Button>
  );
}
