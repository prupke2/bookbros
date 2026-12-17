import React, { useEffect, useState } from 'react';
import CloseModalButton from '../../Modal/CloseModalButton';
import { truncateString } from '../../utils';
import {
  MAX_NOTE_LENGTH,
  MAX_USER_LENGTH,
  USER_NAME_STORAGE_KEY,
} from '../../constants';
import { saveBookRating } from '../../lib/clubService';
import type { Book, Rating } from '../../types';

interface RatingFormProps {
  book: Book;
  clubId: string;
  open: boolean;
  setRatingFormOpen: (open: boolean) => void;
  bookRatings: Rating[];
  currentUserName: string;
  onUserNameChange: (name: string) => void;
  setAverageRatingState: (avg: number) => void;
  setRefreshBooks: (refresh: boolean) => void;
}

const RatingForm: React.FC<RatingFormProps> = ({
  book,
  clubId,
  open,
  setRatingFormOpen,
  bookRatings,
  currentUserName,
  onUserNameChange,
  setAverageRatingState,
  setRefreshBooks,
}) => {
  const [currentRating, setCurrentRating] = useState<number | '?'>('?');
  const [username, setUsername] = useState<string>(currentUserName);
  const [notes, setNotes] = useState<string>('');
  const [didNotFinish, setDidNotFinish] = useState<boolean>(false);
  const [saveButtonValue, setSaveButtonValue] = useState<string>('Save');
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setUsername(currentUserName);
    }
  }, [open, currentUserName]);

  const noRating = currentRating === '?';
  const noUsernameError = !username.trim() ? 'Enter your name.' : '';
  const noRatingError = noRating ? 'Use the slide bar to set a rating.' : '';
  const submitError = noUsernameError || noRatingError;

  const noteChangeHandler = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const truncatedNote = truncateString(e.target.value, MAX_NOTE_LENGTH);
    setNotes(truncatedNote);
  };

  const saveRating = async (event: React.FormEvent) => {
    event.preventDefault();
    if (noRating || !username.trim() || saving) return;

    setSaving(true);
    setSaveButtonValue('.');
    try {
      const cleanName = truncateString(username.trim(), MAX_USER_LENGTH);
      if (cleanName !== currentUserName) {
        try {
          localStorage.setItem(USER_NAME_STORAGE_KEY, cleanName);
        } catch {
          // ignore storage errors
        }
        onUserNameChange(cleanName);
      }

      setSaveButtonValue('..');
      await saveBookRating({
        clubId,
        bookId: book.id,
        memberName: cleanName,
        score: currentRating,
        feedback: truncateString(notes, MAX_NOTE_LENGTH),
        didNotFinish,
        existingBookRatings: bookRatings,
      });

      setSaveButtonValue('...');
      const merged = new Map<string, number>();
      for (const r of bookRatings) {
        merged.set(r.memberName.trim().toLowerCase(), r.score);
      }
      merged.set(cleanName.toLowerCase(), currentRating);
      const scores = Array.from(merged.values());
      const newAverage =
        scores.length > 0
          ? scores.reduce((acc, s) => acc + s, 0) / scores.length
          : currentRating;

      setAverageRatingState(newAverage);
      setDidNotFinish(false);
      setSaveButtonValue('Saved');
      setRatingFormOpen(false);
      setRefreshBooks(true);
      setTimeout(() => {
        setSaveButtonValue('Save');
      }, 1000);
    } catch (error) {
      console.error('Error saving rating:', error);
      setSaveButtonValue('⚠️ Error');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return null;
  }

  return (
    <form
      className={open ? 'form-show' : undefined}
      onSubmit={saveRating}
    >
      <CloseModalButton setIsModalOpen={setRatingFormOpen} type="rating-form" />
      <h3 className="add-rating-title">Add rating</h3>
      <label htmlFor={`name-${book.id}`}>Name:</label>
      <input
        id={`name-${book.id}`}
        type="text"
        value={username}
        placeholder="Name"
        maxLength={MAX_USER_LENGTH}
        required
        onChange={(e) => setUsername(e.target.value)}
      />
      <span className="range-output">{currentRating}</span>
      <label htmlFor={`rating-${book.id}`} />
      <input
        min="0"
        max="10"
        type="range"
        step="0.5"
        name="rating[rating]"
        id={`rating-${book.id}`}
        value={currentRating === '?' ? 5 : currentRating}
        required
        onPointerDown={() => {
          if (currentRating === '?') {
            setCurrentRating(5);
          }
        }}
        onChange={(e) => setCurrentRating(parseFloat(e.target.value))}
      />
      <label htmlFor={`dnf-${book.id}`} className="rating-dnf-checkbox">
        <input
          id={`dnf-${book.id}`}
          type="checkbox"
          checked={didNotFinish}
          onChange={(e) => setDidNotFinish(e.target.checked)}
        />
        <span>Did not finish</span>
      </label>
      <textarea
        placeholder="Notes (optional)"
        maxLength={MAX_NOTE_LENGTH}
        value={notes}
        onChange={noteChangeHandler}
      />
      <input
        type="submit"
        value={saveButtonValue}
        disabled={Boolean(submitError) || saving}
        title={submitError || undefined}
      />
    </form>
  );
};

export default RatingForm;
