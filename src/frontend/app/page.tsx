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
     <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8 py-8 sm:py-12">
      {loading ? (
         <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
            <div className="text-center">
             <div className="h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-4"></div>
             <p className="text-warm-taupe text-sm sm:text-base">Loading books...</p>
            </div>
          </div>
        ) : (
          <>
           <div className="mb-8 sm:mb-12 animate-fade-in">
             <h1 className="mb-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-charcoal leading-tight" style={{ fontFamily: 'var(--font-playfair)' }}>
                Discover
              </h1>
             <p className="text-sm sm:text-base lg:text-lg text-warm-taupe/90 max-w-2xl" style={{ fontFamily: 'var(--font-crimson)' }}>
                Explore our curated collection of {books.length} digital books. Search, browse, and immerse yourself in timeless literature.
              </p>
            </div>
            <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <BookGrid books={currentBooks} />
            </div>
            {totalPages > 1 && (
             <div className="mt-12 sm:mt-16 animate-fade-in" style={{ animationDelay: '0.2s' }}>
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
