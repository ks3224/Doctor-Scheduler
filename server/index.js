require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Node global fetch is available in Node 18+. Warn if missing so developers can add a polyfill.
if (typeof fetch === 'undefined') {
  console.warn('⚠️ global.fetch is not available. Please run Node v18+ or install a fetch polyfill (e.g., node-fetch). OpenAI calls may fail.');
}

const PORT = process.env.PORT || 3001;

// Helper: read multiple env name aliases and strip surrounding quotes
function getEnv(...names) {
  for (const n of names) {
    let v = process.env[n];
    if (!v) continue;
    v = String(v).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (v) return v;
  }
  return '';
}

const GPT_KEY = getEnv('GPT_KEY', 'OPENAI_API_KEY', 'OPENAI_KEY');
const AZURE_ENDPOINT = getEnv('AZURE_OPENAI_ENDPOINT', 'AZURE_OPENAI_URL', 'AZURE_OPENAI_CHAT_URL', 'AZURE_ENDPOINT', 'AZURE_OPENAI_CHAT');
const AZURE_KEY = getEnv('AZURE_OPENAI_KEY', 'AZURE_KEY');
const AZURE_DEPLOYMENT = getEnv('AZURE_OPENAI_DEPLOYMENT', 'AZURE_DEPLOYMENT', 'AZURE_DEPLOYMENT_NAME');
const AZURE_API_VERSION = getEnv('AZURE_OPENAI_API_VERSION') || '2023-10-01-preview';

let AI_PROVIDER = null;
if (AZURE_ENDPOINT && AZURE_KEY && AZURE_DEPLOYMENT) {
  AI_PROVIDER = 'azure';
  console.log(`✅ Using Azure OpenAI at ${AZURE_ENDPOINT} (deployment=${AZURE_DEPLOYMENT})`);
} else if (GPT_KEY) {
  AI_PROVIDER = 'openai';
  console.log('✅ Using OpenAI API (api.openai.com)');
} else {
  console.warn('⚠️ Chatbot not configured: set GPT_KEY/OPENAI_API_KEY or Azure variables (AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_KEY, AZURE_OPENAI_DEPLOYMENT). Chat endpoints will return 503.');
}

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

// AI chatbot – uses GPT key from .env (server-side only)
const WELLBEING_SYSTEM = `You are a supportive wellbeing buddy for NHS healthcare workers in the ShiftBuddy app. You help with:
- Shift fatigue, breaks, and rest
- Difficult events and decompression
- Practical tips (hydration, meals, sleep around shifts)
- Signposting to professional support (OH, EAP, Practitioner Health) when needed
Keep replies concise, warm, and actionable. Do not give medical or mental health diagnoses. If someone seems in crisis, encourage them to reach out to a colleague, manager, or professional support.`;

app.post('/api/chat/ai', async (req, res) => {
  console.log('Received /api/chat/ai request from', req.ip);
  if (!AI_PROVIDER) {
    console.warn('Received AI request but no provider is configured');
    return res.status(503).json({ error: 'Chatbot not configured', reply: null });
  }
  const { messages: bodyMessages } = req.body || {};
  const messages = Array.isArray(bodyMessages) ? bodyMessages : [];
  const lastUser = messages.filter((m) => m.role === 'user').pop();
  if (!lastUser || typeof lastUser.content !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid messages', reply: null });
  };

  const apiMessages = [
    { role: 'system', content: WELLBEING_SYSTEM },
    ...messages.map((m) => ({ role: m.role, content: String(m.content) })),
  ];

  try {
    // Add a timeout to avoid long hangs
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    // Build provider-specific request
    let fetchUrl;
    let headers = { 'Content-Type': 'application/json' };
    let bodyPayload = {};

    if (AI_PROVIDER === 'azure') {
      // Support Microsoft Foundry / custom Azure paths.
      // If a full chat URL is provided via AZURE_OPENAI_CHAT_URL, use it (supports {deployment} placeholder).
      const AZURE_CHAT_URL = process.env.AZURE_OPENAI_CHAT_URL || '';
      if (AZURE_CHAT_URL) {
        fetchUrl = AZURE_CHAT_URL.replace('{deployment}', encodeURIComponent(AZURE_DEPLOYMENT));
      } else if (AZURE_ENDPOINT.includes('/api/projects')) {
        // Foundry-style endpoint (e.g. https://.../api/projects/<project>) -> append OpenAI path
        fetchUrl = `${AZURE_ENDPOINT.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(AZURE_DEPLOYMENT)}/chat/completions?api-version=${AZURE_API_VERSION}`;
      } else {
        // Standard Azure OpenAI endpoint (resource.openai.azure.com)
        fetchUrl = `${AZURE_ENDPOINT.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(AZURE_DEPLOYMENT)}/chat/completions?api-version=${AZURE_API_VERSION}`;
      }
      headers['api-key'] = AZURE_KEY.trim();
      bodyPayload = {
        messages: apiMessages,
        max_tokens: 512,
        temperature: 0.7,
      };
      console.log('Calling Azure OpenAI endpoint:', fetchUrl.replace(/(=[^&]+)/, '=<redacted>'));
    } else {
      fetchUrl = 'https://api.openai.com/v1/chat/completions';
      headers['Authorization'] = `Bearer ${GPT_KEY.trim()}`;
      bodyPayload = {
        model: 'gpt-4o-mini',
        messages: apiMessages,
        max_tokens: 512,
        temperature: 0.7,
      };
      console.log('Calling OpenAI API (masked key, first 6 chars):', GPT_KEY ? `${GPT_KEY.slice(0,6)}...` : 'missing');
    }

    const response = await fetch(fetchUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    let data;
    try {
      data = await response.json();
    } catch (jsonErr) {
      console.error('Provider returned non-JSON response:', jsonErr);
      return res.status(502).json({ error: 'Invalid response from AI provider', reply: null });
    }

    console.log('AI provider response status:', response.status);
    if (!response.ok) {
      const errMsg = data.error?.message || data.error?.code || 'AI provider request failed';
      console.warn('AI provider error:', errMsg);
      return res.status(response.status >= 500 ? 502 : 400).json({ error: errMsg, reply: null });
    }

    // Azure and OpenAI both return choices[0].message.content in chat completions
    const reply = data.choices?.[0]?.message?.content ?? data.choices?.[0]?.message?.content ?? null;
    if (reply == null) {
      console.warn('AI provider returned no message content');
      return res.status(502).json({ error: 'No reply from model', reply: null });
    }
    res.json({ reply });
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('AI request aborted (timeout)');
      return res.status(504).json({ error: 'AI request timed out', reply: null });
    }
    console.error('Chatbot error:', err);
    res.status(502).json({ error: 'Chatbot temporarily unavailable', reply: null });
  }
});

app.post('/api/difficult-event/start', (req, res) => {
  res.json({ pauseSuggested: true, decompressionSlot: 'in 15 min' });
});

// Diagnostic: report which AI provider and masked config will be used
app.get('/api/chat/provider', (req, res) => {
  const mask = (s, keep = 6) => (!s ? '' : `${String(s).slice(0, keep)}...${String(s).slice(-4)}`);
  return res.json({
    provider: AI_PROVIDER,
    azure_endpoint: mask(AZURE_ENDPOINT, 20),
    azure_deployment: AZURE_DEPLOYMENT || null,
    has_azure_key: !!AZURE_KEY,
    openai_key_mask: GPT_KEY ? mask(GPT_KEY) : null,
  });
});

// Test route to check OpenAI connectivity without relying on the chat flow
app.get('/api/chat/test-openai', async (req, res) => {
  console.log('Received /api/chat/test-openai request from', req.ip);
  if (!AI_PROVIDER) {
    console.warn('Received OpenAI test request but no AI provider configured');
    return res.status(503).json({ error: 'Chatbot not configured' });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let fetchUrl;
    let headers = { 'Content-Type': 'application/json' };
    let bodyPayload = {};

    if (AI_PROVIDER === 'azure') {
      fetchUrl = `${AZURE_ENDPOINT.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(AZURE_DEPLOYMENT)}/chat/completions?api-version=${AZURE_API_VERSION}`;
      headers['api-key'] = AZURE_KEY.trim();
      bodyPayload = { messages: [{ role: 'user', content: 'Ping' }], max_tokens: 10, temperature: 0.0 };
      console.log('Calling Azure OpenAI test endpoint:', fetchUrl);
    } else {
      fetchUrl = 'https://api.openai.com/v1/chat/completions';
      headers['Authorization'] = `Bearer ${GPT_KEY.trim()}`;
      bodyPayload = { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Ping' }], max_tokens: 10, temperature: 0.0 };
      console.log('Calling OpenAI test endpoint');
    }

    const response = await fetch(fetchUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    let data;
    try {
      data = await response.json();
    } catch (err) {
      console.error('AI test: non-JSON response', err);
      return res.status(502).json({ error: 'Invalid response from AI provider' });
    }

    if (!response.ok) {
      console.warn('AI test failed:', data.error?.message || data.error);
      return res.status(response.status >= 500 ? 502 : 400).json({ error: data.error?.message || 'AI provider error' });
    }

    const reply = data.choices?.[0]?.message?.content ?? null;
    res.json({ success: true, reply });
  } catch (err) {
    if (err.name === 'AbortError') {
      console.error('AI test aborted (timeout)');
      return res.status(504).json({ error: 'AI request timed out' });
    }
    console.error('AI test error:', err);
    res.status(502).json({ error: 'AI request failed' });
  }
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

// API 404 handler — return JSON for unknown /api routes instead of falling back to static HTML
app.use('/api', (req, res, next) => {
  // If a previous route matched, this won't run. This only runs for unmatched /api/*
  if (!res.headersSent) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  return next();
});

// General error handler for API routes — returns JSON on errors
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (req.path && req.path.startsWith('/api')) {
    if (!res.headersSent) return res.status(500).json({ error: 'Internal server error' });
  }
  return next(err);
});

// Serve React build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../build')));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../build', 'index.html')));
}

// Start server and handle listen errors (e.g., port already in use)
const server = app.listen(PORT, () => console.log(`ShiftBuddy API running on http://localhost:${PORT}`));

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`\nERROR: Port ${PORT} is already in use.\n` +
      `• Stop the process using that port (Windows: use ` +
      `"netstat -ano | findstr :${PORT}" to find the PID, then "taskkill /PID <pid> /F").\n` +
      `• Or run on a different port: "PORT=3002 npm run server" (Windows PowerShell: $env:PORT=3002; npm run server).\n` +
      `• Or free it quickly: "npx kill-port ${PORT}".\n`);
    process.exit(1);
  }
  console.error('Server error:', err);
  process.exit(1);
});
