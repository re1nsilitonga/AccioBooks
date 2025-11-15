'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Download, Share2 } from 'lucide-react'
import type { Book } from '@/lib/types'

export default function BookDetail() {
  const params = useParams()
  const router = useRouter()
  const bookId = params.id as string

  const [book, setBook] = useState<Book | null>(null)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const response = await fetch('/data/books.json')
        const booksData = await response.json()
        const bookData = booksData[bookId]

        if (bookData) {
          setBook({ id: bookId, ...bookData })

          // Fetch the text content
          const contentResponse = await fetch(`/${bookData.txt}`)
          const contentText = await contentResponse.text()
          setContent(contentText)
        }
      } catch (error) {
        console.error('Error loading book:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBook()
  }, [bookId])

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal transition-colors mb-8"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-light">Back to Library</span>
          </Link>
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-sand border-t-charcoal mx-auto mb-4"></div>
              <p className="text-warm-taupe">Loading book...</p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!book) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal transition-colors mb-8"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-light">Back to Library</span>
          </Link>
          <div className="text-center py-20">
            <p className="text-warm-taupe text-lg">Book not found</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-warm-cream via-warm-cream to-warm-ivory">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal hover:scale-110 active:scale-95 transition-all duration-300 mb-10 group font-light text-xs"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform duration-300" />
          <span>Back to Library</span>
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Cover and Info */}
          <div className="md:col-span-1">
            <div className="sticky top-24 space-y-4">
              <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-gradient-to-br from-sand/30 to-warm-taupe/10 shadow-lg border-2 border-sand/40 group hover:shadow-2xl transition-all duration-300">
                <Image
                  src={`/${book.cover}`}
                  alt={book.title}
                  fill
                  className="object-cover w-full h-full"
                />
              </div>

              <div className="space-y-2">
                <button className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-charcoal to-charcoal/90 text-warm-cream px-5 py-3 rounded-lg hover:shadow-md hover:from-charcoal/95 hover:to-charcoal transition-all duration-300 font-light text-sm transform hover:scale-105 active:scale-95 group">
                  <Download size={16} className="group-hover:animate-bounce" />
                  <span>Download</span>
                </button>
                <button className="w-full inline-flex items-center justify-center space-x-2 border-2 border-sand bg-warm-cream/60 text-charcoal px-5 py-3 rounded-lg hover:bg-sand/40 hover:shadow-md hover:border-warm-taupe transition-all duration-300 font-light text-sm transform hover:scale-105 active:scale-95 group">
                  <Share2 size={16} className="group-hover:animate-pulse" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-gradient-to-br from-warm-cream/80 to-warm-ivory/50 rounded-xl p-7 border-2 border-sand/40 shadow-sm space-y-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-charcoal mb-3 leading-tight">
                  {book.title}
                </h1>
                <div className="w-16 h-1 bg-gradient-to-r from-charcoal via-warm-taupe to-sand rounded-full"></div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-sand/40 text-xs">
                <div>
                  <p className="text-warm-taupe uppercase tracking-wide font-semibold mb-1">ID</p>
                  <p className="text-charcoal font-light break-all">{book.id}</p>
                </div>
                <div className="w-px h-6 bg-sand/40"></div>
                <div>
                  <p className="text-warm-taupe uppercase tracking-wide font-semibold mb-1">Format</p>
                  <p className="text-charcoal font-light">Digital Text</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-warm-cream/70 to-sand/15 rounded-xl p-7 border-2 border-sand/40 shadow-sm">
              <div className="space-y-3">
                {content ? (
                  <div className="whitespace-pre-wrap text-xs font-light text-charcoal/80 max-h-[500px] overflow-y-auto pr-3 custom-scrollbar leading-relaxed">
                    {content}
                  </div>
                ) : (
                  <p className="text-warm-taupe text-center py-8 font-light text-sm">Content unavailable</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Books Teaser */}
        <div className="border-t-2 border-sand/40 pt-10 mt-8">
          <h2 className="text-2xl font-serif font-semibold text-charcoal mb-6">Continue Exploring</h2>
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal hover:scale-110 active:scale-95 transition-all duration-300 font-light group border-b-2 border-warm-taupe hover:border-charcoal text-sm"
          >
            <span>Return to Library</span>
            <ArrowLeft size={16} className="rotate-180 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(160, 140, 110, 0.6);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(160, 140, 110, 0.9);
        }
      `}</style>
    </main>
  )
}
