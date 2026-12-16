export type ActiveTab = 'home' | 'add' | 'club';

export type BookPickType = 'reread' | 'blind_pick';

export interface MemberFeedbackEntry {
  memberName: string;
  score: number;
  feedback: string;
}

export interface Club {
  id: string;
  name: string;
  currentBookId: string;
  createdAt?: unknown;
}

export interface Book {
  id: string;
  clubId: string;
  googleBookId: string;
  nominatedBy: string;
  title: string;
  author: string;
  genre: string;
  rating: number;
  ratingCount: number;
  memberFeedback: MemberFeedbackEntry[];
  coverUrl: string;
  description: string;
  pageCount: number;
  publishedDate: string;
  language: string;
  publisher: string;
  authorGender: string;
  countryOfOrigin: string;
  awards: string;
  debutNovel: boolean | null;
  pickType: BookPickType | null;
  isCurrent: boolean;
  createdAtMs: number;
}

export interface Rating {
  id: string;
  clubId: string;
  bookId: string;
  memberName: string;
  score: number;
  feedback: string;
  didNotFinish: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GoogleBookResult {
  googleBookId: string;
  title: string;
  authors: string[];
  author: string;
  genre: string;
  description: string;
  coverUrl: string;
  pageCount: number;
  publishedDate: string;
  language: string;
  publisher: string;
}
