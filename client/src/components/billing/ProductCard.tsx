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
          <p className="mt-1 text-lg font-bold">Rs {product.sellingPrice}</p>
          {product.packSize > 1 && (
            <p className="text-[11px] text-muted-foreground">
              Rs {(Number(product.sellingPrice) / Number(product.packSize)).toFixed(2)}/pc · {product.packSize}/strip
            </p>
          )}
        </div>
      </div>
    </button>
  )
}
