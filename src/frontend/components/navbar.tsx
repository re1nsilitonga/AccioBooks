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
    <nav className="sticky top-0 z-40 border-b border-sand/30 bg-warm-cream/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-charcoal to-warm-taupe flex items-center justify-center">
              <span className="text-warm-cream text-sm font-bold">📚</span>
            </div>
            <span className="hidden sm:inline text-lg font-light tracking-wide text-charcoal group-hover:text-warm-taupe transition-colors">
              Bibliotheca
            </span>
          </Link>

          <form onSubmit={handleSearch} className="hidden md:flex flex-1 mx-8">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search by title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-sand/50 border border-sand px-4 py-2 pr-10 text-sm text-charcoal placeholder-warm-taupe rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal/20 focus:bg-white transition-all"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-taupe hover:text-charcoal transition-colors"
              >
                <Search size={18} />
              </button>
            </div>
          </form>

          <div className="flex items-center space-x-4">
            <Link
              href="/search?mode=image"
              className="hidden sm:inline text-sm text-warm-taupe hover:text-charcoal transition-colors font-light"
            >
              Image Search
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-sand/50 transition-colors"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden pb-4 border-t border-sand/30">
            <form onSubmit={handleSearch} className="mt-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-sand/50 border border-sand px-4 py-2 pr-10 text-sm text-charcoal placeholder-warm-taupe rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal/20"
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
