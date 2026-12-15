import Modal from 'react-modal';
import React, { useState } from 'react';
import CloseModalButton from './CloseModalButton';
import './BookModal.scss';
import { coerceToString, truncateString } from '../utils';
import { MAX_USER_LENGTH } from '../constants';
import { addBookToClub } from '../lib/clubService';
import type { GoogleVolumeInfo } from '../BookSearch/utils';
import type { Book, Club, GoogleBookResult } from '../types';

interface BookModalProps {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  setBookSaveResult: (saved: boolean) => void;
  bookId: string;
  data?: GoogleVolumeInfo;
  bookCoverLink: string;
  club: Club;
  existingBooks: Book[];
}

function stripHtml(text?: string): string {
  if (!text) return '';
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const BookModal: React.FC<BookModalProps> = ({
  isModalOpen,
  setIsModalOpen,
  setBookSaveResult,
  bookId,
  data,
  bookCoverLink,
  club,
  existingBooks,
}) => {
  const title = data?.title || 'Untitled';
  const authorsArray = data?.authors?.length ? data.authors : ['Unknown Author'];
  const authors = coerceToString(data?.authors || '');
  const plural = data?.ratingsCount === 1 ? '' : 's';
  const rating = !data?.averageRating
    ? null
    : `${data.averageRating}/5 (${data.ratingsCount ?? 0} vote${plural})`;
  const description = !data?.description
    ? 'No synopsis is available for this book.'
    : stripHtml(data.description);
  const defaultUsername = localStorage.getItem('bookbros_user_name') ?? '';
  const [username, setUsername] = useState<string>(defaultUsername);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  const fallbackThumb =
    data?.imageLinks?.large ||
    data?.imageLinks?.medium ||
    data?.imageLinks?.thumbnail ||
    data?.imageLinks?.smallThumbnail ||
    '';
  const safeThumb = fallbackThumb.replace(/^http:\/\//i, 'https:');
  const [imgSrc, setImgSrc] = useState<string>(`${bookCoverLink}?fife=w320-h400`);

  const saveBook = async () => {
    const cleanUsername = truncateString(username.trim(), MAX_USER_LENGTH);
    if (!cleanUsername || saving) return;

    setSaving(true);
    setSaveError('');
    if (cleanUsername !== defaultUsername) {
      localStorage.setItem('bookbros_user_name', cleanUsername);
    }

    const googleBook: GoogleBookResult = {
      googleBookId: bookId.slice(0, 128),
      title: title.slice(0, 250),
      authors: authorsArray,
      author: (authors || 'Unknown Author').slice(0, 200),
      genre: (data?.categories?.[0] || 'General Fiction').slice(0, 120),
      description: stripHtml(data?.description).slice(0, 5000),
      coverUrl: (safeThumb || `${bookCoverLink}?fife=w1200-h800`).slice(0, 1000),
      pageCount:
        typeof data?.pageCount === 'number' && data.pageCount > 0
          ? Math.min(20000, Math.round(data.pageCount))
          : 0,
      publishedDate: (data?.publishedDate || '').slice(0, 40),
      language: (data?.language || '').slice(0, 20),
      publisher: (data?.publisher || '').slice(0, 150),
    };

    try {
      await addBookToClub({
        clubId: club.id,
        clubName: club.name,
        book: googleBook,
        nominatedBy: cleanUsername,
        setAsCurrent: true,
        existingBooks,
      });
      setBookSaveResult(true);
      setIsModalOpen(false);
    } catch (err) {
      console.error('Error saving book:', err);
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save book to club.',
      );
      setBookSaveResult(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isModalOpen}
      onRequestClose={() => setIsModalOpen(false)}
      contentLabel={title}
      parentSelector={() => document.querySelector('main') || document.body}
      id={bookId}
      ariaHideApp={false}
      overlayClassName="book-cover-modal"
      shouldFocusAfterRender={true}
    >
      <CloseModalButton setIsModalOpen={setIsModalOpen} />
      <figure className="book-cover-modal" id={bookId}>
        <div className="book-modal-img-wrapper">
          <img
            src={imgSrc}
            alt={title}
            onError={() => {
              if (safeThumb && imgSrc !== safeThumb) {
                setImgSrc(safeThumb);
              } else if (imgSrc !== '/blank_book.svg') {
                setImgSrc('/blank_book.svg');
              }
            }}
          />
        </div>
        <div>
          <div className="book-title-and-author">
            <span className="book-title"> {title} </span>
            {authors && (
              <>
                <span className="by">&nbsp;by</span>
                <span className="book-author"> {authors} </span>
              </>
            )}
          </div>
          <div className="description">
            <div>
              {data?.categories && (
                <span className="categories">{coerceToString(data.categories)}</span>
              )}
              {data?.categories && data?.pageCount && <span>, </span>}
              {data?.pageCount && (
                <span className="pages">{data.pageCount} pages </span>
              )}
              {data?.publishedDate && (
                <div className="published">Published {data.publishedDate} </div>
              )}
              {rating && <div>Average rating: {rating}</div>}
              <div className="synopsis">{description}</div>
            </div>
          </div>
          {saveError && <p className="error-message">{saveError}</p>}
          <div className="select-book-button-wrapper">
            <label htmlFor="user-name" className="user-name-label">
              Your name:
            </label>
            <input
              id="user-name"
              className="rounded-link"
              maxLength={MAX_USER_LENGTH}
              onChange={(e) => setUsername(e.target.value)}
              value={username}
              required
            />
            <button
              type="button"
              id="select-book-button"
              className="rounded-link"
              onClick={() => void saveBook()}
              disabled={!username.trim() || saving}
            >
              {saving ? 'Saving...' : 'Select this book'}
            </button>
          </div>
        </div>
      </figure>
    </Modal>
  );
};

export default BookModal;
