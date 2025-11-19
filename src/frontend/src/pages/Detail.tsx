import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen } from "lucide-react";
import type { Book } from "../types";
import BookCard from "../components/BookCard";
import Layout from "../components/Layout";

const Detail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [recommendations, setRecommendations] = useState<Book[]>([]);

  useEffect(() => {
    window.scrollTo(0, 0);

    // SIMULASI FRONTEND AJA
    setTimeout(() => {
      const bookId = Number(id);
      let selectedBook: Book;

      if (bookId === 2) {
        selectedBook = {
          id: 2,
          title: "Alice in Wonderland",
          author: "Lewis Carroll",
          synopsis: "Alice falls through a rabbit hole...",
          content:
            "ALICE'S ADVENTURES IN WONDERLAND\n\nAlice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, 'and what is the use of a book,' thought Alice 'without pictures or conversation?'\n\nSo she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.\n\nThere was nothing so VERY remarkable in that; nor did Alice think it so VERY much out of the way to hear the Rabbit say to itself, 'Oh dear! Oh dear! I shall be too late!' (when she thought it over afterwards, it occurred to her that she ought to have wondered at this, but at the time it all seemed quite natural); but when the Rabbit actually TOOK A WATCH OUT OF ITS WAISTCOAT-POCKET, and looked at it, and then hurried on, Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it, and burning with curiosity, she ran across the field after it, and fortunately was just in time to see it pop down a large rabbit-hole under the hedge.",
          cover_image: "/11.jpg",
        };
      } else if (bookId === 3) {
        selectedBook = {
          id: 3,
          title: "Through the Looking Glass",
          author: "Lewis Carroll",
          synopsis: "Alice again enters a fantastical world...",
          content:
            "THROUGH THE LOOKING-GLASS\n\nOne thing was certain, that the white kitten had had nothing to do with it:—it was the black kitten's fault entirely. For the white kitten had been having its face washed by the old cat for the last quarter of an hour (and bearing it pretty well, considering); so you see that it COULDN'T have had any hand in the mischief.\n\nThe way Dinah washed her children's faces was this: first she held the poor thing down by its ear with one paw, and then with the other she rubbed its face all over, the wrong way, beginning at the nose: and just now, as I said, she was hard at work on the white kitten, which was lying quite still and trying to purr—no doubt feeling that it was all meant for its good.",
          cover_image: "/12.jpg",
        };
      } else {
        selectedBook = {
          id: 1,
          title: "The Declaration of Independence",
          author: "Thomas Jefferson",
          synopsis: "The United States Declaration of Independence...",
          content:
            "THE DECLARATION OF INDEPENDENCE OF THE UNITED STATES OF AMERICA\n\nWhen in the Course of human events, it becomes necessary for one people to dissolve the political bands which have connected them with another, and to assume among the powers of the earth, the separate and equal station to which the Laws of Nature and of Nature's God entitle them, a decent respect to the opinions of mankind requires that they should declare the causes which impel them to the separation.\n\nWe hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.—That to secure these rights, Governments are instituted among Men, deriving their just powers from the consent of the governed...",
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
        <div className="bg-white shadow-sm sticky top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-brand-red font-bold hover:text-brand-gold transition-colors cursor-pointer group"
            >
              <ArrowLeft
                className="mr-2 group-hover:-translate-x-1 transition-transform"
                size={20}
              />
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
              {/* Header Content */}
              <div className="p-6 border-b border-gray-200 bg-white">
                <div className="flex items-center gap-2 text-brand-red mb-1">
                  <BookOpen size={24} />
                  <h2 className="text-2xl font-bold font-serif">Content</h2>
                </div>
              </div>

              <div className="flex-1 p-8 overflow-y-auto max-h-[800px] custom-scrollbar">
                <div className="prose prose-lg max-w-none text-gray-800 font-serif leading-8 whitespace-pre-line">
                  {book.content}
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
