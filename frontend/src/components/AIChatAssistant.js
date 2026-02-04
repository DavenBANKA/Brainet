import { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, BookOpen } from 'lucide-react';
import axios from 'axios';
import './AIChatAssistant.css';

const AIChatAssistant = ({ isOpen, onClose, courseContext }) => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Bonjour ! Je suis Brainet AI, votre concierge académique. Comment puis-je éclairer votre apprentissage aujourd\'hui ?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const response = await axios.post('/ai/chat', {
        message: userMessage,
        courseContext: courseContext,
        conversationHistory: messages.slice(-6)
      });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Désolé, une erreur est survenue dans la transmission. Veuillez réessayer.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ai-chat-overlay-v2" onClick={onClose}>
      <div className="elite-ai-chat-container" onClick={e => e.stopPropagation()}>
        {/* PREMIUM HEADER */}
        <header className="elite-ai-header">
          <div className="elite-ai-header-left">
            <div className="ai-core-avatar">
              <Sparkles size={20} />
              <div className="ai-active-status"></div>
            </div>
            <div className="ai-header-info">
              <h3>Brainet AI Assistant</h3>
              <div className="ai-status-row">
                <span className="ai-status-dot"></span>
                <p>Système Brainet Actif</p>
              </div>
            </div>
          </div>
          <button className="elite-close-btn" onClick={onClose} title="Fermer la session">
            <X size={20} />
          </button>
        </header>

        {/* MESSAGES FLOW */}
        <div className="elite-ai-flow">
          {courseContext?.courseTitle && (
            <div className="context-indicator-elite">
              <BookOpen size={12} />
              <span>Contexte : {courseContext.courseTitle}</span>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`elite-msg-row ${message.role === 'user' ? 'user-align' : 'assistant-align'}`}
            >
              <div className="elite-msg-bubble">
                {message.role === 'assistant' && <div className="assistant-mini-label">AI ANALYST</div>}
                <div className="elite-msg-text">
                  {message.content}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="elite-msg-row assistant-align">
              <div className="elite-msg-bubble thinking-bubble">
                <div className="elite-typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* INPUT COMMAND CENTER */}
        <div className="elite-ai-command">
          <div className="command-input-wrapper">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Posez votre question académique..."
              rows={1}
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="elite-send-btn"
              title="Envoyer le message"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="ai-disclaimer">Propulsé par Brainet Core Engine</p>
        </div>
      </div>
    </div>
  );
};

export default AIChatAssistant;

