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
    <nav className="sticky top-0 z-50 w-full bg-warm-cream shadow-xl border-b-2 border-sand" style={{ backgroundColor: '#faf8f5', opacity: 1 }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-3 group shrink-0">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-charcoal to-warm-taupe flex items-center justify-center group-hover:shadow-lg transition-all duration-300 transform group-hover:scale-110">
              <span className="text-warm-cream text-lg font-bold">📚</span>
            </div>
            <span className="hidden sm:inline text-xl font-serif font-semibold tracking-wide text-charcoal group-hover:text-warm-taupe transition-all duration-300 transform group-hover:translate-x-1">
              Bibliotheca
            </span>
          </Link>

          {/* Search Bar - Desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 mx-12">
            <div className="relative w-full max-w-md">
              <input
                type="text"
                placeholder="Search by title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-warm-ivory border-2 border-sand px-4 py-2.5 pr-10 text-sm text-charcoal placeholder-warm-taupe/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal/30 focus:bg-warm-ivory focus:border-warm-taupe transition-all duration-300"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-taupe hover:text-charcoal hover:scale-125 transition-all duration-300"
              >
                <Search size={18} />
              </button>
            </div>
          </form>

          {/* Right Section */}
          <div className="flex items-center space-x-8">
            <Link
              href="/search?mode=image"
              className="hidden sm:inline text-sm text-warm-taupe hover:text-charcoal hover:underline underline-offset-4 transition-all duration-300 transform hover:scale-110 font-medium"
            >
              Image Search
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-sand/40 hover:scale-110 transition-all duration-300 active:scale-95 text-charcoal"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden pb-6 border-t-2 border-sand/40 mt-2" style={{ backgroundColor: '#faf8f5' }}>
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-warm-ivory border-2 border-sand px-4 py-2.5 pr-10 text-sm text-charcoal placeholder-warm-taupe/70 rounded-lg focus:outline-none focus:ring-2 focus:ring-charcoal/30 focus:bg-warm-ivory focus:border-warm-taupe transition-all duration-300"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-taupe hover:text-charcoal hover:scale-125 transition-all duration-300"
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
