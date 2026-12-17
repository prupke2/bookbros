import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import './Ratings.scss';
import Tooltip from '../../Tooltip/Tooltip';
import { MAX_NOTE_LENGTH } from '../../constants';
import { saveBookRating } from '../../lib/clubService';
import { truncateString } from '../../utils';
import type { Rating } from '../../types';

interface RatingsProps {
  clubId: string;
  bookId: string;
  averageRatingState: number;
  bookRatings: Rating[];
  currentUserName: string;
  onRatingUpdated: (
    ratingId: string,
    updates: Pick<Rating, 'score' | 'feedback' | 'didNotFinish'>,
  ) => void;
}

function formatSaveError(err: unknown): string {
  if (!(err instanceof Error)) return 'Unable to save rating.';
  const message = err.message.trim();
  if (!message || message.startsWith('{')) {
    return 'Unable to save rating. Please try again.';
  }
  return message;
}

const Ratings: React.FC<RatingsProps> = ({
  clubId,
  bookId,
  averageRatingState,
  bookRatings,
  currentUserName,
  onRatingUpdated,
}) => {
  const [editingRatingId, setEditingRatingId] = useState<string | null>(null);
  const [editScore, setEditScore] = useState<number>(5);
  const [editFeedback, setEditFeedback] = useState<string>('');
  const [editDidNotFinish, setEditDidNotFinish] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedCurrentUser = currentUserName.trim().toLowerCase();

  const isOwnRating = (rating: Rating): boolean =>
    Boolean(rating.id) &&
    Boolean(normalizedCurrentUser) &&
    rating.memberName.trim().toLowerCase() === normalizedCurrentUser;

  useEffect(() => {
    if (!editingRatingId) return;
    const target = bookRatings.find((r) => r.id === editingRatingId);
    if (
      !target ||
      !normalizedCurrentUser ||
      target.memberName.trim().toLowerCase() !== normalizedCurrentUser
    ) {
      setEditingRatingId(null);
      setErrorMsg(null);
    }
  }, [editingRatingId, bookRatings, normalizedCurrentUser]);

  const startEditing = (rating: Rating) => {
    if (
      !rating.id ||
      !normalizedCurrentUser ||
      rating.memberName.trim().toLowerCase() !== normalizedCurrentUser
    ) {
      return;
    }
    setEditingRatingId(rating.id);
    setEditScore(rating.score);
    setEditFeedback(rating.feedback ?? '');
    setEditDidNotFinish(Boolean(rating.didNotFinish));
    setErrorMsg(null);
  };

  const cancelEditing = () => {
    setEditingRatingId(null);
    setErrorMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, rating: Rating) => {
    e.preventDefault();
    if (saving || !isOwnRating(rating)) return;

    const normalizedScore = Math.round(Math.min(10, Math.max(0, editScore)) * 2) / 2;
    const cleanFeedback = editFeedback.trim().slice(0, 1000);
    const prevFeedback = (rating.feedback ?? '').trim();

    if (
      normalizedScore === rating.score &&
      cleanFeedback === prevFeedback &&
      editDidNotFinish === Boolean(rating.didNotFinish)
    ) {
      cancelEditing();
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await saveBookRating({
        clubId,
        bookId,
        ratingId: rating.id,
        memberName: rating.memberName,
        score: normalizedScore,
        feedback: cleanFeedback,
        didNotFinish: editDidNotFinish,
        existingBookRatings: bookRatings,
      });
      setEditingRatingId(null);
      onRatingUpdated(rating.id, {
        score: normalizedScore,
        feedback: cleanFeedback,
        didNotFinish: editDidNotFinish,
      });
    } catch (err) {
      setErrorMsg(formatSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ul className="ratings">
        {bookRatings.length === 0 && (
          <li>
            <em>No ratings yet</em>
          </li>
        )}
        {bookRatings.map((rating, i) => {
          const canEdit = isOwnRating(rating);
          const isEditing = canEdit && editingRatingId === rating.id;
          const noteMaxLength = Math.max(
            MAX_NOTE_LENGTH,
            (rating.feedback ?? '').length,
          );

          return (
            <li
              key={rating.id || i}
              className={`rating ${isEditing ? 'rating--editing' : ''}`}
            >
              {isEditing ? (
                <div className="inline-rating-editor">
                  <form
                    className="inline-rating-form"
                    onSubmit={(e) => void handleSaveEdit(e, rating)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && !saving) {
                        cancelEditing();
                      }
                    }}
                  >
                    <div className="inline-rating-header">
                      <div className="inline-rating-name">{rating.memberName}</div>
                      <div
                        className={`rating-number inline-rating-score rating-${Math.floor(editScore)}`}
                        aria-live="polite"
                      >
                        {editScore}
                      </div>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.5"
                      aria-label={`Rating score for ${rating.memberName}`}
                      value={editScore}
                      disabled={saving}
                      onChange={(e) => setEditScore(parseFloat(e.target.value))}
                    />

                    <label
                      htmlFor={`edit-dnf-${rating.id}`}
                      className="inline-rating-dnf"
                    >
                      <input
                        id={`edit-dnf-${rating.id}`}
                        type="checkbox"
                        checked={editDidNotFinish}
                        disabled={saving}
                        onChange={(e) => setEditDidNotFinish(e.target.checked)}
                      />
                      Did not finish
                    </label>

                    <textarea
                      aria-label="Rating notes (optional)"
                      placeholder="Notes (optional)"
                      maxLength={noteMaxLength}
                      value={editFeedback}
                      disabled={saving}
                      onChange={(e) =>
                        setEditFeedback(truncateString(e.target.value, noteMaxLength))
                      }
                    />

                    {errorMsg && <div className="metadata-error">{errorMsg}</div>}

                    <div className="metadata-form-actions">
                      <button
                        type="submit"
                        className="rounded-link small-link metadata-save-btn"
                        disabled={saving}
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="metadata-cancel-btn"
                        disabled={saving}
                        onClick={cancelEditing}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  <span className="name opaque-background">{rating.memberName}</span>:
                  <span
                    className={`rating-number rating-${Math.floor(rating.score)}`}
                  >
                    {rating.score}
                  </span>
                  {canEdit && (
                    <Tooltip content="Edit rating" compact interactive>
                      <button
                        type="button"
                        className="edit-rating-btn"
                        onClick={() => startEditing(rating)}
                        aria-label={`Edit ${rating.memberName}'s rating`}
                      >
                        <Pencil size={14} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </Tooltip>
                  )}
                  {rating.didNotFinish && (
                    <Tooltip content="Did not finish" compact>
                      <span className="dnf-tag">DNF</span>
                    </Tooltip>
                  )}
                  {rating.feedback && (
                    <Tooltip content={rating.feedback} emoji="💬" quoted />
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {bookRatings.length > 0 && (
        <div className="average-rating">
          <div className="average-rating-text">Average rating:</div>
          <p
            className={`rating-number average-rating-number rating-${Math.floor(averageRatingState)}`}
          >
            {averageRatingState.toFixed(2)}
          </p>
        </div>
      )}
    </>
  );
};

export default Ratings;
