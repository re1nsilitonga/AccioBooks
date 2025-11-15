'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, Menu, X } from 'lucide-react'

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const router = useRouter()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
      setSearchQuery('')
    }
  }

  return (
   <nav className="sticky top-0 z-50 bg-white border-b border-warm-taupe/30 shadow-md transition-colors duration-300">
     <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
       <div className="flex items-center justify-between h-14 sm:h-16">
          <Link href="/" className="flex items-center space-x-2 group hover:scale-105 active:scale-95 transition-transform duration-200">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-charcoal to-warm-taupe flex items-center justify-center">
              <span className="text-warm-cream text-sm font-bold">📚</span>
            </div>
           <span className="text-sm sm:text-base lg:text-lg font-bold tracking-wider text-charcoal group-hover:text-warm-taupe transition-colors drop-shadow-sm" style={{ fontFamily: 'var(--font-playfair)' }}>
              EigenPustaka
            </span>
          </Link>

         <form onSubmit={handleSearch} className="hidden md:flex flex-1 mx-4 lg:mx-8 transition-all duration-200 focus-within:scale-[1.02]">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search by title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-warm-taupe/30 px-4 py-2 pr-10 text-sm text-charcoal placeholder-warm-taupe/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal focus:border-transparent transition-all shadow-sm hover:shadow-md hover:border-charcoal/40"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-taupe hover:text-charcoal transition-colors active:scale-90"
              >
                <Search size={18} />
              </button>
            </div>
          </form>

         <div className="flex items-center space-x-2 sm:space-x-4">
            <Link
              href="/search?mode=image"
              className="hidden sm:inline text-xs sm:text-sm text-warm-taupe hover:text-charcoal transition-colors font-light whitespace-nowrap hover:underline hover:scale-105 active:scale-95 transition-all"
            >
              Image Search
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-sand transition-colors active:scale-90"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
         <div className="md:hidden pb-4 border-t border-warm-taupe/30 bg-white animate-in fade-in slide-in-from-top-2 duration-200">
            <form onSubmit={handleSearch} className="mt-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                 className="w-full bg-white border border-warm-taupe/30 px-4 py-2 pr-10 text-sm text-charcoal placeholder-warm-taupe/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal focus:border-transparent transition-all shadow-sm"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-taupe"
                >
                  <Search size={18} />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </nav>
  )
}
