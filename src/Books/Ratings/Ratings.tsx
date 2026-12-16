import React from 'react';
import './Ratings.scss';
import Tooltip from '../../Tooltip/Tooltip';
import type { Rating } from '../../types';

interface RatingsProps {
  averageRatingState: number;
  bookRatings: Rating[];
}

const Ratings: React.FC<RatingsProps> = ({
  averageRatingState,
  bookRatings,
}) => (
  <>
    <ul className="ratings">
      {bookRatings.length === 0 && (
        <li>
          <em>No ratings yet</em>
        </li>
      )}
      {bookRatings.map((rating, i) => (
        <li key={rating.id || i} className="rating">
          <span className="name opaque-background">{rating.memberName}</span>:
          <span className={`rating-number rating-${Math.floor(rating.score)}`}>
            {rating.score}
          </span>
          {rating.didNotFinish && (
            <span className="dnf-tag" title="Did not finish">
              DNF
            </span>
          )}
          {rating.feedback && (
            <Tooltip content={rating.feedback} emoji="💬" />
          )}
        </li>
      ))}
    </ul>
    {bookRatings.length > 0 && (
      <div className="average-rating">
        <div className="average-rating-text">Average rating:</div>
        <p
          className={`rating-number average-rating-number rating-${Math.floor(averageRatingState)}`}
        >
          {averageRatingState.toFixed(2)}
        </p>
      </div>
    )}
  </>
);

export default Ratings;
