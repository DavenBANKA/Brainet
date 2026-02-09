import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Clock,
  Award,
  ArrowRight,
  Trash2,
  Sparkles,
  TrendingUp,
  FileText,
  Bookmark,
  Plus,
  Zap,
  PlayCircle
} from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
import './MyCourses.css';

const MyCourses = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [dailyModule, setDailyModule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchEnrollments();

    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchEnrollments();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedEnrollment) {
      fetchDailyModule(selectedEnrollment.id);
    }
  }, [selectedEnrollment]);

  const fetchEnrollments = async () => {
    try {
      const response = await axios.get(`/students/${user.id}/enrollments`);
      setEnrollments(response.data);
      if (response.data.length > 0) {
        setSelectedEnrollment(response.data[0]);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyModule = async (enrollmentId) => {
    try {
      const response = await axios.get(`/modules/enrollment/${enrollmentId}/daily`);
      setDailyModule(response.data);
    } catch (error) {
      setDailyModule(null);
    }
  };

  const handleDeleteCourse = async (enrollmentId) => {
    try {
      await axios.delete(`/students/enrollments/${enrollmentId}`);
      const updatedEnrollments = enrollments.filter(e => e.id !== enrollmentId);
      setEnrollments(updatedEnrollments);
      if (selectedEnrollment?.id === enrollmentId) {
        setSelectedEnrollment(updatedEnrollments[0] || null);
      }
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  if (loading) {
    return (
      <div className="module-detail-loading">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  const progress = selectedEnrollment
    ? ((selectedEnrollment.current_day / selectedEnrollment.courses.duration_days) * 100).toFixed(0)
    : 0;

  return (
    <div className="my-courses">
      <header className="page-header-elite">
        <div className="header-text-block">
          <h1 className="academy-title">Mon Académie</h1>
          <p className="academy-subtitle">Écosystème de Formation Supérieure & Brainet</p>
        </div>
        <div className="ai-consultant-btn" onClick={() => setIsChatOpen(true)}>
          <div className="spark-box">
            <Sparkles size={16} />
          </div>
          <span>Brainet assistant</span>
        </div>
      </header>

      {enrollments.length > 0 ? (
        <div className="courses-layout">
          {/* 1. Horizontal navigator for courses */}
          <div className="course-scroller">
            {enrollments.map((enrollment) => (
              <div
                key={enrollment.id}
                className={`mini-course-card ${selectedEnrollment?.id === enrollment.id ? 'active' : ''}`}
                onClick={() => setSelectedEnrollment(enrollment)}
              >
                <div className="mini-card-header">
                  <span className="course-status-tag">{enrollment.status === 'active' ? 'EN COURS' : 'COMPLÉTÉ'}</span>
                  <button
                    className="delete-course-btn"
                    onClick={(e) => { e.stopPropagation(); setDeleteConfirm(enrollment.id); }}
                    aria-label="Supprimer le cours"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <h4>{enrollment.courses.title}</h4>
                <div className="mini-progress-bar">
                  <div
                    className="mini-progress-fill"
                    style={{ width: `${(enrollment.current_day / enrollment.courses.duration_days) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
            <div className="mini-course-card" onClick={() => navigate('/choose-course')} style={{ borderStyle: 'dashed', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.6 }}>
              <Plus size={18} />
            </div>
          </div>

          {/* 2. Elite Digital Academy Hub */}
          {selectedEnrollment && (
            <div className="elite-academy-grid">
              {/* GLOBAL OVERVIEW CARD */}
              <div className="academy-card info-card shadow-pro">
                <div className="card-header-elite">
                  <div className="header-icon-box blue"><BookOpen size={20} /></div>
                  <div className="header-title-stack">
                    <h2>Vue d'ensemble</h2>
                    <p>{selectedEnrollment.courses.title}</p>
                  </div>
                </div>

                <div className="card-body-elite">
                  <p className="academy-desc">{selectedEnrollment.courses.description}</p>

                  <div className="academy-metrics">
                    <div className="metric-item">
                      <div className="metric-label">
                        <Calendar size={14} />
                        <span>Calendrier</span>
                      </div>
                      <div className="metric-value">Jour {selectedEnrollment.current_day} / {selectedEnrollment.courses.duration_days}</div>
                    </div>

                    <div className="metric-item">
                      <div className="metric-label">
                        <Award size={14} />
                        <span>Progression</span>
                      </div>
                      <div className="metric-value">{progress}% Maîtrisé</div>
                    </div>
                  </div>

                  <div className="academy-progress-wrapper">
                    <div className="progress-status-row">
                      <span>Avancement du parcours</span>
                      <strong>{progress}%</strong>
                    </div>
                    <div className="elite-progress-bar">
                      <div className="elite-progress-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RECOMMENDED DAILY LESSON CARD */}
              {dailyModule && (
                <div className="academy-card lesson-card-elite shadow-pro">
                  <div className="card-header-elite">
                    <div className="header-icon-box lesson-icon-pro"><PlayCircle size={24} /></div>
                    <div className="header-title-stack">
                      <h2>{dailyModule.is_evaluation_day ? "Évaluation requise" : dailyModule.is_exam_day ? "Examen final" : "Leçon du jour"}</h2>
                      <p>IA - Semaine {Math.ceil(selectedEnrollment.current_day / 7)}, Jour {selectedEnrollment.current_day}</p>
                    </div>
                  </div>

                  <div className="daily-lesson-content">
                    <h3 className="lesson-main-title">
                      {dailyModule.is_evaluation_day ? "Test de validation hebdomadaire" :
                        dailyModule.is_exam_day ? "Examen d'accréditation finale" :
                          dailyModule.module?.title}
                    </h3>

                    <div className="lesson-indicators">
                      <div className="indicator-pill">
                        <Clock size={16} />
                        <span>{dailyModule.is_evaluation_day || dailyModule.is_exam_day ? '20m' : dailyModule.module?.estimated_duration + 'm'}</span>
                      </div>
                      <div className="indicator-pill">
                        <FileText size={16} />
                        <span>{dailyModule.is_evaluation_day ? (dailyModule.evaluation?.questions?.length || 10) : dailyModule.is_exam_day ? (dailyModule.exam?.questions?.length || 20) : (dailyModule.module?.content?.steps?.length || 5)} questions.</span>
                      </div>
                    </div>

                    <button
                      className="academy-action-btn"
                      onClick={() => {
                        if (dailyModule.is_evaluation_day) {
                          navigate(`/dashboard/evaluation/${selectedEnrollment.id}`, {
                            state: { type: 'evaluation', dayNumber: dailyModule.current_day }
                          });
                        } else if (dailyModule.is_exam_day) {
                          navigate(`/dashboard/evaluation/${selectedEnrollment.id}`, {
                            state: { type: 'exam' }
                          });
                        } else if (dailyModule.module) {
                          navigate(`/dashboard/module/${dailyModule.module.id}`);
                        }
                      }}
                    >
                      {dailyModule.is_evaluation_day || dailyModule.is_exam_day ? 'COMMENCER' : 'REPRENDRE'}
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="elite-empty-state-academy">
          <div className="empty-academy-visual">
            <div className="empty-icon-ring">
              <BookOpen size={44} className="icon-main" />
              <div className="sparkle-dot s1"></div>
              <div className="sparkle-dot s2"></div>
            </div>
          </div>
          <div className="empty-academy-text">
            <h2>Votre Académie est prête</h2>
            <p>Il est temps de tracer votre propre voie vers l'excellence. Initiez dès maintenant votre premier parcours d'apprentissage par Brainet Artificielle.</p>
          </div>
          <button className="initiate-academy-btn" onClick={() => navigate('/choose-course')}>
            CRÉER MA PREMIÈRE FORMATION
            <ArrowRight size={18} />
          </button>
        </div>
      )}

      {/* Elite Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="elite-modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="elite-modal-card delete-confirm-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header-pro">
              <h3>Réinitialisation du Parcours</h3>
              <button className="modal-close-btn-pro" onClick={() => setDeleteConfirm(null)}>
                <Plus size={24} style={{ transform: 'rotate(45deg)' }} />
              </button>
            </div>
            <div className="modal-body-pro">
              <div className="alert-visual-elite">
                <Trash2 size={40} />
              </div>
              <p className="confirm-text-pro">
                Êtes-vous certain de vouloir supprimer ce parcours d'excellence ?
                <br />
                <span className="warning-subtitle">Cette action effacera définitivement votre progression.</span>
              </p>
            </div>
            <div className="modal-footer-pro">
              <button className="elite-btn-secondary" onClick={() => setDeleteConfirm(null)}>CONSERVER</button>
              <button className="elite-btn-danger" onClick={() => handleDeleteCourse(deleteConfirm)}>SUPPRIMER DÉFINITIVEMENT</button>
            </div>
          </div>
        </div>
      )}

      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={{ courseTitle: selectedEnrollment?.courses?.title }}
      />
    </div>
  );
};

export default MyCourses;
