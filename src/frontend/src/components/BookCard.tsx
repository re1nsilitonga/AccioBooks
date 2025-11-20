import React from "react";
import type { Book } from "../types";
import { useNavigate } from "react-router-dom";

interface BookCardProps {
  book: Book;
}

const BookCard: React.FC<BookCardProps> = ({ book }) => {
  const navigate = useNavigate();

  return (
    <div className="bg-brand-surface rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full border border-transparent dark:border-white/5 group">
      <div className="relative h-72 overflow-hidden bg-gray-200 dark:bg-black/20">
        <img
          src={book.cover_image}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {book.similarity !== undefined && (
          <div className="absolute top-2 right-2 bg-brand-gold text-white text-xs font-bold px-2 py-1 rounded shadow-md">
            {(book.similarity * 100).toFixed(1)}% Match
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-lg font-bold text-brand-red font-serif leading-tight mb-1 line-clamp-2">
          {book.title}
        </h3>

        <p className="text-sm text-brand-dark/60 mb-3 font-medium">
          {book.author}
        </p>

        <p className="text-sm text-brand-dark/80 line-clamp-3 mb-4 flex-1">
          {book.synopsis}
        </p>

        <button
          onClick={() => navigate(`/book/${book.id}`)}
          className="w-full bg-brand-red hover:bg-opacity-90 text-white font-semibold py-2.5 px-4 rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          See the details
        </button>
      </div>
    </div>
  );
};

export default BookCard;
