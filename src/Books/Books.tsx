import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import Book from './Book/Book';
import { Empty, Logo } from '../components/Components';
import { USER_NAME_STORAGE_KEY } from '../constants';
import type { Book as BookType, Rating } from '../types';

const BOOKS_PAGE_SIZE = 10;

function readStoredUserName(): string {
  try {
    return localStorage.getItem(USER_NAME_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

interface BooksProps {
  brand: string;
  books: BookType[];
  ratings: Rating[];
  clubId: string;
  setRefreshBooks: (refresh: boolean) => void;
}

const Books: React.FC<BooksProps> = ({
  brand,
  books,
  ratings,
  clubId,
  setRefreshBooks,
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(BOOKS_PAGE_SIZE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentUserName, setCurrentUserName] = useState<string>(readStoredUserName);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const logoAppearedRef = useRef<boolean>(true);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0;

  const filteredBooks = useMemo(() => {
    if (!normalizedQuery) return books;
    return books.filter((book) => {
      const title = (book.title ?? '').toLowerCase();
      const author = (book.author ?? '').toLowerCase();
      return title.includes(normalizedQuery) || author.includes(normalizedQuery);
    });
  }, [books, normalizedQuery]);

  const handleUserNameChange = useCallback((nextName: string) => {
    setCurrentUserName(nextName.trim());
  }, []);

  useEffect(() => {
    const syncOnStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== USER_NAME_STORAGE_KEY) return;
      setCurrentUserName(readStoredUserName());
    };
    const syncOnFocus = () => {
      setCurrentUserName(readStoredUserName());
    };
    window.addEventListener('storage', syncOnStorage);
    window.addEventListener('focus', syncOnFocus);
    return () => {
      window.removeEventListener('storage', syncOnStorage);
      window.removeEventListener('focus', syncOnFocus);
    };
  }, []);

  useEffect(() => {
    setVisibleCount(BOOKS_PAGE_SIZE);
    setSearchQuery('');
  }, [clubId]);

  useEffect(() => {
    setVisibleCount(BOOKS_PAGE_SIZE);
  }, [normalizedQuery]);

  // Show logo when at the top and fade it when scrolled down without triggering React re-renders
  useEffect(() => {
    const updateLogoVisibility = () => {
      const shouldAppear = window.scrollY <= 40;
      if (shouldAppear === logoAppearedRef.current) return;
      logoAppearedRef.current = shouldAppear;
      const logo = document.querySelector('#logo');
      if (shouldAppear) {
        logo?.classList.add('logo-appear');
      } else {
        logo?.classList.remove('logo-appear');
      }
    };

    updateLogoVisibility();
    window.addEventListener('scroll', updateLogoVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateLogoVisibility);
    };
  }, []);

  const hasMoreBooks = visibleCount < filteredBooks.length;

  useEffect(() => {
    if (!hasMoreBooks) return;
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(filteredBooks.length, prev + BOOKS_PAGE_SIZE),
          );
        }
      },
      { rootMargin: '500px 0px' },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [hasMoreBooks, filteredBooks.length, visibleCount]);

  const ratingsByBookKey = useMemo(() => {
    const map = new Map<string, Rating[]>();
    for (const r of ratings) {
      if (!r.bookId) continue;
      const existing = map.get(r.bookId);
      if (existing) {
        existing.push(r);
      } else {
        map.set(r.bookId, [r]);
      }
    }
    return map;
  }, [ratings]);

  const visibleBooks = useMemo(
    () => filteredBooks.slice(0, visibleCount),
    [filteredBooks, visibleCount],
  );

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  return (
    <>
      <Logo brand={brand} />
      {!books.length ? (
        <Empty />
      ) : (
        <>
          <div className="books-filter-bar" role="search">
            <div className="books-filter-input-wrap">
              <Search
                size={16}
                strokeWidth={2.2}
                className="books-filter-icon"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                className="books-filter-input"
                value={searchQuery}
                placeholder="Filter by title or author..."
                aria-label="Filter books by title or author"
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    setSearchQuery('');
                  }
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="books-filter-clear"
                  aria-label="Clear filter"
                  onClick={handleClearSearch}
                >
                  <X size={15} strokeWidth={2.2} aria-hidden="true" />
                </button>
              )}
            </div>
            {isFiltering && (
              <div className="books-filter-count" aria-live="polite">
                {filteredBooks.length === 0
                  ? `No books matching "${searchQuery.trim()}".`
                  : `Showing ${filteredBooks.length} of ${books.length} ${books.length === 1 ? 'book' : 'books'}`}
              </div>
            )}
          </div>

          {isFiltering && filteredBooks.length === 0 ? (
            <div className="books-filter-empty">
              <button
                type="button"
                className="rounded-link small-link books-filter-reset-btn"
                onClick={handleClearSearch}
              >
                Clear filter
              </button>
            </div>
          ) : (
            <ul className="books-list">
              {visibleBooks.map((book, index) => {
                const directRatings = ratingsByBookKey.get(book.id) ?? [];
                const googleRatings =
                  book.googleBookId && book.googleBookId !== book.id
                    ? ratingsByBookKey.get(book.googleBookId) ?? []
                    : [];
                const bookRatings =
                  googleRatings.length > 0
                    ? [...directRatings, ...googleRatings]
                    : directRatings;

                return (
                  <li key={book.id}>
                    {!isFiltering && index === 0 && (
                      <div className="book-text current-book-text">
                        | Current book |
                      </div>
                    )}
                    <Book
                      book={book}
                      ratings={bookRatings}
                      clubId={clubId}
                      currentUserName={currentUserName}
                      onUserNameChange={handleUserNameChange}
                      isFirst={index === 0}
                      setRefreshBooks={setRefreshBooks}
                    />
                    {!isFiltering && index === 0 && books.length > 1 && (
                      <div className="book-text previous-books">
                        | Previous books |
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {hasMoreBooks && (
            <div ref={loadMoreRef} className="books-load-sentinel" aria-hidden="true" />
          )}
        </>
      )}
    </>
  );
};

export default Books;
