/**
 * Shared server-side pagination helpers.
 *
 * Every paginated endpoint in this API returns the same envelope
 * ({ data, total, page, limit, totalPages }) so the client can render one
 * pagination control everywhere. The global ResponseInterceptor lifts those
 * fields into `meta`, which is what the React pages read.
 *
 * `limit` is clamped so a client cannot ask for the whole table by sending
 * limit=999999 — that would defeat the point of paginating.
 */

export type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

export type ResolvedPage = { page: number; limit: number; skip: number };

/**
 * Parse the `page`/`limit` query params. Values arrive as strings from the
 * query string (or numbers when Nest coerces them), so everything goes through
 * Number() before being clamped. A nonsense value falls back to the default
 * rather than producing NaN offsets.
 */
export function resolvePage(
  page?: unknown,
  limit?: unknown,
  defaultLimit: number = DEFAULT_PAGE_SIZE,
): ResolvedPage {
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  const safePage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
  const safeLimit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(Math.floor(parsedLimit), MAX_PAGE_SIZE)
      : defaultLimit;

  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}

/** Wrap rows that were already sliced in memory (or by an aggregate query). */
export function buildPage<T>(
  data: T[],
  total: number,
  resolved: ResolvedPage,
): Paginated<T> {
  return {
    data,
    total,
    page: resolved.page,
    limit: resolved.limit,
    totalPages: Math.max(1, Math.ceil(total / resolved.limit)),
  };
}

/**
 * Narrowest shape we need off a TypeORM SelectQueryBuilder, so this helper can
 * be used without importing TypeORM's generics into every service.
 */
type PageableQuery<T> = {
  skip(skip: number): PageableQuery<T>;
  take(take: number): PageableQuery<T>;
  getManyAndCount(): Promise<[T[], number]>;
};

/** Run a QueryBuilder with skip/take and wrap the result in the standard page. */
export async function paginateQuery<T>(
  qb: PageableQuery<T>,
  resolved: ResolvedPage,
): Promise<Paginated<T>> {
  const [data, total] = await qb
    .skip(resolved.skip)
    .take(resolved.limit)
    .getManyAndCount();
  return buildPage(data, total, resolved);
}
