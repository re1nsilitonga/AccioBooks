import React, { useState, useEffect, useMemo, useRef } from "react";
import Navbar from "../components/Navbar";
import BookCard from "../components/BookCard";
import Layout from "../components/Layout";
import type { Book, SearchMode } from "../types";
import { getBooks, searchBooks, searchByImage, searchByTitle, fetchBooks } from "../data/api";
import { ChevronLeft, ChevronRight, ArrowLeft, X } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";

const heroBooks = [
  { id: 1, title: "The Declaration of Independence", src: "/1.jpg" },
  { id: 2, title: "Alice in Wonderland", src: "/11.jpg" },
  { id: 3, title: "Through the Looking Glass", src: "/12.jpg" },
];

const Home: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(27);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [totalSearchResults, setTotalSearchResults] = useState<Book[]>([]); 
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isSearchActive) {
        const size = 20; 
        const start = (currentPage - 1) * size;
        const end = start + size;
        setBooks(totalSearchResults.slice(start, end));
    } else {
        loadBooks(currentPage);
    }
  }, [currentPage, isSearchActive, totalSearchResults]); 

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % heroBooks.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isSearchActive) loadBooks(currentPage);
  }, [currentPage, isSearchActive]);

  const loadBooks = async (page: number) => {
    setLoading(true);
    try {
      let data: Book[] = [];
      try {
        data = await fetchBooks(page, 20);
      } catch {
        data = await getBooks(page);
      }
      setBooks(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string | File, mode: SearchMode) => {
    setLoading(true);
    setCurrentPage(1);
    setIsSearchActive(true);
    try {
      let allResults: Book[] = [];
      const size = 20;

      if (mode == "image") {
        allResults = await searchByImage(query as File);
      }
      else if ((mode == "title" || mode == "topic") && typeof query === "string") {
        allResults = await searchByTitle(query as string);
      }
      const calculatedTotalPages = Math.max(1, Math.ceil(allResults.length / size));
      setTotalSearchResults(allResults);
      setTotalPages(calculatedTotalPages);
      setBooks(allResults.slice(0, size));
    } catch (error) {
        console.error(error);
        setTotalSearchResults([]);
        setBooks([]);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    };

  //   try {
  //     let results: Book[] = [];
  //     if (mode === "image") {
  //       results = await searchByImage(query as File);
  //     } else if (
  //       (mode === "title" || mode === "topic") &&
  //       typeof query === "string"
  //     ) {
  //       results = await searchBooks(query, mode);
  //       // results = await searchByTitle(query as string);
  //     }
        
  //     setBooks(results);
  //     setTotalPages(1);
  //   } catch (error) {
  //     console.error(error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handleBackToHome = () => {
    setIsSearchActive(false);
    setCurrentPage(1);
    setTotalSearchResults([]);
    setTotalPages(27);
  };

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 5;
    const half = Math.floor(maxPagesToShow / 2);
    let startPage = Math.max(1, currentPage - half);
    let endPage = Math.min(totalPages, currentPage + half);
    if (endPage - startPage + 1 < maxPagesToShow) {
      if (startPage === 1) endPage = Math.min(totalPages, maxPagesToShow);
      else if (endPage === totalPages)
        startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    }
    for (let i = startPage; i <= endPage; i++) pages.push(i);
    if (startPage > 1) {
      if (startPage > 2) pages.unshift("...");
      pages.unshift(1);
    }
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pages.push("...");
      pages.push(totalPages);
    }
    return Array.from(new Set(pages)).sort((a, b) => {
      if (a === "...") return 1;
      if (b === "...") return -1;
      return (a as number) - (b as number);
    });
  }, [currentPage, totalPages]);

  const targetRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });
  const yParallax = useTransform(scrollYProgress, [0, 1], [0, 50]);

  const getBookVariant = (index: number) => {
    const position =
      (index - activeIndex + heroBooks.length) % heroBooks.length;
    if (position === 0) {
      return {
        zIndex: 50,
        x: 0,
        scale: 1,
        opacity: 1,
        rotateY: 0,
        filter:
          "grayscale(0%) brightness(100%) drop-shadow(0 20px 30px rgba(0,0,0,0.5))",
      };
    } else if (position === 1) {
      return {
        zIndex: 10,
        x: 180,
        scale: 0.65,
        opacity: 0.6,
        rotateY: -25,
        filter:
          "grayscale(50%) brightness(70%) drop-shadow(0 10px 10px rgba(0,0,0,0.3))",
      };
    } else {
      return {
        zIndex: 10,
        x: -180,
        scale: 0.65,
        opacity: 0.6,
        rotateY: 25,
        filter:
          "grayscale(50%) brightness(70%) drop-shadow(0 10px 10px rgba(0,0,0,0.3))",
      };
    }
  };

  return (
    <Layout>
      <Navbar
        key={isSearchActive ? "search" : "default"}
        onSearch={handleSearch}
      />

      {!isSearchActive && (
        <div
          ref={targetRef}
          className="w-full bg-brand-cream overflow-hidden relative pt-16 pb-32 transition-colors duration-300"
        >
          {/* Gradient disesuaikan dengan mode gelap (transparan) agar tidak belang */}
          <div className="absolute top-0 right-0 w-3/4 h-full bg-gradient-to-l from-red-50 via-transparent to-transparent dark:from-white/5 pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center">
            <div className="w-full lg:w-1/2 text-left z-10 mb-12 lg:mb-0">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
              >
                <h1 className="text-5xl md:text-6xl font-bold text-brand-red font-serif mb-6 leading-tight">
                  Accio Books
                </h1>
                <p className="text-lg text-gray-600 dark:text-brand-dark/80 leading-relaxed max-w-lg">
                  Digital Library System with Semantic Recommendations and
                  SVD-Based Visual Search. Search by title, topic, book cover
                  image, or text document.
                </p>
              </motion.div>
            </div>

            <div className="w-full lg:w-1/2 relative h-[600px] flex items-center justify-center perspective-1000">
              <motion.div
                style={{ y: yParallax }}
                className="relative w-full flex justify-center items-center"
              >
                {heroBooks.map((book, index) => (
                  <motion.img
                    key={book.id}
                    src={book.src}
                    alt={book.title}
                    className="absolute w-56 md:w-64 h-auto rounded-lg border-2 border-white/20 cursor-pointer origin-bottom"
                    animate={getBookVariant(index)}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                    onClick={() => setActiveIndex(index)}
                    style={{ transformStyle: "preserve-3d" }}
                  />
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 w-full">
        {isSearchActive && (
          // HAPUS border-b di sini
          <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 mt-8">
            <div>
              <h2 className="text-2xl font-bold text-brand-red font-serif">
                Search Results
              </h2>
              <p className="text-gray-500 dark:text-brand-dark/70 text-sm">
                Showing results based on your query
              </p>
            </div>
            <button
              onClick={handleBackToHome}
              className="flex items-center px-4 py-2 bg-brand-surface border border-brand-red text-brand-red rounded-lg hover:bg-brand-red hover:text-white transition-all shadow-sm font-medium group"
            >
              <ArrowLeft
                className="mr-2 group-hover:-translate-x-1 transition-transform"
                size={18}
              />
              Back to Home
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red mb-4"></div>
            <p className="text-gray-500 dark:text-brand-dark animate-pulse">
              Casting Accio...
            </p>
          </div>
        ) : (
          <>
            {books.length === 0 ? (
              <div className="text-center py-20 text-gray-500 dark:text-brand-dark flex flex-col items-center">
                <X
                  size={48}
                  className="mb-4 text-gray-300 dark:text-gray-600"
                />
                <p className="text-lg font-medium">
                  No books found matching your spell.
                </p>
                {isSearchActive && (
                  <button
                    onClick={handleBackToHome}
                    className="mt-4 text-brand-red hover:underline"
                  >
                    Return to full collection
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {books.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            )}
          </>
        )}

        {!loading && books.length > 0 && totalPages > 1 && /*!isSearchActive &&*/ (
          <div className="flex justify-center items-center mt-16 gap-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="w-10 h-10 flex items-center justify-center bg-brand-surface border border-gray-300 dark:border-white/10 rounded-lg text-gray-600 dark:text-brand-dark hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            {pageNumbers.map((pageNumber, index) => (
              <React.Fragment key={index}>
                {pageNumber === "..." ? (
                  <span className="w-10 h-10 flex items-center justify-center text-gray-600 dark:text-brand-dark">
                    ...
                  </span>
                ) : (
                  <button
                    onClick={() => setCurrentPage(pageNumber as number)}
                    className={`
                      w-10 h-10 flex items-center justify-center rounded-lg text-lg font-semibold transition-colors
                      ${
                        currentPage === pageNumber
                          ? "bg-brand-red text-white shadow-md"
                          : "bg-brand-surface text-gray-700 dark:text-brand-dark hover:bg-gray-100 dark:hover:bg-white/5 border border-gray-300 dark:border-white/10"
                      }
                    `}
                  >
                    {pageNumber}
                  </button>
                )}
              </React.Fragment>
            ))}
            <button
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={currentPage === totalPages}
              className="w-10 h-10 flex items-center justify-center bg-brand-surface border border-gray-300 dark:border-white/10 rounded-lg text-gray-600 dark:text-brand-dark hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </main>
    </Layout>
  );
};

export default Home;
