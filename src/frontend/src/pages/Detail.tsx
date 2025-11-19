import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen } from "lucide-react";
import type { Book } from "../types";
import { text1, text2, text3 } from "../data/api";
import BookCard from "../components/BookCard";
import Layout from "../components/Layout";

const Detail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [recommendations, setRecommendations] = useState<Book[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);

    // SIMULASI FRONTEND
    setTimeout(() => {
      const bookId = Number(id);
      let selectedBook: Book;

      if (bookId === 2) {
        selectedBook = {
          id: 2,
          title: "Alice in Wonderland",
          author: "Lewis Carroll",
          synopsis: text2,
          content: "THE MILLENNIUM FULCRUM EDITION 3.0",
          cover_image: "/11.jpg",
        };
      } else if (bookId === 3) {
        selectedBook = {
          id: 3,
          title: "Through the Looking Glass",
          author: "Lewis Carroll",
          synopsis: text3,
          content: "DRAMATIS PERSONÆ",
          cover_image: "/12.jpg",
        };
      } else {
        selectedBook = {
          id: 1,
          title: "The Declaration of Independence",
          author: "Thomas Jefferson",
          synopsis: text1,
          content: "The United States Declaration of Independence",
          cover_image: "/1.jpg",
        };
      }

      setBook(selectedBook);

      setRecommendations(
        Array.from({ length: 4 }).map((_, i) => ({
          id: i + 100,
          title: "Related Book " + (i + 1),
          author: "Unknown Author",
          synopsis: "...",
          content: "",
          cover_image: "/1.jpg",
          similarity: 0.98 - i * 0.05,
        }))
      );
    }, 300);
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
      <div className="bg-brand-cream min-h-screen pb-20">
        <div className="bg-white shadow-sm sticky top-0 z-15">
          <div className="max-w-7xl mx-auto px-4 py-4">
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
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col lg:flex-row min-h-[600px]">
            <div className="lg:w-1/3 bg-white p-8 md:p-10 flex flex-col items-center border-r border-gray-100">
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
              <p className="text-lg text-gray-500 font-medium">{book.author}</p>
            </div>

            <div className="lg:w-2/3 flex flex-col bg-gray-50/30">
              <div className="p-6 border-b border-gray-200 bg-white">
                <div className="flex items-center gap-2 text-brand-red mb-1">
                  <BookOpen size={24} />
                  <h2 className="text-2xl font-bold font-serif">Content</h2>
                </div>
              </div>

              <div className="flex-1 p-8 overflow-y-auto max-h-[800px] custom-scrollbar">
                <div className="prose prose-lg max-w-none text-gray-800 font-serif leading-8 whitespace-pre-line">
                  {book.content}
                  <br />
                  <br />
                  {book.synopsis}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-16 border-t border-gray-200 pt-10">
            <h2 className="text-3xl font-bold text-center text-brand-red mb-10 font-serif">
              Recommended Books
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {recommendations.map((rec) => (
                <BookCard key={rec.id} book={rec} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Detail;
