import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const API_BASE = process.env.REACT_APP_API_URL || '';

const ShiftContext = createContext(null);

export function ShiftProvider({ children }) {
  const [todayShift, setTodayShift] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chaosMode, setChaosMode] = useState(false);
  const [drainedLevel, setDrainedLevel] = useState(null);

  const fetchShift = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/shift/today`);
      const data = await res.json();
      setTodayShift(data);
      return data;
    } catch (e) {
      setTodayShift(getFallbackShift());
      return getFallbackShift();
    }
  }, []);

  const fetchSuggestions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/suggestions`);
      const data = await res.json();
      setSuggestions(data);
      return data;
    } catch (e) {
      const shift = todayShift || getFallbackShift();
      setSuggestions(getFallbackSuggestions(shift));
      return getFallbackSuggestions(shift);
    }
  }, [todayShift]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchShift().then((shift) => {
      if (cancelled) return;
      return fetch(`${API_BASE}/api/suggestions`).then((r) => r.json());
    }).then((data) => {
      if (cancelled || !data) return;
      setSuggestions(Array.isArray(data) ? data : getFallbackSuggestions(getFallbackShift()));
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const updateSuggestionStatus = useCallback((id, status) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status } : s))
    );
  }, []);

  const clearSuggestions = useCallback((keepOneBreak = false) => {
    setChaosMode(true);
    if (keepOneBreak) {
      setSuggestions((prev) => {
        const firstBreak = prev.find((s) => s.type === 'break' || s.type === 'micro');
        if (firstBreak) return [{ ...firstBreak, status: 'accepted' }];
        return [];
      });
    } else {
      setSuggestions([]);
    }
  }, []);

  const submitDrained = useCallback(async (level) => {
    setDrainedLevel(level);
    try {
      await fetch(`${API_BASE}/api/reflection/drained`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level }),
      });
    } catch (_) {}
  }, []);

  const value = {
    todayShift,
    suggestions,
    loading,
    chaosMode,
    drainedLevel,
    fetchShift,
    fetchSuggestions,
    updateSuggestionStatus,
    clearSuggestions,
    submitDrained,
  };

  return <ShiftContext.Provider value={value}>{children}</ShiftContext.Provider>;
}

export function useShift() {
  const ctx = useContext(ShiftContext);
  if (!ctx) throw new Error('useShift must be used within ShiftProvider');
  return ctx;
}

function getFallbackShift() {
  return {
    id: 'shift-1',
    date: new Date().toISOString().split('T')[0],
    start: '07:00',
    end: '19:30',
    type: 'day',
    blocks: [
      { id: 'b1', label: 'Handover', start: '07:00', end: '07:30' },
      { id: 'b2', label: 'Ward round', start: '08:00', end: '10:30' },
      { id: 'b3', label: 'Clinic', start: '11:00', end: '13:00' },
      { id: 'b4', label: 'Theatre', start: '14:00', end: '17:00' },
      { id: 'b5', label: 'Handover', start: '19:00', end: '19:30' },
    ],
    isNight: false,
    totalHours: 12.5,
  };
}

function getFallbackSuggestions(shift) {
  return [
    { id: 's1', type: 'break', label: 'Proper break (20–30 min)', start: '10:30', end: '11:00', reason: 'No >6h stretch without a proper break.', status: 'suggested' },
    { id: 's2', type: 'micro', label: 'Micro-break (5–10 min)', start: '13:00', end: '13:10', reason: 'Breaks and hydration reduce errors.', status: 'suggested' },
    { id: 's3', type: 'meal', label: 'Lunch', start: '13:00', end: '13:30', reason: 'Scheduled meal window.', status: 'suggested' },
  ];
}
