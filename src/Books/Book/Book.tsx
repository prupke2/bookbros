import React, { useEffect, useState } from 'react';
import '../Books.scss';
import RatingForm from '../RatingForm/RatingForm';
import Ratings from '../Ratings/Ratings';
import BookMetadata from '../BookMetadata/BookMetadata';
import { BookTitleAndAuthor } from '../../components/Components';
import type { Book as BookType, Rating } from '../../types';

interface BookProps {
  book: BookType;
  ratings: Rating[];
  clubId: string;
  currentUserName: string;
  onUserNameChange: (name: string) => void;
  isFirst?: boolean;
  setRefreshBooks: (refresh: boolean) => void;
}

const Book: React.FC<BookProps> = ({
  book,
  ratings,
  clubId,
  currentUserName,
  onUserNameChange,
  isFirst = false,
  setRefreshBooks,
}) => {
  const { id, googleBookId, nominatedBy, author, title, rating, coverUrl } = book;
  const [ratingFormOpen, setRatingFormOpen] = useState(false);
  const [bookRatings, setBookRatings] = useState<Rating[]>(ratings);
  const [averageRatingState, setAverageRatingState] = useState<number>(rating);

  const primaryCover = googleBookId
    ? `https://books.google.com/books/content/images/frontcover/${googleBookId}?fife=w1200-h800`
    : coverUrl || '/blank_book.svg';
  const [imgSrc, setImgSrc] = useState<string>(primaryCover);

  useEffect(() => {
    setImgSrc(primaryCover);
  }, [primaryCover]);

  useEffect(() => {
    setBookRatings(ratings);
    if (ratings.length > 0) {
      const avg =
        ratings.reduce((acc, r) => acc + r.score, 0) / ratings.length;
      setAverageRatingState(avg);
    } else {
      setAverageRatingState(rating);
    }
  }, [ratings, rating]);

  const handleImgError = () => {
    if (imgSrc !== coverUrl && coverUrl) {
      setImgSrc(coverUrl);
    } else if (imgSrc !== '/blank_book.svg') {
      setImgSrc('/blank_book.svg');
    }
  };

  const handleRatingUpdated = (
    ratingId: string,
    updates: Pick<Rating, 'score' | 'feedback' | 'didNotFinish'>,
  ) => {
    const next = bookRatings.map((r) =>
      r.id === ratingId ? { ...r, ...updates } : r,
    );
    setBookRatings(next);
    if (next.length > 0) {
      const avg = next.reduce((acc, r) => acc + r.score, 0) / next.length;
      setAverageRatingState(avg);
    }
  };

  return (
    <section>
      <figure className="book-cover" id={googleBookId || id}>
        <div
          className="book-cover-link"
          onClick={() => setRatingFormOpen(!ratingFormOpen)}
        >
          <span className="selected-by">
            Selected by <span className="name opaque-background">{nominatedBy}</span>
          </span>
          <span className="book-image" title="Click to add a rating">
            <img
              src={imgSrc}
              loading={isFirst ? 'eager' : 'lazy'}
              decoding="async"
              onError={handleImgError}
              alt={`${title} by ${author} (No book cover available)`}
            />
          </span>
        </div>
        <figcaption>
          <button
            type="button"
            className={`rounded-link add-rating ${ratingFormOpen ? 'add-rating-hidden' : ''}`}
            id={`form-${title}-button`}
            aria-hidden={ratingFormOpen}
            tabIndex={ratingFormOpen ? -1 : 0}
            onClick={() => setRatingFormOpen(!ratingFormOpen)}
          >
            Add rating
          </button>
          <div
            className={`rating-form-wrapper ${ratingFormOpen ? 'form-show' : ''}`}
            id={`form-${title}-wrapper`}
          >
            <RatingForm
              book={book}
              clubId={clubId}
              open={ratingFormOpen}
              setRatingFormOpen={setRatingFormOpen}
              bookRatings={bookRatings}
              currentUserName={currentUserName}
              onUserNameChange={onUserNameChange}
              setAverageRatingState={setAverageRatingState}
              setRefreshBooks={setRefreshBooks}
            />
          </div>
        </figcaption>
      </figure>
      <div className="book-details-and-ratings">
        <BookTitleAndAuthor title={title} author={author} />
        <BookMetadata book={book} clubId={clubId} />
        <Ratings
          clubId={clubId}
          bookId={id}
          averageRatingState={averageRatingState}
          bookRatings={bookRatings}
          currentUserName={currentUserName}
          onRatingUpdated={handleRatingUpdated}
        />
      </div>
    </section>
  );
};

export default React.memo(Book);
