import React from 'react';

interface EmojiProps {
  emoji: string;
  classes?: string;
  ariaLabel?: string | null;
}

const Emoji: React.FC<EmojiProps> = ({ emoji, classes, ariaLabel = null }) => (
  <span role="img" className={classes} aria-label={ariaLabel ?? undefined}>
    {emoji}
  </span>
);

export default Emoji;
