import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './SwapPage.css';

const API_BASE = process.env.REACT_APP_API_URL || '';

const formatDate = (str) => {
  const d = new Date(str);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function SwapPage() {
  const [upcoming, setUpcoming] = useState([]);
  const [colleagues, setColleagues] = useState([]);
  const [, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/shift/upcoming`).then((r) => r.json()),
      fetch(`${API_BASE}/api/swap/colleagues`).then((r) => r.json()),
    ])
      .then(([up, col]) => {
        setUpcoming(up);
        setColleagues(col);
      })
      .catch(() => {
        setUpcoming([
          { id: '1', date: new Date().toISOString().split('T')[0], start: '07:00', end: '19:30', type: 'day', fatigueFlag: null },
          { id: '2', date: addDays(1), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '1st night' },
          { id: '3', date: addDays(2), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '2nd night in a row' },
          { id: '4', date: addDays(3), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '3rd night in a row' },
        ]);
        setColleagues([
          { id: 'c1', name: 'Alex R.', role: 'RN', openTo: ['night', 'day'], note: 'Prefer nights this week' },
          { id: 'c2', name: 'Sam T.', role: 'F1', openTo: ['day'], note: 'Can do weekends' },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  function addDays(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().split('T')[0];
  }

  const totalHours = upcoming.reduce((acc, s) => {
    const [sh, sm] = s.start.split(':').map(Number);
    let [eh, em] = s.end.split(':').map(Number);
    if (eh < sh) eh += 24;
    return acc + (eh - sh) + (em - sm) / 60;
  }, 0);

  return (
    <motion.div
      className="swap-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <header className="page-header">
        <h1 className="page-title">Shift Swap</h1>
        <p className="page-subtitle">Wellbeing-aware swaps with colleagues</p>
      </header>

      {upcoming.length > 0 && (
        <motion.section
          className="swap-section"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="swap-section-title">Your upcoming shifts</h2>
          <p className="swap-section-subtitle">
            Next 7 days: ~{Math.round(totalHours)}h. Swap out of heavy patterns when you can.
          </p>
          <ul className="swap-list">
            {upcoming.map((shift, i) => (
              <motion.li
                key={shift.id}
                className="swap-card"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
              >
                <div className="swap-card__main">
                  <span className="swap-card__date">{formatDate(shift.date)}</span>
                  <span className="swap-card__time">{shift.start} – {shift.end}</span>
                  <span className="swap-card__type">{shift.type === 'night' ? 'Night' : shift.type === 'oncall' ? 'On-call' : 'Day'}</span>
                </div>
                {shift.fatigueFlag && (
                  <span className="swap-card__flag">{shift.fatigueFlag}</span>
                )}
              </motion.li>
            ))}
          </ul>
        </motion.section>
      )}

      <motion.section
        className="swap-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="swap-section-title">Open to swap</h2>
        <p className="swap-section-subtitle">Colleagues who have marked themselves open to swap</p>
        <ul className="swap-list swap-list--colleagues">
          {colleagues.map((col, i) => (
            <motion.li
              key={col.id}
              className="swap-card swap-card--colleague"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
            >
              <div className="swap-card__main">
                <span className="swap-card__name">{col.name}</span>
                <span className="swap-card__role">{col.role}</span>
              </div>
              <p className="swap-card__note">{col.note || 'Open to swap'}</p>
              <div className="swap-card__tags">
                {col.openTo?.map((t) => (
                  <span key={t} className="swap-card__tag">{t}</span>
                ))}
              </div>
            </motion.li>
          ))}
        </ul>
      </motion.section>

      <p className="swap-footer">
        This is a friendlier front to existing e-rostering. Use your trust&apos;s swap tool to confirm.
      </p>
    </motion.div>
  );
}
