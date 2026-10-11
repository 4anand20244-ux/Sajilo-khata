/**
 * WhatsApp receipt sharing — no WhatsApp API needed.
 * The shop owner stays logged into their OWN personal WhatsApp
 * (phone or desktop app) and sends the receipt to the patient via:
 *  1. wa.me text message (prefilled, one tap to send), or
 *  2. a receipt PNG image via the device share sheet / download.
 */

export type ReceiptSale = {
  invoiceNumber: string;
  createdAt?: string;
  customer?: { name?: string | null; phone?: string | null } | null;
  prescription?: { doctorName?: string | null } | null;
  items?: {
    quantity: number | string;
    unitPrice: number | string;
    subtotal: number | string;
    batchNo?: string | null;
    expiryDate?: string | null;
    product?: { name?: string; genericName?: string | null; strength?: string | null } | null;
  }[];
  subtotal: number | string;
  discount?: number | string;
  tax?: number | string;
  totalAmount: number | string;
  paidAmount?: number | string;
  dueAmount?: number | string;
  paymentMethod?: string;
};

export type ReceiptShop = {
  name?: string;
  address?: string | null;
  phone?: string | null;
  ddaRegNo?: string | null;
  pharmacistName?: string | null;
  panNo?: string | null;
};

const n = (v: number | string | undefined | null) => Number(v ?? 0);
const money = (v: number | string | undefined | null) => `Rs ${n(v).toFixed(2)}`;

/** Normalize a Nepali phone number to wa.me format (country code, no +). */
export function normalizePhoneNP(phone?: string | null): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("977") && d.length === 13) return d;
  if (d.length === 10 && d.startsWith("9")) return `977${d}`;
  if (d.length === 11 && d.startsWith("09")) return `977${d.slice(1)}`;
  return null;
}

function fmtExp(expiry?: string | null): string {
  if (!expiry) return "";
  const d = new Date(expiry);
  if (isNaN(d.getTime())) return String(expiry);
  return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

/** Monospace text receipt — WhatsApp renders *bold* markers. */
export function formatReceiptText(sale: ReceiptSale, shop: ReceiptShop): string {
  const L: string[] = [];
  const line = "--------------------------------";
  L.push(`*${shop.name || "Pharmacy"}*`);
  if (shop.address) L.push(shop.address);
  if (shop.phone) L.push(`Tel: ${shop.phone}`);
  if (shop.ddaRegNo) L.push(`DDA Reg: ${shop.ddaRegNo}`);
  if (shop.pharmacistName) L.push(`Pharmacist: ${shop.pharmacistName}`);
  L.push(line);
  L.push(`Bill: ${sale.invoiceNumber}`);
  if (sale.createdAt) L.push(`Date: ${new Date(sale.createdAt).toLocaleString("en-GB")}`);
  if (sale.customer?.name) L.push(`Patient: ${sale.customer.name}`);
  if (sale.prescription?.doctorName) L.push(`Doctor: ${sale.prescription.doctorName}`);
  L.push(line);
  for (const it of sale.items ?? []) {
    const name = it.product?.name ?? "Item";
    L.push(`${name} x${it.quantity} = ${money(it.subtotal)}`);
    const sub: string[] = [];
    if (it.batchNo) sub.push(`Batch ${it.batchNo}`);
    if (it.expiryDate) sub.push(`Exp ${fmtExp(it.expiryDate)}`);
    if (sub.length) L.push(`  (${sub.join(" · ")})`);
  }
  L.push(line);
  L.push(`Subtotal: ${money(sale.subtotal)}`);
  if (n(sale.discount) > 0) L.push(`Discount: -${money(sale.discount)}`);
  if (n(sale.tax) > 0) L.push(`Tax: ${money(sale.tax)}`);
  L.push(`*Total: ${money(sale.totalAmount)}*`);
  L.push(`Paid: ${money(sale.paidAmount)}`);
  if (n(sale.dueAmount) > 0) L.push(`*Due: ${money(sale.dueAmount)}*`);
  L.push(line);
  L.push(`Thank you for visiting ${shop.name || "us"}!`);
  L.push(`Get well soon.`);
  return L.join("\n");
}

/** Open personal WhatsApp with the receipt prefilled. Returns false if no valid number. */
export function openWhatsAppChat(phone: string | null | undefined, text: string): boolean {
  const to = normalizePhoneNP(phone);
  if (!to) return false;
  window.open(`https://wa.me/${to}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  return true;
}

/** Ask the owner to type/pick the patient's number when none is on record. */
export function promptPatientPhone(): string | null {
  const input = window.prompt("Patient's mobile number (10 digits, e.g. 9841234567):");
  if (!input) return null;
  return normalizePhoneNP(input);
}

// ── Receipt PNG (drawn on canvas, no dependencies) ──

const W = 560;
const PAD = 28;
const FONT = "24px 'Courier New', monospace";
const SMALL = "20px 'Courier New', monospace";
const LINE_H = 32;
const SMALL_H = 28;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = t;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawReceiptImage(sale: ReceiptSale, shop: ReceiptShop): Promise<Blob> {  return new Promise((resolve, reject) => {
    const meas = document.createElement("canvas").getContext("2d");
    if (!meas) return reject(new Error("Canvas not supported"));
    meas.font = FONT;
    const maxW = W - PAD * 2;

    type Row = { t: string; small?: boolean; center?: boolean; bold?: boolean };
    const rows: Row[] = [];
    rows.push({ t: shop.name || "Pharmacy", center: true, bold: true });
    if (shop.address) rows.push({ t: shop.address, small: true, center: true });
    if (shop.phone) rows.push({ t: `Tel: ${shop.phone}`, small: true, center: true });
    if (shop.ddaRegNo) rows.push({ t: `DDA: ${shop.ddaRegNo}`, small: true, center: true });
    if (shop.pharmacistName) rows.push({ t: `Ph: ${shop.pharmacistName}`, small: true, center: true });
    rows.push({ t: "-".repeat(34), small: true, center: true });
    rows.push({ t: `Bill: ${sale.invoiceNumber}`, bold: true });
    if (sale.createdAt) rows.push({ t: new Date(sale.createdAt).toLocaleString("en-GB"), small: true });
    if (sale.customer?.name) rows.push({ t: `Patient: ${sale.customer.name}` });
    if (sale.prescription?.doctorName) rows.push({ t: `Dr: ${sale.prescription.doctorName}` });
    rows.push({ t: "-".repeat(34), small: true, center: true });
    for (const it of sale.items ?? []) {
      const name = it.product?.name ?? "Item";
      for (const ln of wrap(meas, name, maxW)) rows.push({ t: ln, bold: true });
      const det: string[] = [];
      if (it.batchNo) det.push(`B:${it.batchNo}`);
      if (it.expiryDate) det.push(`E:${fmtExp(it.expiryDate)}`);
      if (det.length) rows.push({ t: detJoin(det), small: true });
      rows.push({ t: `${it.quantity} x ${n(it.unitPrice).toFixed(2)} = ${money(it.subtotal)}` });
    }
    rows.push({ t: "-".repeat(34), small: true, center: true });
    rows.push({ t: `TOTAL: ${money(sale.totalAmount)}`, bold: true });
    rows.push({ t: `Paid: ${money(sale.paidAmount)}` });
    if (n(sale.dueAmount) > 0) rows.push({ t: `Due: ${money(sale.dueAmount)}`, bold: true });
    rows.push({ t: "-".repeat(34), small: true, center: true });
    rows.push({ t: "Thank you! Get well soon.", small: true, center: true });

    let h = PAD * 2 + 10;
    for (const r of rows) h += r.small ? SMALL_H : LINE_H;

    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = h;
    const ctx = cv.getContext("2d");
    if (!ctx) return reject(new Error("Canvas not supported"));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = "#111111";
    ctx.textBaseline = "top";
    let y = PAD;
    for (const r of rows) {
      ctx.font = r.small ? SMALL : FONT;
      const rh = r.small ? SMALL_H : LINE_H;
      if (r.bold) {
        // faux-bold for monospace
        ctx.fillText(r.t, PAD + (r.center ? (maxW - ctx.measureText(r.t).width) / 2 : 0), y);
        ctx.fillText(r.t, PAD + 1 + (r.center ? (maxW - ctx.measureText(r.t).width) / 2 : 0), y);
      } else {
        const x = r.center ? PAD + (maxW - ctx.measureText(r.t).width) / 2 : PAD;
        ctx.fillText(r.t, x, y);
      }
      y += rh;
    }
    cv.toBlob((b) => (b ? resolve(b) : reject(new Error("Render failed"))), "image/png");
  });
}

function detJoin(det: string[]): string {
  return `(${det.join(" ")})`;
}

/** Share via device share sheet (mobile → straight into WhatsApp) or download. */
export async function shareReceiptImage(blob: Blob, filename: string): Promise<"shared" | "downloaded"> {
  const file = new File([blob], filename, { type: "image/png" });
  try {
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Pharmacy receipt" });
      return "shared";
    }
  } catch {
    // user cancelled or share failed → fall through to download
    return "shared";
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "downloaded";
}

/** Blob → data URL (for sending the receipt PNG to the Electron print handler). */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(blob);
  });
}
