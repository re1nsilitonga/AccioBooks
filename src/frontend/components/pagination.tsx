import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const getPageNumbers = () => {
    const pages: (number | string)[] = []
    const maxVisible = 5

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      pages.push(1)
      if (currentPage > 3) pages.push('...')

      const start = Math.max(2, currentPage - 1)
      const end = Math.min(totalPages - 1, currentPage + 1)

      for (let i = start; i <= end; i++) {
        pages.push(i)
      }

      if (currentPage < totalPages - 2) pages.push('...')
      pages.push(totalPages)
    }

    return pages
  }

  return (
    <div className="flex items-center justify-center space-x-2">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="p-2 rounded-lg border-2 border-sand bg-warm-cream/50 text-charcoal hover:bg-sand/40 hover:border-warm-taupe hover:shadow-md disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-110 active:scale-95 cursor-pointer"
        aria-label="Previous page"
      >
        <ChevronLeft size={20} />
      </button>

      <div className="flex items-center space-x-1">
        {getPageNumbers().map((page, idx) => (
          <button
            key={idx}
            onClick={() => typeof page === 'number' && onPageChange(page)}
            disabled={page === '...'}
            className={`w-10 h-10 rounded-lg transition-all duration-300 transform hover:scale-110 active:scale-95 font-light ${
              page === currentPage
                ? 'bg-gradient-to-br from-charcoal to-charcoal/90 text-warm-cream shadow-lg hover:shadow-xl cursor-default'
                : page === '...'
                  ? 'cursor-default text-warm-taupe'
                  : 'border-2 border-sand bg-warm-cream/50 text-charcoal hover:bg-sand/40 hover:border-warm-taupe hover:shadow-md cursor-pointer'
            }`}
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </button>
        ))}
      </div>

      <button
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="p-2 rounded-lg border-2 border-sand bg-warm-cream/50 text-charcoal hover:bg-sand/40 hover:border-warm-taupe hover:shadow-md disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-110 active:scale-95 cursor-pointer"
        aria-label="Next page"
      >
        <ChevronRight size={20} />
      </button>
    </div>
  )
}
