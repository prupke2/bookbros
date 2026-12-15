export const GOOGLE_BOOKS_VOLUMES_API_URL = 'https://www.googleapis.com/books/v1/volumes';

export interface GoogleVolumeInfo {
  title?: string;
  authors?: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  pageCount?: number;
  categories?: string[];
  language?: string;
  averageRating?: number;
  ratingsCount?: number;
  imageLinks?: {
    smallThumbnail?: string;
    thumbnail?: string;
    small?: string;
    medium?: string;
    large?: string;
  };
}

export interface GoogleVolumeResult {
  id: string;
  volumeInfo?: GoogleVolumeInfo;
}

export const fetchGoogleBooks = async (search: string): Promise<GoogleVolumeResult[]> => {
  const apiKey = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  const query = `${GOOGLE_BOOKS_VOLUMES_API_URL}?q=${encodeURIComponent(search.trim())}${keyParam}`;

  const response = await fetch(query, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(
      `Error fetching books from Google Books API. Status: ${response.status}. Please try again later.`,
    );
  }

  const books = (await response.json()) as { items?: GoogleVolumeResult[] };
  return books.items ?? [];
};
