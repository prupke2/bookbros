import React from 'react';
import './List.scss';
import { AverageRating } from '../../../components/Components';
import Tooltip from '../../../Tooltip/Tooltip';
import type { BookRankingItem, UserRankingItem } from '../utils';
import type { BookSpreadItem, OwnPickBiasItem } from '../statsUtils';

type ListDatum =
  | UserRankingItem
  | BookRankingItem
  | BookSpreadItem
  | OwnPickBiasItem
  | { averageRating: number };

type ListType = 'user' | 'book' | 'rating' | 'spread' | 'bias';

const formatSigned = (value: number): string =>
  value > 0 ? `+${value.toFixed(2)}` : value.toFixed(2);

const formatScoreShort = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

interface ListItemProps {
  item: ListDatum;
  type: ListType;
}

const ListItem: React.FC<ListItemProps> = ({ item, type }) => {
  if (type === 'user') {
    const userItem = item as UserRankingItem;
    return (
      <li className="list-row list-row--user">
        <span className="name opaque-background">{userItem.name}</span>
        <AverageRating averageRating={userItem.averageRating} />
      </li>
    );
  }
  if (type === 'bias') {
    const biasItem = item as OwnPickBiasItem;
    const toneClass =
      biasItem.bias === null
        ? 'delta-badge--neutral'
        : biasItem.bias > 0.05
          ? 'delta-badge--pos'
          : biasItem.bias < -0.05
            ? 'delta-badge--neg'
            : 'delta-badge--neutral';

    return (
      <li className="list-row list-row--bias">
        <div className="list-user-info">
          <span className="name opaque-background">{biasItem.name}</span>
          {biasItem.ownAvg !== null && biasItem.othersAvg !== null ? (
            <div className="list-row-subtext">
              Own {biasItem.ownAvg.toFixed(2)} vs club {biasItem.othersAvg.toFixed(2)} (
              {biasItem.sampleCount})
            </div>
          ) : (
            <div className="list-row-subtext">No rated picks with club scores</div>
          )}
        </div>
        <span className={`delta-badge ${toneClass}`}>
          {biasItem.bias !== null ? formatSigned(biasItem.bias) : 'N/A'}
        </span>
      </li>
    );
  }
  if (type === 'spread') {
    const spreadItem = item as BookSpreadItem;
    return (
      <li className="list-row list-row--book list-row--spread">
        <div className="list-book-info">
          <span className="book-title">{spreadItem.title}</span>
          {spreadItem.author && (
            <div className="book-author-wrapper">
              <span className="by">by </span>
              <span className="book-author">{spreadItem.author}</span>
            </div>
          )}
          <div className="list-row-subtext">
            Range {formatScoreShort(spreadItem.minScore)}–{formatScoreShort(spreadItem.maxScore)} · avg{' '}
            {spreadItem.averageRating.toFixed(2)} ({spreadItem.ratingCount})
          </div>
        </div>
        <div className="list-book-rating">
          <span className="spread-badge">±{spreadItem.stdDev.toFixed(2)}</span>
        </div>
      </li>
    );
  }
  if (type === 'book') {
    const bookItem = item as BookRankingItem;
    return (
      <li className="list-row list-row--book">
        <div className="list-book-info">
          <span className="book-title">{bookItem.title}</span>
          {bookItem.author && (
            <div className="book-author-wrapper">
              <span className="by">by </span>
              <span className="book-author">{bookItem.author}</span>
            </div>
          )}
        </div>
        <div className="list-book-rating">
          <AverageRating averageRating={bookItem.averageRating} />
        </div>
      </li>
    );
  }
  const ratingItem = item as { averageRating: number };
  return (
    <li className="list-row list-row--single">
      <AverageRating averageRating={ratingItem.averageRating} />
    </li>
  );
};

interface ListProps {
  data: ListDatum[];
  title: string;
  tooltip?: string;
  type?: ListType;
}

const List: React.FC<ListProps> = ({ data, title, tooltip, type = 'user' }) => (
  <div className={`list-wrapper list-wrapper--${type}`}>
    <div className="list-card-header">
      <h4>{title}</h4>
      {tooltip ? <Tooltip content={tooltip} /> : null}
    </div>
    <ul className={`list list--${type}`}>
      {data?.map((item, i) => (
        <ListItem key={i} item={item} type={type} />
      ))}
    </ul>
  </div>
);

export default List;
