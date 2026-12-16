import type { LegendProps } from '@nivo/legends';
import type { Book, Rating } from '../../types';

export interface ScatterPointDatum {
  x: string;
  y: number;
  book: string;
  author: string;
  id: string;
  firestoreBookId: string;
  min?: boolean;
  max?: boolean;
}

export interface ScatterSeries {
  id: string;
  data: ScatterPointDatum[];
}

export interface BookRankingItem {
  title: string;
  author: string;
  averageRating: number;
}

export interface UserRankingItem {
  name: string;
  averageRating: number | string | null;
}

export interface MemberPickedBook {
  id: string;
  title: string;
  author: string;
  averageRating: number | null;
  createdAtMs: number;
}

export interface MemberParticipationStat {
  name: string;
  booksPicked: number;
  pickedBooksList: MemberPickedBook[];
  ratingsGiven: number;
  notesWritten: number;
  participationPct: number;
  avgScoreGiven: number | null;
  avgPickScore: number | null;
  avgPublishYear: number | null;
  femaleAuthorPct: number | null;
}

export interface MetadataBreakdownItem {
  label: string;
  count: number;
  pct: number;
  avgRating: number | null;
}

export interface LibraryMetadataInsights {
  totalBooks: number;
  totalRatings: number;
  booksWithPages: number;
  totalPages: number;
  avgPages: number | null;
  longestBook: { title: string; pageCount: number } | null;
  shortestBook: { title: string; pageCount: number } | null;
  earliestBook: { title: string; year: number } | null;
  newestBook: { title: string; year: number } | null;
  avgYear: number | null;
  genres: MetadataBreakdownItem[];
  authorGenders: MetadataBreakdownItem[];
  countries: MetadataBreakdownItem[];
  languages: MetadataBreakdownItem[];
  decades: MetadataBreakdownItem[];
  awardStatus: MetadataBreakdownItem[];
  debutStatus: MetadataBreakdownItem[];
  pickTypes: MetadataBreakdownItem[];
  taggedPickTypeCount: number;
}

export function getEffectiveBookAverage(book: Book, ratings: Rating[]): number | null {
  const bookRatings = ratings.filter(
    (r) =>
      r.bookId === book.id ||
      (book.googleBookId && r.bookId === book.googleBookId),
  );
  if (bookRatings.length > 0) {
    const sum = bookRatings.reduce((acc, r) => acc + r.score, 0);
    return parseFloat((sum / bookRatings.length).toFixed(2));
  }
  if (book.ratingCount > 0 || book.rating > 0) {
    return parseFloat(book.rating.toFixed(2));
  }
  return null;
}

export function transformChartData(
  bookData: Book[],
  ratings: Rating[],
): ScatterSeries[] {
  if (!bookData || !bookData.length) return [];
  const transformedData: Record<string, ScatterSeries> = {};
  const min: { bookId?: string; currentMin: number; user?: string } = {
    currentMin: 11,
  };
  const max: { bookId?: string; currentMax: number; user?: string } = {
    currentMax: -1,
  };

  bookData.forEach((entry) => {
    const avg = getEffectiveBookAverage(entry, ratings);
    if (avg === null) {
      return;
    }
    const pointId = entry.googleBookId || entry.id;
    if (avg < min.currentMin) {
      min.bookId = entry.id;
      min.currentMin = avg;
      min.user = entry.nominatedBy;
    }
    if (avg > max.currentMax) {
      max.bookId = entry.id;
      max.currentMax = avg;
      max.user = entry.nominatedBy;
    }
    const id = entry.nominatedBy || 'Unknown';
    const date = new Date(entry.createdAtMs || Date.now());
    const formattedDate = `${date.getFullYear()}-${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;

    if (!transformedData[id]) {
      transformedData[id] = {
        id,
        data: [],
      };
    }
    transformedData[id].data.push({
      x: formattedDate,
      y: avg,
      book: entry.title,
      author: entry.author,
      id: pointId,
      firestoreBookId: entry.id,
    });
  });

  if (min.user && transformedData[min.user]) {
    const minEntry = transformedData[min.user].data.find(
      (entry) => entry.firestoreBookId === min.bookId,
    );
    if (minEntry) minEntry.min = true;
  }
  if (max.user && transformedData[max.user]) {
    const maxEntry = transformedData[max.user].data.find(
      (entry) => entry.firestoreBookId === max.bookId,
    );
    if (maxEntry) maxEntry.max = true;
  }

  return Object.values(transformedData);
}

const sortAverageRatingsDesc = <T extends { averageRating: number | string | null }>(
  ratingsList: T[],
): T[] =>
  [...ratingsList].sort((a, b) => {
    const numA = a.averageRating === null ? -1 : Number(a.averageRating);
    const numB = b.averageRating === null ? -1 : Number(b.averageRating);
    return numB - numA;
  });

export const getMeanOfListOfFloats = (list: number[]): number => {
  if (!list.length) return 0;
  return list.reduce((acc, curr) => acc + curr, 0) / list.length;
};

export const getUserAverageRatings = (data: ScatterSeries[]): UserRankingItem[] => {
  if (!data) return [];
  const userAverageRatings: UserRankingItem[] = data.map((user) => ({
    name: user.id,
    averageRating: (
      user.data.reduce((acc, curr) => acc + curr.y, 0) / user.data.length
    ).toFixed(2),
  }));
  return sortAverageRatingsDesc(userAverageRatings);
};

export const getHighestOwnBookRatings = (
  users: string[],
  books: Book[],
  ratings: Rating[],
): UserRankingItem[] | null => {
  if (!books || !ratings) return null;
  const userOwnRatingsList: UserRankingItem[] = users.map((user) => {
    const userBooks = books.filter((book) => book.nominatedBy === user);
    const userBookIds = userBooks.map((b) => b.id);
    const userGoogleIds = userBooks.map((b) => b.googleBookId).filter(Boolean);
    const userRatings = ratings.filter(
      (rating) => rating.memberName.trim().toLowerCase() === user.trim().toLowerCase(),
    );
    const userOwnRatings = userRatings
      .filter(
        (r) =>
          userBookIds.includes(r.bookId) || userGoogleIds.includes(r.bookId),
      )
      .map((r) => r.score);
    const averageOwnRating = userOwnRatings.length
      ? getMeanOfListOfFloats(userOwnRatings)
      : null;
    return {
      name: user,
      averageRating: averageOwnRating,
    };
  });
  return sortAverageRatingsDesc(userOwnRatingsList);
};

export const getHighestRatedBooks = (
  books: Book[],
  ratings: Rating[],
  count = 5,
): BookRankingItem[] =>
  books
    .map((book) => ({
      title: book.title,
      author: book.author,
      averageRating: getEffectiveBookAverage(book, ratings),
    }))
    .filter((b): b is BookRankingItem => b.averageRating !== null)
    .sort((a, b) => b.averageRating - a.averageRating)
    .slice(0, count);

export const getLowestRatedBooks = (
  books: Book[],
  ratings: Rating[],
  count = 5,
): BookRankingItem[] =>
  books
    .map((book) => ({
      title: book.title,
      author: book.author,
      averageRating: getEffectiveBookAverage(book, ratings),
    }))
    .filter((b): b is BookRankingItem => b.averageRating !== null)
    .sort((a, b) => a.averageRating - b.averageRating)
    .slice(0, count);

export const getMeanBookAverageRating = (
  books: Book[],
  ratings: Rating[],
): string => {
  const avgs = books
    .map((b) => getEffectiveBookAverage(b, ratings))
    .filter((avg): avg is number => avg !== null);
  if (!avgs.length) return '0.00';
  const sum = avgs.reduce((acc, curr) => acc + curr, 0);
  return (sum / avgs.length).toFixed(2);
};

export function getMemberParticipationStats(
  books: Book[],
  ratings: Rating[],
): MemberParticipationStat[] {
  const memberMap = new Map<
    string,
    {
      displayName: string;
      pickedBooks: Book[];
      givenRatings: Rating[];
    }
  >();

  const ensureMember = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return null;
    const key = trimmed.toLowerCase();
    let entry = memberMap.get(key);
    if (!entry) {
      entry = { displayName: trimmed, pickedBooks: [], givenRatings: [] };
      memberMap.set(key, entry);
    }
    return entry;
  };

  for (const book of books) {
    const entry = ensureMember(book.nominatedBy);
    if (entry) entry.pickedBooks.push(book);
  }

  for (const rating of ratings) {
    const entry = ensureMember(rating.memberName);
    if (entry) entry.givenRatings.push(rating);
  }

  const totalBooks = books.length || 1;
  const stats: MemberParticipationStat[] = [];

  for (const entry of memberMap.values()) {
    const givenScores = entry.givenRatings.map((r) => r.score);
    const avgScoreGiven = givenScores.length
      ? parseFloat(getMeanOfListOfFloats(givenScores).toFixed(2))
      : null;

    const pickAvgs = entry.pickedBooks
      .map((b) => getEffectiveBookAverage(b, ratings))
      .filter((v): v is number => v !== null);
    const avgPickScore = pickAvgs.length
      ? parseFloat(getMeanOfListOfFloats(pickAvgs).toFixed(2))
      : null;

    const notesWritten = entry.givenRatings.filter(
      (r) => r.feedback && r.feedback.trim().length > 0,
    ).length;

    const pickedBooksList: MemberPickedBook[] = [...entry.pickedBooks]
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        averageRating: getEffectiveBookAverage(b, ratings),
        createdAtMs: b.createdAtMs,
      }));

    const pickYears = entry.pickedBooks
      .map((b) => parsePublishedYear(b.publishedDate))
      .filter((y): y is number => y !== null);
    const avgPublishYear = pickYears.length
      ? Math.round(getMeanOfListOfFloats(pickYears))
      : null;

    const pickedWithGender = entry.pickedBooks.filter(
      (b) => normalizeAuthorGender(b.authorGender || '') !== 'Unspecified',
    );
    const femaleAuthorCount = pickedWithGender.filter(
      (b) => normalizeAuthorGender(b.authorGender || '') === 'Female',
    ).length;
    const femaleAuthorPct = pickedWithGender.length
      ? Math.round((femaleAuthorCount / pickedWithGender.length) * 100)
      : null;

    stats.push({
      name: entry.displayName,
      booksPicked: entry.pickedBooks.length,
      pickedBooksList,
      ratingsGiven: entry.givenRatings.length,
      notesWritten,
      participationPct: Math.min(
        100,
        Math.round((entry.givenRatings.length / totalBooks) * 100),
      ),
      avgScoreGiven,
      avgPickScore,
      avgPublishYear,
      femaleAuthorPct,
    });
  }

  return stats.sort(
    (a, b) =>
      b.ratingsGiven - a.ratingsGiven ||
      b.booksPicked - a.booksPicked ||
      a.name.localeCompare(b.name),
  );
}

export function normalizeAuthorGender(rawGender: string): string {
  const clean = rawGender.trim();
  if (!clean) return 'Unspecified';
  const lower = clean.toLowerCase();
  if (lower === 'male' || lower === 'm') return 'Male';
  if (lower === 'female' || lower === 'f') return 'Female';
  if (lower === 'non-binary' || lower === 'nonbinary') return 'Non-binary';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatLanguageLabel(rawLang: string): string {
  const clean = rawLang.trim();
  if (!clean) return 'Unspecified';
  try {
    const displayNames = new Intl.DisplayNames(['en'], { type: 'language' });
    const resolved = displayNames.of(clean);
    if (resolved) {
      return resolved.charAt(0).toUpperCase() + resolved.slice(1);
    }
  } catch {
    // ignore Intl error
  }
  return clean.toUpperCase();
}

export function parseAwardsList(raw?: string): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function parsePublishedYear(rawDate: string): number | null {
  const match = rawDate?.match(/(?:^|\D)(1[0-9]{3}|20[0-9]{2})(?!\d)/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  return Number.isFinite(year) ? year : null;
}

function buildBreakdown(
  books: Book[],
  ratings: Rating[],
  getLabel: (book: Book) => string,
  sortMode: 'count' | 'label-desc' = 'count',
): MetadataBreakdownItem[] {
  const total = books.length || 1;
  const groups = new Map<
    string,
    { label: string; count: number; ratingSum: number; ratedCount: number }
  >();

  for (const book of books) {
    const rawLabel = getLabel(book).trim() || 'Unspecified';
    const key = rawLabel.toLowerCase();
    let group = groups.get(key);
    if (!group) {
      group = { label: rawLabel, count: 0, ratingSum: 0, ratedCount: 0 };
      groups.set(key, group);
    } else if (
      group.label === group.label.toLowerCase() &&
      rawLabel !== rawLabel.toLowerCase()
    ) {
      group.label = rawLabel;
    }
    group.count += 1;
    const avg = getEffectiveBookAverage(book, ratings);
    if (avg !== null) {
      group.ratingSum += avg;
      group.ratedCount += 1;
    }
  }

  const items: MetadataBreakdownItem[] = Array.from(groups.values()).map((g) => ({
    label: g.label,
    count: g.count,
    pct: Math.round((g.count / total) * 100),
    avgRating:
      g.ratedCount > 0
        ? parseFloat((g.ratingSum / g.ratedCount).toFixed(2))
        : null,
  }));

  if (sortMode === 'label-desc') {
    return items.sort((a, b) => {
      if (a.label === 'Unspecified') return 1;
      if (b.label === 'Unspecified') return -1;
      return b.label.localeCompare(a.label);
    });
  }

  return items.sort((a, b) => {
    if (a.label === 'Unspecified' && b.label !== 'Unspecified') return 1;
    if (b.label === 'Unspecified' && a.label !== 'Unspecified') return -1;
    return b.count - a.count || a.label.localeCompare(b.label);
  });
}

export function getLibraryMetadataInsights(
  books: Book[],
  ratings: Rating[],
): LibraryMetadataInsights {
  const booksWithPagesList = books.filter((b) => b.pageCount > 0);
  const totalPages = booksWithPagesList.reduce((acc, b) => acc + b.pageCount, 0);
  const avgPages = booksWithPagesList.length
    ? Math.round(totalPages / booksWithPagesList.length)
    : null;

  const sortedByPages = [...booksWithPagesList].sort(
    (a, b) => b.pageCount - a.pageCount,
  );
  const longestBook = sortedByPages.length
    ? { title: sortedByPages[0].title, pageCount: sortedByPages[0].pageCount }
    : null;
  const shortestBook = sortedByPages.length
    ? {
        title: sortedByPages[sortedByPages.length - 1].title,
        pageCount: sortedByPages[sortedByPages.length - 1].pageCount,
      }
    : null;

  const booksWithYears = books
    .map((b) => ({ title: b.title, year: parsePublishedYear(b.publishedDate) }))
    .filter((item): item is { title: string; year: number } => item.year !== null)
    .sort((a, b) => a.year - b.year);

  const earliestBook = booksWithYears.length ? booksWithYears[0] : null;
  const newestBook = booksWithYears.length
    ? booksWithYears[booksWithYears.length - 1]
    : null;
  const avgYear = booksWithYears.length
    ? Math.round(
        booksWithYears.reduce((acc, item) => acc + item.year, 0) /
          booksWithYears.length,
      )
    : null;

  return {
    totalBooks: books.length,
    totalRatings: ratings.length,
    booksWithPages: booksWithPagesList.length,
    totalPages,
    avgPages,
    longestBook,
    shortestBook,
    earliestBook,
    newestBook,
    avgYear,
    genres: buildBreakdown(books, ratings, (b) => b.genre || 'Unspecified'),
    authorGenders: buildBreakdown(books, ratings, (b) =>
      normalizeAuthorGender(b.authorGender || ''),
    ),
    countries: buildBreakdown(
      books,
      ratings,
      (b) => b.countryOfOrigin || 'Unspecified',
    ),
    languages: buildBreakdown(books, ratings, (b) =>
      formatLanguageLabel(b.language),
    ),
    decades: buildBreakdown(books, ratings, (b) => {
      const y = parsePublishedYear(b.publishedDate);
      if (y === null) return 'Unspecified';
      const decade = Math.floor(y / 10) * 10;
      return `${decade}s`;
    }),
    awardStatus: buildBreakdown(books, ratings, (b) =>
      parseAwardsList(b.awards).length > 0
        ? 'Award-Winning'
        : 'No Recorded Awards',
    ),
    debutStatus: buildBreakdown(books, ratings, (b) => {
      if (b.debutNovel === true) return 'Debut Novel';
      if (b.debutNovel === false) return 'Non-Debut Novel';
      return 'Unspecified';
    }),
    ...(() => {
      const tagged = books.filter(
        (b) => b.pickType === 'reread' || b.pickType === 'blind_pick',
      );
      return {
        taggedPickTypeCount: tagged.length,
        pickTypes:
          tagged.length > 0
            ? buildBreakdown(tagged, ratings, (b) =>
                b.pickType === 'reread' ? 'Reread' : 'Blind Pick',
              )
            : [],
      };
    })(),
  };
}

export const mobileUser =
  typeof window !== 'undefined' ? window.innerWidth <= 800 : false;

export const getLegends = (
  data: ScatterSeries[],
  isMobile = mobileUser,
): LegendProps[] => {
  const itemCount = data?.length ?? 0;
  const mobileItemWidth = Math.max(
    46,
    Math.min(60, Math.floor(310 / Math.max(1, itemCount))),
  );
  const legendProps: Omit<
    LegendProps,
    'translateY' | 'symbolSize' | 'itemsSpacing' | 'itemHeight'
  > = {
    anchor: 'top-left',
    direction: 'row',
    translateX: -35,
    justify: false,
    itemWidth: isMobile ? mobileItemWidth : 75,
    itemDirection: 'left-to-right',
    symbolShape: 'circle',
    effects: [
      {
        on: 'hover',
        style: {
          itemOpacity: 1,
        },
      },
    ],
  };

  if (itemCount <= 4) {
    return [
      {
        ...legendProps,
        translateY: -50,
        symbolSize: isMobile ? 14 : 18,
        itemsSpacing: isMobile ? 8 : 15,
        itemHeight: 25,
      },
    ];
  }

  return [
    {
      ...legendProps,
      translateY: -40,
      symbolSize: isMobile ? 12 : 14,
      itemsSpacing: isMobile ? 3 : 5,
      itemHeight: 20,
    },
  ];
};
