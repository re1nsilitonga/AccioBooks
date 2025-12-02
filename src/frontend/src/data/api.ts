// import axios from 'axios'; buat ke backend ntar
import type { Book, SearchMode } from "../types";

const BASE_URL = "http://localhost:8000";

export const searchByImage = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${BASE_URL}/api/search-image`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  const data = await res.json();
  return (data.matches ?? []) as Book[];
};

export const searchByTitle = async (query: string) => {
  const params = new URLSearchParams({ query: query });

  const url = `${BASE_URL}/api/search-text?${params.toString()}`;

  const res = await fetch(url, {
    method: "GET",
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} - Could not search by title.`);
  }

  const data = await res.json();
  return (data.matches ?? []) as Book[];
};

// Thin wrapper for UI code that expects getBooks fallback
export const getBooks = async (page: number = 1, size: number = 20) => {
  return fetchBooks(page, size);
};

// Map both title/topic to backend text search
export const searchBooks = async (query: string, _mode: SearchMode) => {
  // Backend only needs the query; ignore _mode to satisfy type compatibility
  void _mode;
  return searchByTitle(query);
};

export const fetchBook = async (id: number) => {
  const res = await fetch(`${BASE_URL}/api/book/${id}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return (await res.json()) as Book;
};

export const fetchBooks = async (page: number = 1, size: number = 20) => {
  const res = await fetch(`${BASE_URL}/api/books?page=${page}&size=${size}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.books as Book[];
};

export const fetchRecommendations = async (bookId: number) => {
  const res = await fetch(`${BASE_URL}/api/recommend/${bookId}`);

  if (!res.ok) {
    // Jika gagal, kembalikan array kosong daripada throw error
    console.error(`API error fetching recommendations: ${res.status}`);
    return [] as Book[];
  }

  const data = await res.json();
  // Asumsi backend mengembalikan { "recommendations": [...] }
  return (data.recommendations ?? []) as Book[];
};

export const searchByDocument = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${BASE_URL}/api/search-text-file`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} - Could not search by document.`);
  }

  const data = await res.json();
  return (data.matches ?? []) as Book[];
};
