import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './FatigueBanner.css';

const API_BASE = process.env.REACT_APP_API_URL || '';

export default function FatigueBanner({ shift }) {
  const [warnings, setWarnings] = useState([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!shift) return;
    fetch(`${API_BASE}/api/fatigue/check`)
      .then((r) => r.json())
      .then((data) => setWarnings(data.warnings || []))
      .catch(() => {
        if (shift?.totalHours >= 12) {
          setWarnings([
            {
              type: 'long_shift',
              message:
                '12h+ shift — ensure you take a 20–30 min break. Linked to fewer errors and near-misses.',
            },
          ]);
        }
      });
  }, [shift]);

  if (dismissed || warnings.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fatigue-banner"
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="fatigue-banner__content">
          <span className="fatigue-banner__icon" aria-hidden>⚠</span>
          <p className="fatigue-banner__text">{warnings[0].message}</p>
        </div>
        <button
          type="button"
          className="fatigue-banner__dismiss"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
        >
          ×
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
