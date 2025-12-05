// import axios from 'axios'; buat ke backend ntar
import type { Book, SearchMode } from "../types";

// URL backend taro disini ya
// const API_URL = 'http://localhost:8080/api';

// Data dummy 3 buku dulu
export const text1: string = `The United States Declaration of Independence was the first E-text released by Project Gutenberg, early in 1971. The title was stored in an emailed instruction set which required a tape or diskpack be hand mounted for retrieval. The disk pack was the size of a large cake in a cake carrier, cost $1500, and contained 5 megabytes, of which this file took 1-2%. Two tape backups were kept plus one on paper tape. The 10,000 files we hope to have online by the end of 2001 should take about 1-2% of a comparably priced drive in 2001.

This file was never copyrighted, Sharewared, etc., and is thus for all to use and copy in any manner they choose. Please feel free to make your own edition using this as a base.

In my research for creating this transcription of our first Etext, I have come across enough discrepancies [even within that official documentation provided by the United States] to conclude that even "facsimiles" of the Declaration of Independence are nary identical to the original, nor of other "facsimiles." There is a plethora of variations in capitalizations, punctuation, and where names appear on the documents [which names I have left out].

The resulting document has several misspellings removed from those parchment "facsimiles" I used back in 1971, and which I should not be able to easily find at this time, including "Brittain."`;

export const text2: string = `
 CHAPTER I.     Down the Rabbit-Hole
 CHAPTER II.    The Pool of Tears
 CHAPTER III.   A Caucus-Race and a Long Tale
 CHAPTER IV.    The Rabbit Sends in a Little Bill
 CHAPTER V.     Advice from a Caterpillar
 CHAPTER VI.    Pig and Pepper
 CHAPTER VII.   A Mad Tea-Party
 CHAPTER VIII.  The Queen's Croquet-Ground
 CHAPTER IX.    The Mock Turtle's Story
 CHAPTER X.     The Lobster Quadrille
 CHAPTER XI.    Who Stole the Tarts?
 CHAPTER XII.   Alice's Evidence`;

export const text3: string = `
(_As arranged before commencement of game._)

WHITE                        RED.
PIECES.        PAWNS.        PAWNS.      PIECES.
Tweedledee.    Daisy.        Daisy.      Humpty Dumpty.
Unicorn.       Haigha.       Messenger.  Carpenter.
Sheep.         Oyster.       Oyster.     Walrus.
W. Queen.      "Lily."       Tiger-lily. R. Queen.
W. King.       Fawn.         Rose.       R. King.
Aged man.      Oyster.       Oyster.     Crow.
W. Knight.     Hatta.        Frog.       R. Knight.
Tweedledum.    Daisy.        Daisy.      Lion.




_RED._

[Illustration: chessboard]

_WHITE._

White Pawn (Alice) to play, and win in eleven moves.

1. Alice meets R. Q.
            1. R. Q. to K. R.'s 4th
2. Alice through Q.'s 3d (_by railway_) to 4th (_Tweedledum and Tweedledee_)
            2. W. Q. to Q. B.'s 4th (_after shawl_)
3. Alice meets W. Q. (_with shawl_)
            3. W. Q. to Q.B.'s 5th (_becomes sheep_)
4. Alice to Q.'s 5th (_shop, river, shop_)
            4. W. Q. to K. B.'s 8th (_leaves egg on shelf_)
5. Alice to Q.'s 6th (_Humpty Dumpty_)
            5. W. Q. to Q. B.'s 8th (_flying from R. Kt._)
6. Alice to Q.'s 7th (_forest_)
            6. R. Kt. to K.'s 2nd (ch.)
7. W.Kt. takes R.Kt.
            7. W. Kt. to K. B's 5th
8. Alice to Q.'s 8th (_coronation_)
            8. R. Q. to K.'s sq. (_examination_)
9. Alice becomes Queen
            9. Queens castle
10. Alice castles (_feast_)
            10. W.Q. to Q.R.'s 6th (_soup_)
11. Alice takes R.Q. & wins`;

const baseBooks: Book[] = [
  {
    id: 1,
    title: "The Declaration of Independence",
    author: "Thomas Jefferson",
    synopsis: text1,
    content: "THE DECLARATION OF INDEPENDENCE OF THE UNITED STATES OF AMERICA",
    cover_image: "/1.jpg",
  },
  {
    id: 2,
    title: "Alice in Wonderland",
    author: "Lewis Carroll",
    synopsis: text2,
    content: "ALICE'S ADVENTURES IN WONDERLAND",
    cover_image: "/11.jpg",
  },
  {
    id: 3,
    title: "Through the Looking Glass",
    author: "Lewis Carroll",
    synopsis: text3,
    content: "THROUGH THE LOOKING-GLASS",
    cover_image: "/12.jpg",
  },
];

export const getBooks = async (page: number = 1) => {
  console.log(`Fetching books page ${page}`);
  // return axios.get(`${API_URL}/books?page=${page}`); INI BUAT BACKEND
  return new Promise<Book[]>((resolve) =>
    setTimeout(() => resolve(baseBooks), 500)
  );
};

export const searchBooks = async (query: string, mode: SearchMode) => {
  console.log(`Searching by ${mode}: ${query}`);

  // If searching by title, prefer the backend search endpoint
  if (mode === "title") {
    try {
      const results = await searchByTitle(query);
      return results;
    } catch (err) {
      console.error(
        "searchByTitle failed, falling back to local results:",
        err
      );
      // continue to local fallback
    }
  }

  // If searching by topic, prefer backend topic search
  if (mode === "topic") {
    try {
      const results = await searchByTopic(query, 5);
      return results;
    } catch (err) {
      console.error(
        "searchByTopic failed, falling back to local results:",
        err
      );
      // continue to local fallback
    }
  }

  // Local (dummy) fallback for other modes or if backend fails
  const searchResults = baseBooks.map((book, index) => ({
    ...book,
    similarity: 0.98 - index * 0.05,
  }));

  // return axios.get(`${API_URL}/search?q=${query}&mode=${mode}`); INI BUAT BACKEND
  return new Promise<Book[]>((resolve) =>
    setTimeout(() => resolve(searchResults), 800)
  );
};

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
  // Map response and exclude similarity for title search
  const books = (data.matches ?? []).map((item: any) => ({
    id: Number(item.id),
    title: item.title,
    author: item.author,
    synopsis: item.synopsis,
    content: item.content,
    cover_image: item.cover_image,
    // Don't include similarity for title search
  })) as Book[];
  return books;
};

export const searchByTopic = async (query: string, k: number = 5) => {
  const params = new URLSearchParams({ query: query, k: String(k) });
  const url = `${BASE_URL}/api/search-topic?${params.toString()}`;

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} - Could not search by topic.`);
  }
  const data = await res.json();
  // Map response and exclude similarity for topic search
  const books = (data.matches ?? []).map((item: any) => ({
    id: Number(item.id),
    title: item.title,
    author: item.author,
    synopsis: item.synopsis,
    content: item.content,
    cover_image: item.cover_image,
    // Don't include similarity for topic search
  })) as Book[];
  return books;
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

// Return books with pagination metadata
export const fetchBooksPage = async (page: number = 1, size: number = 20) => {
  const res = await fetch(`${BASE_URL}/api/books?page=${page}&size=${size}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return {
    books: (data.books ?? []) as Book[],
    total: Number(data.total ?? 0),
    page: Number(data.page ?? page),
    size: Number(data.size ?? size),
  };
};

export const fetchRecommendations = async (bookId: number) => {
  const res = await fetch(`${BASE_URL}/api/recommend/${bookId}`);

  if (!res.ok) {
    // Jika gagal, kembalikan array kosong daripada throw error
    console.error(`API error fetching recommendations: ${res.status}`);
    return [] as Book[];
  }

  const data = await res.json();
  // Map dari response field names ke Book interface
  const books = (data.recommendations ?? []).map((item: any) => ({
    id: Number(item.id),
    title: item.title,
    author: item.author,
    synopsis: item.synopsis,
    content: item.content,
    cover_image: item.cover_image,
    similarity: item.similarity, // Include similarity for display
  })) as Book[];
  return books;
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
