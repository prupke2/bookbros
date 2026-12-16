import React, { useState } from 'react';
import { AverageRating } from '../../components/Components';
import Tooltip from '../../Tooltip/Tooltip';
import {
  getLibraryMetadataInsights,
  getMemberParticipationStats,
  type MetadataBreakdownItem,
} from '../Charts/utils';
import type { Book, Rating } from '../../types';
import './ClubInsights.scss';

interface ClubInsightsProps {
  books: Book[];
  ratings: Rating[];
}

const BreakdownCard: React.FC<{
  title: string;
  items: MetadataBreakdownItem[];
}> = ({ title, items }) => {
  const maxCount = Math.max(1, ...items.map((item) => item.count));

  return (
    <div className="insight-card">
      <h4>{title}</h4>
      <ul className="breakdown-list">
        {items.map((item) => (
          <li key={item.label} className="breakdown-row">
            <div className="breakdown-row-top">
              <span className="breakdown-label">{item.label}</span>
              <span className="breakdown-meta">
                <span className="breakdown-count">
                  {item.count} {item.count === 1 ? 'book' : 'books'} ({item.pct}%)
                </span>
                <AverageRating averageRating={item.avgRating} />
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.max(4, Math.round((item.count / maxCount) * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ClubInsights: React.FC<ClubInsightsProps> = ({ books, ratings }) => {
  const [expandedMembers, setExpandedMembers] = useState<Record<string, boolean>>({});
  const memberStats = getMemberParticipationStats(books, ratings);
  const metadata = getLibraryMetadataInsights(books, ratings);
  const avgRatingsPerBook = books.length
    ? (ratings.length / books.length).toFixed(1)
    : '0.0';

  const toggleMemberBooks = (memberName: string) => {
    setExpandedMembers((prev) => ({
      ...prev,
      [memberName]: !prev[memberName],
    }));
  };

  return (
    <div className="club-insights-container">
      {/* Member Participation */}
      <section className="club-insight-section">
        <div className="list-title-wrapper">
          <h3>Member Participation</h3>
          <Tooltip content="Books picked, ratings submitted, notes written, average scores, average publish year, and percentage of picks by female authors per member." />
        </div>

        <div className="insight-summary-grid">
          <div className="insight-stat-box">
            <span className="stat-label">Books</span>
            <span className="stat-value">{metadata.totalBooks}</span>
          </div>
          <div className="insight-stat-box">
            <span className="stat-label">Ratings</span>
            <span className="stat-value">{metadata.totalRatings}</span>
          </div>
          <div className="insight-stat-box">
            <span className="stat-label">Active Members</span>
            <span className="stat-value">{memberStats.length}</span>
          </div>
          <div className="insight-stat-box">
            <span className="stat-label">Ratings / Book</span>
            <span className="stat-value">{avgRatingsPerBook}</span>
          </div>
        </div>

        <div className="participation-grid">
          {memberStats.map((member) => {
            const isExpanded = Boolean(expandedMembers[member.name]);

            return (
              <div key={member.name} className="insight-card participation-card">
                <div className="participation-header">
                  <span className="big-name">
                    <span className="name">{member.name}</span>
                  </span>
                  <span className="participation-badge">
                    {member.participationPct}% rated
                  </span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.max(3, member.participationPct)}%` }}
                  />
                </div>

                <div className="participation-metrics">
                  <div className="metric-item">
                    <span className="metric-label">Picked</span>
                    <span className="metric-value">{member.booksPicked}</span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Rated</span>
                    <span className="metric-value">
                      {member.ratingsGiven}/{metadata.totalBooks}
                    </span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Notes</span>
                    <span className="metric-value">{member.notesWritten}</span>
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Avg Given</span>
                    <AverageRating averageRating={member.avgScoreGiven} />
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Avg Pick</span>
                    <AverageRating averageRating={member.avgPickScore} />
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Avg Pub Year</span>
                    <span className="metric-value">
                      {member.avgPublishYear !== null ? member.avgPublishYear : 'N/A'}
                    </span>
                  </div>
                  <div className="metric-item metric-item--centered">
                    <span className="metric-label">Female Authors</span>
                    <span className="metric-value">
                      {member.femaleAuthorPct !== null ? `${member.femaleAuthorPct}%` : 'N/A'}
                    </span>
                  </div>
                </div>

                {member.pickedBooksList.length > 0 && (
                  <div className="member-books-section">
                    <button
                      type="button"
                      className="see-all-books-toggle"
                      onClick={() => toggleMemberBooks(member.name)}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? 'Hide books ▲' : 'See all books ▼'}
                    </button>

                    {isExpanded && (
                      <div className="member-picked-books">
                        {member.pickedBooksList.map((b) => (
                          <div key={b.id} className="member-picked-book-row">
                            <div className="member-picked-book-info">
                              <span className="book-title">{b.title}</span>
                              {b.author && (
                                <div className="book-author-wrapper">
                                  <span className="by">by </span>
                                  <span className="book-author">{b.author}</span>
                                </div>
                              )}
                            </div>
                            <div className="member-picked-book-rating">
                              <AverageRating averageRating={b.averageRating} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Library & Metadata Insights */}
      <section className="club-insight-section">
        <div className="list-title-wrapper">
          <h3>Library &amp; Metadata Insights</h3>
          <Tooltip content="Breakdowns across genres, author gender, country of origin, languages, and publication decades." />
        </div>

        <div className="insights-cards-grid">
          <BreakdownCard title="Genres" items={metadata.genres} />
          <BreakdownCard title="Author Gender" items={metadata.authorGenders} />
          <BreakdownCard title="Country of Origin" items={metadata.countries} />
          <BreakdownCard title="Languages" items={metadata.languages} />
          <BreakdownCard title="Publication Decades" items={metadata.decades} />
        </div>
      </section>
    </div>
  );
};

export default ClubInsights;
