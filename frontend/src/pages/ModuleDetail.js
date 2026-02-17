import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  FileText,
  HelpCircle,
  Award,
  ChevronRight,
  Sparkles,
  ChevronLeft,
  Zap,
  BarChart,
  Check,
  BookOpen,
  ArrowRight,
  Bookmark
} from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
import { feedbackService } from '../services/feedbackService';
import { useAuth } from '../context/AuthContext';
import './ModuleDetail.css';

const ModuleDetail = () => {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const [module, setModule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('lesson');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchModuleDetails();
    window.scrollTo(0, 0);
  }, [moduleId]);

  const fetchModuleDetails = async () => {
    try {
      const response = await axios.get(`/modules/${moduleId}`);
      setModule(response.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkBookmark = async () => {
      if (!user || !moduleId) return;
      try {
        const userType = user.role === 'organization' ? 'organization' : 'student';
        const favsRes = await axios.get(`/favorites/${user.id}/${userType}`);
        const isFav = favsRes.data.some(f => f.item_id === moduleId && f.item_type === 'module');
        setIsBookmarked(isFav);
      } catch (e) {
        console.error('Error checking module bookmark:', e);
      }
    };
    checkBookmark();
  }, [user, moduleId]);

  const handleToggleBookmark = async () => {
    if (!user || !moduleId) return;
    const previousState = isBookmarked;
    setIsBookmarked(!previousState);

    try {
      const userType = user.role === 'organization' ? 'organization' : 'student';
      await axios.post('/favorites/toggle', {
        userId: user.id,
        userType: userType,
        itemId: moduleId,
        itemType: 'module'
      });
      feedbackService.play('SUCCESS');
    } catch (error) {
      console.error('Error toggling module bookmark:', error);
      setIsBookmarked(previousState);
    }
  };

  const handleQuizAnswer = (questionIndex, answerIndex) => {
    setQuizAnswers({
      ...quizAnswers,
      [questionIndex]: answerIndex
    });
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < (module.daily_quiz?.questions?.length || 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const submitQuiz = async () => {
    try {
      const answers = Object.values(quizAnswers);
      const response = await axios.post(`/modules/${moduleId}/submit-quiz`, { answers });
      setQuizScore(response.data);
      setQuizSubmitted(true);

      if (response.data.passed) {
        feedbackService.success();
      }
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  if (loading) {
    return (
      <div className="module-detail-loading">
        <div className="spinner"></div>
        <p>Initialisation de la session élite...</p>
      </div>
    );
  }

  if (!module) {
    return <div className="module-detail-error">Module Introuvable</div>;
  }

  const quizQuestions = module.daily_quiz?.questions || [];
  const quizProgress = ((currentQuestionIndex + 1) / quizQuestions.length) * 100;

  return (
    <div className="module-detail-v2">
      {/* ELITE NAV BAR ACCESSIBILITY */}
      <nav className="module-nav-bar">
        <button className="nav-back-elite" onClick={() => navigate('/dashboard/courses')}>
          <ArrowLeft size={18} />
          <span>RETOUR AU SYLLABUS</span>
        </button>
        <button className="nav-ai-button" onClick={() => setIsChatOpen(true)}>
          <Sparkles size={16} />
          <span>CONSULTANT IA</span>
        </button>
      </nav>

      {/* CORE HEADER */}
      <header className="module-hero">
        <div className="hero-content-elite">
          <div className="module-status-badge">
            <div className="status-dot-pulsing"></div>
            SESSION D'APPRENTISSAGE ACTIVE
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <h1 className="module-main-title">{module.title}</h1>
            <button
              className={`fav-toggle-btn-lite ${isBookmarked ? 'active' : ''}`}
              onClick={handleToggleBookmark}
              title={isBookmarked ? "Retirer des favoris" : "Enregistrer ce module"}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '12px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'white',
                transition: '0.3s'
              }}
            >
              <Bookmark size={20} fill={isBookmarked ? "white" : "none"} />
            </button>
          </div>
          <div className="module-hero-stats">
            <div className="hero-stat-box">
              <Clock size={16} />
              <span>{module.estimated_duration} MIN</span>
            </div>
            <div className="hero-stat-box">
              <FileText size={16} />
              <span>{module.content?.steps?.length || 0} CHAPITRES</span>
            </div>
            <div className="hero-stat-box">
              <Award size={16} />
              <span>CERTIFIACTION IA DISPONIBLE</span>
            </div>
          </div>
        </div>
      </header>

      {/* TABS ARCHITECTURE */}
      <div className="elite-tabs-container">
        <div className="elite-tabs-track">
          <button className={`elite-tab-btn ${activeTab === 'lesson' ? 'active' : ''}`} onClick={() => setActiveTab('lesson')}>
            <BookOpen size={18} />
            <span>Théorie</span>
          </button>
          <button className={`elite-tab-btn ${activeTab === 'exercises' ? 'active' : ''}`} onClick={() => setActiveTab('exercises')}>
            <Zap size={18} />
            <span>Pratique</span>
          </button>
          <button className={`elite-tab-btn ${activeTab === 'quiz' ? 'active' : ''}`} onClick={() => setActiveTab('quiz')}>
            <BarChart size={18} />
            <span>Certification</span>
          </button>
        </div>
      </div>

      <main className="module-main-body">
        {activeTab === 'lesson' && (
          <div className="lesson-view-elite fadeIn">
            <h2 className="section-elite-title">Syllabus du Module</h2>
            <div className="steps-list-v2">
              {module.content?.steps?.map((step, index) => (
                <div
                  key={index}
                  className="elite-step-card"
                  onClick={() => {
                    feedbackService.play('CLICK');
                    navigate(`/dashboard/module/${moduleId}/step/${index}`, {
                      state: { step, stepNumber: index + 1, moduleTitle: module.title }
                    });
                  }}
                >
                  <div className="step-rank">{index + 1}</div>
                  <div className="step-core">
                    <h3>{step.split('\n')[0].replace(/^[ée]tape \d+\s*:\s*/i, '')}</h3>
                    <p>Dossier pédagogique complet</p>
                  </div>
                  <div className="step-action-icon">
                    <ChevronRight size={20} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'exercises' && (
          <div className="exercises-view-elite fadeIn">
            <h2 className="section-elite-title">Ateliers Pratiques</h2>
            <div className="exercise-grid-elite">
              {module.exercises?.map((exercise, index) => (
                <div key={index} className="elite-exercise-card">
                  <div className="ex-header-row">
                    <span className="ex-number">0{index + 1}</span>
                    <h3>{exercise.title}</h3>
                  </div>
                  <p className="ex-desc">{exercise.description}</p>
                  <details className="elite-solution-box">
                    <summary>VOIR L'ANALYSE IA</summary>
                    <div className="solution-content">
                      <pre><code>{exercise.solution}</code></pre>
                    </div>
                  </details>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="quiz-view-elite fadeIn">
            {!quizSubmitted ? (
              <div className="quiz-engine-container">
                <div className="quiz-hub-header">
                  <div className="quiz-progress-meta">
                    <span>QUESTION {currentQuestionIndex + 1} SUR {quizQuestions.length}</span>
                    <strong>{Math.round(quizProgress)}%</strong>
                  </div>
                  <div className="quiz-track-bar">
                    <div className="quiz-track-fill" style={{ width: `${quizProgress}%` }}></div>
                  </div>
                </div>

                <div className="quiz-active-question">
                  {quizQuestions[currentQuestionIndex] && (
                    <>
                      <h2 className="question-text">{quizQuestions[currentQuestionIndex].question}</h2>
                      <div className="elite-answer-grid">
                        {quizQuestions[currentQuestionIndex].options?.map((option, oIndex) => (
                          <div
                            key={oIndex}
                            className={`elite-option-card ${quizAnswers[currentQuestionIndex] === oIndex ? 'selected' : ''}`}
                            onClick={() => handleQuizAnswer(currentQuestionIndex, oIndex)}
                          >
                            <div className="option-indicator">
                              {quizAnswers[currentQuestionIndex] === oIndex ? <Check size={14} strokeWidth={3} /> : null}
                            </div>
                            <span className="option-label">{option}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <footer className="quiz-engine-footer">
                  <button className="elite-secondary-btn" onClick={goToPreviousQuestion} disabled={currentQuestionIndex === 0}>
                    PRéCéDENT
                  </button>
                  {currentQuestionIndex === quizQuestions.length - 1 ? (
                    <button
                      className="elite-primary-btn"
                      onClick={submitQuiz}
                      disabled={Object.keys(quizAnswers).length !== quizQuestions.length}
                    >
                      SOUMETTRE LE TEST FINAL
                      <Zap size={16} fill="white" />
                    </button>
                  ) : (
                    <button className="elite-primary-btn" onClick={goToNextQuestion}>
                      CONTINUER
                      <ArrowRight size={16} />
                    </button>
                  )}
                </footer>
              </div>
            ) : (
              <div className="elite-result-screen fadeIn">
                <div className={`result-shield ${quizScore.passed ? 'passed' : 'failed'}`}>
                  <div className="shield-ring">
                    <Award size={64} className="shield-icon" />
                  </div>
                  <h2>{quizScore.passed ? 'Certification Réussie' : 'Analyse Complémentaire Requise'}</h2>
                  <div className="result-metrics-row">
                    <div className="metric-box">
                      <span className="m-label">SCORE</span>
                      <span className="m-value">{quizScore.score}/{quizScore.total}</span>
                    </div>
                    <span className="m-divider"></span>
                    <div className="metric-box">
                      <span className="m-label">PRéCISION</span>
                      <span className="m-value">{quizScore.percentage}%</span>
                    </div>
                  </div>
                  <p className="result-note">
                    {quizScore.passed
                      ? 'Félicitations, vos acquis sont désormais validés par le conseil académique Brainet AI.'
                      : 'Votre score actuel ne permet pas la certification immédiate. Nous recommandons de revoir les points clés du module.'}
                  </p>
                  <div className="result-actions">
                    <button className="elite-primary-btn wide" onClick={() => navigate('/dashboard/courses')}>
                      RETOURNER À L'ACADéMIE
                    </button>
                    {!quizScore.passed && (
                      <button className="elite-ghost-btn" onClick={() => { setQuizSubmitted(false); setQuizAnswers({}); setCurrentQuestionIndex(0); }}>
                        RéESSAYER LE TEST
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={{ moduleTitle: module?.title, content: module?.content }}
      />
    </div>
  );
};

export default ModuleDetail;

