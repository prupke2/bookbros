import type { Book, Rating } from '../../types';
import {
  formatLanguageLabel,
  getEffectiveBookAverage,
  getMeanOfListOfFloats,
  normalizeAuthorGender,
  parseAwardsList,
  type MemberParticipationStat,
  type MemberPickedBook,
} from './utils';

export interface BookSpreadItem {
  id: string;
  title: string;
  author: string;
  stdDev: number;
  range: number;
  minScore: number;
  maxScore: number;
  ratingCount: number;
  averageRating: number;
}

export interface OwnPickBiasItem {
  name: string;
  bias: number | null;
  ownAvg: number | null;
  othersAvg: number | null;
  sampleCount: number;
}

export interface TastePairItem {
  memberA: string;
  memberB: string;
  avgDiff: number;
  similarityPct: number;
  sharedCount: number;
}

export interface MemberTasteMatch {
  name: string;
  avgDiff: number;
  sharedCount: number;
}

export interface TastePairsResult {
  twins: TastePairItem[];
  rivals: TastePairItem[];
  minShared: number;
  byMember: Map<string, { twin: MemberTasteMatch | null; rival: MemberTasteMatch | null }>;
}

export interface ContrarianItem {
  name: string;
  avgAbsDiff: number;
  meanSignedDiff: number;
  sampleCount: number;
}

export interface HotTakeItem {
  id: string;
  memberName: string;
  bookTitle: string;
  bookAuthor: string;
  score: number;
  othersAvg: number;
  diff: number;
  absDiff: number;
  feedback: string;
}

export interface FanRelation {
  name: string;
  avgScore: number;
  count: number;
}

export interface FanClubEntry {
  name: string;
  favoritePicker: FanRelation | null;
  biggestFan: FanRelation | null;
}

export interface RatingDistributionBucket {
  score: number;
  label: string;
  rangeLabel: string;
  count: number;
  pct: number;
}

export interface RatingDistributionResult {
  buckets: RatingDistributionBucket[];
  total: number;
  mean: number | null;
  median: number | null;
}

export interface RaterStyleItem {
  name: string;
  count: number;
  minScore: number;
  maxScore: number;
  avgScore: number;
  stdDev: number;
  styleLabel: string;
}

export interface CountedLabel {
  label: string;
  count: number;
}

export interface MemberEnrichedStat {
  base: MemberParticipationStat;
  bestPick: MemberPickedBook | null;
  worstPick: MemberPickedBook | null;
  nonEnglishPct: number | null;
  nonEnglishLanguagesList: CountedLabel[];
  uniqueCountries: number;
  countriesList: CountedLabel[];
  uniqueGenres: number;
  genresList: CountedLabel[];
  topGenre: string | null;
  avgGivenFemale: number | null;
  avgGivenMale: number | null;
  awardWinnersPct: number | null;
  awardWinnerTitles: string[];
  debutNovelsPct: number | null;
  debutNovelTitles: string[];
  debutKnownCount: number;
  rereadCount: number;
  blindPickCount: number;
  rereadTitles: string[];
  blindPickTitles: string[];
  dnfCount: number;
  dnfTitles: string[];
  favoritePicker: FanRelation | null;
  biggestFan: FanRelation | null;
  bookTwin: MemberTasteMatch | null;
  bookRival: MemberTasteMatch | null;
}

export interface DnfBookItem {
  id: string;
  title: string;
  author: string;
  dnfCount: number;
  ratingCount: number;
  dnfPct: number;
  members: string[];
  averageRating: number | null;
}

export interface DnfMemberItem {
  name: string;
  dnfCount: number;
  ratingCount: number;
  dnfPct: number;
  titles: string[];
}

export interface DnfStatsResult {
  totalRatings: number;
  totalDnfs: number;
  completionRatePct: number | null;
  finishedAvg: number | null;
  dnfAvg: number | null;
  byBook: DnfBookItem[];
  byMember: DnfMemberItem[];
}

export interface YearlyTrendItem {
  year: number;
  booksCount: number;
  avgRating: number | null;
  ratingsCount: number;
}

export interface ClubTrendsData {
  yearly: YearlyTrendItem[];
  avgBooksPerYear: number | null;
  avgDaysBetweenPicks: number | null;
  bestYear: { year: number; avgRating: number; booksCount: number } | null;
  mostActiveYear: { year: number; booksCount: number } | null;
}

export interface RepeatEntityItem {
  label: string;
  count: number;
  avgRating: number | null;
  titles: string[];
}

export interface CountryMapItem {
  mapName: string;
  count: number;
  pct: number;
  avgRating: number | null;
  titles: string[];
}

export interface CountryMapData {
  byMapName: Map<string, CountryMapItem>;
  maxCount: number;
  mappedCountriesCount: number;
  mappedBooksCount: number;
  totalBooks: number;
  unmapped: Array<{ label: string; count: number }>;
}

interface BookRatingEntry {
  rating: Rating;
  memberKey: string;
  displayName: string;
}

interface NormalizedClubIndex {
  displayNameByKey: Map<string, string>;
  bookByKey: Map<string, Book>;
  ratingsByBookId: Map<string, BookRatingEntry[]>;
  /** memberKey -> (book.id -> score) */
  scoresByMember: Map<string, Map<string, number>>;
}

function normalizeNameKey(raw: string): string {
  return raw.trim().toLowerCase();
}

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function getStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = getMeanOfListOfFloats(values);
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function getMedian(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function buildClubIndex(books: Book[], ratings: Rating[]): NormalizedClubIndex {
  const displayNameByKey = new Map<string, string>();
  const bookByKey = new Map<string, Book>();
  const ratingsByBookId = new Map<string, BookRatingEntry[]>();
  const scoresByMember = new Map<string, Map<string, number>>();

  const registerName = (raw: string): string | null => {
    const trimmed = raw?.trim();
    if (!trimmed) return null;
    const key = trimmed.toLowerCase();
    if (!displayNameByKey.has(key)) {
      displayNameByKey.set(key, trimmed);
    }
    return key;
  };

  for (const book of books) {
    bookByKey.set(book.id, book);
    if (book.googleBookId) {
      bookByKey.set(book.googleBookId, book);
    }
    registerName(book.nominatedBy);
    ratingsByBookId.set(book.id, []);
  }

  // Deduplicate per (book, member) keeping the latest rating timestamp
  const dedupedPerBook = new Map<string, Map<string, BookRatingEntry>>();
  for (const book of books) {
    dedupedPerBook.set(book.id, new Map());
  }

  for (const rating of ratings) {
    const book = bookByKey.get(rating.bookId);
    if (!book) continue;
    const memberKey = registerName(rating.memberName);
    if (!memberKey) continue;
    const displayName = displayNameByKey.get(memberKey) ?? rating.memberName.trim();
    const bookMap = dedupedPerBook.get(book.id);
    if (!bookMap) continue;
    const existing = bookMap.get(memberKey);
    const existingTs = existing
      ? existing.rating.updatedAtMs || existing.rating.createdAtMs || 0
      : -1;
    const nextTs = rating.updatedAtMs || rating.createdAtMs || 0;
    if (!existing || nextTs >= existingTs) {
      bookMap.set(memberKey, { rating, memberKey, displayName });
    }
  }

  for (const [bookId, memberEntries] of dedupedPerBook.entries()) {
    const list = Array.from(memberEntries.values());
    ratingsByBookId.set(bookId, list);
    for (const entry of list) {
      let memberScores = scoresByMember.get(entry.memberKey);
      if (!memberScores) {
        memberScores = new Map();
        scoresByMember.set(entry.memberKey, memberScores);
      }
      memberScores.set(bookId, entry.rating.score);
    }
  }

  return { displayNameByKey, bookByKey, ratingsByBookId, scoresByMember };
}

function getBookSpreads(books: Book[], ratings: Rating[]): BookSpreadItem[] {
  const { ratingsByBookId } = buildClubIndex(books, ratings);
  const items: BookSpreadItem[] = [];

  for (const book of books) {
    const entries = ratingsByBookId.get(book.id) ?? [];
    if (entries.length < 2) continue;
    const scores = entries.map((e) => e.rating.score);
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    items.push({
      id: book.id,
      title: book.title,
      author: book.author,
      stdDev: roundTo(getStdDev(scores), 2),
      range: roundTo(maxScore - minScore, 1),
      minScore,
      maxScore,
      ratingCount: scores.length,
      averageRating: roundTo(getMeanOfListOfFloats(scores), 2),
    });
  }

  return items;
}

export function getMostDivisiveBooks(
  books: Book[],
  ratings: Rating[],
  count = 10,
): BookSpreadItem[] {
  return getBookSpreads(books, ratings)
    .sort(
      (a, b) =>
        b.stdDev - a.stdDev ||
        b.range - a.range ||
        b.ratingCount - a.ratingCount ||
        a.title.localeCompare(b.title),
    )
    .slice(0, count);
}

export function getMostAgreedBooks(
  books: Book[],
  ratings: Rating[],
  count = 10,
): BookSpreadItem[] {
  return getBookSpreads(books, ratings)
    .sort(
      (a, b) =>
        a.stdDev - b.stdDev ||
        a.range - b.range ||
        b.ratingCount - a.ratingCount ||
        a.title.localeCompare(b.title),
    )
    .slice(0, count);
}

export function getOwnPickBias(books: Book[], ratings: Rating[]): OwnPickBiasItem[] {
  const { displayNameByKey, ratingsByBookId } = buildClubIndex(books, ratings);
  const pickers = new Set<string>();
  const pairedData = new Map<
    string,
    { ownScores: number[]; othersAvgs: number[]; diffs: number[] }
  >();

  for (const book of books) {
    const pickerKey = normalizeNameKey(book.nominatedBy || '');
    if (!pickerKey) continue;
    pickers.add(pickerKey);
    const entries = ratingsByBookId.get(book.id) ?? [];
    const own = entries.find((e) => e.memberKey === pickerKey);
    const others = entries.filter((e) => e.memberKey !== pickerKey);
    if (!own || others.length === 0) continue;

    const othersAvg = getMeanOfListOfFloats(others.map((o) => o.rating.score));
    let bucket = pairedData.get(pickerKey);
    if (!bucket) {
      bucket = { ownScores: [], othersAvgs: [], diffs: [] };
      pairedData.set(pickerKey, bucket);
    }
    bucket.ownScores.push(own.rating.score);
    bucket.othersAvgs.push(othersAvg);
    bucket.diffs.push(own.rating.score - othersAvg);
  }

  const results: OwnPickBiasItem[] = Array.from(pickers).map((key) => {
    const name = displayNameByKey.get(key) ?? key;
    const bucket = pairedData.get(key);
    if (!bucket || bucket.diffs.length === 0) {
      return { name, bias: null, ownAvg: null, othersAvg: null, sampleCount: 0 };
    }
    return {
      name,
      bias: roundTo(getMeanOfListOfFloats(bucket.diffs), 2),
      ownAvg: roundTo(getMeanOfListOfFloats(bucket.ownScores), 2),
      othersAvg: roundTo(getMeanOfListOfFloats(bucket.othersAvgs), 2),
      sampleCount: bucket.diffs.length,
    };
  });

  return results.sort((a, b) => {
    if (a.bias === null && b.bias === null) return a.name.localeCompare(b.name);
    if (a.bias === null) return 1;
    if (b.bias === null) return -1;
    return b.bias - a.bias || a.name.localeCompare(b.name);
  });
}

export function getTastePairs(books: Book[], ratings: Rating[]): TastePairsResult {
  const { displayNameByKey, scoresByMember } = buildClubIndex(books, ratings);
  const memberKeys = Array.from(scoresByMember.keys()).sort((a, b) =>
    (displayNameByKey.get(a) ?? a).localeCompare(displayNameByKey.get(b) ?? b),
  );

  const allPairs: TastePairItem[] = [];
  for (let i = 0; i < memberKeys.length; i += 1) {
    for (let j = i + 1; j < memberKeys.length; j += 1) {
      const keyA = memberKeys[i];
      const keyB = memberKeys[j];
      const scoresA = scoresByMember.get(keyA)!;
      const scoresB = scoresByMember.get(keyB)!;
      const diffs: number[] = [];
      for (const [bookId, scoreA] of scoresA.entries()) {
        const scoreB = scoresB.get(bookId);
        if (scoreB !== undefined) {
          diffs.push(Math.abs(scoreA - scoreB));
        }
      }
      if (diffs.length === 0) continue;
      const avgDiff = getMeanOfListOfFloats(diffs);
      allPairs.push({
        memberA: displayNameByKey.get(keyA) ?? keyA,
        memberB: displayNameByKey.get(keyB) ?? keyB,
        avgDiff: roundTo(avgDiff, 2),
        similarityPct: Math.max(0, Math.min(100, Math.round((1 - avgDiff / 10) * 100))),
        sharedCount: diffs.length,
      });
    }
  }

  let minShared = 3;
  let eligible = allPairs.filter((p) => p.sharedCount >= minShared);
  if (eligible.length === 0) {
    minShared = 2;
    eligible = allPairs.filter((p) => p.sharedCount >= minShared);
  }
  if (eligible.length === 0) {
    minShared = 1;
    eligible = allPairs;
  }

  const twins = [...eligible]
    .sort(
      (a, b) =>
        a.avgDiff - b.avgDiff ||
        b.sharedCount - a.sharedCount ||
        a.memberA.localeCompare(b.memberA),
    )
    .slice(0, 10);

  const rivals = [...eligible]
    .sort(
      (a, b) =>
        b.avgDiff - a.avgDiff ||
        b.sharedCount - a.sharedCount ||
        a.memberA.localeCompare(b.memberA),
    )
    .slice(0, 10);

  const byMember = new Map<
    string,
    { twin: MemberTasteMatch | null; rival: MemberTasteMatch | null }
  >();

  for (const key of memberKeys) {
    const name = displayNameByKey.get(key) ?? key;
    const mine = eligible
      .filter((p) => p.memberA === name || p.memberB === name)
      .map((p) => ({
        name: p.memberA === name ? p.memberB : p.memberA,
        avgDiff: p.avgDiff,
        sharedCount: p.sharedCount,
      }));
    if (mine.length === 0) {
      byMember.set(key, { twin: null, rival: null });
      continue;
    }
    const sortedAsc = [...mine].sort(
      (a, b) =>
        a.avgDiff - b.avgDiff ||
        b.sharedCount - a.sharedCount ||
        a.name.localeCompare(b.name),
    );
    const twin = sortedAsc[0];
    const rival = sortedAsc.length >= 2 ? sortedAsc[sortedAsc.length - 1] : null;
    byMember.set(key, { twin, rival });
  }

  return { twins, rivals, minShared, byMember };
}

export function getContrarianScores(books: Book[], ratings: Rating[]): ContrarianItem[] {
  const { displayNameByKey, ratingsByBookId } = buildClubIndex(books, ratings);
  const memberDiffs = new Map<string, { abs: number[]; signed: number[] }>();

  for (const book of books) {
    const entries = ratingsByBookId.get(book.id) ?? [];
    if (entries.length < 2) continue;
    for (const entry of entries) {
      const others = entries.filter((o) => o.memberKey !== entry.memberKey);
      if (others.length === 0) continue;
      const othersAvg = getMeanOfListOfFloats(others.map((o) => o.rating.score));
      const diff = entry.rating.score - othersAvg;
      let bucket = memberDiffs.get(entry.memberKey);
      if (!bucket) {
        bucket = { abs: [], signed: [] };
        memberDiffs.set(entry.memberKey, bucket);
      }
      bucket.abs.push(Math.abs(diff));
      bucket.signed.push(diff);
    }
  }

  return Array.from(memberDiffs.entries())
    .map(([key, bucket]) => ({
      name: displayNameByKey.get(key) ?? key,
      avgAbsDiff: roundTo(getMeanOfListOfFloats(bucket.abs), 2),
      meanSignedDiff: roundTo(getMeanOfListOfFloats(bucket.signed), 2),
      sampleCount: bucket.abs.length,
    }))
    .sort(
      (a, b) =>
        b.avgAbsDiff - a.avgAbsDiff ||
        b.sampleCount - a.sampleCount ||
        a.name.localeCompare(b.name),
    );
}

export function getBiggestHotTakes(
  books: Book[],
  ratings: Rating[],
  count = 12,
): HotTakeItem[] {
  const { ratingsByBookId } = buildClubIndex(books, ratings);

  const collect = (minOthers: number): HotTakeItem[] => {
    const takes: HotTakeItem[] = [];
    for (const book of books) {
      const entries = ratingsByBookId.get(book.id) ?? [];
      if (entries.length < minOthers + 1) continue;
      for (const entry of entries) {
        const others = entries.filter((o) => o.memberKey !== entry.memberKey);
        if (others.length < minOthers) continue;
        const othersAvg = getMeanOfListOfFloats(others.map((o) => o.rating.score));
        const diff = entry.rating.score - othersAvg;
        if (Math.abs(diff) < 0.01) continue;
        takes.push({
          id: `${book.id}-${entry.memberKey}`,
          memberName: entry.displayName,
          bookTitle: book.title,
          bookAuthor: book.author,
          score: entry.rating.score,
          othersAvg: roundTo(othersAvg, 2),
          diff: roundTo(diff, 2),
          absDiff: roundTo(Math.abs(diff), 2),
          feedback: entry.rating.feedback?.trim() || '',
        });
      }
    }
    return takes;
  };

  let takes = collect(2);
  if (takes.length === 0) {
    takes = collect(1);
  }

  return takes
    .sort(
      (a, b) =>
        b.absDiff - a.absDiff ||
        a.bookTitle.localeCompare(b.bookTitle) ||
        a.memberName.localeCompare(b.memberName),
    )
    .slice(0, count);
}

export function getFanClubStats(books: Book[], ratings: Rating[]): FanClubEntry[] {
  const { displayNameByKey, ratingsByBookId } = buildClubIndex(books, ratings);
  // directed: raterKey -> (pickerKey -> scores[])
  const directed = new Map<string, Map<string, number[]>>();

  for (const book of books) {
    const pickerKey = normalizeNameKey(book.nominatedBy || '');
    if (!pickerKey) continue;
    const entries = ratingsByBookId.get(book.id) ?? [];
    for (const entry of entries) {
      if (entry.memberKey === pickerKey) continue;
      let pickerMap = directed.get(entry.memberKey);
      if (!pickerMap) {
        pickerMap = new Map();
        directed.set(entry.memberKey, pickerMap);
      }
      const list = pickerMap.get(pickerKey) ?? [];
      list.push(entry.rating.score);
      pickerMap.set(pickerKey, list);
    }
  }

  const pickBest = (candidates: Map<string, number[]>): FanRelation | null => {
    const all = Array.from(candidates.entries()).map(([key, scores]) => ({
      name: displayNameByKey.get(key) ?? key,
      avgScore: roundTo(getMeanOfListOfFloats(scores), 2),
      count: scores.length,
    }));
    if (all.length === 0) return null;
    const preferred = all.filter((c) => c.count >= 2);
    const pool = preferred.length > 0 ? preferred : all;
    pool.sort(
      (a, b) =>
        b.avgScore - a.avgScore ||
        b.count - a.count ||
        a.name.localeCompare(b.name),
    );
    return pool[0];
  };

  const allMembers = Array.from(displayNameByKey.keys()).sort((a, b) =>
    (displayNameByKey.get(a) ?? a).localeCompare(displayNameByKey.get(b) ?? b),
  );

  return allMembers
    .map((memberKey) => {
      const name = displayNameByKey.get(memberKey) ?? memberKey;
      const givenToPickers = directed.get(memberKey) ?? new Map<string, number[]>();
      const favoritePicker = pickBest(givenToPickers);

      const receivedFromRaters = new Map<string, number[]>();
      for (const [raterKey, pickerMap] of directed.entries()) {
        const scores = pickerMap.get(memberKey);
        if (scores && scores.length > 0) {
          receivedFromRaters.set(raterKey, scores);
        }
      }
      const biggestFan = pickBest(receivedFromRaters);

      return { name, favoritePicker, biggestFan };
    })
    .filter((entry) => entry.favoritePicker !== null || entry.biggestFan !== null);
}

export function getRatingDistribution(
  ratings: Rating[],
  memberName?: string,
): RatingDistributionResult {
  const filterKey = memberName ? normalizeNameKey(memberName) : null;
  const filtered = filterKey
    ? ratings.filter((r) => normalizeNameKey(r.memberName) === filterKey)
    : ratings;
  const counts = new Array<number>(11).fill(0);
  const scores: number[] = [];

  for (const r of filtered) {
    if (!Number.isFinite(r.score)) continue;
    scores.push(r.score);
    const bucketIdx = Math.max(0, Math.min(10, Math.floor(r.score)));
    counts[bucketIdx] += 1;
  }

  const total = scores.length;
  const buckets: RatingDistributionBucket[] = counts.map((count, score) => ({
    score,
    label: String(score),
    rangeLabel: score === 10 ? '10' : `${score}.0–${score}.9`,
    count,
    pct: total > 0 ? Math.round((count / total) * 100) : 0,
  }));

  return {
    buckets,
    total,
    mean: total > 0 ? roundTo(getMeanOfListOfFloats(scores), 2) : null,
    median: total > 0 ? roundTo(getMedian(scores) ?? 0, 2) : null,
  };
}

export function getRaterStyles(books: Book[], ratings: Rating[]): RaterStyleItem[] {
  const { displayNameByKey, scoresByMember } = buildClubIndex(books, ratings);
  const allScores: number[] = [];
  for (const scoreMap of scoresByMember.values()) {
    for (const s of scoreMap.values()) {
      allScores.push(s);
    }
  }
  const clubMean = allScores.length ? getMeanOfListOfFloats(allScores) : 5;

  const items: RaterStyleItem[] = [];
  for (const [key, scoreMap] of scoresByMember.entries()) {
    const scores = Array.from(scoreMap.values());
    if (scores.length === 0) continue;
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    const avgScore = roundTo(getMeanOfListOfFloats(scores), 2);
    const stdDev = roundTo(getStdDev(scores), 2);

    let styleLabel = 'Balanced';
    if (scores.length < 3) {
      styleLabel = 'New Rater';
    } else if (stdDev >= 2.15) {
      styleLabel = 'All-or-Nothing';
    } else if (stdDev <= 1.05) {
      styleLabel = 'Steady Hand';
    } else if (avgScore >= clubMean + 0.65) {
      styleLabel = 'Generous';
    } else if (avgScore <= clubMean - 0.65) {
      styleLabel = 'Tough Critic';
    }

    items.push({
      name: displayNameByKey.get(key) ?? key,
      count: scores.length,
      minScore,
      maxScore,
      avgScore,
      stdDev,
      styleLabel,
    });
  }

  return items.sort(
    (a, b) =>
      b.stdDev - a.stdDev ||
      b.count - a.count ||
      a.name.localeCompare(b.name),
  );
}

function isEnglishLanguage(rawLang: string): boolean {
  const clean = rawLang.trim().toLowerCase();
  return clean === 'en' || clean.startsWith('en-') || clean === 'english';
}

export function getEnrichedMemberStats(
  memberStats: MemberParticipationStat[],
  books: Book[],
  ratings: Rating[],
  fanClub: FanClubEntry[],
  tastePairs: TastePairsResult,
): MemberEnrichedStat[] {
  const { bookByKey, ratingsByBookId, scoresByMember } = buildClubIndex(books, ratings);
  const fanByKey = new Map<string, FanClubEntry>();
  for (const entry of fanClub) {
    fanByKey.set(normalizeNameKey(entry.name), entry);
  }

  const dnfTitlesByMember = new Map<string, string[]>();
  for (const book of books) {
    const entries = ratingsByBookId.get(book.id) ?? [];
    for (const entry of entries) {
      if (entry.rating.didNotFinish) {
        const list = dnfTitlesByMember.get(entry.memberKey) ?? [];
        list.push(book.title);
        dnfTitlesByMember.set(entry.memberKey, list);
      }
    }
  }

  const picksByMember = new Map<string, Book[]>();
  for (const book of books) {
    const key = normalizeNameKey(book.nominatedBy || '');
    if (!key) continue;
    const list = picksByMember.get(key) ?? [];
    list.push(book);
    picksByMember.set(key, list);
  }

  return memberStats.map((base) => {
    const key = normalizeNameKey(base.name);
    const picks = picksByMember.get(key) ?? [];

    const ratedPicks = base.pickedBooksList.filter(
      (b): b is MemberPickedBook & { averageRating: number } =>
        b.averageRating !== null,
    );
    const sortedPicks = [...ratedPicks].sort(
      (a, b) => b.averageRating - a.averageRating || b.createdAtMs - a.createdAtMs,
    );
    const bestPick = sortedPicks.length >= 1 ? sortedPicks[0] : null;
    const worstPick =
      sortedPicks.length >= 2 ? sortedPicks[sortedPicks.length - 1] : null;

    const addCountedLabel = (
      map: Map<string, CountedLabel>,
      rawLabel: string,
    ) => {
      const clean = rawLabel.trim();
      if (!clean || clean.toLowerCase() === 'unspecified') return;
      const lKey = clean.toLowerCase();
      const existing = map.get(lKey);
      if (existing) {
        existing.count += 1;
        if (
          existing.label === existing.label.toLowerCase() &&
          clean !== clean.toLowerCase()
        ) {
          existing.label = clean;
        }
      } else {
        map.set(lKey, { label: clean, count: 1 });
      }
    };

    const sortCounted = (map: Map<string, CountedLabel>): CountedLabel[] =>
      Array.from(map.values()).sort(
        (a, b) => b.count - a.count || a.label.localeCompare(b.label),
      );

    const picksWithLang = picks.filter(
      (b) => b.language && formatLanguageLabel(b.language) !== 'Unspecified',
    );
    const nonEnglishCounts = new Map<string, CountedLabel>();
    let nonEnglishCount = 0;
    for (const book of picksWithLang) {
      if (!isEnglishLanguage(book.language)) {
        nonEnglishCount += 1;
        addCountedLabel(nonEnglishCounts, formatLanguageLabel(book.language));
      }
    }
    const nonEnglishPct = picksWithLang.length
      ? Math.round((nonEnglishCount / picksWithLang.length) * 100)
      : null;

    const countryCounts = new Map<string, CountedLabel>();
    const genreCounts = new Map<string, CountedLabel>();
    for (const book of picks) {
      if (book.countryOfOrigin) {
        addCountedLabel(countryCounts, book.countryOfOrigin);
      }
      if (book.genre) {
        addCountedLabel(genreCounts, book.genre);
      }
    }

    const nonEnglishLanguagesList = sortCounted(nonEnglishCounts);
    const countriesList = sortCounted(countryCounts);
    const genresList = sortCounted(genreCounts);
    const topGenreEntry = genresList[0];

    const femaleScoresGiven: number[] = [];
    const maleScoresGiven: number[] = [];
    const memberScores = scoresByMember.get(key);
    if (memberScores) {
      for (const [bookId, score] of memberScores.entries()) {
        const book = bookByKey.get(bookId);
        if (!book) continue;
        const gender = normalizeAuthorGender(book.authorGender || '');
        if (gender === 'Female') femaleScoresGiven.push(score);
        else if (gender === 'Male') maleScoresGiven.push(score);
      }
    }

    const awardWinnerTitles: string[] = [];
    const debutNovelTitles: string[] = [];
    let debutKnownCount = 0;
    const rereadTitles: string[] = [];
    const blindPickTitles: string[] = [];
    for (const book of picks) {
      if (parseAwardsList(book.awards).length > 0) {
        awardWinnerTitles.push(book.title);
      }
      if (typeof book.debutNovel === 'boolean') {
        debutKnownCount += 1;
        if (book.debutNovel) debutNovelTitles.push(book.title);
      }
      if (book.pickType === 'reread') rereadTitles.push(book.title);
      else if (book.pickType === 'blind_pick') blindPickTitles.push(book.title);
    }
    const awardWinnersPct = picks.length
      ? Math.round((awardWinnerTitles.length / picks.length) * 100)
      : null;
    const debutNovelsPct = debutKnownCount
      ? Math.round((debutNovelTitles.length / debutKnownCount) * 100)
      : null;
    const dnfTitles = [...(dnfTitlesByMember.get(key) ?? [])].sort((a, b) =>
      a.localeCompare(b),
    );

    const fanEntry = fanByKey.get(key);
    const pairEntry = tastePairs.byMember.get(key);

    return {
      base,
      bestPick,
      worstPick,
      nonEnglishPct,
      nonEnglishLanguagesList,
      uniqueCountries: countriesList.length,
      countriesList,
      uniqueGenres: genresList.length,
      genresList,
      topGenre: topGenreEntry ? topGenreEntry.label : null,
      avgGivenFemale: femaleScoresGiven.length
        ? roundTo(getMeanOfListOfFloats(femaleScoresGiven), 2)
        : null,
      avgGivenMale: maleScoresGiven.length
        ? roundTo(getMeanOfListOfFloats(maleScoresGiven), 2)
        : null,
      awardWinnersPct,
      awardWinnerTitles: awardWinnerTitles.sort((a, b) => a.localeCompare(b)),
      debutNovelsPct,
      debutNovelTitles: debutNovelTitles.sort((a, b) => a.localeCompare(b)),
      debutKnownCount,
      rereadCount: rereadTitles.length,
      blindPickCount: blindPickTitles.length,
      rereadTitles: rereadTitles.sort((a, b) => a.localeCompare(b)),
      blindPickTitles: blindPickTitles.sort((a, b) => a.localeCompare(b)),
      dnfCount: dnfTitles.length,
      dnfTitles,
      favoritePicker: fanEntry?.favoritePicker ?? null,
      biggestFan: fanEntry?.biggestFan ?? null,
      bookTwin: pairEntry?.twin ?? null,
      bookRival: pairEntry?.rival ?? null,
    };
  });
}

export function getClubTrends(books: Book[], ratings: Rating[]): ClubTrendsData {
  const datedBooks = books.filter(
    (b) => Number.isFinite(b.createdAtMs) && b.createdAtMs > 0,
  );
  if (datedBooks.length === 0) {
    return {
      yearly: [],
      avgBooksPerYear: null,
      avgDaysBetweenPicks: null,
      bestYear: null,
      mostActiveYear: null,
    };
  }

  const byYear = new Map<
    number,
    { booksCount: number; ratingSum: number; ratedBooksCount: number }
  >();

  for (const book of datedBooks) {
    const year = new Date(book.createdAtMs).getFullYear();
    if (!Number.isFinite(year) || year < 1990 || year > 2100) continue;
    let bucket = byYear.get(year);
    if (!bucket) {
      bucket = { booksCount: 0, ratingSum: 0, ratedBooksCount: 0 };
      byYear.set(year, bucket);
    }
    bucket.booksCount += 1;
    const avg = getEffectiveBookAverage(book, ratings);
    if (avg !== null) {
      bucket.ratingSum += avg;
      bucket.ratedBooksCount += 1;
    }
  }

  const yearly: YearlyTrendItem[] = Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, bucket]) => ({
      year,
      booksCount: bucket.booksCount,
      avgRating:
        bucket.ratedBooksCount > 0
          ? roundTo(bucket.ratingSum / bucket.ratedBooksCount, 2)
          : null,
      ratingsCount: bucket.ratedBooksCount,
    }));

  const sortedTimestamps = datedBooks
    .map((b) => b.createdAtMs)
    .sort((a, b) => a - b);
  const firstTs = sortedTimestamps[0];
  const lastTs = sortedTimestamps[sortedTimestamps.length - 1];
  const msPerDay = 86_400_000;
  const spanDays = Math.max(0, (lastTs - firstTs) / msPerDay);

  const avgDaysBetweenPicks =
    sortedTimestamps.length >= 2 && spanDays > 0
      ? Math.round(spanDays / (sortedTimestamps.length - 1))
      : null;

  const spanYears = Math.max(1, spanDays / 365.25);
  const avgBooksPerYear = roundTo(datedBooks.length / spanYears, 1);

  const ratedYears = yearly.filter(
    (y): y is YearlyTrendItem & { avgRating: number } => y.avgRating !== null,
  );
  const bestYear =
    ratedYears.length > 0
      ? [...ratedYears].sort(
          (a, b) =>
            b.avgRating - a.avgRating ||
            b.booksCount - a.booksCount ||
            b.year - a.year,
        )[0]
      : null;

  const mostActiveYear =
    yearly.length > 0
      ? [...yearly].sort(
          (a, b) => b.booksCount - a.booksCount || b.year - a.year,
        )[0]
      : null;

  return {
    yearly,
    avgBooksPerYear,
    avgDaysBetweenPicks,
    bestYear: bestYear
      ? {
          year: bestYear.year,
          avgRating: bestYear.avgRating,
          booksCount: bestYear.booksCount,
        }
      : null,
    mostActiveYear: mostActiveYear
      ? { year: mostActiveYear.year, booksCount: mostActiveYear.booksCount }
      : null,
  };
}

function buildRepeats(
  books: Book[],
  ratings: Rating[],
  getRaw: (book: Book) => string,
): RepeatEntityItem[] {
  const groups = new Map<
    string,
    { label: string; ratingSum: number; ratedCount: number; titles: string[] }
  >();

  for (const book of books) {
    const clean = getRaw(book)?.trim();
    if (!clean || clean.toLowerCase() === 'unspecified') continue;
    const key = clean.toLowerCase().replace(/\s+/g, ' ');
    let group = groups.get(key);
    if (!group) {
      group = { label: clean, ratingSum: 0, ratedCount: 0, titles: [] };
      groups.set(key, group);
    } else if (
      group.label === group.label.toLowerCase() &&
      clean !== clean.toLowerCase()
    ) {
      group.label = clean;
    }
    group.titles.push(book.title);
    const avg = getEffectiveBookAverage(book, ratings);
    if (avg !== null) {
      group.ratingSum += avg;
      group.ratedCount += 1;
    }
  }

  return Array.from(groups.values())
    .filter((g) => g.titles.length >= 2)
    .map((g) => ({
      label: g.label,
      count: g.titles.length,
      avgRating:
        g.ratedCount > 0 ? roundTo(g.ratingSum / g.ratedCount, 2) : null,
      titles: g.titles,
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
        a.label.localeCompare(b.label),
    );
}

export function getRepeatAuthors(
  books: Book[],
  ratings: Rating[],
): RepeatEntityItem[] {
  return buildRepeats(books, ratings, (b) => b.author);
}

export function getAwardsLeaderboard(
  books: Book[],
  ratings: Rating[],
): RepeatEntityItem[] {
  const groups = new Map<
    string,
    { label: string; ratingSum: number; ratedCount: number; titles: string[] }
  >();

  for (const book of books) {
    const awards = parseAwardsList(book.awards);
    if (awards.length === 0) continue;
    const avg = getEffectiveBookAverage(book, ratings);
    for (const award of awards) {
      const key = award.toLowerCase();
      let group = groups.get(key);
      if (!group) {
        group = { label: award, ratingSum: 0, ratedCount: 0, titles: [] };
        groups.set(key, group);
      } else if (
        group.label === group.label.toLowerCase() &&
        award !== award.toLowerCase()
      ) {
        group.label = award;
      }
      group.titles.push(book.title);
      if (avg !== null) {
        group.ratingSum += avg;
        group.ratedCount += 1;
      }
    }
  }

  return Array.from(groups.values())
    .map((g) => ({
      label: g.label,
      count: g.titles.length,
      avgRating:
        g.ratedCount > 0 ? roundTo(g.ratingSum / g.ratedCount, 2) : null,
      titles: [...g.titles].sort((a, b) => a.localeCompare(b)),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        (b.avgRating ?? -1) - (a.avgRating ?? -1) ||
        a.label.localeCompare(b.label),
    );
}

export function getDnfStats(books: Book[], ratings: Rating[]): DnfStatsResult {
  const { ratingsByBookId } = buildClubIndex(books, ratings);
  const finishedScores: number[] = [];
  const dnfScores: number[] = [];
  const byBook: DnfBookItem[] = [];
  const memberTotals = new Map<
    string,
    { name: string; ratingCount: number; titles: string[] }
  >();

  for (const book of books) {
    const entries = ratingsByBookId.get(book.id) ?? [];
    const dnfMembers: string[] = [];
    for (const entry of entries) {
      let mem = memberTotals.get(entry.memberKey);
      if (!mem) {
        mem = { name: entry.displayName, ratingCount: 0, titles: [] };
        memberTotals.set(entry.memberKey, mem);
      }
      mem.ratingCount += 1;
      if (entry.rating.didNotFinish) {
        dnfScores.push(entry.rating.score);
        dnfMembers.push(entry.displayName);
        mem.titles.push(book.title);
      } else {
        finishedScores.push(entry.rating.score);
      }
    }
    if (dnfMembers.length > 0) {
      byBook.push({
        id: book.id,
        title: book.title,
        author: book.author,
        dnfCount: dnfMembers.length,
        ratingCount: entries.length,
        dnfPct: Math.round((dnfMembers.length / entries.length) * 100),
        members: dnfMembers.sort((a, b) => a.localeCompare(b)),
        averageRating: getEffectiveBookAverage(book, ratings),
      });
    }
  }

  const byMember: DnfMemberItem[] = Array.from(memberTotals.values())
    .filter((m) => m.titles.length > 0)
    .map((m) => ({
      name: m.name,
      dnfCount: m.titles.length,
      ratingCount: m.ratingCount,
      dnfPct: Math.round((m.titles.length / m.ratingCount) * 100),
      titles: [...m.titles].sort((a, b) => a.localeCompare(b)),
    }))
    .sort(
      (a, b) =>
        b.dnfCount - a.dnfCount ||
        b.dnfPct - a.dnfPct ||
        a.name.localeCompare(b.name),
    );

  byBook.sort(
    (a, b) =>
      b.dnfCount - a.dnfCount ||
      b.dnfPct - a.dnfPct ||
      a.title.localeCompare(b.title),
  );

  const totalRatings = finishedScores.length + dnfScores.length;
  const totalDnfs = dnfScores.length;

  return {
    totalRatings,
    totalDnfs,
    completionRatePct:
      totalRatings > 0
        ? Math.round(((totalRatings - totalDnfs) / totalRatings) * 100)
        : null,
    finishedAvg:
      finishedScores.length > 0
        ? roundTo(getMeanOfListOfFloats(finishedScores), 2)
        : null,
    dnfAvg:
      dnfScores.length > 0 ? roundTo(getMeanOfListOfFloats(dnfScores), 2) : null,
    byBook,
    byMember,
  };
}

/** Maps common lowercase country names/aliases to exact world-atlas countries-110m names. */
const COUNTRY_ALIASES: Record<string, string> = {
  us: 'United States of America',
  'u.s.': 'United States of America',
  'u.s.a.': 'United States of America',
  usa: 'United States of America',
  'united states': 'United States of America',
  'united states of america': 'United States of America',
  america: 'United States of America',
  uk: 'United Kingdom',
  'u.k.': 'United Kingdom',
  britain: 'United Kingdom',
  'great britain': 'United Kingdom',
  england: 'United Kingdom',
  scotland: 'United Kingdom',
  wales: 'United Kingdom',
  'northern ireland': 'United Kingdom',
  'united kingdom': 'United Kingdom',
  eire: 'Ireland',
  'republic of ireland': 'Ireland',
  holland: 'Netherlands',
  'the netherlands': 'Netherlands',
  'czech republic': 'Czechia',
  czechoslovakia: 'Czechia',
  russia: 'Russia',
  'russian federation': 'Russia',
  'soviet union': 'Russia',
  ussr: 'Russia',
  korea: 'South Korea',
  'republic of korea': 'South Korea',
  'korea, south': 'South Korea',
  'south korea': 'South Korea',
  'north korea': 'North Korea',
  'dprk': 'North Korea',
  'korea, north': 'North Korea',
  'ivory coast': "Côte d'Ivoire",
  "cote d'ivoire": "Côte d'Ivoire",
  'cote divoire': "Côte d'Ivoire",
  bosnia: 'Bosnia and Herz.',
  'bosnia and herzegovina': 'Bosnia and Herz.',
  'bosnia & herzegovina': 'Bosnia and Herz.',
  'central african republic': 'Central African Rep.',
  drc: 'Dem. Rep. Congo',
  'dr congo': 'Dem. Rep. Congo',
  'democratic republic of the congo': 'Dem. Rep. Congo',
  'democratic republic of congo': 'Dem. Rep. Congo',
  'congo-kinshasa': 'Dem. Rep. Congo',
  'republic of the congo': 'Congo',
  'republic of congo': 'Congo',
  'congo-brazzaville': 'Congo',
  'dominican republic': 'Dominican Rep.',
  'equatorial guinea': 'Eq. Guinea',
  'north macedonia': 'Macedonia',
  burma: 'Myanmar',
  'south sudan': 'S. Sudan',
  'western sahara': 'W. Sahara',
  eswatini: 'eSwatini',
  swaziland: 'eSwatini',
  'türkiye': 'Turkey',
  turkiye: 'Turkey',
  uae: 'United Arab Emirates',
  'u.a.e.': 'United Arab Emirates',
  nz: 'New Zealand',
  'hong kong': 'China',
  'trinidad & tobago': 'Trinidad and Tobago',
  'the bahamas': 'Bahamas',
  'the gambia': 'Gambia',
  'east timor': 'Timor-Leste',
  'viet nam': 'Vietnam',
  'falkland islands': 'Falkland Is.',
  'solomon islands': 'Solomon Is.',
  'northern cyprus': 'N. Cyprus',
  'iran, islamic republic of': 'Iran',
  'persia': 'Iran',
  'syrian arab republic': 'Syria',
  'chinese taipei': 'Taiwan',
  'state of palestine': 'Palestine',
  'palestinian territories': 'Palestine',
  'palestinian territory': 'Palestine',
  'lao pdr': 'Laos',
  'brunei darussalam': 'Brunei',
  'tanzania, united republic of': 'Tanzania',
  'bolivia, plurinational state of': 'Bolivia',
  'venezuela, bolivarian republic of': 'Venezuela',
  'antigua': 'Antigua and Barbuda',
  'puerto rico': 'Puerto Rico',
};

function resolveCountryMapName(
  raw: string,
  knownLowerToExact: Map<string, string>,
): string | null {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean || clean.toLowerCase() === 'unspecified') return null;
  const lower = clean.toLowerCase();
  const alias = COUNTRY_ALIASES[lower];
  if (alias && knownLowerToExact.has(alias.toLowerCase())) {
    return knownLowerToExact.get(alias.toLowerCase())!;
  }
  if (knownLowerToExact.has(lower)) {
    return knownLowerToExact.get(lower)!;
  }
  return null;
}

export function getCountryMapData(
  books: Book[],
  ratings: Rating[],
  knownWorldNames: string[],
): CountryMapData {
  const knownLowerToExact = new Map<string, string>();
  for (const name of knownWorldNames) {
    knownLowerToExact.set(name.toLowerCase(), name);
  }

  const groups = new Map<
    string,
    { ratingSum: number; ratedCount: number; titles: string[] }
  >();
  const unmappedCounts = new Map<string, { label: string; count: number }>();
  let mappedBooksCount = 0;

  for (const book of books) {
    const raw = book.countryOfOrigin?.trim() || '';
    if (!raw || raw.toLowerCase() === 'unspecified') continue;

    let resolvedNames: string[] = [];
    const direct = resolveCountryMapName(raw, knownLowerToExact);
    if (direct) {
      resolvedNames = [direct];
    } else if (raw.includes('/') || raw.includes('&')) {
      const parts = raw
        .split(/[/&]/)
        .map((p) => resolveCountryMapName(p, knownLowerToExact))
        .filter((p): p is string => p !== null);
      resolvedNames = Array.from(new Set(parts));
    }

    if (resolvedNames.length === 0) {
      const uKey = raw.toLowerCase();
      const existing = unmappedCounts.get(uKey);
      if (existing) {
        existing.count += 1;
      } else {
        unmappedCounts.set(uKey, { label: raw, count: 1 });
      }
      continue;
    }

    mappedBooksCount += 1;
    const avg = getEffectiveBookAverage(book, ratings);
    for (const mapName of resolvedNames) {
      let group = groups.get(mapName);
      if (!group) {
        group = { ratingSum: 0, ratedCount: 0, titles: [] };
        groups.set(mapName, group);
      }
      group.titles.push(book.title);
      if (avg !== null) {
        group.ratingSum += avg;
        group.ratedCount += 1;
      }
    }
  }

  const totalBooks = books.length;
  const byMapName = new Map<string, CountryMapItem>();
  let maxCount = 0;

  for (const [mapName, group] of groups.entries()) {
    const count = group.titles.length;
    if (count > maxCount) maxCount = count;
    byMapName.set(mapName, {
      mapName,
      count,
      pct: totalBooks > 0 ? Math.round((count / totalBooks) * 100) : 0,
      avgRating:
        group.ratedCount > 0
          ? roundTo(group.ratingSum / group.ratedCount, 2)
          : null,
      titles: group.titles,
    });
  }

  const unmapped = Array.from(unmappedCounts.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );

  return {
    byMapName,
    maxCount: Math.max(1, maxCount),
    mappedCountriesCount: byMapName.size,
    mappedBooksCount,
    totalBooks,
    unmapped,
  };
}
