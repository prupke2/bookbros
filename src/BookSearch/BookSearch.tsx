import React, { useState } from 'react';
import './BookSearch.scss';
import { fetchGoogleBooks, type GoogleVolumeResult } from './utils';
import BookResult from './BookResult/BookResult';
import Loading from '../Loading/Loading';
import type { TabName } from '../Navbar/Navbar';
import type { Book, Club } from '../types';

interface BookSearchProps {
  club: Club;
  existingBooks: Book[];
  setTab: (tab: TabName) => void;
  setRefreshBooks: (refresh: boolean) => void;
}

const BookSearch: React.FC<BookSearchProps> = ({
  club,
  existingBooks,
  setTab,
  setRefreshBooks,
}) => {
  const [bookSearch, setBookSearch] = useState<string>('');
  const [bookResults, setBookResults] = useState<GoogleVolumeResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastBookSearch, setLastBookSearch] = useState<string | null>(null);

  const noResults =
    !error && lastBookSearch !== null && bookResults.length === 0 && !isLoading;
  const showResults =
    !error && lastBookSearch !== null && bookResults.length > 0 && !isLoading;

  const searchBooks = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = bookSearch.trim();
    if (!trimmed) return;

    setLastBookSearch(trimmed);
    setError(null);
    setIsLoading(true);
    try {
      const items = await fetchGoogleBooks(trimmed);
      setBookResults(items);
    } catch (err) {
      console.error('Error fetching books:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Error fetching books from Google Books API.',
      );
      setBookResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {lastBookSearch === null && (
        <p className="book-search-feedback">Search by title, author, or both.</p>
      )}
      <form id="book_search_form" onSubmit={searchBooks}>
        <input
          type="text"
          id="book_search"
          name="book_search"
          value={bookSearch}
          onChange={(event) => setBookSearch(event.target.value)}
          required
        />
        <input
          className="rounded-link solid-link"
          type="submit"
          value="Search books"
        />
      </form>
      {isLoading && <Loading />}
      {error && <p className="error-message">{error}</p>}
      {noResults && <p className="book-search-feedback">No results found for {lastBookSearch}</p>}
      {showResults && (
        <>
          {lastBookSearch && (
            <p className="book-search-feedback">
              Showing results for &quot;{lastBookSearch}&quot;. Now select a book for your club!
            </p>
          )}
          <ul id="book-search-results">
            {bookResults.map((book) => (
              <BookResult
                key={book.id}
                result={book}
                club={club}
                existingBooks={existingBooks}
                setTab={setTab}
                setRefreshBooks={setRefreshBooks}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default BookSearch;
