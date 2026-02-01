import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShiftProvider } from './context/ShiftContext';
import { ThemeProvider } from './context/ThemeContext';
import BottomNav from './components/BottomNav';
import TodayPage from './pages/TodayPage';
import DifficultEventPage from './pages/DifficultEventPage';
import SwapPage from './pages/SwapPage';
import ChatPage from './pages/ChatPage';
import MorePage from './pages/MorePage';
import './App.css';

const pageTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 },
};

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        {...pageTransition}
        style={{ minHeight: '100%' }}
      >
        <Routes location={location}>
          <Route path="/" element={<TodayPage />} />
          <Route path="/difficult-event" element={<DifficultEventPage />} />
          <Route path="/swap" element={<SwapPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/more" element={<MorePage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function App() {
  return (
    <ThemeProvider>
      <ShiftProvider>
        <BrowserRouter>
          <div className="app-layout">
            <main className="main-content">
              <AnimatedRoutes />
            </main>
            <BottomNav />
          </div>
        </BrowserRouter>
      </ShiftProvider>
    </ThemeProvider>
  );
}

export default App;
