import React from 'react';
import { twoDecimalDigits } from '../utils';

interface LogoProps {
  brand: string;
}

export const Logo: React.FC<LogoProps> = ({ brand }) => {
  const brandFileName =
    brand === 'Book Bros' ? '/bookbros_logo.png' : '/bookbabes_logo.png';
  return (
    <div className="logo">
      <img
        id="logo"
        src={brandFileName}
        className="logo-appear"
        alt={brand}
      />
    </div>
  );
};

interface AverageRatingProps {
  averageRating: number | string | null | undefined;
}

export const AverageRating: React.FC<AverageRatingProps> = ({ averageRating }) => {
  const numericRating =
    averageRating === null || averageRating === undefined
      ? NaN
      : typeof averageRating === 'string'
        ? parseFloat(averageRating)
        : averageRating;

  if (Number.isNaN(numericRating)) {
    return <span className="rating-number no-rating">N/A</span>;
  }

  return (
    <span className={`rating-number rating-${Math.floor(numericRating)}`}>
      {twoDecimalDigits(numericRating)}
    </span>
  );
};

interface BookTitleAndAuthorProps {
  title: string;
  author?: string;
  averageRating?: number | string | null;
  sameLine?: boolean;
}

export const BookTitleAndAuthor: React.FC<BookTitleAndAuthorProps> = ({
  title,
  author,
  averageRating,
  sameLine,
}) => (
  <ul className={sameLine ? 'same-line' : undefined}>
    <li className="book-title-wrapper">
      <span className="book-title">{title}</span>
      {author && (
        <div className="book-author-wrapper">
          <span className="by">by </span>
          <span className="book-author">{author}</span>
        </div>
      )}
    </li>
    {averageRating !== null && averageRating !== undefined && (
      <li className="book-rating-wrapper">
        <AverageRating averageRating={averageRating} />
      </li>
    )}
  </ul>
);

interface EmptyProps {
  object?: string;
}

export const Empty: React.FC<EmptyProps> = ({ object = 'books' }) => (
  <div className="empty empty-short">
    <div>Your club hasn&apos;t added any {object} yet!</div>
  </div>
);
