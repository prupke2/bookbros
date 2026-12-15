import React from 'react';
import './Link.scss';

interface LinkProps {
  text: string;
  url: string;
}

const Link: React.FC<LinkProps> = ({ text, url }) => (
  <a href={url} className="rounded-link">
    {text}
  </a>
);

export default Link;
