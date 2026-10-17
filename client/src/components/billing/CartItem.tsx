import { Minus, Plus, Trash2 } from "lucide-react"

type Props = {
  item: any
  onIncrease: () => void
  onDecrease: () => void
  onRemove: () => void
  onUnitModeChange?: (mode: "strip" | "pc") => void
}

export function CartItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
  onUnitModeChange,
}: Props) {
  const packSize = Number(item?.packSize) || 1
  const byStrip = packSize > 1
  const mode = byStrip ? item?.unitMode || "strip" : "pc"

  const strips = byStrip ? Number(item.qty) / packSize : 0
  const stripsLabel = byStrip
    ? Number.isInteger(strips)
      ? `${strips} strip${strips === 1 ? "" : "s"}`
      : `${strips.toFixed(1)} strip`
    : null

  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      <div className="h-12 w-12 overflow-hidden rounded-lg bg-muted">
        <img
          src={item?.img}
          alt={item.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.name}</p>

        {byStrip && onUnitModeChange ? (
          <div className="mt-0.5 inline-flex overflow-hidden rounded-md border">
            <button
              type="button"
              onClick={() => onUnitModeChange("strip")}
              className={`px-2 py-0.5 text-[11px] font-medium transition ${
                mode === "strip"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Strip
            </button>
            <button
              type="button"
              onClick={() => onUnitModeChange("pc")}
              className={`px-2 py-0.5 text-[11px] font-medium transition ${
                mode === "pc"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Pc
            </button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Rs {item.price}/pc</p>
        )}

        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {byStrip
            ? `${stripsLabel} · ${item.qty} pc · Rs ${item.price}/pc`
            : `${item.qty} pc · Rs ${item.price}/pc`}
        </p>
      </div>

      <div className="flex items-center gap-1">
        <button onClick={onDecrease} aria-label="Decrease">
          <Minus className="h-4 w-4" />
        </button>

        <span className="w-14 text-center text-sm font-semibold">
          {mode === "strip" && byStrip ? (
            <>
              {strips}
              <span className="ml-0.5 text-[10px] font-normal text-muted-foreground">
                str
              </span>
            </>
          ) : (
            <>
              {item.qty}
              <span className="ml-0.5 text-[10px] font-normal text-muted-foreground">
                pc
              </span>
            </>
          )}
        </span>

        <button onClick={onIncrease} aria-label="Increase">
          <Plus className="h-4 w-4" />
        </button>

        <button onClick={onRemove} aria-label="Remove">
          <Trash2 className="h-4 w-4 text-red-500" />
        </button>
      </div>
    </div>
  )
}