import React, { useMemo, useState } from 'react';
import { getRatingDistribution } from '../Charts/statsUtils';
import type { Rating } from '../../types';

interface RatingDistributionCardProps {
  ratings: Rating[];
  memberNames: string[];
}

const RatingDistributionCard: React.FC<RatingDistributionCardProps> = ({
  ratings,
  memberNames,
}) => {
  const [selectedMember, setSelectedMember] = useState<string>('');
  const [activeScore, setActiveScore] = useState<number | null>(null);

  const distribution = useMemo(
    () => getRatingDistribution(ratings, selectedMember || undefined),
    [ratings, selectedMember],
  );

  const maxBucketCount = useMemo(
    () => Math.max(1, ...distribution.buckets.map((b) => b.count)),
    [distribution.buckets],
  );

  const activeBucket =
    activeScore !== null
      ? distribution.buckets.find((b) => b.score === activeScore) ?? null
      : null;

  return (
    <div className="insight-card rating-dist-card" aria-label="Rating distribution">
      <div className="rating-dist-controls">
        <label htmlFor="rating-dist-member-select" className="rating-dist-label">
          Rating Distribution:
        </label>
        <select
          id="rating-dist-member-select"
          className="rating-dist-select"
          value={selectedMember}
          onChange={(e) => {
            setSelectedMember(e.target.value);
            setActiveScore(null);
          }}
        >
          <option value="">All Members</option>
          {memberNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div
        className="histogram-plot"
        role="img"
        aria-label={`Rating distribution histogram for ${selectedMember || 'all members'}`}
        onMouseLeave={() => setActiveScore(null)}
      >
        {distribution.buckets.map((bucket) => {
          const heightPct =
            bucket.count > 0
              ? Math.max(6, Math.round((bucket.count / maxBucketCount) * 100))
              : 0;
          const isActive = activeScore === bucket.score;
          return (
            <button
              key={bucket.score}
              type="button"
              className={`histogram-col ${isActive ? 'histogram-col--active' : ''}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setActiveScore(bucket.score);
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) {
                  setActiveScore(bucket.score);
                }
              }}
              onBlur={() => setActiveScore(null)}
              onClick={() =>
                setActiveScore((prev) => (prev === bucket.score ? null : bucket.score))
              }
              aria-label={`Score ${bucket.rangeLabel}: ${bucket.count} ${bucket.count === 1 ? 'rating' : 'ratings'} (${bucket.pct}%)`}
            >
              <span className="histogram-count">
                {bucket.count > 0 ? bucket.count : ''}
              </span>
              <span className="histogram-bar-track">
                {bucket.count > 0 && (
                  <span
                    className={`histogram-bar rating-${bucket.score}`}
                    style={{ height: `${heightPct}%` }}
                  />
                )}
              </span>
              <span className="histogram-axis-label">{bucket.label}</span>
            </button>
          );
        })}
      </div>

      <div className="histogram-callout" aria-live="polite">
        {activeBucket ? (
          <>
            <strong>{activeBucket.rangeLabel}</strong>: {activeBucket.count}{' '}
            {activeBucket.count === 1 ? 'rating' : 'ratings'} ({activeBucket.pct}%)
          </>
        ) : (
          <span className="histogram-hint">Hover or tap a bar for exact share</span>
        )}
      </div>

      <div className="histogram-summary">
        <div className="histogram-summary-item">
          <span className="histogram-summary-label">Total</span>
          <span className="histogram-summary-value">{distribution.total}</span>
        </div>
        <div className="histogram-summary-item">
          <span className="histogram-summary-label">Mean</span>
          <span className="histogram-summary-value">
            {distribution.mean !== null ? distribution.mean.toFixed(2) : 'N/A'}
          </span>
        </div>
        <div className="histogram-summary-item">
          <span className="histogram-summary-label">Median</span>
          <span className="histogram-summary-value">
            {distribution.median !== null ? distribution.median.toFixed(1) : 'N/A'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default RatingDistributionCard;
