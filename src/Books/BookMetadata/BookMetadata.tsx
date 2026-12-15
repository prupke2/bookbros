import React, { useEffect, useState } from 'react';
import { updateBookTags } from '../../lib/clubService';
import type { Book } from '../../types';

interface BookMetadataProps {
  book: Book;
  clubId: string;
}

function formatLanguageDisplay(rawLang: string): string {
  const clean = rawLang.trim();
  if (!clean) return '—';
  try {
    const displayNames = new Intl.DisplayNames(['en'], { type: 'language' });
    const resolved = displayNames.of(clean);
    if (resolved) {
      return resolved.charAt(0).toUpperCase() + resolved.slice(1);
    }
  } catch {
    // ignore Intl fallback
  }
  return clean.toUpperCase();
}

const BookMetadata: React.FC<BookMetadataProps> = ({ book, clubId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [genre, setGenre] = useState(book.genre || '');
  const [authorGender, setAuthorGender] = useState(book.authorGender || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(book.countryOfOrigin || '');
  const [language, setLanguage] = useState(book.language || '');
  const [publishedDate, setPublishedDate] = useState(book.publishedDate || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setGenre(book.genre || '');
    setAuthorGender(book.authorGender || '');
    setCountryOfOrigin(book.countryOfOrigin || '');
    setLanguage(book.language || '');
    setPublishedDate(book.publishedDate || '');
  }, [
    book.genre,
    book.authorGender,
    book.countryOfOrigin,
    book.language,
    book.publishedDate,
  ]);

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (!next) {
        setIsEditing(false);
        setErrorMsg(null);
      }
      return next;
    });
  };

  const handleOpenEdit = () => {
    setGenre(book.genre || '');
    setAuthorGender(book.authorGender || '');
    setCountryOfOrigin(book.countryOfOrigin || '');
    setLanguage(book.language || '');
    setPublishedDate(book.publishedDate || '');
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateBookTags(clubId, book.id, {
        genre,
        authorGender,
        countryOfOrigin,
        language,
        publishedDate,
      });
      setIsEditing(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save metadata.',
      );
    } finally {
      setSaving(false);
    }
  };

  const genderListId = `gender-options-${book.id}`;

  return (
    <div className="book-metadata-wrapper">
      <button
        type="button"
        className="edit-metadata-link"
        onClick={handleToggleOpen}
        aria-expanded={isOpen}
      >
        {isOpen ? 'Hide metadata' : 'Show metadata'}
      </button>

      {isOpen && (
        <div className="book-metadata-panel">
          {!isEditing ? (
            <>
              <div className="book-metadata-rows">
                <div className="book-metadata-row">
                  <span className="metadata-key">Genre</span>
                  <span className="metadata-val">{book.genre || '—'}</span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Author Gender</span>
                  <span className="metadata-val">{book.authorGender || '—'}</span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Country</span>
                  <span className="metadata-val">{book.countryOfOrigin || '—'}</span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Language</span>
                  <span className="metadata-val">
                    {formatLanguageDisplay(book.language || '')}
                  </span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Published</span>
                  <span className="metadata-val">{book.publishedDate || '—'}</span>
                </div>
                {book.pageCount > 0 && (
                  <div className="book-metadata-row">
                    <span className="metadata-key">Pages</span>
                    <span className="metadata-val">{book.pageCount}</span>
                  </div>
                )}
              </div>
              <div className="metadata-panel-actions">
                <button
                  type="button"
                  className="rounded-link small-link add-metadata-btn"
                  onClick={handleOpenEdit}
                >
                  Edit metadata
                </button>
              </div>
            </>
          ) : (
            <form className="book-metadata-form" onSubmit={(e) => void handleSave(e)}>
              <div className="metadata-field">
                <label htmlFor={`meta-genre-${book.id}`}>Genre</label>
                <input
                  id={`meta-genre-${book.id}`}
                  type="text"
                  value={genre}
                  maxLength={120}
                  placeholder="e.g. Fiction, Sci-Fi"
                  onChange={(e) => setGenre(e.target.value)}
                />
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-gender-${book.id}`}>Author Gender</label>
                <input
                  id={`meta-gender-${book.id}`}
                  type="text"
                  list={genderListId}
                  value={authorGender}
                  maxLength={60}
                  placeholder="e.g. Male, Female, Non-binary"
                  onChange={(e) => setAuthorGender(e.target.value)}
                />
                <datalist id={genderListId}>
                  <option value="Male" />
                  <option value="Female" />
                  <option value="Non-binary" />
                </datalist>
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-country-${book.id}`}>Country of Origin</label>
                <input
                  id={`meta-country-${book.id}`}
                  type="text"
                  value={countryOfOrigin}
                  maxLength={80}
                  placeholder="e.g. U.S.A., U.K., Japan"
                  onChange={(e) => setCountryOfOrigin(e.target.value)}
                />
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-lang-${book.id}`}>Language</label>
                <input
                  id={`meta-lang-${book.id}`}
                  type="text"
                  value={language}
                  maxLength={20}
                  placeholder="e.g. en, es, fr"
                  onChange={(e) => setLanguage(e.target.value)}
                />
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-pub-${book.id}`}>Published Date</label>
                <input
                  id={`meta-pub-${book.id}`}
                  type="text"
                  value={publishedDate}
                  maxLength={40}
                  placeholder="e.g. 1995 or 2021-04-12"
                  onChange={(e) => setPublishedDate(e.target.value)}
                />
              </div>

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
                  onClick={() => {
                    setIsEditing(false);
                    setErrorMsg(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default BookMetadata;
