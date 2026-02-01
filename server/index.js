const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Mock today's shift (can later connect to Outlook/rota API)
const getMockShift = () => ({
  id: 'shift-1',
  date: new Date().toISOString().split('T')[0],
  start: '07:00',
  end: '19:30',
  type: 'day', // day | night | oncall
  blocks: [
    { id: 'b1', label: 'Handover', start: '07:00', end: '07:30' },
    { id: 'b2', label: 'Ward round', start: '08:00', end: '10:30' },
    { id: 'b3', label: 'Clinic', start: '11:00', end: '13:00' },
    { id: 'b4', label: 'Theatre', start: '14:00', end: '17:00' },
    { id: 'b5', label: 'Handover', start: '19:00', end: '19:30' },
  ],
  isNight: false,
  totalHours: 12.5,
});

// Generate break/wellbeing suggestions based on shift
const getSuggestions = (shift) => {
  const suggestions = [];
  if (shift.type === 'day') {
    suggestions.push(
      { id: 's1', type: 'break', label: 'Proper break (20–30 min)', start: '10:30', end: '11:00', reason: 'No >6h stretch without a proper break (NHS/RCN guidance). Reduces fatigue and errors.' },
      { id: 's2', type: 'micro', label: 'Micro-break (5–10 min)', start: '13:00', end: '13:10', reason: '10-min sit-down + water: breaks and hydration reduce errors and improve alertness.' },
      { id: 's3', type: 'meal', label: 'Lunch', start: '13:00', end: '13:30', reason: 'Scheduled meal window. Eating during shift supports concentration and energy.' },
      { id: 's4', type: 'micro', label: 'Post-theatre reset', start: '17:00', end: '17:10', reason: 'Short recovery after intense block. Helps transition and reduces cognitive load.' },
      { id: 's5', type: 'movement', label: 'Light movement (5–10 min)', start: '15:30', end: '15:40', reason: 'Brief stretch or walk. Supports circulation and mental clarity.' }
    );
  } else {
    suggestions.push(
      { id: 's1', type: 'break', label: 'Night break 1 (30 min)', start: '00:00', end: '00:30', reason: 'First of 3 recommended night breaks. Lighter food, hydrate, avoid late caffeine.' },
      { id: 's2', type: 'break', label: 'Night break 2 (30 min)', start: '03:00', end: '03:30', reason: 'Second night break. Hydration prompt. Early caffeine only if needed.' },
      { id: 's3', type: 'break', label: 'Night break 3 (30 min)', start: '05:30', end: '06:00', reason: 'Final night break before handover. Supports safe handover and drive home.' },
      { id: 's4', type: 'meal', label: 'Light meal/snack', start: '01:00', end: '01:20', reason: 'Lighter food at night is easier to digest and supports alertness.' }
    );
  }
  return suggestions.map(s => ({ ...s, status: 'suggested' })); // suggested | accepted | moved | dismissed
};

// Fatigue flags for shift swap
const getUpcomingShifts = () => [
  { id: 'us1', date: new Date().toISOString().split('T')[0], start: '07:00', end: '19:30', type: 'day', fatigueFlag: null },
  { id: 'us2', date: addDays(1), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '1st night' },
  { id: 'us3', date: addDays(2), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '2nd night in a row' },
  { id: 'us4', date: addDays(3), start: '19:00', end: '07:30', type: 'night', fatigueFlag: '3rd night in a row' },
  { id: 'us5', date: addDays(5), start: '08:00', end: '22:00', type: 'oncall', fatigueFlag: '14h on-call' },
];

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

// Mock colleagues open to swap
const getColleaguesOpenToSwap = () => [
  { id: 'c1', name: 'Alex R.', role: 'RN', openTo: ['night', 'day'], note: 'Prefer nights this week' },
  { id: 'c2', name: 'Sam T.', role: 'F1', openTo: ['day'], note: 'Can do weekends' },
  { id: 'c3', name: 'Jordan M.', role: 'RN', openTo: ['night', 'oncall'], note: '' },
];

// Mock chat channels and messages
const chatChannels = [
  { id: 'ch1', name: 'Night Shift Crew – Ward 5', unread: 2 },
  { id: 'ch2', name: 'On-Call Mess', unread: 0 },
  { id: 'ch3', name: 'ED Team A', unread: 1 },
];
const chatTemplates = [
  "Has anyone had a break yet? I'm grabbing 10 minutes now if anyone wants to join.",
  "Reminder to eat something before 3am — future you will thank you.",
  "Quick 5-min stretch in the staff room if anyone's free.",
  "Hydration check – have you had water recently?",
];

// API routes
app.get('/api/shift/today', (req, res) => {
  const shift = getMockShift();
  res.json(shift);
});

app.get('/api/suggestions', (req, res) => {
  const shift = getMockShift();
  const suggestions = getSuggestions(shift);
  res.json(suggestions);
});

app.post('/api/suggestions/:id/action', (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // accept | move | dismiss
  res.json({ id, action, success: true });
});

app.post('/api/plan/chaos', (req, res) => {
  const { keepOneBreak } = req.body;
  res.json({ cleared: true, keepOneBreak });
});

app.get('/api/shift/upcoming', (req, res) => {
  res.json(getUpcomingShifts());
});

app.get('/api/swap/colleagues', (req, res) => {
  res.json(getColleaguesOpenToSwap());
});

app.get('/api/chat/channels', (req, res) => {
  res.json(chatChannels);
});

app.get('/api/chat/templates', (req, res) => {
  res.json(chatTemplates);
});

app.get('/api/chat/channel/:id/messages', (req, res) => {
  const messages = [
    { id: 'm1', from: 'Alex', text: "Has anyone had a break yet? I'm grabbing 10 mins.", time: '14:32' },
    { id: 'm2', from: 'You', text: "I'll join in 5!", time: '14:33' },
    { id: 'm3', from: 'Sam', text: "Reminder to eat before 3am — future you will thank you.", time: '02:15' },
  ];
  res.json(messages);
});

app.post('/api/difficult-event/start', (req, res) => {
  res.json({ pauseSuggested: true, decompressionSlot: 'in 15 min' });
});

app.post('/api/difficult-event/checkin', (req, res) => {
  const { feeling } = req.body; // ok | shaken | very_distressed
  const signposting = feeling !== 'ok' ? ['Talk to a colleague', 'OH / EAP', 'Practitioner Health', '48h follow-up reminder'] : [];
  res.json({ feeling, signposting });
});

app.post('/api/difficult-event/remind-48h', (req, res) => {
  res.json({ reminderSet: true, in: '2 days' });
});

app.get('/api/fatigue/check', (req, res) => {
  const shift = getMockShift();
  const warnings = [];
  if (shift.totalHours >= 12) warnings.push({ type: 'long_shift', message: '12h+ shift — ensure you take a 20–30 min break. Linked to fewer errors and near-misses.' });
  res.json({ warnings });
});

app.post('/api/reflection/drained', (req, res) => {
  const { level } = req.body; // 1-5
  res.json({ saved: true, level });
});

// Serve React build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../build')));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../build', 'index.html')));
}

app.listen(PORT, () => console.log(`ShiftBuddy API running on http://localhost:${PORT}`));
