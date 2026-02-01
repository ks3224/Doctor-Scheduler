import React, { useState } from 'react';
import { motion } from 'framer-motion';
import './SuggestionCard.css';

const typeLabels = {
  break: 'Break',
  micro: 'Micro-break',
  meal: 'Meal',
  movement: 'Movement',
};

export default function SuggestionCard({ suggestion, onAccept, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const status = suggestion.status || 'suggested';

  if (status === 'dismissed') return null;

  const typeLabel = typeLabels[suggestion.type] || suggestion.type;
  const isAccepted = status === 'accepted';

  const handleAccept = () => onAccept?.(suggestion.id);
  const handleDismiss = () => onDismiss?.(suggestion.id);

  return (
    <motion.article
      className={`suggestion-card suggestion-card--${suggestion.type} ${isAccepted ? 'suggestion-card--accepted' : ''}`}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3 }}
    >
      <button
        type="button"
        className="suggestion-card__main"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <div className="suggestion-card__head">
          <span className="suggestion-card__type">{typeLabel}</span>
          <span className="suggestion-card__time">{suggestion.start}–{suggestion.end}</span>
        </div>
        <p className="suggestion-card__label">{suggestion.label}</p>
        {expanded && suggestion.reason && (
          <p className="suggestion-card__reason">{suggestion.reason}</p>
        )}
      </button>
      <div className="suggestion-card__actions">
        {!isAccepted && (
          <>
            <button
              type="button"
              className="suggestion-card__btn suggestion-card__btn--accept"
              onClick={handleAccept}
            >
              Accept
            </button>
            <button
              type="button"
              className="suggestion-card__btn suggestion-card__btn--dismiss"
              onClick={handleDismiss}
            >
              Dismiss
            </button>
          </>
        )}
        {isAccepted && (
          <span className="suggestion-card__accepted-label">Added to your plan</span>
        )}
      </div>
    </motion.article>
  );
}
