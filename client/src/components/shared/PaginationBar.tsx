import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

/**
 * Page numbers to draw: the ends and a window around the current page, with
 * ellipses for the gaps. Rendering every page number (first … last) falls apart
 * once a shop has a few hundred rows — a shop with 4,000 sales was drawing 200
 * links.
 */
function pageWindow(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const keep = new Set<number>([1, totalPages, page])
  for (let p = page - 1; p <= page + 1; p++) {
    if (p > 1 && p < totalPages) keep.add(p)
  }

  const sorted = [...keep].sort((a, b) => a - b)
  const out: (number | "…")[] = []
  let prev = 0
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push("…")
    out.push(p)
    prev = p
  }
  return out
}

/**
 * Shared server-side pagination control.
 *
 * Every list page fetches one page from the API and reports paging through
 * `meta`, so all of them can use this one control. It renders nothing when
 * there is only a single page.
 */
export function PaginationBar({
  page,
  totalPages,
  onChange,
  className = "py-4",
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
  className?: string
}) {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return null

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            onClick={page > 1 ? () => onChange(page - 1) : undefined}
            aria-disabled={page <= 1}
            className={page <= 1 ? "pointer-events-none opacity-50" : ""}
          />
        </PaginationItem>

        {pageWindow(page, totalPages).map((p, i) =>
          p === "…" ? (
            <PaginationItem key={`gap-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink
                isActive={p === page}
                onClick={() => onChange(p)}
              >
                {p}
              </PaginationLink>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          <PaginationNext
            onClick={page < totalPages ? () => onChange(page + 1) : undefined}
            aria-disabled={page >= totalPages}
            className={
              page >= totalPages ? "pointer-events-none opacity-50" : ""
            }
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
