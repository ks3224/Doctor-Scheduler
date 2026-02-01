import React from 'react';
import { NavLink } from 'react-router-dom';
import './BottomNav.css';

const navItems = [
  { to: '/', label: 'Today', icon: TodayIcon },
  { to: '/swap', label: 'Swap', icon: SwapIcon },
  { to: '/chat', label: 'Chat', icon: ChatIcon },
  { to: '/more', label: 'More', icon: MoreIcon },
];

function TodayIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function SwapIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 5V4a2 2 0 0 1 2-2h4" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 19v1a2 2 0 0 1-2 2h-4" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </svg>
  );
}

export default function BottomNav() {
  return (
    <nav className="bottom-nav" role="navigation" aria-label="Main">
      <span className="nav-brand">ShiftBuddy</span>
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          end={to === '/'}
        >
          <span className="nav-icon">
            <Icon />
          </span>
          <span className="nav-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
