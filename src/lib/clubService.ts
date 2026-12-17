import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type FieldValue,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type { Book, BookPickType, Club, GoogleBookResult, MemberFeedbackEntry, Rating } from '../types.ts';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function sanitizeClubId(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function makeRatingDocId(bookId: string, memberName: string): string {
  const normalized = memberName.trim().toLowerCase();
  const slug = normalized
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  const suffix = `${slug || 'member'}-${hash.toString(36)}`;
  return `${bookId}__${suffix}`.slice(0, 128);
}

export async function getClub(clubId: string): Promise<Club | null> {
  const path = `clubs/${clubId}`;
  try {
    const snap = await getDoc(doc(db, 'clubs', clubId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id ?? snap.id),
      name: String(data.name ?? clubId),
      currentBookId: String(data.currentBookId ?? ''),
      createdAt: data.createdAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createClub(clubId: string, name: string): Promise<Club> {
  const cleanId = sanitizeClubId(clubId);
  const cleanName = name.trim().slice(0, 100);
  if (cleanId.length < 2) {
    throw new Error('Club ID must be at least 2 characters (letters, numbers, hyphens, or underscores).');
  }
  if (!cleanName) {
    throw new Error('Club name is required.');
  }

  const path = `clubs/${cleanId}`;
  try {
    const ref = doc(db, 'clubs', cleanId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error('A club with that ID already exists. Try joining it instead.');
    }

    await setDoc(ref, {
      id: cleanId,
      name: cleanName,
      currentBookId: '',
      createdAt: serverTimestamp(),
    });

    return {
      id: cleanId,
      name: cleanName,
      currentBookId: '',
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already exists')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapBookDoc(docSnap: QueryDocumentSnapshot, fallbackClubId: string): Book {
  const d = docSnap.data();
  const rawFeedback = Array.isArray(d.memberFeedback) ? d.memberFeedback : [];
  const memberFeedback: MemberFeedbackEntry[] = rawFeedback
    .filter((item): item is MemberFeedbackEntry => Boolean(item && typeof item.memberName === 'string'))
    .map((item) => ({
      memberName: String(item.memberName).slice(0, 80),
      score: Number(item.score ?? 0),
      feedback: String(item.feedback ?? '').slice(0, 1000),
    }));

  return {
    id: docSnap.id,
    clubId: String(d.clubId ?? fallbackClubId),
    googleBookId: String(d.googleBookId ?? ''),
    nominatedBy: String(d.nominatedBy ?? ''),
    title: String(d.title ?? ''),
    author: String(d.author ?? ''),
    genre: String(d.genre ?? ''),
    rating: Number(d.rating ?? 0),
    ratingCount: Number(d.ratingCount ?? 0),
    memberFeedback,
    coverUrl: String(d.coverUrl ?? ''),
    description: String(d.description ?? ''),
    pageCount: Number(d.pageCount ?? 0),
    publishedDate: String(d.publishedDate ?? ''),
    language: String(d.language ?? ''),
    publisher: String(d.publisher ?? ''),
    authorGender: String(d.authorGender ?? ''),
    countryOfOrigin: String(d.countryOfOrigin ?? ''),
    awards: String(d.awards ?? ''),
    debutNovel: typeof d.debutNovel === 'boolean' ? d.debutNovel : null,
    pickType: d.pickType === 'reread' || d.pickType === 'blind_pick' ? d.pickType : null,
    isCurrent: Boolean(d.isCurrent),
    createdAtMs: typeof d.recordedAtMs === 'number' && d.recordedAtMs > 0 ? d.recordedAtMs : toMillis(d.createdAt),
  };
}

function mapRatingDoc(docSnap: QueryDocumentSnapshot, fallbackClubId: string): Rating {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    clubId: String(d.clubId ?? fallbackClubId),
    bookId: String(d.bookId ?? ''),
    memberName: String(d.memberName ?? ''),
    score: Number(d.score ?? 0),
    feedback: String(d.feedback ?? ''),
    didNotFinish: Boolean(d.didNotFinish),
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
  };
}

export async function fetchClubBooks(clubId: string): Promise<Book[]> {
  const path = `clubs/${clubId}/books`;
  try {
    const q = query(
      collection(db, 'clubs', clubId, 'books'),
      where('clubId', '==', clubId),
      limit(200),
    );
    const snapshot = await getDocs(q);
    const books = snapshot.docs.map((docSnap) => mapBookDoc(docSnap, clubId));
    return books.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchClubRatings(clubId: string): Promise<Rating[]> {
  const path = `clubs/${clubId}/ratings`;
  try {
    const q = query(
      collection(db, 'clubs', clubId, 'ratings'),
      where('clubId', '==', clubId),
      limit(1000),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => mapRatingDoc(docSnap, clubId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToClubUpdates(
  clubId: string,
  callbacks: {
    onClub: (club: Club | null) => void;
    onBooks: (books: Book[]) => void;
    onRatings: (ratings: Rating[]) => void;
    onError: (err: Error) => void;
  },
): () => void {
  const unsubClub = onSnapshot(
    doc(db, 'clubs', clubId),
    (snap) => {
      if (!snap.exists()) {
        callbacks.onClub(null);
        return;
      }
      const data = snap.data();
      callbacks.onClub({
        id: String(data.id ?? snap.id),
        name: String(data.name ?? clubId),
        currentBookId: String(data.currentBookId ?? ''),
        createdAt: data.createdAt,
      });
    },
    (error) => {
      callbacks.onError(error);
    },
  );

  const booksQuery = query(
    collection(db, 'clubs', clubId, 'books'),
    where('clubId', '==', clubId),
    limit(200),
  );
  const unsubBooks = onSnapshot(
    booksQuery,
    (snapshot) => {
      const books = snapshot.docs
        .map((docSnap) => mapBookDoc(docSnap, clubId))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      callbacks.onBooks(books);
    },
    (error) => {
      callbacks.onError(error);
    },
  );

  const ratingsQuery = query(
    collection(db, 'clubs', clubId, 'ratings'),
    where('clubId', '==', clubId),
    limit(1000),
  );
  const unsubRatings = onSnapshot(
    ratingsQuery,
    (snapshot) => {
      callbacks.onRatings(snapshot.docs.map((docSnap) => mapRatingDoc(docSnap, clubId)));
    },
    (error) => {
      callbacks.onError(error);
    },
  );

  return () => {
    unsubClub();
    unsubBooks();
    unsubRatings();
  };
}

export async function addBookToClub(params: {
  clubId: string;
  clubName: string;
  book: GoogleBookResult;
  nominatedBy: string;
  setAsCurrent: boolean;
  existingBooks: Book[];
}): Promise<string> {
  const { clubId, clubName, book, nominatedBy, setAsCurrent, existingBooks } = params;
  const cleanNominator = nominatedBy.trim().slice(0, 80);
  if (!cleanNominator) {
    throw new Error('Name is required.');
  }

  const booksCollection = collection(db, 'clubs', clubId, 'books');
  const newBookRef = doc(booksCollection);
  const path = `clubs/${clubId}/books/${newBookRef.id}`;

  try {
    const batch = writeBatch(db);

    if (setAsCurrent) {
      for (const existing of existingBooks) {
        if (existing.isCurrent) {
          batch.update(doc(db, 'clubs', clubId, 'books', existing.id), {
            isCurrent: false,
          });
        }
      }
      batch.update(doc(db, 'clubs', clubId), {
        name: clubName.slice(0, 100),
        currentBookId: newBookRef.id,
      });
    }

    batch.set(newBookRef, {
      clubId,
      googleBookId: book.googleBookId.slice(0, 128),
      nominatedBy: cleanNominator,
      title: book.title.slice(0, 250),
      author: book.author.slice(0, 200),
      genre: book.genre.slice(0, 120),
      rating: 0,
      ratingCount: 0,
      memberFeedback: [],
      coverUrl: book.coverUrl.slice(0, 1000),
      description: book.description.slice(0, 5000),
      pageCount: Math.max(0, Math.min(20000, Math.round(book.pageCount || 0))),
      publishedDate: book.publishedDate.slice(0, 40),
      language: book.language.slice(0, 20),
      publisher: book.publisher.slice(0, 150),
      authorGender: '',
      countryOfOrigin: '',
      awards: '',
      isCurrent: setAsCurrent,
      createdAt: serverTimestamp(),
      recordedAtMs: Date.now(),
    });

    await batch.commit();
    return newBookRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setBookAsCurrent(
  clubId: string,
  clubName: string,
  bookId: string,
  existingBooks: Book[],
): Promise<void> {
  const path = `clubs/${clubId}/books/${bookId}`;
  try {
    const batch = writeBatch(db);
    for (const b of existingBooks) {
      if (b.id === bookId && !b.isCurrent) {
        batch.update(doc(db, 'clubs', clubId, 'books', b.id), { isCurrent: true });
      } else if (b.id !== bookId && b.isCurrent) {
        batch.update(doc(db, 'clubs', clubId, 'books', b.id), { isCurrent: false });
      }
    }
    batch.update(doc(db, 'clubs', clubId), {
      name: clubName.slice(0, 100),
      currentBookId: bookId,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function normalizeCountryTag(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const compact = clean.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
  if (
    compact === 'usa' ||
    compact === 'us' ||
    compact === 'united states' ||
    compact === 'united states of america'
  ) {
    return 'U.S.A.';
  }
  if (compact === 'uk' || compact === 'united kingdom') {
    return 'U.K.';
  }
  return clean.slice(0, 80);
}

function normalizeAuthorGenderTag(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const lower = clean.toLowerCase();
  if (lower === 'male' || lower === 'm') return 'Male';
  if (lower === 'female' || lower === 'f') return 'Female';
  if (lower === 'non-binary' || lower === 'nonbinary') return 'Non-binary';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60);
}

function normalizeAwardsTag(raw: string): string {
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(', ')
    .slice(0, 300);
}

export async function updateBookTags(
  clubId: string,
  bookId: string,
  tags: {
    genre: string;
    authorGender: string;
    countryOfOrigin: string;
    language?: string;
    publishedDate?: string;
    awards?: string;
    debutNovel?: boolean | null;
    pickType?: BookPickType | null;
  },
): Promise<void> {
  const path = `clubs/${clubId}/books/${bookId}`;
  try {
    const payload: Record<string, string | boolean | FieldValue> = {
      genre: tags.genre.trim().slice(0, 120),
      authorGender: normalizeAuthorGenderTag(tags.authorGender),
      countryOfOrigin: normalizeCountryTag(tags.countryOfOrigin),
    };
    if (typeof tags.language === 'string') {
      payload.language = tags.language.trim().slice(0, 20);
    }
    if (typeof tags.publishedDate === 'string') {
      payload.publishedDate = tags.publishedDate.trim().slice(0, 40);
    }
    if (typeof tags.awards === 'string') {
      payload.awards = normalizeAwardsTag(tags.awards);
    }
    if (tags.debutNovel !== undefined) {
      payload.debutNovel =
        typeof tags.debutNovel === 'boolean' ? tags.debutNovel : deleteField();
    }
    if (tags.pickType !== undefined) {
      payload.pickType =
        tags.pickType === 'reread' || tags.pickType === 'blind_pick'
          ? tags.pickType
          : deleteField();
    }
    const batch = writeBatch(db);
    batch.update(doc(db, 'clubs', clubId, 'books', bookId), payload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveBookRating(params: {
  clubId: string;
  bookId: string;
  ratingId?: string;
  memberName: string;
  score: number;
  feedback: string;
  didNotFinish?: boolean;
  existingBookRatings: Rating[];
}): Promise<void> {
  const {
    clubId,
    bookId,
    ratingId: explicitRatingId,
    memberName,
    score,
    feedback,
    didNotFinish = false,
    existingBookRatings,
  } = params;
  const cleanName = memberName.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Please choose or enter your member name first.');
  }

  const normalizedName = cleanName.toLowerCase();
  const matchedExisting =
    (explicitRatingId
      ? existingBookRatings.find((r) => r.id === explicitRatingId)
      : undefined) ??
    existingBookRatings.find(
      (r) => Boolean(r.id) && r.memberName.trim().toLowerCase() === normalizedName,
    );
  const displayName = (matchedExisting?.memberName || cleanName).trim().slice(0, 80);

  const normalizedScore = Math.round(Math.min(10, Math.max(0, score)) * 2) / 2;
  const cleanFeedback = feedback.trim().slice(0, 1000);
  const cleanDidNotFinish = Boolean(didNotFinish);
  const ratingId =
    explicitRatingId?.trim() ||
    matchedExisting?.id ||
    makeRatingDocId(bookId, cleanName);
  const ratingRef = doc(db, 'clubs', clubId, 'ratings', ratingId);
  const bookRef = doc(db, 'clubs', clubId, 'books', bookId);
  const path = `clubs/${clubId}/ratings/${ratingId}`;

  try {
    const existingSnap = await getDoc(ratingRef);
    const batch = writeBatch(db);

    if (existingSnap.exists()) {
      batch.update(ratingRef, {
        score: normalizedScore,
        feedback: cleanFeedback,
        didNotFinish: cleanDidNotFinish,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ratingRef, {
        clubId,
        bookId,
        memberName: displayName,
        score: normalizedScore,
        feedback: cleanFeedback,
        didNotFinish: cleanDidNotFinish,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Recompute book's average rating and compact memberFeedback preview list
    const mergedMap = new Map<string, MemberFeedbackEntry>();
    for (const r of existingBookRatings) {
      mergedMap.set(r.memberName.trim().toLowerCase(), {
        memberName: r.memberName.slice(0, 80),
        score: r.score,
        feedback: r.feedback.slice(0, 1000),
      });
    }
    mergedMap.set(displayName.toLowerCase(), {
      memberName: displayName,
      score: normalizedScore,
      feedback: cleanFeedback,
    });

    const entries = Array.from(mergedMap.values());
    const avg =
      entries.length > 0
        ? Math.round((entries.reduce((acc, item) => acc + item.score, 0) / entries.length) * 100) / 100
        : 0;

    batch.update(bookRef, {
      rating: avg,
      ratingCount: entries.length,
      memberFeedback: entries.slice(0, 50),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteClubBook(
  clubId: string,
  club: Club,
  bookId: string,
  bookRatings: Rating[],
): Promise<void> {
  const path = `clubs/${clubId}/books/${bookId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'clubs', clubId, 'books', bookId));
    for (const r of bookRatings) {
      batch.delete(doc(db, 'clubs', clubId, 'ratings', r.id));
    }
    if (club.currentBookId === bookId) {
      batch.update(doc(db, 'clubs', clubId), {
        name: club.name.slice(0, 100),
        currentBookId: '',
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
