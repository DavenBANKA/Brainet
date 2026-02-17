import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, BookOpen, Sparkles, CheckCircle, ArrowLeft, Clock, Layout } from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
import './StepDetail.css';

const StepDetail = () => {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { step, stepNumber, moduleTitle, courseTitle } = location.state || {};
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (!step) {
    return (
      <div className="step-detail-error">
        <div className="error-card">
          <Layout size={48} className="error-icon" />
          <h2>Contenu indisponible</h2>
          <p>Nous n'avons pas pu charger les dÉ©tails de ce chapitre.</p>
          <button className="elite-back-action" onClick={() => navigate(-1)}>
            <ChevronLeft size={18} /> RETOUR AU MODULE
          </button>
        </div>
      </div>
    );
  }

  // Parse Title and Content
  const lines = step.split('\n');
  const stepTitle = lines[0].replace(/^[ée]tape \d+\s*:\s*/i, '');
  const stepContent = lines.slice(1).join('\n');

  const courseContext = {
    courseTitle: courseTitle || 'Formation',
    moduleTitle: moduleTitle,
    stepTitle: stepTitle,
    content: stepContent
  };

  return (
    <div className="step-detail-v2">
      {/* ELITE NAV BAR */}
      <nav className="step-nav-bar">
        <button className="nav-back-elite" onClick={() => navigate(`/dashboard/module/${moduleId}`)}>
          <ArrowLeft size={18} />
          <span>Retour au programme</span>
        </button>

        <div className="nav-center-info">
          <span className="course-name-mini">{courseTitle}</span>
          <span className="nav-v-bar">|</span>
          <span className="module-name-mini">{moduleTitle}</span>
        </div>

        <button className="nav-ai-button" onClick={() => setIsChatOpen(true)}>
          <Sparkles size={16} />
          <span>Assistant IA</span>
        </button>
      </nav>

      <div className="step-main-layout">
        <header className="step-hero">
          <div className="step-badge-royal">CHAPITRE {stepNumber}</div>
          <h1 className="step-main-title">{stepTitle}</h1>
          <div className="step-meta-row">
            <div className="meta-item"><Clock size={14} /> 15 min de lecture</div>
            <div className="meta-item"><BookOpen size={14} /> Contenu PÉ©dagogique</div>
          </div>
        </header>

        <main className="step-article-container">
          <article className="step-rich-content">
            {stepContent.split('\n\n').map((paragraph, index) => {
              // Section Headers
              if (paragraph.match(/^(Introduction|Explications|Exemples|Cas d'usage|Bonnes pratiques|RÉ©sumÉ©|L'objectif|Contexte)/i)) {
                const parts = paragraph.split(':');
                const title = parts[0];
                const content = parts.slice(1).join(':').trim();
                return (
                  <section key={index} className="rich-section">
                    <h3 className="section-elite-title">{title.trim()}</h3>
                    {content && <p className="rich-paragraph">{content}</p>}
                  </section>
                );
              }

              // Code Block
              if (paragraph.includes('```') || paragraph.match(/^    /m)) {
                return (
                  <div key={index} className="premium-code-container">
                    <div className="code-header">CODE SYNTAX</div>
                    <pre className="elite-code-block">
                      <code>{paragraph.replace(/```/g, '')}</code>
                    </pre>
                  </div>
                );
              }

              // Multi-line list (Bullet points)
              if (paragraph.match(/^[-*]/m)) {
                return (
                  <ul key={index} className="rich-list-elite">
                    {paragraph.split('\n').map((li, i) => (
                      <li key={i}>{li.replace(/^[-*]\s*/, '')}</li>
                    ))}
                  </ul>
                );
              }

              // Regular paragraph
              return paragraph.trim() && (
                <p key={index} className="rich-paragraph">
                  {paragraph}
                </p>
              );
            })}
          </article>

          <footer className="step-completion-zone">
            <div className="congrats-line">FÉ©licitations, vous avez terminÉ© ce chapitre.</div>
            <button
              className="complete-step-btn"
              onClick={() => navigate(`/dashboard/module/${moduleId}`)}
            >
              TERMINER LE CHAPITRE
              <CheckCircle size={20} />
            </button>
          </footer>
        </main>
      </div>

      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={courseContext}
      />
    </div>
  );
};

export default StepDetail;
