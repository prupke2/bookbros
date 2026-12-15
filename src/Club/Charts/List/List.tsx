import React from 'react';
import './List.scss';
import { AverageRating } from '../../../components/Components';
import Tooltip from '../../../Tooltip/Tooltip';
import type { BookRankingItem, UserRankingItem } from '../utils';

interface ListItemProps {
  item: UserRankingItem | BookRankingItem | { averageRating: number };
  type: 'user' | 'book' | 'rating';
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
  data: Array<UserRankingItem | BookRankingItem | { averageRating: number }>;
  title: string;
  tooltip?: string;
  type?: 'user' | 'book' | 'rating';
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
