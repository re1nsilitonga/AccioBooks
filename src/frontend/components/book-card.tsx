'use client'

import Image from 'next/image'
import { useState } from 'react'
import type { Book } from '@/lib/types'

interface BookCardProps {
  book: Book
}

export function BookCard({ book }: BookCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div
      className="group cursor-pointer transform transition-transform duration-300 hover:scale-105"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      onTouchEnd={() => setIsHovered(false)}
    >
      <div className="relative overflow-hidden rounded-lg bg-sand/20 aspect-[3/4] mb-4">
        <Image
          src={`/${book.cover}`}
          alt={book.title}
          fill
          className={`object-cover w-full h-full transition-transform duration-500 ${
            isHovered ? 'scale-105' : 'scale-100'
          }`}
        />
        <div
          className={`absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/10 transition-colors duration-300`}
        />
      </div>
     <div className="space-y-2 bg-warm-cream rounded-lg p-4 border border-warm-taupe/20 backdrop-blur-sm hover:bg-warm-cream hover:border-warm-taupe/40 hover:shadow-md transition-all duration-300 transform group-hover:-translate-y-1">
       <h3 className="text-xs sm:text-sm font-medium text-charcoal line-clamp-2 group-hover:text-charcoal transition-colors leading-snug" style={{ fontFamily: 'var(--font-lora)' }}>
          {book.title}
        </h3>
       <p className="text-xs text-warm-taupe/70 truncate" style={{ fontFamily: 'var(--font-crimson)' }}>ID: {book.id}</p>
      </div>
    </div>
  )
}
