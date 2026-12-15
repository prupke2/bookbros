import React from 'react';
import type { TabName } from './Navbar';

interface NavTabProps {
  name: TabName;
  emoji: string;
  currentTab: TabName;
  setTab: (tab: TabName) => void;
}

const NavTab: React.FC<NavTabProps> = ({ name, emoji, currentTab, setTab }) => (
  <li>
    <button
      type="button"
      className={`nav-button ${currentTab === name ? 'active' : ''}`}
      onClick={() => name !== currentTab && setTab(name)}
    >
      <span className="nav-tab-name">{name}</span>
      <span className="nav-tab-emoji" aria-label={`tab=${name}`}>
        {emoji}
      </span>
    </button>
  </li>
);

export default NavTab;
