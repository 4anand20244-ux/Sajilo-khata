export function formatNPR(amount: number | string): string {
    const num = Number(amount);
    return `Rs ${num.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

export function formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    });
}

export function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

/**
 * Display stock in strip + pcs for pharmacies.
 * e.g. formatStripPcs(54, 10) => "5 strip + 4 pcs"
 * Falls back to plain pcs when packSize is 1/missing.
 */
export function formatStripPcs(stock: number, packSize?: number | null): string {
    const pack = Number(packSize) || 1;
    if (pack <= 1) return `${stock} pcs`;
    const strips = Math.floor(stock / pack);
    const pcs = stock % pack;
    if (strips === 0) return `${pcs} pcs`;
    if (pcs === 0) return `${strips} strip${strips > 1 ? "s" : ""}`;
    return `${strips} strip${strips > 1 ? "s" : ""} + ${pcs} pcs`;
}

/** Days from today until dateStr (negative = expired). */
export function daysUntil(dateStr?: string | null): number | null {
    if (!dateStr) return null;
    const ms = new Date(dateStr).getTime() - new Date(new Date().toDateString()).getTime();
    return Math.round(ms / 86400000);
}