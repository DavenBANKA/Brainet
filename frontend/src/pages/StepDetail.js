import { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
import './StepDetail.css';

const StepDetail = () => {
  const { moduleId, stepIndex } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { step, stepNumber, moduleTitle, courseTitle } = location.state || {};
  const [isChatOpen, setIsChatOpen] = useState(false);

  if (!step) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <p>Étape introuvable</p>
        <button onClick={() => navigate(-1)}>Retour</button>
      </div>
    );
  }

  // Extraire le titre et le contenu
  const lines = step.split('\n');
  const stepTitle = lines[0].replace(/^Étape \d+ : /, '');
  const stepContent = lines.slice(1).join('\n');

  // Prepare context for AI
  const courseContext = {
    courseTitle: courseTitle || 'Formation',
    moduleTitle: moduleTitle,
    stepTitle: stepTitle,
    content: stepContent
  };

  return (
    <div className="step-detail" style={{
      maxWidth: '900px',
      margin: '0 auto',
      padding: '40px 20px'
    }}>
      {/* Header avec retour et chat IA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <button 
          onClick={() => navigate(`/dashboard/module/${moduleId}`)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 20px',
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            color: '#6b7280',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.15s'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = '#f9fafb';
            e.currentTarget.style.borderColor = '#d1d5db';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'white';
            e.currentTarget.style.borderColor = '#e5e7eb';
          }}
        >
          <ArrowLeft size={18} />
          Retour au module
        </button>

        {/* AI Chat Button */}
        <button
          onClick={() => setIsChatOpen(true)}
          className="ai-chat-trigger"
          style={{
            width: '80px',
            height: '80px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s',
            position: 'relative',
            padding: 0
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'scale(1.1)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
          }}
          title="Assistant IA"
        >
          <img 
            src="/images/ic.png" 
            alt="AI Assistant" 
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </button>
      </div>

      {/* Breadcrumb */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px',
        color: '#6b7280',
        marginBottom: '24px'
      }}>
        <BookOpen size={16} />
        <span>{moduleTitle}</span>
        <span>›</span>
        <span style={{ color: '#667eea', fontWeight: '600' }}>Étape {stepNumber}</span>
      </div>

      {/* Contenu principal */}
      <div className="step-detail-card" style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.95) 100%)',
        backdropFilter: 'blur(20px)',
        borderRadius: '20px',
        padding: '56px',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(102, 126, 234, 0.05)',
        position: 'relative'
      }}>
        {/* En-tête de l'étape */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
          marginBottom: '40px',
          paddingBottom: '32px',
          borderBottom: '3px solid transparent',
          backgroundImage: 'linear-gradient(white, white), linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          backgroundOrigin: 'border-box',
          backgroundClip: 'padding-box, border-box',
          borderImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%) 1'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '36px',
            fontWeight: '800',
            flexShrink: 0,
            boxShadow: '0 8px 24px rgba(102, 126, 234, 0.4), 0 0 0 4px rgba(102, 126, 234, 0.1)',
            position: 'relative'
          }}>
            {stepNumber}
            <div style={{
              position: 'absolute',
              inset: '-4px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              opacity: 0.2,
              filter: 'blur(8px)',
              zIndex: -1
            }}></div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: '13px',
              fontWeight: '700',
              color: '#667eea',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#667eea',
                animation: 'pulse 2s infinite'
              }}></span>
              Étape {stepNumber}
            </div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: '800',
              background: 'linear-gradient(135deg, #111827 0%, #374151 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              lineHeight: '1.2',
              margin: 0,
              letterSpacing: '-0.02em'
            }}>
              {stepTitle}
            </h1>
          </div>
        </div>

        {/* Contenu de l'étape */}
        <div style={{
          fontSize: '13px',
          lineHeight: '1.7',
          color: '#374151',
          whiteSpace: 'pre-wrap'
        }}>
          {stepContent.split('\n\n').map((paragraph, index) => {
            // Détection des sections (Introduction, Explications, etc.)
            if (paragraph.match(/^(Introduction|Explications|Exemples|Cas d'usage|Bonnes pratiques|Résumé)/i)) {
              const [title, ...content] = paragraph.split(':');
              return (
                <div key={index} style={{ marginBottom: '24px' }}>
                  <h3 style={{
                    fontSize: '15px',
                    fontWeight: '700',
                    color: '#111827',
                    marginBottom: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{
                      width: '4px',
                      height: '16px',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      borderRadius: '2px'
                    }}></span>
                    {title.trim()}
                  </h3>
                  <p style={{ marginBottom: '12px', fontSize: '13px' }}>
                    {content.join(':').trim()}
                  </p>
                </div>
              );
            }
            
            // Détection de code (lignes commençant par des espaces ou contenant des backticks)
            if (paragraph.includes('```') || paragraph.match(/^    /m)) {
              return (
                <pre key={index} style={{
                  background: '#1e293b',
                  color: '#e2e8f0',
                  padding: '16px',
                  borderRadius: '8px',
                  overflow: 'auto',
                  marginBottom: '20px',
                  fontSize: '12px',
                  lineHeight: '1.5'
                }}>
                  <code>{paragraph.replace(/```/g, '')}</code>
                </pre>
              );
            }
            
            // Paragraphe normal
            return (
              <p key={index} style={{
                marginBottom: '16px',
                textAlign: 'justify',
                fontSize: '13px'
              }}>
                {paragraph}
              </p>
            );
          })}
        </div>
      </div>

      {/* Navigation vers étape suivante */}
      <div style={{
        marginTop: '32px',
        display: 'flex',
        justifyContent: 'flex-end'
      }}>
        <button
          onClick={() => navigate(`/dashboard/module/${moduleId}`)}
          style={{
            padding: '14px 28px',
            borderRadius: '10px',
            fontSize: '15px',
            fontWeight: '600',
            cursor: 'pointer',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            transition: 'all 0.2s',
            boxShadow: '0 2px 8px rgba(102, 126, 234, 0.2)'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 4px 16px rgba(102, 126, 234, 0.3)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.2)';
          }}
        >
          Retour au module complet
        </button>
      </div>

      {/* AI Chat Assistant */}
      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={courseContext}
      />
    </div>
  );
};

export default StepDetail;
