import Link from 'next/link'
import Image from 'next/image'
import type { Book } from '@/lib/types'

interface BookGridProps {
  books: Book[]
}

function BookCard({ book }: { book: Book }) {
  return (
    <div className="group cursor-pointer transition-all duration-500 transform hover:scale-105">
      <div className="relative overflow-hidden rounded-2xl bg-stone-100 p-3 flex items-center justify-center aspect-[3/4] mb-4 shadow-md group-hover:shadow-lg transition-shadow duration-300 border border-stone-300/60">
        <div className="w-full h-full relative flex items-center justify-center p-2">
          <Image
            src={`/${book.cover}`}
            alt={book.title}
            fill
            className={`object-contain w-full h-full`}
            style={{ background: 'transparent' }}
          />
        </div>
      </div>

     <div className="px-1 bg-stone-50 rounded-lg p-3 border border-stone-300 shadow-sm hover:shadow-md hover:border-stone-400 transition-all duration-300 transform group-hover:-translate-y-1">
       <h3 className="text-xs sm:text-sm font-medium text-stone-900 line-clamp-2 leading-snug" style={{ fontFamily: 'var(--font-lora)' }}>
          {book.title}
        </h3>
       <p className="text-xs text-stone-600 mt-1 truncate" style={{ fontFamily: 'var(--font-crimson)' }}>ID: {book.id}</p>
      </div>
    </div>
  )
}

export function BookGrid({ books }: BookGridProps) {
  return (
   <div className="flex justify-center">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 sm:gap-8 md:gap-10 place-items-center">
        {books.map((book) => (
          <Link key={book.id} href={`/book/${book.id}`} className="block w-full">
            <BookCard book={book} />
          </Link>
        ))}
      </div>
    </div>
  )
}
