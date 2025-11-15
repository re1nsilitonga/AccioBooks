'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { BookGrid } from '@/components/book-grid'
import { Pagination } from '@/components/pagination'
import { ArrowLeft, ImagePlus } from 'lucide-react'
import type { Book } from '@/lib/types'

const BOOKS_PER_PAGE = 16

function SearchContent() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  const mode = searchParams.get('mode') || 'keyword'

  const [books, setBooks] = useState<Book[]>([])
  const [results, setResults] = useState<Book[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const response = await fetch('/data/books.json')
        const booksData = await response.json()
        const booksArray = Object.entries(booksData).map(([id, book]: any) => ({
          id,
          ...book,
        }))
        setBooks(booksArray)
      } catch (error) {
        console.error('Error loading books:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBooks()
  }, [])

  useEffect(() => {
    if (query && books.length > 0) {
      const filtered = books.filter(
        (book) =>
          book.title.toLowerCase().includes(query.toLowerCase()) ||
          book.id.includes(query)
      )
      setResults(filtered)
      setCurrentPage(1)
    } else {
      setResults([])
    }
  }, [query, books])

  const totalPages = Math.ceil(results.length / BOOKS_PER_PAGE)
  const startIndex = (currentPage - 1) * BOOKS_PER_PAGE
  const currentResults = results.slice(startIndex, startIndex + BOOKS_PER_PAGE)

  return (
    <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory">
       <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal transition-colors mb-12"
        >
          <ArrowLeft size={20} />
           <span className="text-xs sm:text-sm font-light">Back to Library</span>
        </Link>

        {mode === 'image' ? (
          // Image Search Mode
          <div className="max-w-2xl mx-auto">
            <div className="space-y-8">
              <div className="text-center">
                 <h1 className="text-3xl sm:text-4xl font-light text-charcoal mb-3">
                  Image Search
                </h1>
                 <p className="text-warm-taupe text-sm sm:text-base lg:text-lg">
                  Upload an image to find similar books
                </p>
              </div>

              <div className="border-2 border-dashed border-sand rounded-lg p-12 text-center hover:border-charcoal/50 transition-colors">
                <div className="space-y-4">
                   <ImagePlus size={40} className="mx-auto text-warm-taupe sm:w-12 sm:h-12" />
                  <div>
                     <p className="text-charcoal font-light mb-2 text-sm sm:text-base">
                      Drag and drop an image here
                    </p>
                     <p className="text-warm-taupe text-xs sm:text-sm">
                      or click to browse (Demo: Coming soon)
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-sand/20 rounded-lg p-6 text-sm text-warm-taupe">
                <p>
                  <strong>Note:</strong> Image search is currently in demo mode.
                  Use keyword search to find books by title or ID.
                </p>
              </div>
            </div>
          </div>
        ) : (
          // Keyword Search Mode
          <>
             <div className="mb-8 sm:mb-12">
              {query ? (
                <>
                   <h1 className="text-3xl sm:text-4xl font-light text-charcoal mb-3">
                    Search Results
                  </h1>
                   <p className="text-warm-taupe text-sm sm:text-base">
                    Found {results.length} book{results.length !== 1 ? 's' : ''}{' '}
                    matching "{query}"
                  </p>
                </>
              ) : (
                <>
                   <h1 className="text-3xl sm:text-4xl font-light text-charcoal mb-3">
                    Search Books
                  </h1>
                   <p className="text-warm-taupe text-sm sm:text-base">
                    Enter a title or book ID to search
                  </p>
                </>
              )}
            </div>

            {loading ? (
               <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-4"></div>
                   <p className="text-warm-taupe text-sm sm:text-base">Loading...</p>
                </div>
              </div>
            ) : query && results.length > 0 ? (
              <>
                <BookGrid books={currentResults} />
                {totalPages > 1 && (
                   <div className="mt-12 sm:mt-16">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                )}
              </>
            ) : query ? (
               <div className="text-center py-12 sm:py-20">
                 <p className="text-warm-taupe text-sm sm:text-base lg:text-lg mb-4">
                  No books found matching your search
                </p>
                <Link
                  href="/"
                  className="text-charcoal hover:text-warm-taupe transition-colors font-light"
                >
                  Browse all books
                </Link>
              </div>
            ) : null}
          </>
        )}
      </div>
    </main>
  )
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
         <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory flex items-center justify-center px-4">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-4"></div>
             <p className="text-warm-taupe text-sm sm:text-base">Loading...</p>
          </div>
        </main>
      }
    >
      <SearchContent />
    </Suspense>
  )
}
