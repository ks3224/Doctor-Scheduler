import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './ChatPage.css';

const API_BASE = process.env.REACT_APP_API_URL || '';

const TEMPLATES = [
  "Has anyone had a break yet? I'm grabbing 10 minutes now if anyone wants to join.",
  "Reminder to eat something before 3am — future you will thank you.",
  "Quick 5-min stretch in the staff room if anyone's free.",
  "Hydration check – have you had water recently?",
];

export default function ChatPage() {
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [templates] = useState(TEMPLATES);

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

  const handleTemplateClick = (text) => {
    if (!selectedChannel) return;
    setMessages((prev) => [
      ...prev,
      { id: `m${Date.now()}`, from: 'You', text, time: new Date().toTimeString().slice(0, 5) },
    ]);
  };

  return (
    <motion.div
      className="chat-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <header className="page-header">
        <h1 className="page-title">Peer Chat</h1>
        <p className="page-subtitle">Channels with a wellbeing angle</p>
      </header>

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
    </motion.div>
  );
}
