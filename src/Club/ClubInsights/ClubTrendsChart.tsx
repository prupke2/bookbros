import React, { useState } from 'react';
import { AverageRating } from '../../components/Components';
import Tooltip from '../../Tooltip/Tooltip';
import ScatterPlotChart from '../Charts/ScatterPlotChart/ScatterPlotChart';
import type { ClubTrendsData, YearlyTrendItem } from '../Charts/statsUtils';
import type { ScatterSeries } from '../Charts/utils';

interface ClubTrendsChartProps {
  trends: ClubTrendsData;
  scatterData: ScatterSeries[];
  scatterMean: string;
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 250;
const PAD_LEFT = 40;
const PAD_RIGHT = 40;
const PAD_TOP = 24;
const PAD_BOTTOM = 34;

const ClubTrendsChart: React.FC<ClubTrendsChartProps> = ({
  trends,
  scatterData,
  scatterMean,
}) => {
  const [activeYear, setActiveYear] = useState<number | null>(null);
  const { yearly, avgBooksPerYear, avgDaysBetweenPicks, bestYear, mostActiveYear } =
    trends;

  const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const maxBooks = Math.max(1, ...yearly.map((y) => y.booksCount));
  const yBooksTicks = Array.from(
    new Set([0, Math.ceil(maxBooks / 2), maxBooks]),
  ).sort((a, b) => a - b);
  const yRatingTicks = [0, 5, 10];

  const slotW = yearly.length > 0 ? plotW / yearly.length : plotW;
  const barW = Math.min(54, Math.max(14, slotW * 0.56));

  const getXCenter = (index: number) => PAD_LEFT + slotW * index + slotW / 2;
  const getBarY = (count: number) => PAD_TOP + plotH - (count / maxBooks) * plotH;
  const getRatingY = (rating: number) => PAD_TOP + plotH - (rating / 10) * plotH;

  const ratedPoints = yearly
    .map((item, idx) =>
      item.avgRating !== null
        ? { item, x: getXCenter(idx), y: getRatingY(item.avgRating) }
        : null,
    )
    .filter(
      (pt): pt is { item: YearlyTrendItem; x: number; y: number } => pt !== null,
    );

  const linePath = ratedPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const activeItem =
    activeYear !== null ? yearly.find((y) => y.year === activeYear) ?? null : null;

  return (
    <section className="club-insight-section">
      <div className="list-title-wrapper">
        <h3>Club Trends Over Time</h3>
        <Tooltip content="Reading pace and average book rating grouped by the year each book was added." />
      </div>

      <div className="insight-summary-grid">
        <div className="insight-stat-box">
          <span className="stat-label">Books / Year</span>
          <span className="stat-value">
            {avgBooksPerYear !== null ? avgBooksPerYear.toFixed(1) : 'N/A'}
          </span>
        </div>
        <div className="insight-stat-box">
          <span className="stat-label">Avg Days / Pick</span>
          <span className="stat-value">
            {avgDaysBetweenPicks !== null ? avgDaysBetweenPicks : 'N/A'}
          </span>
        </div>
        <div className="insight-stat-box">
          <span className="stat-label">Best Year</span>
          <span className="stat-value">
            {bestYear ? `${bestYear.year}` : 'N/A'}
          </span>
          {bestYear && (
            <span className="stat-sublabel">avg {bestYear.avgRating.toFixed(2)}</span>
          )}
        </div>
        <div className="insight-stat-box">
          <span className="stat-label">Most Active</span>
          <span className="stat-value">
            {mostActiveYear ? `${mostActiveYear.year}` : 'N/A'}
          </span>
          {mostActiveYear && (
            <span className="stat-sublabel">
              {mostActiveYear.booksCount}{' '}
              {mostActiveYear.booksCount === 1 ? 'book' : 'books'}
            </span>
          )}
        </div>
      </div>

      {scatterData.length > 0 && (
        <ScatterPlotChart data={scatterData} mean={scatterMean} />
      )}

      {yearly.length > 0 && (
        <div className="insight-card full-width-card trends-card">
          <h4>Books Read &amp; Average Rating by Year</h4>
          <div className="trends-svg-wrapper" onMouseLeave={() => setActiveYear(null)}>
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="trends-svg"
              role="img"
              aria-label="Books read and average rating by year"
            >
              {/* Horizontal reference gridlines (aligned to rating 0, 5, 10) */}
              {yRatingTicks.map((tick) => {
                const y = getRatingY(tick);
                return (
                  <g key={`r-${tick}`}>
                    <line
                      x1={PAD_LEFT}
                      x2={CHART_WIDTH - PAD_RIGHT}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.12)"
                      strokeDasharray={tick === 5 ? '4 4' : undefined}
                    />
                    <text
                      x={CHART_WIDTH - PAD_RIGHT + 8}
                      y={y + 4}
                      fill="#ffe84d"
                      fontSize="11"
                      textAnchor="start"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Left axis ticks (book counts) */}
              {yBooksTicks.map((tick) => {
                const y = getBarY(tick);
                return (
                  <text
                    key={`b-${tick}`}
                    x={PAD_LEFT - 8}
                    y={y + 4}
                    fill="#6bd1fb"
                    fontSize="11"
                    textAnchor="end"
                  >
                    {tick}
                  </text>
                );
              })}

              {/* Axis captions */}
              <text x={PAD_LEFT} y={13} fill="#6bd1fb" fontSize="10" textAnchor="start">
                Books
              </text>
              <text
                x={CHART_WIDTH - PAD_RIGHT}
                y={13}
                fill="#ffe84d"
                fontSize="10"
                textAnchor="end"
              >
                Avg Rating
              </text>

              {/* Bars */}
              {yearly.map((item, idx) => {
                const cx = getXCenter(idx);
                const x = cx - barW / 2;
                const y = getBarY(item.booksCount);
                const h = PAD_TOP + plotH - y;
                const isActive = activeYear === item.year;
                return (
                  <g
                    key={item.year}
                    className="trends-bar-group"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setActiveYear(item.year);
                    }}
                    onClick={() =>
                      setActiveYear((prev) => (prev === item.year ? null : item.year))
                    }
                  >
                    {/* Wide invisible hit target */}
                    <rect
                      x={PAD_LEFT + slotW * idx}
                      y={PAD_TOP}
                      width={slotW}
                      height={plotH + PAD_BOTTOM}
                      fill="transparent"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, h)}
                      rx="4"
                      fill={
                        isActive
                          ? 'rgba(107, 209, 251, 0.92)'
                          : 'rgba(47, 198, 228, 0.58)'
                      }
                      stroke={isActive ? '#ffffff' : 'rgba(107, 209, 251, 0.85)'}
                      strokeWidth={isActive ? 1.5 : 1}
                    />
                    <text
                      x={cx}
                      y={CHART_HEIGHT - 12}
                      fill={isActive ? '#ffffff' : 'rgba(255,255,255,0.82)'}
                      fontSize="12"
                      fontWeight={isActive ? 'bold' : 'normal'}
                      textAnchor="middle"
                    >
                      {item.year}
                    </text>
                  </g>
                );
              })}

              {/* Avg rating line */}
              {ratedPoints.length >= 2 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#ffe84d"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              )}

              {/* Avg rating dots */}
              {ratedPoints.map((pt) => {
                const isActive = activeYear === pt.item.year;
                return (
                  <circle
                    key={`dot-${pt.item.year}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 6 : 4.5}
                    fill="#ffe84d"
                    stroke="#0b2234"
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                );
              })}
            </svg>
          </div>

          <div className="trends-footer">
            <div className="trends-legend">
              <span className="legend-entry">
                <span className="legend-swatch legend-swatch--books" />
                Books read
              </span>
              <span className="legend-entry">
                <span className="legend-swatch legend-swatch--rating" />
                Avg rating (0–10)
              </span>
            </div>
            <div className="trends-callout" aria-live="polite">
              {activeItem ? (
                <>
                  <strong>{activeItem.year}</strong>: {activeItem.booksCount}{' '}
                  {activeItem.booksCount === 1 ? 'book' : 'books'}
                  {activeItem.avgRating !== null && (
                    <>
                      {' '}
                      · avg <AverageRating averageRating={activeItem.avgRating} />
                    </>
                  )}
                </>
              ) : (
                <span className="histogram-hint">Hover or tap a year for details</span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ClubTrendsChart;
