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
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal transition-colors mb-12"
        >
          <ArrowLeft size={20} />
          <span className="text-sm font-light">Back to Library</span>
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
          {/* Cover and Info */}
          <div className="md:col-span-1">
            <div className="sticky top-24 space-y-6">
              <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-sand/20">
                <Image
                  src={`/${book.cover}`}
                  alt={book.title}
                  fill
                  className="object-cover w-full h-full"
                />
              </div>

              <div className="space-y-4">
                <button className="w-full inline-flex items-center justify-center space-x-2 bg-charcoal text-warm-cream px-6 py-3 rounded-lg hover:bg-charcoal/90 transition-colors font-light">
                  <Download size={18} />
                  <span>Download</span>
                </button>
                <button className="w-full inline-flex items-center justify-center space-x-2 border border-sand text-charcoal px-6 py-3 rounded-lg hover:bg-sand/50 transition-colors font-light">
                  <Share2 size={18} />
                  <span>Share</span>
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-warm-taupe text-xs uppercase tracking-wide mb-1">
                    Book ID
                  </p>
                  <p className="text-charcoal font-light">{book.id}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="md:col-span-2 space-y-8">
            <div>
              <h1 className="text-4xl sm:text-5xl font-light text-charcoal mb-4 leading-tight">
                {book.title}
              </h1>
              <div className="w-12 h-1 bg-gradient-to-r from-charcoal to-warm-taupe/50 rounded-full"></div>
            </div>

            <div className="prose prose-sm max-w-none">
              <div className="space-y-4 text-warm-taupe leading-relaxed">
                {content ? (
                  <div className="whitespace-pre-wrap text-sm font-light text-charcoal/80 max-h-96 overflow-y-auto pr-4 custom-scrollbar">
                    {content.substring(0, 3000)}
                    {content.length > 3000 && (
                      <div className="mt-4 text-center">
                        <p className="text-warm-taupe text-sm">
                          + {Math.floor((content.length - 3000) / 100)} more pages
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-warm-taupe">Content unavailable</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Books Teaser */}
        <div className="border-t border-sand/30 pt-12">
          <h2 className="text-2xl font-light text-charcoal mb-6">Continue Exploring</h2>
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-warm-taupe hover:text-charcoal transition-colors font-light"
          >
            <span>Return to Library</span>
            <ArrowLeft size={18} className="rotate-180" />
          </Link>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(160, 140, 110, 0.5);
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(160, 140, 110, 0.8);
        }
      `}</style>
    </main>
  )
}
