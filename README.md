# ShiftBuddy

Personal day-structuring and wellbeing app built specifically for NHS healthcare workers. It sits on top of their rota/Outlook calendar and helps them get through real shifts more safely and sanely.

## Features

- **Shift-Aware Daily Planner** — Today’s shift (start/end, handover, clinics/theatre, on-call) with suggested breaks, micro-breaks, meals and movement. Accept, move, or dismiss suggestions.
- **HCW-Specific Break & Wellbeing** — NHS/RCN/BMA guidance: no >6h without a proper break; night-mode rules (3 × 30-min breaks, hydration, early caffeine). Suggestion cards explain why.
- **Flexible, User-Controlled Plan** — “Today is chaos” to clear or keep one essential break. The app never locks the rota; you’re in control.
- **Friendly Notifications** — Supportive prompts and end-of-shift “How drained do you feel (1–5)?” for fatigue pattern building.
- **Difficult Event Support** — “Something difficult happened” flow: immediate pause, decompression break, end-of-shift check-in, signposting (OH, EAP, Practitioner Health), 48-hour follow-up reminder.
- **Fatigue & Long-Shift Guardrails** — Pattern detection and on-shift prompts; “too tired to drive?” check; weekly view warning.
- **Shift-Swap Helper** — Upcoming shifts with fatigue flags; colleagues open to swap (mock). Wellbeing-aware front to e-rostering.
- **Peer Chat** — Channels (e.g. Night Shift Crew, On-Call Mess) with wellbeing templates to encourage breaks and hydration.

## Tech Stack

- **Frontend:** React 19, React Router 7, Framer Motion
- **Backend:** Node.js + Express (mock API; ready for Outlook/rota integration)
- **Layout:** Portrait-optimised, mobile-first; NHS blues styling; bottom navbar

## Getting Started

### Prerequisites

- Node.js 18+

### Install and run

1. **Install dependencies**
   ```bash
   npm install
   cd server && npm install && cd ..
   ```

2. **Start the API server** (optional; app works with fallback data if server is not running)
   ```bash
   npm run server
   ```
   API runs at [http://localhost:3001](http://localhost:3001).

3. **Start the React app**
   ```bash
   npm start
   ```
   App runs at [http://localhost:3000](http://localhost:3000). Use a narrow viewport or device for portrait layout.

### Scripts

- `npm start` — Run React dev server (port 3000)
- `npm run server` — Run API server (port 3001)
- `npm run build` — Production build

## Project Structure

```
shiftbuddy/
├── public/
├── server/           # Express API (mock rota, suggestions, chat, difficult event)
├── src/
│   ├── components/   # ShiftCard, SuggestionCard, FatigueBanner, BottomNav
│   ├── context/     # ShiftContext (shift + suggestions state)
│   ├── pages/       # Today, Difficult Event, Swap, Chat, More
│   ├── theme.js     # NHS colours and spacing
│   ├── App.js       # Router, layout, bottom nav
│   └── index.js
├── package.json
└── README.md
```

## Design

- **Colours:** NHS blue (#005EB8), dark/light variants, grey neutrals, success/warning/error.
- **Layout:** Max-width 480px, bottom nav (ShiftBuddy + Today, Swap, Chat, More), smooth route transitions (Framer Motion).
- **Accessibility:** Focus styles, semantic HTML, ARIA where needed.

## Chatbot API key ⚙️

- The server-side AI chatbot requires an OpenAI-compatible key. Create a `.env` file in the project root (next to `package.json`) and set `GPT_KEY` or `OPENAI_API_KEY`:

```text
# .env
GPT_KEY=sk-...   # or OPENAI_API_KEY=sk-...
```

- Optionally set `REACT_APP_API_URL` (client) if your API is hosted on a different domain. In development the React proxy (`http://localhost:3001`) is used by default.

### Azure / Microsoft Foundry
If you host your model via Azure OpenAI / Microsoft Foundry, set the following environment variables in `.env` (either this or `GPT_KEY`/`OPENAI_API_KEY`):

```
AZURE_OPENAI_ENDPOINT=https://<your-resource>.openai.azure.com
AZURE_OPENAI_KEY=<your-azure-key>
AZURE_OPENAI_DEPLOYMENT=<deployment-name>
```

The server will use Azure when all three Azure variables are present; otherwise it falls back to the OpenAI API using `GPT_KEY` or `OPENAI_API_KEY`.

If the key is missing, the server will start but `/api/chat/ai` will return 503 and you'll see a console warning explaining how to configure the key.

## Licence

Private / internal use. Aligns with NHS and professional-body guidance; does not replace professional support (OH, EAP, etc.).
