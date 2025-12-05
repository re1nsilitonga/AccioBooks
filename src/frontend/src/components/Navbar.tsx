import React, { useState } from "react";
import {
  Search,
  Image as ImageIcon,
  FileText,
  BookOpen,
  Sun,
  Moon,
} from "lucide-react";
import type { SearchMode } from "../types";
import { Link } from "react-router-dom";
import logoAccioRed from "../assets/AccioRed.png";
import logoAccioGreen from "../assets/AccioGreen.png";
import useDarkMode from "../hooks/useDarkMode";

interface NavbarProps {
  onSearch: (query: string | File, mode: SearchMode) => void;
}

const Navbar: React.FC<NavbarProps> = ({ onSearch }) => {
  const [mode, setMode] = useState<SearchMode>("title");
  const [textQuery, setTextQuery] = useState("");
  const { isDark, toggleTheme } = useDarkMode();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "title" || mode === "topic") onSearch(textQuery, mode);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) onSearch(e.target.files[0], mode);
  };

  return (
    <nav className="bg-brand-surface shadow-md sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-14 h-14 flex items-center justify-center">
              <img
                src={isDark ? logoAccioGreen : logoAccioRed}
                alt="Accio Books Logo"
                className="w-full h-full object-contain transition-opacity duration-300"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-brand-red dark:text-brand-red font-serif leading-none">
                Accio Books
              </span>
            </div>
          </Link>

          {/* Search Bar */}
          <div className="flex-1 w-full max-w-2xl flex items-center gap-3">
            <div className="flex-1 bg-brand-cream/50 p-1 rounded-xl flex flex-col sm:flex-row gap-2 transition-colors duration-300">
              {/* Toggle Mode */}
              <div className="flex gap-1 bg-gray-200/50 dark:bg-black/20 p-1 rounded-lg">
                {[
                  { id: "title", icon: Search, label: "Title" },
                  { id: "topic", icon: BookOpen, label: "Topic" },
                  { id: "image", icon: ImageIcon, label: "Image" },
                  { id: "document", icon: FileText, label: "Docs" },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setMode(item.id as SearchMode)}
                    className={`
                      px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer
                      ${
                        mode === item.id
                          ? "bg-brand-surface text-brand-red dark:text-brand-red shadow-sm"
                          : "text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-white/10"
                      }
                    `}
                  >
                    <item.icon size={14} /> {item.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSearch} className="flex-1 relative">
                {mode === "title" || mode === "topic" ? (
                  <>
                    <input
                      type="text"
                      value={textQuery}
                      onChange={(e) => setTextQuery(e.target.value)}
                      placeholder={`Search book by ${mode}...`}
                      className="w-full h-full px-4 py-2 bg-transparent outline-none text-sm placeholder-gray-400 text-brand-dark"
                    />
                    <button
                      type="submit"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-brand-red text-white rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Search size={16} />
                    </button>
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center px-2">
                    <input
                      type="file"
                      id="file-upload"
                      accept={mode === "image" ? "image/*" : ".txt"}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="file-upload"
                      className="w-full text-center text-sm text-gray-500 dark:text-gray-300 hover:text-brand-red cursor-pointer border border-dashed border-gray-300/50 rounded-md py-1.5 hover:bg-brand-surface/50 transition-colors"
                    >
                      Click to upload{" "}
                      {mode === "image" ? "Cover Image" : "Document"}
                    </label>
                  </div>
                )}
              </form>
            </div>

            <button
              onClick={toggleTheme}
              className="p-3 rounded-full bg-gray-100 dark:bg-white/10 text-black dark:text-yellow-400 hover:bg-gray-200 dark:hover:bg-white/20 transition-all"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
