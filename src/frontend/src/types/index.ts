export interface Book {
  id: number;
  title: string;
  author: string;
  synopsis: string;
  content: string;
  cover_image: string;
  similarity?: number;
}

export type SearchMode = "title" | "topic" | "image" | "document";
