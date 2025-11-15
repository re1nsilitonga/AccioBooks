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
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal hover:scale-110 active:scale-95 transition-all duration-300 mb-16 group font-light"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform duration-300" />
          <span className="text-sm">Back to Library</span>
        </Link>

        {mode === 'image' ? (
          // Image Search Mode
          <div className="max-w-2xl mx-auto">
            <div className="space-y-8">
              <div className="text-center space-y-3">
                <h1 className="text-5xl font-light text-charcoal">
                  Image Search
                </h1>
                <div className="w-16 h-1 bg-gradient-to-r from-charcoal to-warm-taupe rounded-full mx-auto"></div>
                <p className="text-warm-taupe text-lg font-light">
                  Upload an image to find similar books
                </p>
              </div>

              <div className="border-2 border-dashed border-sand rounded-xl p-12 text-center hover:border-warm-taupe hover:bg-sand/10 transition-all duration-300 cursor-pointer group">
                <div className="space-y-4">
                  <ImagePlus size={52} className="mx-auto text-warm-taupe group-hover:scale-125 transition-transform duration-300" />
                  <div>
                    <p className="text-charcoal font-light mb-2 text-lg">
                      Drag and drop an image here
                    </p>
                    <p className="text-warm-taupe text-sm">
                      or click to browse (Demo: Coming soon)
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-sand/20 to-warm-taupe/10 rounded-xl p-6 text-sm text-warm-taupe border border-sand/30">
                <p>
                  <strong className="text-charcoal">Note:</strong> Image search is currently in demo mode. Use keyword search to find books by title or ID.
                </p>
              </div>
            </div>
          </div>
        ) : (
          // Keyword Search Mode
          <>
            <div className="mb-16">
              {query ? (
                <div className="space-y-4">
                  <h1 className="text-5xl font-light text-charcoal">
                    Search Results
                  </h1>
                  <div className="w-16 h-1 bg-gradient-to-r from-charcoal to-warm-taupe rounded-full"></div>
                  <p className="text-warm-taupe text-lg font-light">
                    Found <span className="font-medium text-charcoal">{results.length}</span> book{results.length !== 1 ? 's' : ''} matching <span className="font-medium text-charcoal">"{query}"</span>
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h1 className="text-5xl font-light text-charcoal">
                    Search Books
                  </h1>
                  <div className="w-16 h-1 bg-gradient-to-r from-charcoal to-warm-taupe rounded-full"></div>
                  <p className="text-warm-taupe text-lg font-light">
                    Enter a title or book ID to search
                  </p>
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-32">
                <div className="text-center">
                  <div className="h-16 w-16 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-6"></div>
                  <p className="text-warm-taupe font-light text-lg">Searching books...</p>
                </div>
              </div>
            ) : query && results.length > 0 ? (
              <>
                <BookGrid books={currentResults} />
                {totalPages > 1 && (
                  <div className="mt-20 pt-12 border-t-2 border-sand/40">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                    />
                  </div>
                )}
              </>
            ) : query ? (
              <div className="text-center py-32">
                <div className="space-y-6">
                  <p className="text-warm-taupe text-xl font-light mb-4">
                    No books found matching your search
                  </p>
                  <Link
                    href="/"
                    className="inline-flex items-center space-x-2 text-charcoal hover:text-warm-taupe hover:scale-110 active:scale-95 transition-all duration-300 group font-light text-lg border-b-2 border-charcoal hover:border-warm-taupe"
                  >
                    <span>Browse all books</span>
                    <ArrowLeft size={20} className="rotate-180 group-hover:translate-x-1 transition-transform duration-300" />
                  </Link>
                </div>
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
        <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory flex items-center justify-center">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-4"></div>
            <p className="text-warm-taupe">Loading...</p>
          </div>
        </main>
      }
    >
      <SearchContent />
    </Suspense>
  )
}
