import React, { useMemo, useState } from 'react';
import { AverageRating } from '../../components/Components';
import Tooltip from '../../Tooltip/Tooltip';
import {
  getLibraryMetadataInsights,
  getMemberParticipationStats,
  type MetadataBreakdownItem,
  type ScatterSeries,
} from '../Charts/utils';
import {
  getAwardsLeaderboard,
  getBiggestHotTakes,
  getClubTrends,
  getContrarianScores,
  getDnfStats,
  getEnrichedMemberStats,
  getFanClubStats,
  getRepeatAuthors,
  getTastePairs,
  type CountedLabel,
} from '../Charts/statsUtils';
import ClubTrendsChart from './ClubTrendsChart';
import ClubWorldMap from './ClubWorldMap';
import RatingDistributionCard from './RatingDistributionCard';
import type { Book, Rating } from '../../types';
import './ClubInsights.scss';

interface ClubInsightsProps {
  books: Book[];
  ratings: Rating[];
  memberNames: string[];
  scatterData: ScatterSeries[];
  scatterMean: string;
}

const formatSigned = (value: number): string =>
  value > 0 ? `+${value.toFixed(2)}` : value.toFixed(2);

const formatScoreShort = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

const formatGenderAvgPair = (
  female: number | null,
  male: number | null,
): string => {
  if (female === null && male === null) return 'N/A';
  const f = female !== null ? female.toFixed(1) : '—';
  const m = male !== null ? male.toFixed(1) : '—';
  return `${f} / ${m}`;
};

const formatCountedList = (
  items: CountedLabel[],
  emptyLabel: string,
): string => {
  if (items.length === 0) return emptyLabel;
  return items
    .map((item) => (item.count > 1 ? `${item.label} (${item.count})` : item.label))
    .join(', ');
};

const formatPickTypeTooltip = (
  rereadTitles: string[],
  blindPickTitles: string[],
): string => {
  const parts: string[] = [];
  if (rereadTitles.length > 0) {
    parts.push(`Rereads (${rereadTitles.length}): ${rereadTitles.join(', ')}`);
  }
  if (blindPickTitles.length > 0) {
    parts.push(
      `Blind picks (${blindPickTitles.length}): ${blindPickTitles.join(', ')}`,
    );
  }
  if (parts.length === 0) {
    return "Tagged rereads vs. blind picks among this member's selections. None tagged yet.";
  }
  return parts.join(' · ');
};

const BreakdownCard: React.FC<{
  title: string;
  items: MetadataBreakdownItem[];
  tooltip?: string;
  subtitle?: string;
  emptyMessage?: string;
}> = ({ title, items, tooltip, subtitle, emptyMessage }) => {
  return (
    <div className="insight-card">
      {tooltip ? (
        <div className="card-header-with-tooltip">
          <h4>{title}</h4>
          <Tooltip content={tooltip} />
        </div>
      ) : (
        <h4>{title}</h4>
      )}
      {subtitle && <div className="breakdown-subtitle">{subtitle}</div>}
      {items.length === 0 && emptyMessage ? (
        <div className="stats-empty-note">{emptyMessage}</div>
      ) : (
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
                  style={{
                    width: `${Math.min(100, Math.max(item.count > 0 ? 1 : 0, item.pct))}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const ClubInsights: React.FC<ClubInsightsProps> = ({
  books,
  ratings,
  memberNames,
  scatterData,
  scatterMean,
}) => {
  const [expandedMembers, setExpandedMembers] = useState<Record<string, boolean>>({});

  const {
    memberStats,
    enrichedMembers,
    metadata,
    tastePairs,
    contrarians,
    hotTakes,
    fanClub,
    trends,
    repeatAuthors,
    awardsLeaderboard,
    dnfStats,
  } = useMemo(() => {
    const baseMembers = getMemberParticipationStats(books, ratings);
    const pairs = getTastePairs(books, ratings);
    const fans = getFanClubStats(books, ratings);
    const enriched = getEnrichedMemberStats(baseMembers, books, ratings, fans, pairs);

    return {
      memberStats: baseMembers,
      enrichedMembers: enriched,
      metadata: getLibraryMetadataInsights(books, ratings),
      tastePairs: pairs,
      contrarians: getContrarianScores(books, ratings),
      hotTakes: getBiggestHotTakes(books, ratings, 12),
      fanClub: fans,
      trends: getClubTrends(books, ratings),
      repeatAuthors: getRepeatAuthors(books, ratings),
      awardsLeaderboard: getAwardsLeaderboard(books, ratings),
      dnfStats: getDnfStats(books, ratings),
    };
  }, [books, ratings]);

  const avgRatingsPerBook = books.length
    ? (ratings.length / books.length).toFixed(1)
    : '0.0';

  const hasDynamics =
    ratings.length > 0 &&
    (tastePairs.twins.length > 0 ||
      contrarians.length > 0 ||
      hotTakes.length > 0 ||
      fanClub.length > 0 ||
      dnfStats.totalDnfs > 0);

  const toggleMemberBooks = (memberName: string) => {
    setExpandedMembers((prev) => ({
      ...prev,
      [memberName]: !prev[memberName],
    }));
  };

  return (
    <div className="club-insights-container">
      {ratings.length > 0 && (
        <div className="club-distribution-row">
          <RatingDistributionCard
            ratings={ratings}
            memberNames={memberNames}
          />
        </div>
      )}

      {/* Member Participation */}
      <section className="club-insight-section">
        <div className="list-title-wrapper">
          <h3>Member Participation</h3>
          <Tooltip content="Activity, best & worst picks, diversity & taste stats, favourite picker, biggest fan, and book twin/rival per member." />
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
          {enrichedMembers.map((entry) => {
            const member = entry.base;
            const isExpanded = Boolean(expandedMembers[member.name]);
            const hasSocialMatches =
              entry.favoritePicker ||
              entry.biggestFan ||
              entry.bookTwin ||
              entry.bookRival;

            return (
              <div key={member.name} className="insight-card participation-card">
                <div className="participation-header">
                  <span className="big-name">
                    <span className="name">{member.name}</span>
                  </span>
                  <div className="participation-badges">
                    {entry.dnfCount > 0 && (
                      <span className="dnf-member-badge">
                        {entry.dnfCount} DNF
                        <Tooltip
                          content={`Did not finish: ${entry.dnfTitles.join(', ')}`}
                        />
                      </span>
                    )}
                    <span className="participation-badge">
                      {member.participationPct}% rated
                    </span>
                  </div>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, member.participationPct))}%`,
                    }}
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
                    <div className="metric-label-row">
                      <span className="metric-label">Avg Given</span>
                      <Tooltip content="Average rating this member has given across all books they have rated." />
                    </div>
                    <AverageRating averageRating={member.avgScoreGiven} />
                  </div>
                  <div className="metric-item">
                    <div className="metric-label-row">
                      <span className="metric-label">Avg Pick</span>
                      <Tooltip content="Average club rating received by the books this member has picked." />
                    </div>
                    <AverageRating averageRating={member.avgPickScore} />
                  </div>
                  <div className="metric-item">
                    <span className="metric-label">Avg Pub Year</span>
                    <span className="metric-value">
                      {member.avgPublishYear !== null ? member.avgPublishYear : 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Best & Worst Pick */}
                {entry.bestPick && (
                  <div className="member-subsection">
                    <div className="member-subsection-title">Best &amp; Worst Pick</div>
                    <div className="pick-highlights">
                      <div className="pick-highlight-row">
                        <span className="pick-tag pick-tag--best">Best</span>
                        <span className="pick-title" title={entry.bestPick.title}>
                          {entry.bestPick.title}
                        </span>
                        <AverageRating averageRating={entry.bestPick.averageRating} />
                      </div>
                      {entry.worstPick && (
                        <div className="pick-highlight-row">
                          <span className="pick-tag pick-tag--worst">Worst</span>
                          <span className="pick-title" title={entry.worstPick.title}>
                            {entry.worstPick.title}
                          </span>
                          <AverageRating averageRating={entry.worstPick.averageRating} />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Per-Member Diversity & Taste */}
                <div className="member-subsection">
                  <div className="member-subsection-title">Diversity &amp; Taste</div>
                  <div className="participation-metrics participation-metrics--compact">
                    <div className="metric-item">
                      <span className="metric-label">Female Authors</span>
                      <span className="metric-value">
                        {member.femaleAuthorPct !== null
                          ? `${member.femaleAuthorPct}%`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Non-English</span>
                        <Tooltip
                          content={formatCountedList(
                            entry.nonEnglishLanguagesList,
                            entry.nonEnglishPct === null
                              ? 'No language metadata yet.'
                              : 'None — all picks are in English.',
                          )}
                        />
                      </div>
                      <span className="metric-value">
                        {entry.nonEnglishPct !== null
                          ? `${entry.nonEnglishPct}%`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Countries</span>
                        <Tooltip
                          content={formatCountedList(
                            entry.countriesList,
                            'No countries recorded yet.',
                          )}
                        />
                      </div>
                      <span className="metric-value">{entry.uniqueCountries}</span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Genres</span>
                        <Tooltip
                          content={formatCountedList(
                            entry.genresList,
                            'No genres recorded yet.',
                          )}
                        />
                      </div>
                      <span className="metric-value">{entry.uniqueGenres}</span>
                    </div>
                    <div className="metric-item">
                      <span className="metric-label">Top Genre</span>
                      <span
                        className="metric-value metric-value--text"
                        title={entry.topGenre ?? undefined}
                      >
                        {entry.topGenre ?? 'N/A'}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">F / M Avg Given</span>
                        <Tooltip content="Average rating this member gave to books by female authors vs. male authors." />
                      </div>
                      <span className="metric-value metric-value--text">
                        {formatGenderAvgPair(entry.avgGivenFemale, entry.avgGivenMale)}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Award Winners</span>
                        <Tooltip
                          content={
                            entry.awardWinnersPct === null
                              ? 'No picks yet.'
                              : entry.awardWinnerTitles.length > 0
                                ? `${entry.awardWinnerTitles.length} of ${member.booksPicked} picks: ${entry.awardWinnerTitles.join(', ')}`
                                : 'None — no recorded award wins among their picks.'
                          }
                        />
                      </div>
                      <span className="metric-value">
                        {entry.awardWinnersPct !== null
                          ? `${entry.awardWinnersPct}%`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Debut Novels</span>
                        <Tooltip
                          content={
                            entry.debutNovelsPct === null
                              ? 'No debut novel metadata yet.'
                              : entry.debutNovelTitles.length > 0
                                ? `${entry.debutNovelTitles.length} of ${entry.debutKnownCount} picks: ${entry.debutNovelTitles.join(', ')}`
                                : 'None — no debut novel picks yet.'
                          }
                        />
                      </div>
                      <span className="metric-value">
                        {entry.debutNovelsPct !== null
                          ? `${entry.debutNovelsPct}%`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label-row">
                        <span className="metric-label">Reread / Blind</span>
                        <Tooltip
                          content={formatPickTypeTooltip(
                            entry.rereadTitles,
                            entry.blindPickTitles,
                          )}
                        />
                      </div>
                      <span className="metric-value metric-value--text">
                        {entry.rereadCount > 0 || entry.blindPickCount > 0
                          ? `${entry.rereadCount} / ${entry.blindPickCount}`
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Fan Club & Taste Match */}
                {hasSocialMatches && (
                  <div className="member-subsection">
                    <div className="member-subsection-title">
                      Fan Club &amp; Taste Match
                    </div>
                    <div className="member-match-grid">
                      <div className="member-match-cell">
                        <div className="metric-label-row">
                          <span className="metric-label">Favourite Picker</span>
                          <Tooltip content="The other member whose picks this member rates highest on average (prefers 2+ rated picks, excluding their own)." />
                        </div>
                        {entry.favoritePicker ? (
                          <div className="member-match-value">
                            <span className="name opaque-background">
                              {entry.favoritePicker.name}
                            </span>
                            <span className="member-match-meta">
                              {entry.favoritePicker.avgScore.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="member-match-empty">N/A</span>
                        )}
                      </div>
                      <div className="member-match-cell">
                        <div className="metric-label-row">
                          <span className="metric-label">Biggest Fan</span>
                          <Tooltip content="The other member who rates this member's picks highest on average (prefers 2+ rated picks, excluding their own)." />
                        </div>
                        {entry.biggestFan ? (
                          <div className="member-match-value">
                            <span className="name opaque-background">
                              {entry.biggestFan.name}
                            </span>
                            <span className="member-match-meta">
                              {entry.biggestFan.avgScore.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="member-match-empty">N/A</span>
                        )}
                      </div>
                      <div className="member-match-cell">
                        <div className="metric-label-row">
                          <span className="metric-label">Book Twin</span>
                          <Tooltip
                            content={`Closest-rating member across at least ${tastePairs.minShared} shared rated ${tastePairs.minShared === 1 ? 'book' : 'books'} (smallest average score gap).`}
                          />
                        </div>
                        {entry.bookTwin ? (
                          <div className="member-match-value">
                            <span className="name opaque-background">
                              {entry.bookTwin.name}
                            </span>
                            <span className="member-match-meta">
                              ±{entry.bookTwin.avgDiff.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="member-match-empty">N/A</span>
                        )}
                      </div>
                      <div className="member-match-cell">
                        <div className="metric-label-row">
                          <span className="metric-label">Book Rival</span>
                          <Tooltip
                            content={`Furthest-apart member across at least ${tastePairs.minShared} shared rated ${tastePairs.minShared === 1 ? 'book' : 'books'} (largest average score gap).`}
                          />
                        </div>
                        {entry.bookRival ? (
                          <div className="member-match-value">
                            <span className="name opaque-background">
                              {entry.bookRival.name}
                            </span>
                            <span className="member-match-meta">
                              ±{entry.bookRival.avgDiff.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="member-match-empty">N/A</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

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

      {/* Taste & Dynamics */}
      {hasDynamics && (
        <section className="club-insight-section">
          <div className="list-title-wrapper">
            <h3>Taste &amp; Dynamics</h3>
            <Tooltip content="Who agrees most and least, biggest contrarians, standout hot takes, and favourite pickers across the club." />
          </div>

          <div className="insights-two-col-grid">
            {tastePairs.twins.length > 0 && (
              <div className="insight-card">
                <div className="card-header-with-tooltip">
                  <h4>Book Twins</h4>
                  <Tooltip
                    content={`Closest-rating member pairs across at least ${tastePairs.minShared} shared rated ${tastePairs.minShared === 1 ? 'book' : 'books'} (lowest average score gap).`}
                  />
                </div>
                <div className="stats-scroll-list">
                  {tastePairs.twins.map((pair) => (
                    <div
                      key={`${pair.memberA}-${pair.memberB}`}
                      className="stats-row"
                    >
                      <div className="stats-row-main">
                        <div className="pair-names">
                          <span className="name opaque-background">
                            {pair.memberA}
                          </span>
                          <span className="pair-connector">&amp;</span>
                          <span className="name opaque-background">
                            {pair.memberB}
                          </span>
                        </div>
                        <div className="stats-row-sub">
                          {pair.similarityPct}% match · {pair.sharedCount}{' '}
                          {pair.sharedCount === 1 ? 'shared book' : 'shared books'}
                        </div>
                      </div>
                      <span className="delta-badge delta-badge--pos">
                        ±{pair.avgDiff.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tastePairs.rivals.length > 1 && (
              <div className="insight-card">
                <div className="card-header-with-tooltip">
                  <h4>Book Rivals</h4>
                  <Tooltip
                    content={`Furthest-apart member pairs across at least ${tastePairs.minShared} shared rated ${tastePairs.minShared === 1 ? 'book' : 'books'} (largest average score gap).`}
                  />
                </div>
                <div className="stats-scroll-list">
                  {tastePairs.rivals.map((pair) => (
                    <div
                      key={`${pair.memberA}-${pair.memberB}`}
                      className="stats-row"
                    >
                      <div className="stats-row-main">
                        <div className="pair-names">
                          <span className="name opaque-background">
                            {pair.memberA}
                          </span>
                          <span className="pair-connector">vs</span>
                          <span className="name opaque-background">
                            {pair.memberB}
                          </span>
                        </div>
                        <div className="stats-row-sub">
                          {pair.similarityPct}% match · {pair.sharedCount}{' '}
                          {pair.sharedCount === 1 ? 'shared book' : 'shared books'}
                        </div>
                      </div>
                      <span className="delta-badge delta-badge--neg">
                        ±{pair.avgDiff.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {contrarians.length > 0 && (
              <div className="insight-card">
                <div className="card-header-with-tooltip">
                  <h4>Contrarian Score</h4>
                  <Tooltip content="Average distance between a member's score and everyone else's average on the same book. Higher means they buck the consensus more often." />
                </div>
                <div className="stats-scroll-list">
                  {contrarians.map((item) => {
                    const lean =
                      Math.abs(item.meanSignedDiff) < 0.05
                        ? 'Balanced vs club'
                        : `Leans ${formatSigned(item.meanSignedDiff)} vs club`;
                    return (
                      <div key={item.name} className="stats-row">
                        <div className="stats-row-main">
                          <span className="name opaque-background">{item.name}</span>
                          <div className="stats-row-sub">
                            {lean} · {item.sampleCount}{' '}
                            {item.sampleCount === 1 ? 'book' : 'books'}
                          </div>
                        </div>
                        <span className="spread-badge">
                          ±{item.avgAbsDiff.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {hotTakes.length > 0 && (
              <div className="insight-card">
                <div className="card-header-with-tooltip">
                  <h4>Biggest Hot Takes</h4>
                  <Tooltip content="Single largest individual rating gaps compared to the rest of the club's average on the same book." />
                </div>
                <div className="stats-scroll-list">
                  {hotTakes.map((take) => (
                    <div key={take.id} className="stats-row hot-take-row">
                      <div className="stats-row-main">
                        <div className="hot-take-top">
                          <span className="name opaque-background">
                            {take.memberName}
                          </span>
                          <span className="hot-take-on">on</span>
                          <span className="hot-take-book">{take.bookTitle}</span>
                          {take.feedback && (
                            <Tooltip content={take.feedback} emoji="💬" />
                          )}
                        </div>
                        <div className="stats-row-sub">
                          Gave {formatScoreShort(take.score)} vs{' '}
                          {take.othersAvg.toFixed(2)} club avg
                        </div>
                      </div>
                      <span
                        className={`delta-badge ${take.diff > 0 ? 'delta-badge--pos' : 'delta-badge--neg'}`}
                      >
                        {formatSigned(take.diff)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {fanClub.length > 0 && (
            <div className="insight-card full-width-card">
              <div className="card-header-with-tooltip">
                <h4>Favourite Picker (&ldquo;Fan Club&rdquo;)</h4>
                <Tooltip content="Who each member rates highest when picking books, and who rates each member's picks highest (prefers 2+ rated picks, excluding own picks)." />
              </div>
              <div className="fan-club-list">
                <div className="fan-club-row fan-club-row--header" aria-hidden="true">
                  <div>Member</div>
                  <div>Favourite Picker</div>
                  <div>Biggest Fan</div>
                </div>
                {fanClub.map((entry) => (
                  <div key={entry.name} className="fan-club-row">
                    <div className="fan-club-member">
                      <span className="name opaque-background">{entry.name}</span>
                    </div>
                    <div className="fan-club-cell">
                      <span className="fan-club-mobile-label">Favourite Picker:</span>
                      {entry.favoritePicker ? (
                        <div className="fan-club-relation">
                          <span className="name opaque-background">
                            {entry.favoritePicker.name}
                          </span>
                          <AverageRating
                            averageRating={entry.favoritePicker.avgScore}
                          />
                          <span className="fan-club-count">
                            ({entry.favoritePicker.count})
                          </span>
                        </div>
                      ) : (
                        <span className="member-match-empty">N/A</span>
                      )}
                    </div>
                    <div className="fan-club-cell">
                      <span className="fan-club-mobile-label">Biggest Fan:</span>
                      {entry.biggestFan ? (
                        <div className="fan-club-relation">
                          <span className="name opaque-background">
                            {entry.biggestFan.name}
                          </span>
                          <AverageRating averageRating={entry.biggestFan.avgScore} />
                          <span className="fan-club-count">
                            ({entry.biggestFan.count})
                          </span>
                        </div>
                      ) : (
                        <span className="member-match-empty">N/A</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="insight-card full-width-card dnf-card">
            <div className="card-header-with-tooltip">
              <h4>Did Not Finish (DNF)</h4>
              <Tooltip content='Tracks ratings marked as "Did not finish", comparing completion rate and average scores for finished vs. unfinished reads.' />
            </div>
            {dnfStats.totalDnfs === 0 ? (
              <div className="stats-empty-note">
                No unfinished books recorded yet — tick &ldquo;Did not finish&rdquo; on a
                rating to track DNF stats.
              </div>
            ) : (
              <>
                <div className="dnf-summary-strip">
                  <div className="dnf-summary-item">
                    <span className="dnf-summary-label">Completion Rate</span>
                    <span className="dnf-summary-value">
                      {dnfStats.completionRatePct !== null
                        ? `${dnfStats.completionRatePct}%`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="dnf-summary-item">
                    <span className="dnf-summary-label">Total DNFs</span>
                    <span className="dnf-summary-value">{dnfStats.totalDnfs}</span>
                  </div>
                  <div className="dnf-summary-item">
                    <span className="dnf-summary-label">Finished / DNF Avg</span>
                    <span className="dnf-summary-value">
                      {formatGenderAvgPair(dnfStats.finishedAvg, dnfStats.dnfAvg)}
                    </span>
                  </div>
                </div>
                <div className="dnf-columns">
                  <div className="dnf-column">
                    <div className="dnf-column-title">Most DNF&rsquo;d Books</div>
                    <div className="stats-scroll-list">
                      {dnfStats.byBook.map((item) => (
                        <div key={item.id} className="stats-row">
                          <div className="stats-row-main">
                            <div className="repeat-label">
                              {item.title}{' '}
                              <span className="repeat-count">
                                ({item.dnfCount}/{item.ratingCount} · {item.dnfPct}%)
                              </span>
                            </div>
                            <div className="repeat-titles">
                              {item.members.join(', ')}
                            </div>
                          </div>
                          <div className="stats-row-right">
                            <AverageRating averageRating={item.averageRating} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="dnf-column">
                    <div className="dnf-column-title">DNFs by Member</div>
                    <div className="stats-scroll-list">
                      {dnfStats.byMember.map((item) => (
                        <div key={item.name} className="stats-row">
                          <div className="stats-row-main">
                            <span className="name opaque-background">{item.name}</span>
                            <div className="repeat-titles">
                              {item.titles.join(' · ')}
                            </div>
                          </div>
                          <span className="dnf-count-badge">
                            {item.dnfCount} ({item.dnfPct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Library & Metadata Insights */}
      <section className="club-insight-section">
        <div className="list-title-wrapper">
          <h3>Library &amp; Metadata Insights</h3>
          <Tooltip content="World map and breakdowns across genres, author gender, awards, debut novels, reread vs. blind picks, country of origin, languages, and publication decades." />
        </div>

        <ClubWorldMap books={books} ratings={ratings} />

        <div className="insights-cards-grid">
          <BreakdownCard title="Genres" items={metadata.genres} />
          <BreakdownCard title="Author Gender" items={metadata.authorGenders} />
          <BreakdownCard
            title="Award Winners"
            items={metadata.awardStatus}
            tooltip="Compares books with at least one recorded literary award win against books without recorded awards, alongside average club ratings."
          />
          <BreakdownCard
            title="Debut Novels"
            items={metadata.debutStatus}
            tooltip="Compares authors' debut novels against later novels, memoirs, short-story collections, and non-fiction."
          />
          <BreakdownCard title="Country of Origin" items={metadata.countries} />
          <BreakdownCard title="Languages" items={metadata.languages} />
          <BreakdownCard title="Publication Decades" items={metadata.decades} />
          <BreakdownCard
            title="Reread vs. Blind Pick"
            items={metadata.pickTypes}
            tooltip="Compares rereads (previously read by the picker) against blind picks among tagged books."
            subtitle={
              metadata.taggedPickTypeCount > 0
                ? `${metadata.taggedPickTypeCount} of ${metadata.totalBooks} books tagged`
                : undefined
            }
            emptyMessage="No picks tagged yet — edit a book's metadata to mark it as a Reread or Blind Pick."
          />
          <div className="insight-card">
            <div className="card-header-with-tooltip">
              <h4>Awards Won</h4>
              <Tooltip content="Literary awards won by books in your club's library, sorted by number of winning books." />
            </div>
            {awardsLeaderboard.length === 0 ? (
              <div className="stats-empty-note">No book awards recorded yet.</div>
            ) : (
              <div className="stats-scroll-list">
                {awardsLeaderboard.map((item) => (
                  <div key={item.label} className="stats-row repeat-row">
                    <div className="stats-row-main">
                      <div className="repeat-label">
                        {item.label}{' '}
                        <span className="repeat-count">({item.count})</span>
                      </div>
                      <div className="repeat-titles">{item.titles.join(' · ')}</div>
                    </div>
                    <div className="stats-row-right">
                      <AverageRating averageRating={item.avgRating} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom: Club Trends Over Time */}
      <ClubTrendsChart
        trends={trends}
        scatterData={scatterData}
        scatterMean={scatterMean}
      />

      {/* Bottom: Repeat Authors */}
      <section className="club-insight-section">
        <div className="list-title-wrapper">
          <h3>Repeat Authors</h3>
          <Tooltip content="Authors that appear more than once in your club's reading history, along with their average rating." />
        </div>

        <div className="insight-single-card">
          <div className="insight-card">
            {repeatAuthors.length === 0 ? (
              <div className="stats-empty-note">
                No repeat authors yet — every book is by a different author.
              </div>
            ) : (
              <div className="stats-scroll-list">
                {repeatAuthors.map((item) => (
                  <div key={item.label} className="stats-row repeat-row">
                    <div className="stats-row-main">
                      <div className="repeat-label">
                        {item.label}{' '}
                        <span className="repeat-count">({item.count})</span>
                      </div>
                      <div className="repeat-titles">{item.titles.join(' · ')}</div>
                    </div>
                    <div className="stats-row-right">
                      <AverageRating averageRating={item.avgRating} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ClubInsights;
