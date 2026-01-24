import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle,
  FileText,
  Award,
  ArrowRight,
  Trash2,
  AlertCircle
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
      console.error('Erreur:', error);
    }
  };

  const handleDeleteCourse = async (enrollmentId) => {
    try {
      await axios.delete(`/students/enrollments/${enrollmentId}`);
      
      // Rafraîchir la liste des cours
      const updatedEnrollments = enrollments.filter(e => e.id !== enrollmentId);
      setEnrollments(updatedEnrollments);
      
      // Si le cours supprimé était sélectionné, sélectionner le premier cours restant
      if (selectedEnrollment?.id === enrollmentId) {
        setSelectedEnrollment(updatedEnrollments[0] || null);
      }
      
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert('Erreur lors de la suppression du cours');
    }
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  if (enrollments.length === 0) {
    return (
      <div className="no-courses">
        <BookOpen size={64} />
        <h2>Aucun cours en cours</h2>
        <p>Commencez une nouvelle formation pour débuter votre apprentissage</p>
        <button className="btn-primary">Choisir une formation</button>
      </div>
    );
  }

  const activeEnrollment = selectedEnrollment;
  const progress = activeEnrollment
    ? ((activeEnrollment.current_day / activeEnrollment.courses.duration_days) * 100).toFixed(0)
    : 0;

  return (
    <div className="my-courses" style={{ maxWidth: '1600px', margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>Mes Cours</h1>
          <p style={{ color: '#6b7280', fontSize: '16px' }}>Suivez votre progression et accédez à vos modules</p>
        </div>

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
            padding: 0,
            flexShrink: 0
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

      <div className="courses-layout" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px' }}>
        {/* Sidebar avec liste des cours */}
        <div className="courses-sidebar" style={{ 
          background: 'white', 
          borderRadius: '12px', 
          padding: '20px', 
          border: '1px solid #e5e7eb',
          height: 'fit-content',
          position: 'sticky',
          top: '88px'
        }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '16px' }}>Vos formations</h3>
          {enrollments.map((enrollment) => (
            <div
              key={enrollment.id}
              className={`course-item ${
                selectedEnrollment?.id === enrollment.id ? 'active' : ''
              }`}
              style={{
                padding: '16px',
                borderRadius: '10px',
                marginBottom: '12px',
                border: selectedEnrollment?.id === enrollment.id ? '2px solid #667eea' : '2px solid transparent',
                background: selectedEnrollment?.id === enrollment.id ? '#ede9fe' : '#fafbfc',
                transition: 'all 0.15s',
                position: 'relative'
              }}
            >
              <div 
                onClick={() => setSelectedEnrollment(enrollment)}
                style={{ cursor: 'pointer' }}
              >
                <div className="course-item-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <BookOpen size={20} style={{ color: '#667eea' }} />
                  <span className={`status-badge ${enrollment.status}`} style={{
                    padding: '4px 10px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: '600',
                    background: enrollment.status === 'active' ? '#d1fae5' : '#dbeafe',
                    color: enrollment.status === 'active' ? '#065f46' : '#1e40af'
                  }}>
                    {enrollment.status === 'active' ? 'En cours' : 'Terminé'}
                  </span>
                </div>
                <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#111827', marginBottom: '12px' }}>{enrollment.courses.title}</h4>
                <div className="course-item-progress" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div className="progress-bar-small" style={{ height: '6px', background: '#e5e7eb', borderRadius: '3px', overflow: 'hidden' }}>
                    <div
                      className="progress-fill-small"
                      style={{
                        height: '100%',
                        background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                        borderRadius: '3px',
                        width: `${
                          (enrollment.current_day / enrollment.courses.duration_days) * 100
                        }%`,
                        transition: 'width 0.3s ease'
                      }}
                    ></div>
                  </div>
                  <span style={{ fontSize: '12px', color: '#6b7280' }}>
                    Jour {enrollment.current_day}/{enrollment.courses.duration_days}
                  </span>
                </div>
              </div>
              
              {/* Bouton de suppression */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteConfirm(enrollment.id);
                }}
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  opacity: 0.6
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#fee2e2';
                  e.currentTarget.style.opacity = 1;
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.opacity = 0.6;
                }}
                title="Supprimer ce cours"
              >
                <Trash2 size={16} style={{ color: '#dc2626' }} />
              </button>
            </div>
          ))}
        </div>

        {/* Contenu principal */}
        <div className="course-content" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {activeEnrollment && (
            <>
              {/* En-tête du cours */}
              <div className="course-detail-header" style={{
                background: 'white',
                borderRadius: '12px',
                padding: '32px',
                border: '1px solid #e5e7eb'
              }}>
                <div>
                  <h2 style={{ fontSize: '28px', fontWeight: '700', color: '#111827', marginBottom: '8px' }}>{activeEnrollment.courses.title}</h2>
                  <p style={{ color: '#6b7280', marginBottom: '24px' }}>{activeEnrollment.courses.description}</p>
                </div>
                <div className="course-stats" style={{ display: 'flex', gap: '32px' }}>
                  <div className="stat-item" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Calendar size={20} style={{ color: '#667eea' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className="stat-label" style={{ fontSize: '12px', color: '#6b7280' }}>Jour actuel</span>
                      <span className="stat-value" style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>
                        {activeEnrollment.current_day}/{activeEnrollment.courses.duration_days}
                      </span>
                    </div>
                  </div>
                  <div className="stat-item" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Award size={20} style={{ color: '#667eea' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span className="stat-label" style={{ fontSize: '12px', color: '#6b7280' }}>Progression</span>
                      <span className="stat-value" style={{ fontSize: '20px', fontWeight: '700', color: '#111827' }}>{progress}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Module du jour - APERÇU COMPACT */}
              {dailyModule && (
                <div className="daily-module-card" style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '32px',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '24px' }}>
                    <div style={{ flex: 1 }}>
                      <span className="module-badge" style={{
                        display: 'inline-block',
                        padding: '6px 12px',
                        background: '#ede9fe',
                        color: '#667eea',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        marginBottom: '12px'
                      }}>Module du jour</span>
                      <h3 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', marginBottom: '12px' }}>{dailyModule.module.title}</h3>
                      <div className="module-meta" style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#6b7280', marginBottom: '16px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={16} />
                          {dailyModule.module.estimated_duration} min
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={16} />
                          Jour {dailyModule.module.day_number}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stats compactes */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(3, 1fr)', 
                    gap: '16px',
                    marginBottom: '24px'
                  }}>
                    <div style={{
                      padding: '16px',
                      background: '#fafbfc',
                      borderRadius: '10px',
                      border: '1px solid #e5e7eb',
                      textAlign: 'center'
                    }}>
                      <CheckCircle size={20} style={{ color: '#10b981', marginBottom: '8px' }} />
                      <p style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                        {dailyModule.module.content?.steps?.length || 0}
                      </p>
                      <p style={{ fontSize: '12px', color: '#6b7280' }}>Étapes</p>
                    </div>
                    
                    <div style={{
                      padding: '16px',
                      background: '#fafbfc',
                      borderRadius: '10px',
                      border: '1px solid #e5e7eb',
                      textAlign: 'center'
                    }}>
                      <FileText size={20} style={{ color: '#667eea', marginBottom: '8px' }} />
                      <p style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                        {dailyModule.module.exercises?.length || 0}
                      </p>
                      <p style={{ fontSize: '12px', color: '#6b7280' }}>Exercices</p>
                    </div>

                    <div style={{
                      padding: '16px',
                      background: '#fafbfc',
                      borderRadius: '10px',
                      border: '1px solid #e5e7eb',
                      textAlign: 'center'
                    }}>
                      <Award size={20} style={{ color: '#f59e0b', marginBottom: '8px' }} />
                      <p style={{ fontSize: '20px', fontWeight: '700', color: '#111827', marginBottom: '4px' }}>
                        {dailyModule.module.daily_quiz?.questions?.length || 0}
                      </p>
                      <p style={{ fontSize: '12px', color: '#6b7280' }}>Questions</p>
                    </div>
                  </div>

                  {/* Bouton pour commencer */}
                  <button 
                    onClick={() => navigate(`/dashboard/module/${dailyModule.module.id}`)}
                    style={{
                      width: '100%',
                      padding: '16px',
                      borderRadius: '10px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 4px 16px rgba(102, 126, 234, 0.3)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    Commencer le module
                    <ArrowRight size={20} />
                  </button>

                  {dailyModule.is_evaluation_day && (
                    <div className="evaluation-alert" style={{
                      marginTop: '24px',
                      padding: '24px',
                      background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                      borderRadius: '10px',
                      border: '2px solid #667eea',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px'
                    }}>
                      <Award size={24} style={{ color: '#667eea', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <h4 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', marginBottom: '6px' }}>Évaluation hebdomadaire disponible !</h4>
                        <p style={{ color: '#6b7280', fontSize: '14px' }}>
                          Testez vos connaissances de la semaine avec une évaluation
                          complète
                        </p>
                      </div>
                      <button className="btn-primary" style={{
                        padding: '12px 24px',
                        borderRadius: '10px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none'
                      }}>Passer l'évaluation</button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* AI Chat Assistant */}
      <AIChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courseContext={{
          courseTitle: 'Mes Cours',
          content: 'Vue d\'ensemble de tous vos cours et modules'
        }}
      />

      {/* Modal de confirmation de suppression */}
      {deleteConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '480px',
            width: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <AlertCircle size={24} style={{ color: '#dc2626' }} />
              <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: 0 }}>
                Supprimer ce cours ?
              </h3>
            </div>
            
            <p style={{ color: '#6b7280', marginBottom: '24px', lineHeight: '1.6' }}>
              Êtes-vous sûr de vouloir supprimer ce cours ? Cette action est irréversible et vous perdrez toute votre progression.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setDeleteConfirm(null)}
                style={{
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  background: 'white',
                  color: '#374151',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                onMouseOut={(e) => e.currentTarget.style.background = 'white'}
              >
                Annuler
              </button>
              <button
                onClick={() => handleDeleteCourse(deleteConfirm)}
                style={{
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#b91c1c'}
                onMouseOut={(e) => e.currentTarget.style.background = '#dc2626'}
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyCourses;
