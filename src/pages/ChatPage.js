import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import './ChatPage.css';
import { API_BASE } from '../api'; // sanitized API base (handles literal 'undefined' strings)

const TEMPLATES = [
  "Has anyone had a break yet? I'm grabbing 10 minutes now if anyone wants to join.",
  "Reminder to eat something before 3am — future you will thank you.",
  "Quick 5-min stretch in the staff room if anyone's free.",
  "Hydration check – have you had water recently?",
];

const CHAT_MODE_PEER = 'peer';
const CHAT_MODE_BUDDY = 'buddy';

export default function ChatPage() {
  const [chatMode, setChatMode] = useState(CHAT_MODE_PEER);
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [templates] = useState(TEMPLATES);

  // Wellbeing buddy (AI) state
  const [buddyMessages, setBuddyMessages] = useState([]);
  const [buddyInput, setBuddyInput] = useState('');
  const [buddyLoading, setBuddyLoading] = useState(false);
  const [buddyError, setBuddyError] = useState(null);
  const buddyListRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/chat/channels`)
      .then((r) => r.json())
      .then(setChannels)
      .catch(() => setChannels([
        { id: 'ch1', name: 'Night Shift Crew – Ward 5', unread: 2 },
        { id: 'ch2', name: 'On-Call Mess', unread: 0 },
        { id: 'ch3', name: 'ED Team A', unread: 1 },
      ]));
  }, []);

  useEffect(() => {
    if (!selectedChannel) {
      setMessages([]);
      return;
    }
    fetch(`${API_BASE}/api/chat/channel/${selectedChannel.id}/messages`)
      .then((r) => r.json())
      .then(setMessages)
      .catch(() => setMessages([
        { id: 'm1', from: 'Alex', text: "Has anyone had a break yet? I'm grabbing 10 mins.", time: '14:32' },
        { id: 'm2', from: 'You', text: "I'll join in 5!", time: '14:33' },
        { id: 'm3', from: 'Sam', text: "Reminder to eat before 3am — future you will thank you.", time: '02:15' },
      ]));
  }, [selectedChannel]);

  useEffect(() => {
    if (chatMode === CHAT_MODE_BUDDY && buddyListRef.current) {
      buddyListRef.current.scrollTop = buddyListRef.current.scrollHeight;
    }
  }, [chatMode, buddyMessages]);

  const handleTemplateClick = (text) => {
    if (!selectedChannel) return;
    setMessages((prev) => [
      ...prev,
      { id: `m${Date.now()}`, from: 'You', text, time: new Date().toTimeString().slice(0, 5) },
    ]);
  };

  const sendBuddyMessage = async () => {
    const text = buddyInput.trim();
    if (!text || buddyLoading) return;
    setBuddyError(null);
    setBuddyInput('');
    const userMsg = { id: `u${Date.now()}`, role: 'user', content: text, time: new Date().toTimeString().slice(0, 5) };
    setBuddyMessages((prev) => [...prev, userMsg]);
    setBuddyLoading(true);

    const apiMessages = [...buddyMessages.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: text }];

    try {
      const res = await fetch(`${API_BASE}/api/chat/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });

      // If server responds with HTML (e.g., an error page) avoid calling res.json() directly
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      let data;
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response from /api/chat/ai:', text.slice(0, 1000));
        setBuddyError('Unexpected server response (see console).');
        setBuddyLoading(false);
        return;
      }

      if (!res.ok) {
        setBuddyError(data.error || 'Something went wrong');
        setBuddyLoading(false);
        return;
      }
      if (data.reply) {
        setBuddyMessages((prev) => [
          ...prev,
          { id: `a${Date.now()}`, role: 'assistant', content: data.reply, time: new Date().toTimeString().slice(0, 5) },
        ]);
      }
    } catch (err) {
      console.error('Buddy send error:', err);
      setBuddyError(`Connection failed: ${err?.message || 'Try again.'}`);
    } finally {
      setBuddyLoading(false);
    }
  };

  const handleBuddyKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendBuddyMessage();
    }
  };

  return (
    <motion.div
      className="chat-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <header className="page-header">
        <h1 className="page-title">Chat</h1>
        <p className="page-subtitle">Peer channels and wellbeing buddy</p>
      </header>

      <div className="chat-mode-tabs">
        <button
          type="button"
          className={`chat-mode-tab ${chatMode === CHAT_MODE_PEER ? 'chat-mode-tab--active' : ''}`}
          onClick={() => setChatMode(CHAT_MODE_PEER)}
        >
          Peer Chat
        </button>
        <button
          type="button"
          className={`chat-mode-tab ${chatMode === CHAT_MODE_BUDDY ? 'chat-mode-tab--active' : ''}`}
          onClick={() => setChatMode(CHAT_MODE_BUDDY)}
        >
          Wellbeing Buddy
        </button>
      </div>

      {chatMode === CHAT_MODE_PEER && (
        <>
          <section className="chat-channels">
            <h2 className="chat-section-title">Channels</h2>
            <ul className="chat-channel-list" role="list">
              {channels.map((ch) => (
                <motion.li key={ch.id} whileTap={{ scale: 0.98 }}>
                  <button
                    type="button"
                    className={`chat-channel-btn ${selectedChannel?.id === ch.id ? 'chat-channel-btn--active' : ''}`}
                    onClick={() => setSelectedChannel(selectedChannel?.id === ch.id ? null : ch)}
                  >
                    <span className="chat-channel-name">{ch.name}</span>
                    {ch.unread > 0 && (
                      <span className="chat-channel-unread">{ch.unread}</span>
                    )}
                  </button>
                </motion.li>
              ))}
            </ul>
          </section>

          {selectedChannel && (
            <motion.section
              className="chat-messages-section"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="chat-section-title">{selectedChannel.name}</h2>
              <div className="chat-messages">
                {messages.map((m, i) => (
                  <motion.div
                    key={m.id}
                    className={`chat-message ${m.from === 'You' ? 'chat-message--you' : ''}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <span className="chat-message-from">{m.from}</span>
                    <p className="chat-message-text">{m.text}</p>
                    <span className="chat-message-time">{m.time}</span>
                  </motion.div>
                ))}
              </div>

              <div className="chat-templates">
                <h3 className="chat-templates-title">Wellbeing templates</h3>
                <p className="chat-templates-subtitle">Encourage good breaks and hydration</p>
                <ul className="chat-templates-list">
                  {templates.map((text, i) => (
                    <motion.li key={i} whileTap={{ scale: 0.98 }}>
                      <button
                        type="button"
                        className="chat-template-btn"
                        onClick={() => handleTemplateClick(text)}
                      >
                        {text}
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.section>
          )}

          {!selectedChannel && (
            <p className="chat-placeholder">Select a channel to see messages and send wellbeing prompts.</p>
          )}
        </>
      )}

      {chatMode === CHAT_MODE_BUDDY && (
        <motion.section
          className="chat-buddy-section"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <p className="chat-buddy-intro">Ask about shift fatigue, breaks, difficult events, or signposting. Not a substitute for professional support.</p>
          <div className="chat-buddy-messages" ref={buddyListRef}>
            {buddyMessages.length === 0 && !buddyLoading && (
              <p className="chat-buddy-empty">Say hello or ask something — e.g. &quot;How can I cope with a rough night shift?&quot;</p>
            )}
            {buddyMessages.map((m) => (
              <div
                key={m.id}
                className={`chat-message ${m.role === 'user' ? 'chat-message--you' : 'chat-message--buddy'}`}
              >
                <span className="chat-message-from">{m.role === 'user' ? 'You' : 'Wellbeing Buddy'}</span>
                <p className="chat-message-text">{m.content}</p>
                <span className="chat-message-time">{m.time}</span>
              </div>
            ))}
            {buddyLoading && (
              <div className="chat-message chat-message--buddy chat-message--loading">
                <span className="chat-message-from">Wellbeing Buddy</span>
                <p className="chat-message-text">Thinking…</p>
              </div>
            )}
          </div>
          {buddyError && (
            <p className="chat-buddy-error" role="alert">{buddyError}</p>
          )}
          <div className="chat-buddy-input-row">
            <textarea
              className="chat-buddy-input"
              placeholder="Type a message…"
              value={buddyInput}
              onChange={(e) => setBuddyInput(e.target.value)}
              onKeyDown={handleBuddyKeyDown}
              rows={2}
              disabled={buddyLoading}
              aria-label="Message to wellbeing buddy"
            />
            <button
              type="button"
              className="chat-buddy-send"
              onClick={sendBuddyMessage}
              disabled={!buddyInput.trim() || buddyLoading}
              aria-label="Send message"
            >
              Send
            </button>
          </div>
        </motion.section>
      )}
    </motion.div>
  );
}
