import { Pill } from "lucide-react"
import { RxBadge, isRxProduct } from "@/components/shared/medicine-badges"

type Props = {
  product: any
  onAdd: () => void
}

export function ProductCard({ product, onAdd }: Props) {
  return (
    <button
      onClick={onAdd}
      className="group rounded-2xl border bg-card p-3 text-left transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
    >
      <div className="space-y-3">
        <div className="overflow-hidden rounded-xl bg-primary-soft">
          {product?.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-18 w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-18 items-center justify-center text-primary">
              <Pill className="h-8 w-8" />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center gap-1">
            <p className="truncate font-medium">{product.name}</p>
            {isRxProduct(product) && <RxBadge />}
          </div>
          {(product.genericName || product.strength) && (
            <p className="truncate text-xs text-muted-foreground">
              {[product.genericName, product.strength].filter(Boolean).join(" · ")}
            </p>
          )}
          {/*
            Selling price is stored per base unit (pc/tablet), so the strip
            price is price × packSize — not the other way round. Getting this
            backwards showed e.g. "Rs 0.20/pc" for a medicine that sells at
            Rs 2/pc.
          */}
          {Number(product.packSize) > 1 ? (
            <>
              <p className="mt-1 text-lg font-bold">
                Rs {(Number(product.sellingPrice) * Number(product.packSize)).toFixed(0)}
                <span className="ml-1 text-xs font-medium text-muted-foreground">
                  /strip
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                Rs {Number(product.sellingPrice).toFixed(2)}/pc ·{" "}
                {product.packSize}/strip · tap adds 1 strip
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-lg font-bold">
                Rs {Number(product.sellingPrice).toFixed(2)}
              </p>
              <p className="text-[11px] text-muted-foreground">sold per piece</p>
            </>
          )}
        </div>
      </div>
    </button>
  )
}
