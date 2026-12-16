import React, { Fragment, useMemo, useState } from 'react';
import {
  getHighestRatedBooks,
  getLowestRatedBooks,
  getMeanBookAverageRating,
  getUserAverageRatings,
  transformChartData,
} from './Charts/utils';
import {
  getMostAgreedBooks,
  getMostDivisiveBooks,
  getOwnPickBias,
} from './Charts/statsUtils';
import ScatterPlotChart from './Charts/ScatterPlotChart/ScatterPlotChart';
import List from './Charts/List/List';
import { Empty, Logo } from '../components/Components';
import './Charts/UserBookList/UserBookList.scss';
import ClubInsights from './ClubInsights/ClubInsights';
import RatingDistributionCard from './ClubInsights/RatingDistributionCard';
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

  const {
    transformedData,
    highestRatedBooks,
    lowestRatedBooks,
    mostDivisiveBooks,
    mostAgreedBooks,
    userAverageRatings,
    ownPickBias,
    meanBookAverageRating,
    memberNames,
  } = useMemo(() => {
    const transformed = transformChartData(books, ratings);
    const count = books.length >= 20 ? 10 : books.length > 5 ? 5 : books.length;
    const namesByKey = new Map<string, string>();
    for (const r of ratings) {
      const clean = r.memberName?.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!namesByKey.has(key)) namesByKey.set(key, clean);
    }
    return {
      transformedData: transformed,
      highestRatedBooks: getHighestRatedBooks(books, ratings, count),
      lowestRatedBooks: getLowestRatedBooks(books, ratings, count),
      mostDivisiveBooks: getMostDivisiveBooks(books, ratings, count),
      mostAgreedBooks: getMostAgreedBooks(books, ratings, count),
      userAverageRatings: getUserAverageRatings(transformed),
      ownPickBias: getOwnPickBias(books, ratings),
      meanBookAverageRating: getMeanBookAverageRating(books, ratings),
      memberNames: Array.from(namesByKey.values()).sort((a, b) =>
        a.localeCompare(b),
      ),
    };
  }, [books, ratings]);

  const numberOfBooks = books.length;
  const booksButNoRatings = books.length > 0 && transformedData.length === 0;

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
                {ratings.length > 0 && (
                  <div className="club-distribution-row">
                    <RatingDistributionCard
                      ratings={ratings}
                      memberNames={memberNames}
                    />
                  </div>
                )}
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
                  {mostDivisiveBooks.length > 0 && (
                    <List
                      data={mostDivisiveBooks}
                      title="Most Divisive Books"
                      tooltip="Books with the widest disagreement (standard deviation) across member ratings."
                      type="spread"
                    />
                  )}
                  {mostAgreedBooks.length > 1 && (
                    <List
                      data={mostAgreedBooks}
                      title="Most Agreed-Upon Books"
                      tooltip="Books with the closest agreement (lowest standard deviation) across member ratings."
                      type="spread"
                    />
                  )}
                  <List
                    data={userAverageRatings}
                    title="Highest Average Rating"
                    tooltip="Users whose selected books have the highest average rating."
                  />
                  {ownPickBias.length > 0 && (
                    <List
                      data={ownPickBias}
                      title="Own Pick Bias"
                      tooltip="Average difference between how a member rated their own picks and what the rest of the club gave those same books."
                      type="bias"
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
