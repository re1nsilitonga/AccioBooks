import Link from 'next/link'
import { BookCard } from './book-card'
import type { Book } from '@/lib/types'

interface BookGridProps {
  books: Book[]
}

export function BookGrid({ books }: BookGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 sm:gap-12">
      {books.map((book) => (
        <Link key={book.id} href={`/book/${book.id}`}>
          <BookCard book={book} />
        </Link>
      ))}
    </div>
  )
}
