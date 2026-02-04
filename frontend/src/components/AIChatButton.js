import { useState } from 'react';
import AIChatAssistant from './AIChatAssistant';
import './AIChatButton.css';

const AIChatButton = ({ courseContext, position = 'top-right' }) => {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsChatOpen(true)}
        className={`ai-chat-btn ${position}`}
        title="Brainet AI"
      >
        <img 
          src="/images/ic.png" 
          alt="AI Assistant" 
          className="ai-btn-icon"
        />
        <span className="ai-btn-badge"></span>
      </button>

      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={courseContext}
      />
    </>
  );
};

export default AIChatButton;

