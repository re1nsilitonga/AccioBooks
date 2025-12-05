import React from "react";
import type { Book } from "../types";
import { useNavigate } from "react-router-dom";

interface BookCardProps {
  book: Book;
  showSimilarity?: boolean;
}

const BookCard: React.FC<BookCardProps> = ({
  book,
  showSimilarity = false,
}) => {
  const navigate = useNavigate();

  return (
    <div
      className="
                  bg-brand-surface rounded-xl shadow-md 
                  overflow-hidden flex flex-col h-full 
                  transition-all duration-500 group
                  hover:shadow-2xl hover:-translate-y-2
                "
    >
      <div className="relative h-72 overflow-hidden">
        <img
          src={book.cover_image}
          alt={book.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        {showSimilarity && book.similarity !== undefined && (
          <div className="absolute top-2 right-2 bg-brand-red text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
            {(book.similarity * 100).toFixed(0)}%
          </div>
        )}
        <div
          className="
                      absolute inset-0 bg-gradient-to-t 
                      from-black/60 to-transparent opacity-0 
                      group-hover:opacity-100 transition-opacity duration-500
                    "
        ></div>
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
