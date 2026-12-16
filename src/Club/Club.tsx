import React, { Fragment, useState } from 'react';
import {
  getHighestOwnBookRatings,
  getHighestRatedBooks,
  getLowestRatedBooks,
  getMeanBookAverageRating,
  getMeanOfListOfFloats,
  getUserAverageRatings,
  transformChartData,
} from './Charts/utils';
import ScatterPlotChart from './Charts/ScatterPlotChart/ScatterPlotChart';
import List from './Charts/List/List';
import { Empty, Logo } from '../components/Components';
import './Charts/UserBookList/UserBookList.scss';
import ClubInsights from './ClubInsights/ClubInsights';
import './Club.scss';
import type { Book, Club as ClubType, Rating } from '../types';
import { DEFAULT_CLUB_ID } from '../constants';

interface ClubProps {
  brand: string;
  club: ClubType;
  books: Book[];
  ratings: Rating[];
}

const Club: React.FC<ClubProps> = ({
  brand,
  club,
  books,
  ratings,
}) => {
  const [copied, setCopied] = useState(false);

  const transformedData = transformChartData(books, ratings);
  const numberOfBooks = books.length;
  const listCount =
    numberOfBooks >= 20 ? 10 : numberOfBooks > 5 ? 5 : numberOfBooks;
  const highestRatedBooks = getHighestRatedBooks(books, ratings, listCount);
  const lowestRatedBooks = getLowestRatedBooks(books, ratings, listCount);
  const usersWithRatedBooks = transformedData.map((item) => item.id);
  const userAverageRatings = getUserAverageRatings(transformedData);
  const highestOwnBookRatings = getHighestOwnBookRatings(
    usersWithRatedBooks,
    books,
    ratings,
  );
  const meanBookAverageRating = getMeanBookAverageRating(books, ratings);
  const booksButNoRatings = books.length > 0 && transformedData.length === 0;
  const meanRating = getMeanOfListOfFloats(ratings.map((rating) => rating.score));

  const copyShareUrl = async () => {
    const shareUrl = `${window.location.origin}/?club_id=${encodeURIComponent(club.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="club-page">
      {!books.length ? (
        <Fragment>
          <Logo brand={brand} />
          <Empty />
        </Fragment>
      ) : (
        <Fragment>
          {booksButNoRatings ? (
            <Fragment>
              <Logo brand={brand} />
              <Empty object="ratings" />
            </Fragment>
          ) : (
            <Fragment>
              <ScatterPlotChart
                data={transformedData}
                mean={meanBookAverageRating}
              />
              <div className="club-lists-section">
                <div className="club-average-card-row">
                  <List
                    data={[{ averageRating: meanRating }]}
                    title="Average Rating Given"
                    tooltip="The average of all ratings given in this club."
                    type="rating"
                  />
                </div>
                <div className="club-lists-grid">
                  <List
                    data={highestRatedBooks}
                    title="Highest Rated Books"
                    tooltip="Books with the highest average rating."
                    type="book"
                  />
                  {numberOfBooks > 5 && (
                    <List
                      data={lowestRatedBooks}
                      title="Lowest Rated Books"
                      tooltip="Books with the lowest average rating."
                      type="book"
                    />
                  )}
                  <List
                    data={userAverageRatings}
                    title="Highest Average Rating"
                    tooltip="Users whose selected books have the highest average rating."
                  />
                  {highestOwnBookRatings && (
                    <List
                      data={highestOwnBookRatings}
                      title="Highest Own Book Ratings"
                      tooltip="Users who gave the highest ratings for their own books."
                    />
                  )}
                </div>
              </div>
            </Fragment>
          )}
          <ClubInsights books={books} ratings={ratings} />
        </Fragment>
      )}
      {club.id === DEFAULT_CLUB_ID ? undefined : (
        <>
          <div className="club-footer-controls">
            <p className="opaque-background">
              Club: <strong>{club.name}</strong> (<code>{club.id}</code>)
            </p>
            <button
              type="button"
              className="rounded-link small-link"
              onClick={() => void copyShareUrl()}
            >
              {copied ? 'Link copied!' : 'Copy club invite link'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Club;
