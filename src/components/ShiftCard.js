import React from 'react';
import { motion } from 'framer-motion';
import './ShiftCard.css';

export default function ShiftCard({ shift, loading }) {
  if (loading || !shift) {
    return (
      <motion.div
        className="shift-card shift-card--loading"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="shift-card__skeleton" />
      </motion.div>
    );
  }

  const isNight = shift.isNight || shift.type === 'night';

  return (
    <motion.section
      className={`shift-card ${isNight ? 'shift-card--night' : ''}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
      aria-label="Today's shift"
    >
      <div className="shift-card__header">
        <h2 className="shift-card__title">Today&apos;s Shift</h2>
        <span className="shift-card__badge">{isNight ? 'Night' : 'Day'}</span>
      </div>
      <div className="shift-card__times">
        <span className="shift-card__time">{shift.start}</span>
        <span className="shift-card__dash">–</span>
        <span className="shift-card__time">{shift.end}</span>
        <span className="shift-card__hours">({shift.totalHours}h)</span>
      </div>
      <ul className="shift-card__blocks">
        {shift.blocks?.map((block, i) => (
          <motion.li
            key={block.id}
            className="shift-card__block"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05, duration: 0.25 }}
          >
            <span className="shift-card__block-time">{block.start}–{block.end}</span>
            <span className="shift-card__block-label">{block.label}</span>
          </motion.li>
        ))}
      </ul>
    </motion.section>
  );
}
