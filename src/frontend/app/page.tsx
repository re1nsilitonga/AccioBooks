'use client'

import { useEffect, useState } from 'react'
import { Navbar } from '@/components/navbar'
import { BookGrid } from '@/components/book-grid'
import { Pagination } from '@/components/pagination'
import type { Book } from '@/lib/types'

const BOOKS_PER_PAGE = 16

export default function Home() {
  const [books, setBooks] = useState<Book[]>([])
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

  const totalPages = Math.ceil(books.length / BOOKS_PER_PAGE)
  const startIndex = (currentPage - 1) * BOOKS_PER_PAGE
  const currentBooks = books.slice(startIndex, startIndex + BOOKS_PER_PAGE)

  return (
    <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="text-center">
              <div className="h-16 w-16 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-6"></div>
              <p className="text-warm-taupe text-lg font-light">Loading your library...</p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-16">
              <div className="space-y-4">
                <div>
                  <h1 className="mb-2 text-5xl sm:text-6xl font-light tracking-tight text-charcoal">
                    Discover
                  </h1>
                  <div className="w-20 h-1.5 bg-gradient-to-r from-charcoal via-warm-taupe to-sand rounded-full"></div>
                </div>
                <p className="text-warm-taupe text-lg max-w-2xl font-light leading-relaxed">
                  Explore our curated collection of <span className="font-medium text-charcoal">{books.length}</span> digital books. Search, browse, and immerse yourself in timeless literature.
                </p>
              </div>
            </div>
            <BookGrid books={currentBooks} />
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
        )}
      </div>
    </main>
  )
}
