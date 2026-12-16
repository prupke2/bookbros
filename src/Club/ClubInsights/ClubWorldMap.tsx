import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { AverageRating } from '../../components/Components';
import Tooltip from '../../Tooltip/Tooltip';
import { getCountryMapData, type CountryMapItem } from '../Charts/statsUtils';
import type { Book, Rating } from '../../types';

interface ClubWorldMapProps {
  books: Book[];
  ratings: Rating[];
}

interface CountryFeatureProps {
  name: string;
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 445;
const EXCLUDED_NAMES = new Set(['Antarctica', 'Fr. S. Antarctic Lands']);
const TOOLTIP_PADDING = 10;
const CURSOR_OFFSET = 14;
const NAVBAR_SAFE_TOP = 58;

const COUNTRIES_COLLECTION: FeatureCollection<Geometry, CountryFeatureProps> = (() => {
  const topology = worldAtlas as unknown as Topology<{
    countries: GeometryCollection<CountryFeatureProps>;
  }>;
  const raw = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    CountryFeatureProps
  >;
  return {
    type: 'FeatureCollection',
    features: raw.features.filter(
      (f) => f.properties?.name && !EXCLUDED_NAMES.has(f.properties.name),
    ),
  };
})();

const KNOWN_WORLD_NAMES = COUNTRIES_COLLECTION.features.map(
  (f) => f.properties.name,
);

const PATH_ENTRIES: Array<{
  key: string;
  name: string;
  d: string;
}> = (() => {
  const projection = geoNaturalEarth1().fitExtent(
    [
      [10, 10],
      [MAP_WIDTH - 10, MAP_HEIGHT - 10],
    ],
    COUNTRIES_COLLECTION,
  );
  const pathGen = geoPath(projection);
  return COUNTRIES_COLLECTION.features
    .map((f: Feature<Geometry, CountryFeatureProps>, idx: number) => ({
      key: `${String(f.id ?? f.properties.name)}-${idx}`,
      name: f.properties.name,
      d: pathGen(f) ?? '',
    }))
    .filter((entry) => entry.d.length > 0);
})();

function getCountryFill(count: number, maxCount: number): string {
  if (count <= 0) return 'rgba(255, 255, 255, 0.08)';
  const t = maxCount <= 1 ? 0.8 : Math.log(count + 1) / Math.log(maxCount + 1);
  if (t <= 0.35) return '#1f7a99';
  if (t <= 0.6) return '#2fc6e4';
  if (t <= 0.85) return '#6bd1fb';
  return '#ffe84d';
}

interface HoveredCountry {
  name: string;
  item: CountryMapItem | null;
}

const ClubWorldMap: React.FC<ClubWorldMapProps> = ({ books, ratings }) => {
  const [hovered, setHovered] = useState<HoveredCountry | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastCoordsRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const mapData = useMemo(
    () => getCountryMapData(books, ratings, KNOWN_WORLD_NAMES),
    [books, ratings],
  );

  const positionTooltip = useCallback((clientX: number, clientY: number) => {
    lastCoordsRef.current = { x: clientX, y: clientY };
    const el = tooltipRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = rect.width || 220;
    const height = rect.height || 80;
    const maxLeft = Math.max(TOOLTIP_PADDING, window.innerWidth - width - TOOLTIP_PADDING);
    const left = Math.min(
      Math.max(clientX + CURSOR_OFFSET, TOOLTIP_PADDING),
      maxLeft,
    );
    let top = clientY - height - CURSOR_OFFSET;
    if (top < NAVBAR_SAFE_TOP) {
      top = Math.min(
        window.innerHeight - height - TOOLTIP_PADDING,
        clientY + CURSOR_OFFSET,
      );
    }
    el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(Math.max(TOOLTIP_PADDING, top))}px, 0)`;
    el.style.visibility = 'visible';
  }, []);

  useEffect(() => {
    if (!hovered) return;
    positionTooltip(lastCoordsRef.current.x, lastCoordsRef.current.y);

    const handleDismiss = () => setHovered(null);
    const handlePointerDown = (event: PointerEvent) => {
      if (svgRef.current && !svgRef.current.contains(event.target as Node)) {
        setHovered(null);
      }
    };
    window.addEventListener('scroll', handleDismiss, { passive: true });
    window.addEventListener('resize', handleDismiss, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('scroll', handleDismiss);
      window.removeEventListener('resize', handleDismiss);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [hovered, positionTooltip]);

  return (
    <>
      <div className="insight-card full-width-card world-map-card">
        <div className="card-header-with-tooltip">
          <h4>Club World Map</h4>
          <Tooltip content="Authors' countries of origin across all books read. Hover or tap a shaded country to inspect its books and average rating." />
        </div>
        <div className="world-map-header-meta">
          <span>
            <strong>{mapData.mappedCountriesCount}</strong>{' '}
            {mapData.mappedCountriesCount === 1 ? 'country' : 'countries'} mapped
          </span>
          <span className="world-map-dot" aria-hidden="true">
            ·
          </span>
          <span>
            <strong>{mapData.mappedBooksCount}</strong> / {mapData.totalBooks} books
          </span>
        </div>

        <div className="world-map-svg-wrapper">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            className="world-map-svg"
            role="img"
            aria-label="World map shaded by number of club books from each author country of origin"
            onMouseLeave={() => setHovered(null)}
          >
            {PATH_ENTRIES.map((entry) => {
              const item = mapData.byMapName.get(entry.name) ?? null;
              const isHovered = hovered?.name === entry.name;
              const fill = getCountryFill(item?.count ?? 0, mapData.maxCount);
              return (
                <path
                  key={entry.key}
                  d={entry.d}
                  fill={fill}
                  stroke={isHovered ? '#ffffff' : 'rgba(255, 255, 255, 0.22)'}
                  strokeWidth={isHovered ? 1.4 : 0.6}
                  className={item ? 'world-map-country world-map-country--read' : 'world-map-country'}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    if (!item) {
                      setHovered(null);
                      return;
                    }
                    lastCoordsRef.current = { x: e.clientX, y: e.clientY };
                    setHovered({ name: entry.name, item });
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerType !== 'mouse' || !item) return;
                    positionTooltip(e.clientX, e.clientY);
                  }}
                  onClick={(e) => {
                    if (!item) {
                      setHovered(null);
                      return;
                    }
                    lastCoordsRef.current = { x: e.clientX, y: e.clientY };
                    setHovered((prev) =>
                      prev?.name === entry.name ? null : { name: entry.name, item },
                    );
                  }}
                />
              );
            })}
          </svg>
        </div>

        <div className="world-map-legend">
          <span className="world-map-legend-label">Books:</span>
          <span className="legend-entry">
            <span className="legend-swatch legend-swatch--map-0" />0
          </span>
          <span className="legend-entry">
            <span className="legend-swatch legend-swatch--map-1" />1+
          </span>
          <span className="legend-entry">
            <span className="legend-swatch legend-swatch--map-2" />
            More
          </span>
          <span className="legend-entry">
            <span className="legend-swatch legend-swatch--map-3" />
            Many
          </span>
          <span className="legend-entry">
            <span className="legend-swatch legend-swatch--map-4" />
            Most ({mapData.maxCount})
          </span>
        </div>

        {mapData.unmapped.length > 0 && (
          <div className="world-map-unmapped">
            Also listed (not shown on map):{' '}
            {mapData.unmapped
              .map((u) => `${u.label} (${u.count})`)
              .join(', ')}
          </div>
        )}
      </div>

      {hovered?.item &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            className="world-map-tooltip"
            role="tooltip"
          >
            <div className="world-map-tooltip-header">
              <span className="world-map-tooltip-name">{hovered.item.mapName}</span>
              <AverageRating averageRating={hovered.item.avgRating} />
            </div>
            <div className="world-map-tooltip-meta">
              {hovered.item.count}{' '}
              {hovered.item.count === 1 ? 'book' : 'books'} ({hovered.item.pct}%)
            </div>
            <div className="world-map-tooltip-titles">
              {hovered.item.titles.slice(0, 5).map((title, idx) => (
                <div key={`${title}-${idx}`} className="world-map-tooltip-title">
                  {title}
                </div>
              ))}
              {hovered.item.titles.length > 5 && (
                <div className="world-map-tooltip-more">
                  +{hovered.item.titles.length - 5} more
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default ClubWorldMap;
