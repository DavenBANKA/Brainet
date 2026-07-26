import React from 'react';

/**
 * Icônes bottom-nav type Instagram : outline / filled, trait optique 1.6–1.75, viewBox 24.
 */
const NavSvg = ({ children, className = '', ...props }) => (
  <svg
    viewBox="0 0 24 24"
    width={26}
    height={26}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`mobile-nav-svg ${className}`.trim()}
    aria-hidden
    {...props}
  >
    {children}
  </svg>
);

export const NavIconHome = ({ active }) =>
  active ? (
    <NavSvg className="is-filled">
      <path
        fill="currentColor"
        d="M12.1 2.45a1.1 1.1 0 0 0-1.35.08l-8.2 7.35c-.42.38-.15 1.07.42 1.07H5.1v7.85c0 .66.54 1.2 1.2 1.2h3.95c.66 0 1.2-.54 1.2-1.2v-4.35h1.1v4.35c0 .66.54 1.2 1.2 1.2h3.95c.66 0 1.2-.54 1.2-1.2V10.95h2.13c.57 0 .84-.69.42-1.07l-8.2-7.35a1.1 1.1 0 0 0-.15-.08Z"
      />
    </NavSvg>
  ) : (
    <NavSvg>
      <path
        d="M3.5 10.2 12 3.4l8.5 6.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.6 9.85V19.4c0 .55.45 1 1 1h3.55c.55 0 1-.45 1-1v-4.2h1.7v4.2c0 .55.45 1 1 1H17.4c.55 0 1-.45 1-1V9.85"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </NavSvg>
  );

export const NavIconExplore = ({ active }) =>
  active ? (
    <NavSvg className="is-filled">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 2.25a9.75 9.75 0 1 0 0 19.5 9.75 9.75 0 0 0 0-19.5Zm4.05 5.7a.7.7 0 0 0-.75-.2l-4.85 1.55a1.35 1.35 0 0 0-.9.9L8.05 15.1a.7.7 0 0 0 .9.9l4.85-1.55c.4-.13.72-.45.9-.9l1.55-4.85a.7.7 0 0 0-.2-.75Zm-3.35 3.55a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z"
        clipRule="evenodd"
      />
    </NavSvg>
  ) : (
    <NavSvg>
      <circle cx="12" cy="12" r="8.35" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="m14.85 9.15-1.35 4.3-4.3 1.35 1.35-4.3 4.3-1.35Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
    </NavSvg>
  );

export const NavIconCreate = ({ active }) =>
  active ? (
    <NavSvg className="is-filled">
      <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5.2" fill="currentColor" />
      <path
        d="M12 8.2v7.6M8.2 12h7.6"
        stroke="var(--bg-tertiary, #fff)"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </NavSvg>
  ) : (
    <NavSvg>
      <rect
        x="3.35"
        y="3.35"
        width="17.3"
        height="17.3"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M12 8.35v7.3M8.35 12h7.3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </NavSvg>
  );

export const NavIconActivity = ({ active }) =>
  active ? (
    <NavSvg className="is-filled">
      <path
        fill="currentColor"
        d="M12 20.65c-.28 0-.55-.08-.78-.24C8.05 18.2 5.7 16.2 4.2 14.15 2.5 11.85 2.1 9.55 3.05 7.7c.85-1.65 2.55-2.7 4.55-2.7 1.45 0 2.8.6 3.8 1.65A5.05 5.05 0 0 1 16.4 5c2 0 3.7 1.05 4.55 2.7.95 1.85.55 4.15-1.15 6.45-1.5 2.05-3.85 4.05-6.97 6.26-.23.16-.5.24-.78.24H12Z"
      />
    </NavSvg>
  ) : (
    <NavSvg>
      <path
        d="M16.4 5.35c1.72 0 3.2.92 3.95 2.38.85 1.65.5 3.75-1.05 5.9-1.4 1.95-3.65 3.85-6.65 5.95a1.05 1.05 0 0 1-1.3 0c-3-2.1-5.25-4-6.65-5.95-1.55-2.15-1.9-4.25-1.05-5.9.75-1.46 2.23-2.38 3.95-2.38 1.35 0 2.6.6 3.45 1.6.85-1 2.1-1.6 3.45-1.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </NavSvg>
  );

/** Groupes privés — duo + cadenas (outline / filled) */
export const NavIconGroups = ({ active }) =>
  active ? (
    <NavSvg className="is-filled">
      <circle cx="8.6" cy="7.1" r="2.7" fill="currentColor" />
      <path
        fill="currentColor"
        d="M2.9 18.2c.3-2.75 2.4-4.55 5.7-4.55 3.3 0 5.4 1.8 5.7 4.55.03.3-.2.55-.5.55H3.4c-.3 0-.53-.25-.5-.55Z"
      />
      <circle cx="15.85" cy="7.85" r="2.2" fill="currentColor" />
      <path
        fill="currentColor"
        d="M12.85 15.1c.95-.55 2.05-.85 3.2-.7.55 1.15.7 2.35.45 3.8-.05.3-.28.5-.55.5h-3.35c-.35 0-.55-.3-.45-.6.35-.95.55-1.95.7-3Z"
      />
      {/* Cadenas plein */}
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.35 14.35c0-1.15.9-2.05 2.05-2.05s2.05.9 2.05 2.05v.85h.55c.7 0 1.25.55 1.25 1.25v2.15c0 .7-.55 1.25-1.25 1.25h-5.3c-.7 0-1.25-.55-1.25-1.25v-2.15c0-.7.55-1.25 1.25-1.25h.55v-.85Zm2.05-.85c-.45 0-.85.4-.85.85v.85h1.7v-.85c0-.45-.4-.85-.85-.85Zm-.35 3.55c0 .3.25.55.55.55s.55-.25.55-.55v-.55h-1.1v.55Z"
      />
    </NavSvg>
  ) : (
    <NavSvg>
      <circle cx="8.55" cy="7" r="2.55" stroke="currentColor" strokeWidth="1.65" />
      <path
        d="M3.15 18c.38-2.55 2.25-4.15 5.4-4.15s5.02 1.6 5.4 4.15"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <circle cx="15.9" cy="7.75" r="2.05" stroke="currentColor" strokeWidth="1.55" />
      <path
        d="M13.85 13.85c.85.25 1.55.85 2 1.7"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      <path
        d="M17.4 15.55v-.65c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6v.65"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <rect
        x="16.55"
        y="15.55"
        width="4.9"
        height="3.45"
        rx="1"
        stroke="currentColor"
        strokeWidth="1.45"
      />
    </NavSvg>
  );
