import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Clock,
  Award,
  CheckCircle,
  Lock,
  TrendingUp,
  Target,
  Bookmark
} from 'lucide-react';
import AIChatAssistant from '../components/AIChatAssistant';
import './CourseOverview.css';

const CourseOverview = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollment, setEnrollment] = useState(null);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  useEffect(() => {
    fetchCourseDetails();
  }, []);

  const fetchCourseDetails = async () => {
    try {
      // RÉ©cupÉ©rer l'inscription active
      const enrollmentResponse = await axios.get(`/students/${user.id}/enrollments`);
      const activeEnrollment = enrollmentResponse.data.find(e => e.status === 'active');

      if (activeEnrollment) {
        // Mettre É  jour automatiquement la progression basÉ©e sur la date d'inscription
        try {
          await axios.put(`/students/enrollments/${activeEnrollment.id}/update-progress`);
        } catch (updateError) {
          console.error('Erreur mise É  jour progression:', updateError);
        }

        // RÉ©cupÉ©rer É  nouveau l'inscription mise É  jour
        const updatedEnrollmentResponse = await axios.get(`/students/${user.id}/enrollments`);
        const updatedEnrollment = updatedEnrollmentResponse.data.find(e => e.status === 'active');

        setEnrollment(updatedEnrollment || activeEnrollment);

        // RÉ©cupÉ©rer tous les modules du cours
        const modulesResponse = await axios.get(`/courses/${activeEnrollment.course_id}/modules`);
        setModules(modulesResponse.data);
        // Check if bookmarked
        try {
          const userType = user.role === 'organization' ? 'organization' : 'student';
          const favsRes = await axios.get(`/favorites/${user.id}/${userType}`);
          const isFav = favsRes.data.some(f => f.item_id === activeEnrollment.course_id && f.item_type === 'course');
          setIsBookmarked(isFav);
        } catch (favError) {
          console.error('Error checking bookmark:', favError);
        }
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!enrollment) return;
    const previousState = isBookmarked;
    setIsBookmarked(!previousState);

    try {
      const userType = user.role === 'organization' ? 'organization' : 'student';
      await axios.post('/favorites/toggle', {
        userId: user.id,
        userType: userType,
        itemId: enrollment.course_id,
        itemType: 'course'
      });
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      setIsBookmarked(previousState);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <h2>Aucun cours actif</h2>
        <button onClick={() => navigate('/choose-course')}>Choisir une formation</button>
      </div>
    );
  }

  const progress = ((enrollment.current_day / enrollment.courses.duration_days) * 100).toFixed(0);
  const completedModules = modules.filter(m => m.day_number < enrollment.current_day).length;

  // Calculer le jour actuel basé sur la date d'inscription (jours calendaires)
  const enrollmentDate = new Date(enrollment.created_at || enrollment.start_date);
  enrollmentDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = Math.abs(today - enrollmentDate);
  const daysSinceEnrollment = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 car jour 1 = jour d'inscription
  const actualCurrentDay = Math.min(daysSinceEnrollment, 30); // Max 30 jours

  return (
    <div className="course-overview">
      {/* En-tÉªte du cours */}
      <div className="course-overview-header">
        <div className="header-content">
          <div className="header-badge">
            <TrendingUp size={16} />
            <span>Formation en cours</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <h1>{enrollment.courses.title}</h1>
            <button
              className={`fav-toggle-btn ${isBookmarked ? 'active' : ''}`}
              onClick={handleToggleBookmark}
              title={isBookmarked ? "Retirer des favoris" : "Ajouter aux favoris"}
            >
              <Bookmark size={24} fill={isBookmarked ? "var(--accent-primary)" : "none"} />
            </button>
          </div>
          <p>{enrollment.courses.description}</p>
        </div>

        <div className="header-stats">
          <div className="stat-box">
            <div className="stat-icon">
              <Calendar size={24} />
            </div>
            <div>
              <p className="stat-label">Progression</p>
              <p className="stat-value">{enrollment.current_day}/{enrollment.courses.duration_days} jours</p>
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-icon">
              <Target size={24} />
            </div>
            <div>
              <p className="stat-label">ComplÉ©tÉ©</p>
              <p className="stat-value">{progress}%</p>
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-icon">
              <Award size={24} />
            </div>
            <div>
              <p className="stat-label">Modules terminÉ©s</p>
              <p className="stat-value">{completedModules}/{modules.length}</p>
            </div>
          </div>
        </div>

        {/* Barre de progression globale */}
        <div className="global-progress">
          <div className="progress-header">
            <span>Progression globale</span>
            <span className="progress-percentage">{progress}%</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Liste de tous les modules */}
      <div className="modules-section">
        <h2>Programme complet - 30 jours</h2>
        <div className="modules-grid">
          {modules.map((module, index) => {
            const isCompleted = module.day_number < actualCurrentDay;
            const isCurrent = module.day_number === actualCurrentDay;
            const isLocked = module.day_number > actualCurrentDay;

            return (
              <div
                key={module.id}
                className={`module-card ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''}`}
                onClick={() => {
                  if (!isLocked) {
                    navigate(`/dashboard/module/${module.id}`);
                  }
                }}
                style={{ cursor: isLocked ? 'not-allowed' : 'pointer' }}
              >
                <div className="module-card-header">
                  <div className="module-day">
                    {isCompleted ? (
                      <CheckCircle size={24} style={{ color: '#10b981' }} />
                    ) : isLocked ? (
                      <Lock size={24} style={{ color: '#9ca3af' }} />
                    ) : (
                      <span className="day-number">{module.day_number}</span>
                    )}
                  </div>
                  <div className="module-status">
                    {isCompleted && <span className="badge completed">TerminÉ©</span>}
                    {isCurrent && <span className="badge current">En cours</span>}
                    {isLocked && <span className="badge locked">VerrouillÉ©</span>}
                  </div>
                </div>

                <h3>{module.title}</h3>

                <div className="module-meta">
                  <span>
                    <Clock size={14} />
                    {module.estimated_duration} min
                  </span>
                  <span>
                    <BookOpen size={14} />
                    Jour {module.day_number}
                  </span>
                </div>

                {/* Indicateur d'É©valuation */}
                {[7, 14, 21, 28].includes(module.day_number) && (
                  <div className="evaluation-indicator">
                    <Award size={16} />
                    <span>évaluation hebdomadaire</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Chat Assistant */}
      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={{
          courseTitle: enrollment?.courses?.title,
          content: `Cours: ${enrollment?.courses?.title}\nDescription: ${enrollment?.courses?.description}\nProgression: ${enrollment?.current_day}/${enrollment?.courses?.duration_days} jours`
        }}
      />
    </div>
  );
};

export default CourseOverview;
