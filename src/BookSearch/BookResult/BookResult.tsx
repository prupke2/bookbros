import React, { useState, useEffect } from 'react';
import BookModal from '../../Modal/BookModal';
import useScrollPosition from '../../hooks/useScrollPosition';
import type { GoogleVolumeResult } from '../utils';
import type { TabName } from '../../Navbar/Navbar';
import type { Book, Club } from '../../types';

interface BookResultProps {
  result: GoogleVolumeResult;
  club: Club;
  existingBooks: Book[];
  setTab: (tab: TabName) => void;
  setRefreshBooks: (refresh: boolean) => void;
}

const BookResult: React.FC<BookResultProps> = ({
  result,
  club,
  existingBooks,
  setTab,
  setRefreshBooks,
}) => {
  const bookId = result.id;
  const bookCoverLink = `https://books.google.com/books/content/images/frontcover/${bookId}`;
  const data = result.volumeInfo;
  const fallbackThumb = data?.imageLinks?.thumbnail?.replace(/^http:/i, 'https:');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookSaveResult, setBookSaveResult] = useState<boolean | null>(null);

  useScrollPosition(isModalOpen);

  useEffect(() => {
    if (bookSaveResult) {
      setRefreshBooks(true);
      setTab('Home');
    }
  }, [bookSaveResult, setRefreshBooks, setTab]);

  const bgLayers = [
    `url(${bookCoverLink}?fife=w200-h300)`,
    fallbackThumb ? `url(${fallbackThumb})` : null,
    `url(/blank_book.svg)`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <li>
      <div
        className="book-cover-button"
        onClick={() => setIsModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsModalOpen(true);
          }
        }}
      >
        <figure>
          <div
            id={bookId}
            style={{
              backgroundImage: bgLayers,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          />
        </figure>
      </div>
      {isModalOpen && (
        <BookModal
          isModalOpen={isModalOpen}
          setIsModalOpen={setIsModalOpen}
          setBookSaveResult={setBookSaveResult}
          bookId={bookId}
          data={data}
          bookCoverLink={bookCoverLink}
          club={club}
          existingBooks={existingBooks}
        />
      )}
    </li>
  );
};

export default BookResult;
