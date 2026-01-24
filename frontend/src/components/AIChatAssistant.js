import { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import axios from 'axios';
import './AIChatAssistant.css';

const AIChatAssistant = ({ isOpen, onClose, courseContext }) => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Bonjour ! Je suis Intelli AI, votre assistant intelligent. Posez-moi des questions sur votre cours et je vous aiderai à mieux comprendre.'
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
    
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      // Get auth token
      const token = localStorage.getItem('token');
      
      // Call AI API with course context
      const response = await axios.post('http://localhost:3000/api/ai/chat', {
        message: userMessage,
        courseContext: courseContext,
        conversationHistory: messages.slice(-6) // Last 3 exchanges
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      // Add AI response
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      console.error('Error details:', error.response?.data || error.message);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Désolé, une erreur est survenue. Veuillez réessayer.'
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
    <div className="ai-chat-overlay">
      <div className="ai-chat-container">
        <div className="ai-chat-header">
          <div className="ai-chat-header-content">
            <img src="/images/ic.png" alt="Intelli AI" className="ai-avatar" />
            <div>
              <h3>Intelli AI</h3>
              <p>Posez vos questions sur le cours</p>
            </div>
          </div>
          <button className="close-chat-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="ai-chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
            >
              {message.role === 'assistant' && (
                <img src="/images/ic.png" alt="AI" className="message-avatar" />
              )}
              <div className="message-content">
                {message.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="message assistant-message">
              <img src="/images/ic.png" alt="AI" className="message-avatar" />
              <div className="message-content loading-message">
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="ai-chat-input">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Posez votre question..."
            rows={1}
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="send-btn"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChatAssistant;
