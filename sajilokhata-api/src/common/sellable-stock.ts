/**
 * "Sellable" stock = quantity that can actually be handed to a customer today.
 *
 * `products.stock` is the SUM of every batch, expired ones included. That made
 * the low-stock alert, the out-of-stock filter and the inventory valuation
 * count dead stock as if it were usable: a medicine whose entire batch had
 * expired still reported 200 in hand and never raised a reorder alert, while
 * the billing screen correctly refused to sell it.
 *
 * Rule (kept identical to the FEFO check in SalesService):
 *   - product HAS batches  -> sum of the UNEXPIRED batches
 *   - product has NO batches -> product.stock (legacy/manual stock)
 */
export const todayISO = () => new Date().toISOString().split('T')[0];

/**
 * Portable SQL expression for a query builder whose entity alias is `alias`.
 * Works on both Postgres (online SaaS) and SQLite (offline .exe).
 */
export function sellableStockSQL(alias: string): string {
  return `CASE WHEN EXISTS (
      SELECT 1 FROM medicine_batches mb WHERE mb.product_id = ${alias}.id
    ) THEN COALESCE((
      SELECT SUM(mb2.quantity) FROM medicine_batches mb2
      WHERE mb2.product_id = ${alias}.id
        AND (mb2.expiryDate IS NULL OR mb2.expiryDate >= :sellableToday)
    ), 0) ELSE ${alias}.stock END`;
}

export type BatchLike = {
  quantity: number;
  expiryDate?: string | null;
  purchasePrice?: number | null;
  /** TypeORM entities expose a `product` relation, DTOs often a flat id. */
  productId?: number;
  product?: { id: number } | null;
};

/** What we need to know about each product to price its stock. */
export type ProductStockInfo = {
  id: number;
  stock: number;
  purchasePrice: number;
};

export type SellableSummary = {
  /** productId -> pcs a customer could actually buy today */
  quantity: Map<number, number>;
  /** productId -> cost value of that sellable stock */
  value: Map<number, number>;
};

/**
 * Same rule as sellableStockSQL(), in JS, for code that already has the
 * batches in memory. Keeping both in one file stops the SQL and the JS from
 * drifting apart and disagreeing about what "in stock" means.
 */
export function summariseSellable(
  batches: BatchLike[],
  products: ProductStockInfo[],
  today = todayISO(),
): SellableSummary {
  const hasBatches = new Set<number>();
  const qty = new Map<number, number>();
  const value = new Map<number, number>();

  for (const b of batches) {
    const productId = b.productId ?? b.product?.id;
    if (productId == null) continue;
    hasBatches.add(productId);
    if (Number(b.quantity) <= 0) continue;
    if (b.expiryDate && b.expiryDate < today) continue; // expired: unsellable
    qty.set(productId, (qty.get(productId) ?? 0) + Number(b.quantity));
    value.set(
      productId,
      (value.get(productId) ?? 0) + Number(b.quantity) * Number(b.purchasePrice ?? 0),
    );
  }

  const quantity = new Map<number, number>();
  const totalValue = new Map<number, number>();
  for (const p of products) {
    if (hasBatches.has(p.id)) {
      quantity.set(p.id, qty.get(p.id) ?? 0);
      totalValue.set(p.id, value.get(p.id) ?? 0);
    } else {
      // No batches: the manually entered figure is all we have.
      quantity.set(p.id, Number(p.stock));
      totalValue.set(p.id, Number(p.stock) * Number(p.purchasePrice ?? 0));
    }
  }

  return { quantity, value: totalValue };
}

/**
 * Loads the batches a shop owns and works out what is actually sellable.
 *
 * Reads `product_id` straight from the row instead of relying on the loaded
 * `product` relation — the entities do not expose a flat productId, so a
 * relation-free find() silently returned batches with no product at all and
 * every product fell back to its (expiry-blind) `stock` figure.
 */
export async function sellableSummary<T extends ProductStockInfo>(
  batchRepo: {
    createQueryBuilder(alias: string): any;
  },
  shopId: number,
  products: T[],
): Promise<SellableSummary> {
  const rows = await batchRepo
    .createQueryBuilder('b')
    .select('b.product_id', 'product_id')
    .addSelect('b.quantity', 'quantity')
    .addSelect('b.expiryDate', 'expiryDate')
    .addSelect('b.purchasePrice', 'purchasePrice')
    .where('b.shop_id = :shopId', { shopId })
    .getRawMany();

  const batches: BatchLike[] = rows.map((r: any) => ({
    productId: Number(r.product_id ?? r.productId),
    quantity: Number(r.quantity ?? 0),
    expiryDate: r.expiryDate ?? r.expiry_date ?? null,
    purchasePrice:
      r.purchasePrice === null || r.purchasePrice === undefined
        ? null
        : Number(r.purchasePrice),
  }));

  return summariseSellable(batches, products);
}