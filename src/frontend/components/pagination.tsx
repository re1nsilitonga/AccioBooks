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
   const maxVisible = 7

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
   <div className="flex items-center justify-center space-x-1 sm:space-x-2 flex-wrap">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
       className="p-2 sm:p-2 rounded-lg border border-warm-taupe/30 hover:bg-warm-cream hover:border-warm-taupe/60 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:cursor-pointer transition-all duration-200 active:scale-95 transform hover:scale-110"
        aria-label="Previous page"
      >
       <ChevronLeft size={18} className="sm:w-5 sm:h-5" />
      </button>

     <div className="flex items-center space-x-1 flex-wrap justify-center">
        {getPageNumbers().map((page, idx) => (
          <button
            key={idx}
            onClick={() => typeof page === 'number' && onPageChange(page)}
            disabled={page === '...'}
           className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg font-light text-sm transition-all duration-200 ${
              page === currentPage
               ? 'bg-charcoal text-warm-cream font-medium shadow-md hover:shadow-lg transform hover:scale-110 cursor-default'
               : page === '...'
                  ? 'cursor-default'
                 : 'border border-warm-taupe/30 hover:bg-warm-cream hover:border-warm-taupe/60 active:scale-95 cursor-pointer hover:cursor-pointer transform hover:scale-110 hover:shadow-md'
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
       className="p-2 sm:p-2 rounded-lg border border-warm-taupe/30 hover:bg-warm-cream hover:border-warm-taupe/60 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:cursor-pointer transition-all duration-200 active:scale-95 transform hover:scale-110"
        aria-label="Next page"
      >
       <ChevronRight size={18} className="sm:w-5 sm:h-5" />
      </button>
    </div>
  )
}
