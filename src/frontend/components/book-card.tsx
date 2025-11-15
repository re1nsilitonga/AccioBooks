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
      className="group cursor-pointer transform transition-all duration-300 hover:scale-105"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      onTouchEnd={() => setIsHovered(false)}
    >
      <div className="relative overflow-hidden rounded-xl bg-white aspect-[3/4] mb-3 shadow-lg group-hover:shadow-2xl transition-all duration-300 border border-sand/40">
        <Image
          src={`/${book.cover}`}
          alt={book.title}
          fill
          className={`object-contain w-full h-full transition-transform duration-500 ${
            isHovered ? 'scale-105' : 'scale-100'
          }`}
          style={{ background: 'white' }}
        />
        <div
          className={`absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/10 transition-colors duration-300 pointer-events-none`}
        />
      </div>
      <div className="space-y-2">
        <h3 className="text-xs font-light text-charcoal line-clamp-2 group-hover:text-warm-taupe transition-all duration-300">
          {book.title}
        </h3>
        <p className="text-xs text-warm-taupe hidden sm:block group-hover:font-medium transition-all duration-300">ID: {book.id}</p>
      </div>
    </div>
  )
}
