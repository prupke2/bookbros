import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [currentUserName, setCurrentUserName] = useState<string>(readStoredUserName);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const logoAppearedRef = useRef<boolean>(true);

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
  }, [clubId]);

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

  const hasMoreBooks = visibleCount < books.length;

  useEffect(() => {
    if (!hasMoreBooks) return;
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(books.length, prev + BOOKS_PAGE_SIZE),
          );
        }
      },
      { rootMargin: '500px 0px' },
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [hasMoreBooks, books.length, visibleCount]);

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
    () => books.slice(0, visibleCount),
    [books, visibleCount],
  );

  return (
    <>
      <Logo brand={brand} />
      {!books.length ? (
        <Empty />
      ) : (
        <>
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
                  {index === 0 && (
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
                  {index === 0 && books.length > 1 && (
                    <div className="book-text previous-books">
                      | Previous books |
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {hasMoreBooks && (
            <div ref={loadMoreRef} className="books-load-sentinel" aria-hidden="true" />
          )}
        </>
      )}
    </>
  );
};

export default Books;
