import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './Home.scss';
import Navbar, { type TabName } from '../Navbar/Navbar';
import Books from '../Books/Books';
import BookSearch from '../BookSearch/BookSearch';
import Loading from '../Loading/Loading';
import Club from '../Club/Club';
import { Logo } from '../Components/Components';
import { DEFAULT_CLUB_ID } from '../constants';
import {
  createClub,
  fetchClubBooks,
  fetchClubRatings,
  getClub,
  sanitizeClubId,
  subscribeToClubUpdates,
} from '../lib/clubService';
import type { Book, Club as ClubType, Rating } from '../types';

function readInitialClubId(): string {
  const urlParams = new URLSearchParams(window.location.search);
  const clubIdParam = urlParams.get('club_id');
  if (clubIdParam) {
    const clean = sanitizeClubId(clubIdParam);
    if (clean.length >= 2) {
      localStorage.setItem('bookbros_club_id', clean);
      window.history.replaceState(null, '', window.location.pathname);
      return clean;
    }
  }
  const stored =
    localStorage.getItem('bookbros_club_id') ||
    localStorage.getItem('book_bros_last_club_id');
  if (stored) {
    const clean = sanitizeClubId(stored);
    if (clean.length >= 2) return clean;
  }
  return DEFAULT_CLUB_ID;
}

function readInitialTab(): TabName {
  const saved = localStorage.getItem('bookbros_current_tab');
  if (saved === 'Home' || saved === 'Add a book' || saved === 'Club') {
    return saved;
  }
  return 'Home';
}

const Home: React.FC = () => {
  const brandDefault = localStorage.getItem('Book Bros Brand') || 'Book Bros';
  const [brand, setBrand] = useState<string>(brandDefault);
  const [clubId, setClubId] = useState<string>(readInitialClubId);
  const [club, setClub] = useState<ClubType | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [missingClub, setMissingClub] = useState<boolean>(false);
  const [newClubName, setNewClubName] = useState<string>('');
  const [creatingClub, setCreatingClub] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<TabName>(readInitialTab);

  const setTab = (tab: TabName) => {
    setCurrentTab(tab);
    window.scrollTo(0, 0);
    localStorage.setItem('bookbros_current_tab', tab);
  };

  const loadClubData = useCallback(async (targetId: string) => {
    setIsLoading(true);
    setError(null);
    setMissingClub(false);
    try {
      const foundClub = await getClub(targetId);
      if (!foundClub) {
        setClub(null);
        setBooks([]);
        setRatings([]);
        setMissingClub(true);
        return;
      }
      const [booksResult, ratingsResult] = await Promise.all([
        fetchClubBooks(targetId),
        fetchClubRatings(targetId),
      ]);
      setClub(foundClub);
      setBooks(booksResult);
      setRatings(ratingsResult);
    } catch (err) {
      console.error('error loading club:', err);
      setError(
        err instanceof Error ? err.message : 'Unable to load club data.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadClubData(clubId);

    const unsubscribe = subscribeToClubUpdates(clubId, {
      onClub: (nextClub) => {
        if (cancelled) return;
        if (!nextClub) {
          setClub(null);
          setMissingClub(true);
        } else {
          setClub(nextClub);
          setMissingClub(false);
        }
      },
      onBooks: (nextBooks) => {
        if (!cancelled) setBooks(nextBooks);
      },
      onRatings: (nextRatings) => {
        if (!cancelled) setRatings(nextRatings);
      },
      onError: () => {
        // Initial fetch manages error display
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [clubId, loadClubData]);

  const sortedBooks = useMemo(() => {
    if (!books.length) return [];
    const currentId = club?.currentBookId;
    return [...books].sort((a, b) => {
      const aCurrent = currentId ? a.id === currentId : a.isCurrent;
      const bCurrent = currentId ? b.id === currentId : b.isCurrent;
      if (aCurrent !== bCurrent) return aCurrent ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [books, club?.currentBookId]);

  const handleRefreshBooks = useCallback(
    (shouldRefresh: boolean) => {
      if (shouldRefresh) {
        void loadClubData(clubId);
      }
    },
    [clubId, loadClubData],
  );

  const handleSwitchClub = useCallback((nextRawId: string) => {
    const clean = sanitizeClubId(nextRawId);
    if (clean.length < 2) return;
    localStorage.setItem('bookbros_club_id', clean);
    setClubId(clean);
    setTab('Home');
  }, []);

  const handleCreateMissingClub = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newClubName.trim();
    if (!trimmedName || creatingClub) return;
    setCreatingClub(true);
    setError(null);
    try {
      const created = await createClub(clubId, trimmedName);
      setClub(created);
      setMissingClub(false);
      setNewClubName('');
      await loadClubData(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create club.');
    } finally {
      setCreatingClub(false);
    }
  };

  const ready = !error && !isLoading && Boolean(club) && !missingClub;

  return (
    <main>
      <Navbar
        brand={brand}
        setBrand={setBrand}
        currentTab={currentTab}
        setTab={setTab}
      />
      {isLoading && <Loading />}
      {error && <div className="error-message">{error}</div>}
      {!isLoading && missingClub && (
        <>
          <Logo brand={brand} />
          <div className="empty empty-short">
            {clubId === DEFAULT_CLUB_ID && (
              <div>
                This is the default demo club. You can switch to your own club by entering a different club ID below.
              </div>
            )}
            {clubId !== DEFAULT_CLUB_ID && (
              <div>Club &quot;{clubId}&quot; hasn&apos;t been created yet!</div>
            )}
            <form onSubmit={(e) => void handleCreateMissingClub(e)}>
              <input
                type="text"
                placeholder="Enter club name"
                value={newClubName}
                onChange={(e) => setNewClubName(e.target.value)}
                maxLength={100}
                required
              />
              <input
                type="submit"
                className="rounded-link solid-link"
                value={creatingClub ? 'Creating...' : 'Create club'}
                disabled={creatingClub}
              />
            </form>
          </div>
        </>
      )}
      {currentTab === 'Home' && ready && club && (
        <Books
          brand={brand}
          books={sortedBooks}
          ratings={ratings}
          clubId={club.id}
          setRefreshBooks={handleRefreshBooks}
        />
      )}
      {currentTab === 'Add a book' && ready && club && (
        <BookSearch
          club={club}
          existingBooks={sortedBooks}
          setTab={setTab}
          setRefreshBooks={handleRefreshBooks}
        />
      )}
      {currentTab === 'Club' && ready && club && (
        <Club
          brand={brand}
          club={club}
          books={sortedBooks}
          ratings={ratings}
        />
      )}
    </main>
  );
};

export default Home;
