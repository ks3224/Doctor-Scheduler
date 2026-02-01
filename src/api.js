// Safe API base for client
// Avoid passing the literal string 'undefined' which can happen if an env var is set to undefined
const raw = (process.env.GPT_KEY || '').trim();
export const API_BASE = (raw && raw.toLowerCase() !== 'undefined') ? raw : '';
