import Link from 'next/link'
import { BookCard } from './book-card'
import type { Book } from '@/lib/types'

interface BookGridProps {
  books: Book[]
}

export function BookGrid({ books }: BookGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
      {books.map((book) => (
        <Link key={book.id} href={`/book/${book.id}`}>
          <BookCard book={book} />
        </Link>
      ))}
    </div>
  )
}
