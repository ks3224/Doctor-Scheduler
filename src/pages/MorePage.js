import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import './MorePage.css';

export default function MorePage() {
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <motion.div
      className="more-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <header className="page-header">
        <h1 className="page-title">More</h1>
        <p className="page-subtitle">Settings and support</p>
      </header>

      <section className="more-section">
        <h2 className="more-section-title">Appearance</h2>
        <div className="more-theme-row">
          <span className="more-theme-label">Dark mode</span>
          <button
            type="button"
            className="more-theme-toggle"
            onClick={toggleDarkMode}
            aria-pressed={darkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="more-theme-toggle__track">
              <span className={`more-theme-toggle__thumb ${darkMode ? 'more-theme-toggle__thumb--on' : ''}`} />
            </span>
          </button>
        </div>
      </section>

      <section className="more-section">
        <h2 className="more-section-title">App</h2>
        <ul className="more-list">
          <li>
            <Link to="/" className="more-link">Today&apos;s plan</Link>
          </li>
          <li>
            <Link to="/difficult-event" className="more-link">Something difficult happened</Link>
          </li>
          <li>
            <Link to="/swap" className="more-link">Shift swap</Link>
          </li>
          <li>
            <Link to="/chat" className="more-link">Peer chat</Link>
          </li>
        </ul>
      </section>

      <section className="more-section">
        <h2 className="more-section-title">Guidance</h2>
        <p className="more-text">
          ShiftBuddy uses NHS, RCN and BMA guidance on shift work, breaks, fatigue, nutrition and post-incident support. It sits on top of your rota and never locks it — you&apos;re in control.
        </p>
      </section>

      <section className="more-section">
        <h2 className="more-section-title">Support</h2>
        <p className="more-text">
          If you&apos;re struggling, reach out: Occupational Health, EAP, Practitioner Health, or a colleague. The app nudges best practice; it doesn&apos;t replace professional support.
        </p>
      </section>

      <footer className="more-footer">
        <p className="more-footer-text">ShiftBuddy — co-pilot for NHS healthcare workers</p>
      </footer>
    </motion.div>
  );
}
