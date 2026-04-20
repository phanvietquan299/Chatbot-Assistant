interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

function buildPageList(page: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1])
  if (page <= 3) {
    pages.add(2)
    pages.add(3)
  }
  if (page >= totalPages - 2) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
  }

  return Array.from(pages)
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b)
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = buildPageList(page, totalPages)

  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>

      {pages.map((item, index) => {
        const previous = pages[index - 1]
        const showEllipsis = previous && item - previous > 1

        return (
          <span key={item} className="contents">
            {showEllipsis ? <span className="px-1 text-xs text-zinc-400">...</span> : null}
            <button
              type="button"
              onClick={() => onPageChange(item)}
              className={[
                'min-w-8 rounded-md border px-2.5 py-1.5 text-xs font-semibold',
                item === page ? 'border-black bg-black text-white' : 'border-zinc-300 bg-white text-zinc-700',
              ].join(' ')}
            >
              {item}
            </button>
          </span>
        )
      })}

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  )
}
