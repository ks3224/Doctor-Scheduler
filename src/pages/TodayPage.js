import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useShift } from '../context/ShiftContext';
import ShiftCard from '../components/ShiftCard';
import SuggestionCard from '../components/SuggestionCard';
import FatigueBanner from '../components/FatigueBanner';
import './TodayPage.css';

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

const pageTransition = { duration: 0.25 };

export default function TodayPage() {
  const { todayShift, suggestions, loading, updateSuggestionStatus, clearSuggestions } = useShift();
  const [showChaosConfirm, setShowChaosConfirm] = useState(false);
  const [showDrainedModal, setShowDrainedModal] = useState(false);
  const [drainedLevel, setDrainedLevel] = useState(null);

  const handleAccept = (id) => updateSuggestionStatus(id, 'accepted');
  const handleDismiss = (id) => updateSuggestionStatus(id, 'dismissed');

  const handleChaosClick = () => setShowChaosConfirm(true);
  const handleChaosConfirm = (keepOneBreak) => {
    clearSuggestions(keepOneBreak);
    setShowChaosConfirm(false);
  };

  const visibleSuggestions = suggestions.filter((s) => s.status !== 'dismissed');

  return (
    <motion.div
      className="today-page"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={pageTransition}
    >
      <header className="page-header">
        <h1 className="page-title">Today</h1>
        <p className="page-subtitle">Your shift and wellbeing suggestions</p>
      </header>

      <FatigueBanner shift={todayShift} />

      <ShiftCard shift={todayShift} loading={loading} />

      <section className="today-section" aria-label="Break and wellbeing suggestions">
        <div className="today-section__head">
          <h2 className="today-section__title">Suggested breaks & wellbeing</h2>
          <p className="today-section__subtitle">Accept, move, or dismiss — you&apos;re in control</p>
        </div>

        {visibleSuggestions.length > 0 ? (
          <AnimatePresence mode="popLayout">
            {visibleSuggestions.map((s) => (
              <SuggestionCard
                key={s.id}
                suggestion={s}
                onAccept={handleAccept}
                onDismiss={handleDismiss}
              />
            ))}
          </AnimatePresence>
        ) : (
          <motion.p
            className="today-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            No suggestions right now. Add a break when you can — even 5 minutes helps.
          </motion.p>
        )}

        <button type="button" className="today-chaos-btn" onClick={handleChaosClick}>
          Today is chaos
        </button>
      </section>

      <section className="today-actions">
        <Link to="/difficult-event" className="today-difficult-btn">
          Something difficult happened
        </Link>
        <button
          type="button"
          className="today-drained-btn"
          onClick={() => setShowDrainedModal(true)}
        >
          End of shift: How drained do you feel? (1–5)
        </button>
      </section>

      {/* Chaos confirm modal */}
      <AnimatePresence>
        {showChaosConfirm && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowChaosConfirm(false)}
          >
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="modal-title">Clear suggestions?</h3>
              <p className="modal-text">
                We&apos;ll remove all suggested breaks. You can keep one essential break if you prefer.
              </p>
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-btn modal-btn--primary"
                  onClick={() => handleChaosConfirm(true)}
                >
                  Keep one break
                </button>
                <button
                  type="button"
                  className="modal-btn modal-btn--secondary"
                  onClick={() => handleChaosConfirm(false)}
                >
                  Clear all
                </button>
                <button
                  type="button"
                  className="modal-btn modal-btn--ghost"
                  onClick={() => setShowChaosConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drained 1–5 modal */}
      <AnimatePresence>
        {showDrainedModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDrainedModal(false)}
          >
            <motion.div
              className="modal-content"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="modal-title">How drained do you feel?</h3>
              <p className="modal-text">1 = fine, 5 = very drained. This helps build your fatigue pattern.</p>
              <div className="drained-scale">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`drained-scale__btn ${drainedLevel === n ? 'drained-scale__btn--active' : ''}`}
                    onClick={() => setDrainedLevel(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-btn modal-btn--primary"
                  onClick={() => {
                    if (drainedLevel != null) {
                      // could call context.submitDrained(drainedLevel)
                      setShowDrainedModal(false);
                    }
                  }}
                  disabled={drainedLevel == null}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="modal-btn modal-btn--ghost"
                  onClick={() => setShowDrainedModal(false)}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
