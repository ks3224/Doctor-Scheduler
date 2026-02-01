import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './DifficultEventPage.css';

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

const stepVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

const SUPPORT_LINKS = [
  'Talk to a colleague / informal debrief',
  'Occupational Health (OH)',
  'Employee Assistance Programme (EAP)',
  'Practitioner Health',
  'Staff support / wellbeing service',
];

export default function DifficultEventPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [paused, setPaused] = useState(false);
  const [decompressionScheduled, setDecompressionScheduled] = useState(false);
  const [feeling, setFeeling] = useState(null);
  const [remind48h, setRemind48h] = useState(false);

  const handlePause = () => {
    setPaused(true);
    setTimeout(() => setStep(2), 200);
  };

  const handleScheduleDecompression = () => {
    setDecompressionScheduled(true);
    setStep(3);
  };

  const handleSkipDecompression = () => setStep(3);

  const handleFeeling = (value) => {
    setFeeling(value);
    setStep(4);
  };

  const handleRemind48h = () => {
    setRemind48h(true);
    setStep(5);
  };

  const handleDone = () => navigate('/');

  return (
    <motion.div
      className="difficult-event-page"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.25 }}
    >
      <header className="page-header">
        <Link to="/" className="difficult-event-back">← Back</Link>
        <h1 className="page-title">Something difficult happened</h1>
        <p className="page-subtitle">Based on NHS post-incident guidance</p>
      </header>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.section
            key="step1"
            className="difficult-event-step"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <div className="difficult-event-card difficult-event-card--pause">
              <h2 className="difficult-event-step-title">Immediate pause</h2>
              <p className="difficult-event-text">
                Take 1–2 minutes to pause. It&apos;s okay to step away. When you&apos;re ready, we can schedule a short decompression break soon.
              </p>
              <button type="button" className="difficult-event-btn difficult-event-btn--primary" onClick={handlePause}>
                I&apos;ve paused
              </button>
            </div>
          </motion.section>
        )}

        {step === 2 && (
          <motion.section
            key="step2"
            className="difficult-event-step"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <div className="difficult-event-card">
              <h2 className="difficult-event-step-title">Decompression break</h2>
              <p className="difficult-event-text">
                We suggest a 10-minute decompression break in the next 15–20 minutes if you can. It helps to process before carrying on.
              </p>
              <div className="difficult-event-actions">
                <button type="button" className="difficult-event-btn difficult-event-btn--primary" onClick={handleScheduleDecompression}>
                  Schedule 10 min break
                </button>
                <button type="button" className="difficult-event-btn difficult-event-btn--ghost" onClick={handleSkipDecompression}>
                  Skip for now
                </button>
              </div>
            </div>
          </motion.section>
        )}

        {step === 3 && !feeling && (
          <motion.section
            key="step3"
            className="difficult-event-step"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <div className="difficult-event-card">
              <h2 className="difficult-event-step-title">End-of-shift check-in</h2>
              <p className="difficult-event-text">
                When your shift ends, come back and tell us how you&apos;re feeling. For now, we&apos;ve noted your pause{decompressionScheduled ? ' and your planned decompression break' : ''}.
              </p>
              <p className="difficult-event-text difficult-event-text--small">
                How are you feeling right now?
              </p>
              <div className="difficult-event-feelings">
                {[
                  { value: 'ok', label: 'Ok' },
                  { value: 'shaken', label: 'Shaken' },
                  { value: 'very_distressed', label: 'Very distressed' },
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    className="difficult-event-feeling-btn"
                    onClick={() => handleFeeling(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </motion.section>
        )}

        {step === 4 && feeling && (
          <motion.section
            key="step4"
            className="difficult-event-step"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <div className="difficult-event-card">
              <h2 className="difficult-event-step-title">Support options</h2>
              {(feeling === 'shaken' || feeling === 'very_distressed') ? (
                <>
                  <p className="difficult-event-text">
                    It&apos;s important not to carry this alone. Consider:
                  </p>
                  <ul className="difficult-event-support-list">
                    {SUPPORT_LINKS.map((link, i) => (
                      <li key={i}>{link}</li>
                    ))}
                  </ul>
                  <p className="difficult-event-text difficult-event-text--small">
                    Support should continue beyond today. Would you like a reminder in 2 days to check in again?
                  </p>
                  <div className="difficult-event-actions">
                    <button type="button" className="difficult-event-btn difficult-event-btn--primary" onClick={handleRemind48h}>
                      Ask me again in 2 days
                    </button>
                    <button type="button" className="difficult-event-btn difficult-event-btn--ghost" onClick={handleDone}>
                      No thanks, I&apos;m done
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="difficult-event-text">
                    You said you&apos;re ok. If that changes, support is available — OH, EAP, Practitioner Health, or a colleague.
                  </p>
                  <button type="button" className="difficult-event-btn difficult-event-btn--primary" onClick={handleDone}>
                    Done
                  </button>
                </>
              )}
            </div>
          </motion.section>
        )}

        {step === 5 && (
          <motion.section
            key="step5"
            className="difficult-event-step"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.3 }}
          >
            <div className="difficult-event-card difficult-event-card--success">
              <h2 className="difficult-event-step-title">Reminder set</h2>
              <p className="difficult-event-text">
                We&apos;ll remind you in 2 days to check in. Take care of yourself, and don&apos;t hesitate to reach out before then if you need support.
              </p>
              <button type="button" className="difficult-event-btn difficult-event-btn--primary" onClick={handleDone}>
                Done
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
