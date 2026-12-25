import React, { useState, useRef, useEffect } from 'react';
import { apiRequest } from '../api/client';

const QUICK_PROMPTS = [
  'Horaires d\'ouverture',
  'Règles d\'emprunt',
  'Mes emprunts',
  'Clean Code',
];

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Bonjour ! Je suis l\'assistant virtuel BiblioUniv. Posez-moi une question sur les horaires, les règles d\'emprunt, la disponibilité d\'un livre ou vos emprunts.',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg = { id: Date.now(), sender: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiRequest('/ajax/chatbot.php', {
        method: 'POST',
        body: { message: text },
      });
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'bot', text: data.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: err.message || 'Désolé, le chatbot est temporairement indisponible.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="chatbot-widget">
      {open && (
        <div className="chatbot-panel" role="dialog" aria-label="Assistant BiblioUniv">
          <div className="chatbot-header">
            <div>
              <strong>Assistant BiblioUniv</strong>
              <small>Horaires, règles et catalogue</small>
            </div>
            <button
              type="button"
              className="chatbot-close"
              onClick={() => setOpen(false)}
              aria-label="Fermer le chatbot"
            >
              Fermer
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-bubble chat-${msg.sender}`}>
                {msg.text}
              </div>
            ))}
            {loading && (
              <div className="chat-bubble chat-bot chat-typing">Recherche en cours...</div>
            )}
            <div ref={endRef} />
          </div>

          <div className="chatbot-quick">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="quick-chip"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form className="chatbot-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez votre question..."
              aria-label="Message au chatbot"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !input.trim()}>
              Envoyer
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chatbot-fab"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Fermer l\'assistant' : 'Ouvrir l\'assistant BiblioUniv'}
        title="Assistant BiblioUniv"
      >
        {open ? 'Fermer' : 'Assistant'}
      </button>
    </div>
  );
}
