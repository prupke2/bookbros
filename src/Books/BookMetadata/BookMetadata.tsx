import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import Tooltip from '../../Tooltip/Tooltip';
import { updateBookTags } from '../../lib/clubService';
import type { Book, BookPickType } from '../../types';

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

function debutNovelToSelectValue(val: boolean | null): '' | 'yes' | 'no' {
  if (val === true) return 'yes';
  if (val === false) return 'no';
  return '';
}

function formatPickTypeDisplay(val: BookPickType | null): string {
  if (val === 'reread') return 'Reread';
  if (val === 'blind_pick') return 'Blind Pick';
  return '—';
}

const BookMetadata: React.FC<BookMetadataProps> = ({ book, clubId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [genre, setGenre] = useState(book.genre || '');
  const [authorGender, setAuthorGender] = useState(book.authorGender || '');
  const [countryOfOrigin, setCountryOfOrigin] = useState(book.countryOfOrigin || '');
  const [language, setLanguage] = useState(book.language || '');
  const [publishedDate, setPublishedDate] = useState(book.publishedDate || '');
  const [debutNovel, setDebutNovel] = useState<'' | 'yes' | 'no'>(() =>
    debutNovelToSelectValue(book.debutNovel),
  );
  const [pickType, setPickType] = useState<'' | BookPickType>(book.pickType ?? '');
  const [awards, setAwards] = useState(book.awards || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setGenre(book.genre || '');
    setAuthorGender(book.authorGender || '');
    setCountryOfOrigin(book.countryOfOrigin || '');
    setLanguage(book.language || '');
    setPublishedDate(book.publishedDate || '');
    setDebutNovel(debutNovelToSelectValue(book.debutNovel));
    setPickType(book.pickType ?? '');
    setAwards(book.awards || '');
  }, [
    book.genre,
    book.authorGender,
    book.countryOfOrigin,
    book.language,
    book.publishedDate,
    book.debutNovel,
    book.pickType,
    book.awards,
  ]);

  const isExpanded = isOpen || isEditing;

  const handleToggleOpen = () => {
    if (isExpanded) {
      setIsOpen(false);
      setIsEditing(false);
      setErrorMsg(null);
    } else {
      setIsOpen(true);
    }
  };

  const handleOpenEdit = () => {
    setGenre(book.genre || '');
    setAuthorGender(book.authorGender || '');
    setCountryOfOrigin(book.countryOfOrigin || '');
    setLanguage(book.language || '');
    setPublishedDate(book.publishedDate || '');
    setDebutNovel(debutNovelToSelectValue(book.debutNovel));
    setPickType(book.pickType ?? '');
    setAwards(book.awards || '');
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
        debutNovel: debutNovel === 'yes' ? true : debutNovel === 'no' ? false : null,
        pickType: pickType === '' ? null : pickType,
        awards,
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
  const panelId = `book-metadata-panel-${book.id}`;

  return (
    <div className="book-metadata-wrapper">
      <button
        type="button"
        className="edit-metadata-link"
        onClick={handleToggleOpen}
        aria-expanded={isExpanded}
        aria-controls={panelId}
      >
        {isExpanded ? 'Hide metadata' : 'Show metadata'}
      </button>

      <div
        id={panelId}
        className={`book-metadata-panel ${isExpanded ? 'book-metadata-panel--open' : ''}`}
      >
          {!isEditing ? (
            <>
              <div className="metadata-panel-header">
                <Tooltip content="Edit metadata" compact interactive>
                  <button
                    type="button"
                    className="metadata-edit-icon-btn"
                    onClick={handleOpenEdit}
                    aria-label="Edit book metadata"
                  >
                    <Pencil size={13} strokeWidth={2.2} aria-hidden="true" />
                    Edit
                  </button>
                </Tooltip>
              </div>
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
                <div className="book-metadata-row">
                  <span className="metadata-key">Debut Novel</span>
                  <span className="metadata-val">
                    {book.debutNovel === true
                      ? 'Yes'
                      : book.debutNovel === false
                        ? 'No'
                        : '—'}
                  </span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Reread / Blind Pick</span>
                  <span className="metadata-val">
                    {formatPickTypeDisplay(book.pickType)}
                  </span>
                </div>
                <div className="book-metadata-row">
                  <span className="metadata-key">Awards</span>
                  <span className="metadata-val">{book.awards || '—'}</span>
                </div>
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
              <div className="metadata-field">
                <label htmlFor={`meta-debut-${book.id}`}>Debut Novel</label>
                <select
                  id={`meta-debut-${book.id}`}
                  value={debutNovel}
                  onChange={(e) =>
                    setDebutNovel(e.target.value as '' | 'yes' | 'no')
                  }
                >
                  <option value="">Unspecified</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-pick-type-${book.id}`}>
                  Reread / Blind Pick
                </label>
                <select
                  id={`meta-pick-type-${book.id}`}
                  value={pickType}
                  onChange={(e) =>
                    setPickType(e.target.value as '' | BookPickType)
                  }
                >
                  <option value="">Unspecified</option>
                  <option value="reread">Reread</option>
                  <option value="blind_pick">Blind Pick</option>
                </select>
              </div>
              <div className="metadata-field">
                <label htmlFor={`meta-awards-${book.id}`}>Awards</label>
                <input
                  id={`meta-awards-${book.id}`}
                  type="text"
                  value={awards}
                  maxLength={300}
                  placeholder="e.g. Booker Prize, Hugo Award"
                  onChange={(e) => setAwards(e.target.value)}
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
    </div>
  );
};

export default BookMetadata;
