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
  ChevronRight
} from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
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

  useEffect(() => {
    fetchModuleDetails();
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
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  if (loading) {
    return (
      <div className="module-detail-loading">
        <div className="spinner"></div>
        <p>Chargement du module...</p>
      </div>
    );
  }

  if (!module) {
    return <div className="module-detail-error">Module introuvable</div>;
  }

  return (
    <div className="module-detail">
      {/* Header */}
      <div className="module-detail-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <button className="back-btn" onClick={() => navigate('/dashboard/courses')}>
            <ArrowLeft size={20} />
            Retour aux cours
          </button>

          {/* AI Chat Button */}
          <button
            onClick={() => setIsChatOpen(true)}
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
              padding: 0
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            title="Assistant IA"
          >
            <img 
              src="/images/ic.png" 
              alt="AI Assistant" 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </button>
        </div>

        <div className="module-header-content">
          <div className="module-badge">Jour {module.day_number}</div>
          <h1>{module.title}</h1>
          <div className="module-meta">
            <span>
              <Clock size={16} />
              {module.estimated_duration} minutes
            </span>
            <span>
              <FileText size={16} />
              {module.content?.steps?.length || 0} étapes
            </span>
            <span>
              <HelpCircle size={16} />
              {module.daily_quiz?.questions?.length || 0} questions
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="module-tabs">
        <button
          className={`tab ${activeTab === 'lesson' ? 'active' : ''}`}
          onClick={() => setActiveTab('lesson')}
        >
          <FileText size={18} />
          Leçon
        </button>
        <button
          className={`tab ${activeTab === 'exercises' ? 'active' : ''}`}
          onClick={() => setActiveTab('exercises')}
        >
          <CheckCircle size={18} />
          Exercices ({module.exercises?.length || 0})
        </button>
        <button
          className={`tab ${activeTab === 'quiz' ? 'active' : ''}`}
          onClick={() => setActiveTab('quiz')}
        >
          <Award size={18} />
          Quiz
        </button>
      </div>

      {/* Content */}
      <div className="module-content-area">
        {/* Lesson Tab */}
        {activeTab === 'lesson' && (
          <div className="lesson-content">
            <h2>Contenu de la leçon</h2>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              Cliquez sur une étape pour voir le contenu détaillé complet
            </p>
            <div className="steps-list">
              {module.content?.steps?.map((step, index) => (
                <div 
                  key={index} 
                  className="step-item"
                  onClick={() => navigate(`/dashboard/module/${moduleId}/step/${index}`, {
                    state: {
                      step: step,
                      stepNumber: index + 1,
                      moduleTitle: module.title
                    }
                  })}
                  style={{
                    background: 'white',
                    borderRadius: '12px',
                    border: '2px solid #e5e7eb',
                    marginBottom: '16px',
                    padding: '24px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '20px'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = '#fafbfc';
                    e.currentTarget.style.borderColor = '#667eea';
                    e.currentTarget.style.transform = 'translateX(4px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.15)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.transform = 'translateX(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div 
                    className="step-number"
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '24px',
                      fontWeight: '700',
                      flexShrink: 0,
                      boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                    }}
                  >
                    {index + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      color: '#111827',
                      marginBottom: '8px'
                    }}>
                      {step.split('\n')[0].replace(/^Étape \d+ : /, '')}
                    </h3>
                    <p style={{
                      fontSize: '14px',
                      color: '#6b7280',
                      margin: 0
                    }}>
                      Cliquez pour voir le cours complet
                    </p>
                  </div>
                  <div style={{
                    fontSize: '24px',
                    color: '#667eea'
                  }}>
                    →
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Exercises Tab */}
        {activeTab === 'exercises' && (
          <div className="exercises-content">
            <h2>Exercices pratiques</h2>
            {module.exercises?.map((exercise, index) => (
              <div key={index} className="exercise-card">
                <div className="exercise-header">
                  <h3>Exercice {index + 1}: {exercise.title}</h3>
                </div>
                <p className="exercise-description">{exercise.description}</p>
                <details className="exercise-solution">
                  <summary>Voir la solution</summary>
                  <pre><code>{exercise.solution}</code></pre>
                </details>
              </div>
            ))}
          </div>
        )}

        {/* Quiz Tab */}
        {activeTab === 'quiz' && (
          <div className="quiz-content">
            <h2>Quiz de validation</h2>
            {!quizSubmitted ? (
              <>
                <p className="quiz-intro">
                  Répondez aux questions suivantes pour valider vos acquis.
                  Score minimum requis : 80%
                </p>
                
                {/* Progress indicator */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '32px'
                }}>
                  {module.daily_quiz?.questions?.map((_, index) => (
                    <div
                      key={index}
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        background: index === currentQuestionIndex 
                          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                          : quizAnswers[index] !== undefined
                          ? '#10b981'
                          : '#e5e7eb',
                        color: index === currentQuestionIndex || quizAnswers[index] !== undefined
                          ? 'white'
                          : '#6b7280',
                        border: index === currentQuestionIndex ? '3px solid #667eea' : 'none',
                        transition: 'all 0.2s'
                      }}
                      onClick={() => setCurrentQuestionIndex(index)}
                    >
                      {index + 1}
                    </div>
                  ))}
                </div>

                {/* Current Question */}
                {module.daily_quiz?.questions?.map((q, qIndex) => (
                  qIndex === currentQuestionIndex && (
                    <div key={qIndex} className="quiz-question" style={{
                      background: 'white',
                      borderRadius: '12px',
                      padding: '32px',
                      border: '1px solid #e5e7eb',
                      marginBottom: '24px'
                    }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '20px'
                      }}>
                        <h4 style={{ fontSize: '18px', fontWeight: '600', color: '#111827' }}>
                          Question {qIndex + 1} sur {module.daily_quiz?.questions?.length}
                        </h4>
                        {quizAnswers[qIndex] !== undefined && (
                          <span style={{
                            padding: '6px 12px',
                            background: '#d1fae5',
                            color: '#065f46',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            ✓ Répondu
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '16px', color: '#374151', marginBottom: '24px', lineHeight: '1.6' }}>
                        {q.question}
                      </p>
                      <div className="quiz-options" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {q.options?.map((option, oIndex) => (
                          <label 
                            key={oIndex} 
                            className="quiz-option"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '16px',
                              background: quizAnswers[qIndex] === oIndex ? '#ede9fe' : '#fafbfc',
                              border: quizAnswers[qIndex] === oIndex ? '2px solid #667eea' : '2px solid #e5e7eb',
                              borderRadius: '10px',
                              cursor: 'pointer',
                              transition: 'all 0.15s'
                            }}
                            onMouseOver={(e) => {
                              if (quizAnswers[qIndex] !== oIndex) {
                                e.currentTarget.style.background = '#f3f4f6';
                                e.currentTarget.style.borderColor = '#d1d5db';
                              }
                            }}
                            onMouseOut={(e) => {
                              if (quizAnswers[qIndex] !== oIndex) {
                                e.currentTarget.style.background = '#fafbfc';
                                e.currentTarget.style.borderColor = '#e5e7eb';
                              }
                            }}
                          >
                            <input
                              type="radio"
                              name={`question-${qIndex}`}
                              checked={quizAnswers[qIndex] === oIndex}
                              onChange={() => handleQuizAnswer(qIndex, oIndex)}
                              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                            />
                            <span style={{ fontSize: '15px', color: '#374151', flex: 1 }}>{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                ))}

                {/* Navigation buttons */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '24px'
                }}>
                  <button
                    onClick={goToPreviousQuestion}
                    disabled={currentQuestionIndex === 0}
                    style={{
                      padding: '12px 24px',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: currentQuestionIndex === 0 ? 'not-allowed' : 'pointer',
                      background: 'white',
                      color: currentQuestionIndex === 0 ? '#d1d5db' : '#667eea',
                      border: `2px solid ${currentQuestionIndex === 0 ? '#e5e7eb' : '#667eea'}`,
                      opacity: currentQuestionIndex === 0 ? 0.5 : 1,
                      transition: 'all 0.2s'
                    }}
                  >
                    ← Précédent
                  </button>

                  {currentQuestionIndex === (module.daily_quiz?.questions?.length || 0) - 1 ? (
                    <button
                      onClick={submitQuiz}
                      disabled={Object.keys(quizAnswers).length !== (module.daily_quiz?.questions?.length || 0)}
                      style={{
                        padding: '12px 32px',
                        borderRadius: '10px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: Object.keys(quizAnswers).length !== (module.daily_quiz?.questions?.length || 0) ? 'not-allowed' : 'pointer',
                        background: Object.keys(quizAnswers).length !== (module.daily_quiz?.questions?.length || 0) 
                          ? '#d1d5db' 
                          : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      Soumettre le quiz
                    </button>
                  ) : (
                    <button
                      onClick={goToNextQuestion}
                      style={{
                        padding: '12px 24px',
                        borderRadius: '10px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      Suivant →
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="quiz-result">
                <div className={`result-card ${quizScore.passed ? 'success' : 'failed'}`}>
                  <Award size={48} />
                  <h3>{quizScore.passed ? 'Félicitations !' : 'Continuez vos efforts'}</h3>
                  <div className="score-display">
                    <span className="score">{quizScore.score}/{quizScore.total}</span>
                    <span className="percentage">{quizScore.percentage}%</span>
                  </div>
                  <p>
                    {quizScore.passed
                      ? 'Vous avez validé ce module avec succès !'
                      : 'Révisez la leçon et réessayez.'}
                  </p>
                  <button className="next-btn" onClick={() => navigate('/dashboard/courses')}>
                    Continuer
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Chat Assistant */}
      {module && (
        <AIChatAssistant
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          courseContext={{
            moduleTitle: module.title,
            content: module.content
          }}
        />
      )}
    </div>
  );
};

export default ModuleDetail;
