import React from 'react';
import './BookModal.scss';

interface CloseModalButtonProps {
  setIsModalOpen: (open: boolean) => void;
  type?: string;
}

const CloseModalButton: React.FC<CloseModalButtonProps> = ({ setIsModalOpen, type }) => (
  <div className={`close-button-wrapper ${type === 'rating-form' ? 'adjust-position' : ''}`}>
    <button
      type="button"
      className="close-modal"
      onClick={() => setIsModalOpen(false)}
    >
      x
    </button>
  </div>
);

export default CloseModalButton;
