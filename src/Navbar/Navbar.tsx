import React from 'react';
import NavTab from './NavTab';
import './Navbar.scss';

export type TabName = 'Home' | 'Add a book' | 'Club';

interface NavbarProps {
  brand: string;
  setBrand: (brand: string) => void;
  currentTab: TabName;
  setTab: (tab: TabName) => void;
}

const Navbar: React.FC<NavbarProps> = ({ brand, setBrand, currentTab, setTab }) => {
  const switchBrand = () => {
    if (brand === 'Book Bros') {
      localStorage.setItem('Book Bros Brand', 'Book Babes');
      setBrand('Book Babes');
    } else {
      localStorage.setItem('Book Bros Brand', 'Book Bros');
      setBrand('Book Bros');
    }
  };

  const brandFileName =
    brand === 'Book Bros' ? 'bookbros_logo_small.png' : 'bookbabes_logo_small.png';
  const brandImage = `/${brandFileName}`;
  const switchBrandName = brand === 'Book Bros' ? 'Book Babes' : 'Book Bros';

  return (
    <nav>
      <ul>
        <li
          className="nav-logo-container"
          onClick={switchBrand}
          title={`Switch to ${switchBrandName}`}
        >
          <div className="nav-logo">
            <img src={brandImage} alt={brand} />
          </div>
        </li>
        <li className="nav-links">
          <ul>
            <NavTab
              name="Home"
              emoji="🏠"
              currentTab={currentTab}
              setTab={setTab}
            />
            <NavTab
              name="Add a book"
              emoji="🔎"
              currentTab={currentTab}
              setTab={setTab}
            />
            <NavTab
              name="Club"
              emoji="📊"
              currentTab={currentTab}
              setTab={setTab}
            />
          </ul>
          <span id="hamburger-menu">≡</span>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
