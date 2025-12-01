import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Sun, Moon } from "lucide-react";
import type { Book } from "../types";
import { fetchBook, fetchRecommendations } from "../data/api";
import BookCard from "../components/BookCard";
import Layout from "../components/Layout";
import useDarkMode from "../hooks/useDarkMode";


const Detail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [recommendations, setRecommendations] = useState<Book[]>([]);
  const { isDark, toggleTheme } = useDarkMode();

  useEffect(() => {
    window.scrollTo(0, 0);
    const load = async () => {
      const bookId = Number(id);
      try {
        // bukunya
        const b = await fetchBook(bookId);
        setBook(b);
        // rekomendasinya
        const recs = await fetchRecommendations(bookId);
        setRecommendations(recs);
      } catch (e) {
        console.error(e);
        setRecommendations([]);
      }
      
    };
    load();
  }, [id]);

  if (!book)
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-red"></div>
        </div>
      </Layout>
    );

  return (
    <Layout>
      <div className="bg-brand-cream min-h-screen pb-20 transition-colors duration-300">
        {/* Header: Hapus border-b */}
        <div className="bg-brand-surface shadow-sm sticky top-0 z-15 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-brand-red font-bold hover:text-brand-gold transition-colors cursor-pointer group"
            >
              <ArrowLeft
                className="mr-2 group-hover:-translate-x-1 transition-transform"
                size={20}
              />
              Back to home page
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-brand-gold hover:bg-gray-200 dark:hover:bg-white/20 transition-all"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Card Utama: Hapus border */}
          <div className="bg-brand-surface rounded-3xl shadow-xl overflow-hidden flex flex-col lg:flex-row min-h-[600px] transition-colors duration-300">
            {/* Left Column: Hapus border-r */}
            <div className="lg:w-1/3 bg-brand-surface p-8 md:p-10 flex flex-col items-center">
              <div className="w-48 md:w-60 aspect-[2/3] rounded-lg shadow-2xl overflow-hidden mb-8 transform hover:scale-105 transition-transform duration-500">
                <img
                  src={book.cover_image}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-brand-red font-serif text-center leading-tight mb-2">
                {book.title}
              </h1>
              <p className="text-lg text-gray-500 dark:text-brand-dark/60 font-medium">
                {book.author}
              </p>
            </div>

            {/* Right Column */}
            <div className="lg:w-2/3 flex flex-col bg-brand-cream/30">
              {/* Content Header: Hapus border-b */}
              <div className="p-6 bg-brand-surface">
                <div className="flex items-center gap-2 text-brand-red mb-1">
                  <BookOpen size={24} />
                  <h2 className="text-2xl font-bold font-serif">Content</h2>
                </div>
              </div>

              <div className="flex-1 p-8 overflow-y-auto max-h-[800px] custom-scrollbar">
                <div className="prose prose-lg max-w-none text-gray-800 dark:text-brand-dark font-serif leading-8 whitespace-pre-line">
                  {book.content}
                  <br />
                  <br />
                  {book.synopsis}
                </div>
              </div>
            </div>
          </div>

          {/* Section Rekomendasi: Hapus border-t */}
          <div className="mt-16 pt-10">
            <h2 className="text-3xl font-bold text-center text-brand-red mb-10 font-serif">
              Recommended Books
            </h2>
            {/* <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {recommendations.map((rec) => (
                <BookCard key={rec.id} book={rec} />
              ))}
            </div> */}
            <div className="grid grid-flow-col auto-cols-max overflow-x-auto gap-8 pb-4 custom-scrollbar"> 
            {recommendations.map((rec) => (
              <div key={rec.id} className="w-52"> 
                  <BookCard book={rec} />
              </div>
            ))}
          </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Detail;
