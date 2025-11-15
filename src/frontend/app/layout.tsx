import type { Metadata } from 'next'
import { Inter, Geist_Mono, Playfair_Display, Lora, Crimson_Text } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const _inter = Inter({ subsets: ["latin"], variable: '--font-sans' });
const _geistMono = Geist_Mono({ subsets: ["latin"] });
const _playfair = Playfair_Display({ subsets: ["latin"], variable: '--font-playfair', weight: ['400', '700'] });
const _lora = Lora({ subsets: ["latin"], variable: '--font-lora' });
const _crimson = Crimson_Text({ subsets: ["latin"], variable: '--font-crimson', weight: ['400', '600'] });

export const metadata: Metadata = {
  title: 'EigenPustaka - Digital Book Library',
  description: 'Jelajahi koleksi digital buku di EigenPustaka. Cari, telusuri, dan nikmati literatur terbaik dengan pengalaman modern.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${_inter.variable} ${_geistMono.variable} ${_playfair.variable} ${_lora.variable} ${_crimson.variable}`}>
      <body className="font-sans antialiased transition-colors duration-500 min-h-screen">
        <main className="animate-fade-in min-h-screen">{children}</main>
        <Analytics />
      </body>
    </html>
  )
}
