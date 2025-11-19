import React, { useState } from "react";
import { Search, Image as ImageIcon, FileText, BookOpen } from "lucide-react";
import type { SearchMode } from "../types";
import { Link } from "react-router-dom";
import logoAccio from "../assets/AccioRed.png";

interface NavbarProps {
  onSearch: (query: string | File, mode: SearchMode) => void;
}

const Navbar: React.FC<NavbarProps> = ({ onSearch }) => {
  const [mode, setMode] = useState<SearchMode>("title");
  const [textQuery, setTextQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "title" || mode === "topic") {
      onSearch(textQuery, mode);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onSearch(e.target.files[0], mode);
    }
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-14 h-14 flex items-center justify-center">
              <img
                src={logoAccio}
                alt="Accio Books Logo"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex flex-col">
              <span className="text-2xl font-bold text-brand-red font-serif leading-none">
                Accio Books
              </span>
            </div>
          </Link>

          {/* Search Bar */}
          <div className="flex-1 w-full max-w-2xl">
            <div className="bg-brand-cream/50 p-1 rounded-xl border border-gray-200 flex flex-col sm:flex-row gap-2">
              {/* Toggle Mode */}
              <div className="flex gap-1 bg-gray-200/50 p-1 rounded-lg">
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
                          ? "bg-white text-brand-red shadow-sm ring-1 ring-gray-100"
                          : "text-gray-500 hover:bg-white/50 hover:text-gray-700"
                      }
                    `}
                  >
                    <item.icon size={14} /> {item.label}
                  </button>
                ))}
              </div>

              {/* Input Area */}
              <form onSubmit={handleSearch} className="flex-1 relative">
                {mode === "title" || mode === "topic" ? (
                  <>
                    <input
                      type="text"
                      value={textQuery}
                      onChange={(e) => setTextQuery(e.target.value)}
                      placeholder={`Search book by ${mode}...`}
                      className="w-full h-full px-4 py-2 bg-transparent outline-none text-sm placeholder-gray-400 text-gray-800"
                    />
                    <button
                      type="submit"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-brand-red text-white rounded-lg hover:bg-red-900 transition-colors cursor-pointer"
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
                      className="w-full text-center text-sm text-gray-500 hover:text-brand-red cursor-pointer border border-dashed border-gray-300 rounded-md py-1.5 hover:bg-white transition-colors"
                    >
                      Click to upload{" "}
                      {mode === "image" ? "Cover Image" : "Document"}
                    </label>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
