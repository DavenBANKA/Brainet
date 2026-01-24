import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  TrendingUp,
  Award,
  Clock,
  Target,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      const response = await axios.get(`/students/${user.id}/enrollments`);
      setEnrollments(response.data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const activeEnrollment = enrollments.find(e => e.status === 'active');
  const completedCourses = enrollments.filter(e => e.status === 'completed').length;
  const totalDays = activeEnrollment?.courses?.duration_days || 30;
  const currentDay = activeEnrollment?.current_day || 1;
  const daysRemaining = totalDays - currentDay + 1;
  const progress = ((currentDay / totalDays) * 100).toFixed(0);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Bienvenue, {user?.firstName} ! 👋</h1>
          <p>Voici un aperçu de votre progression</p>
        </div>
      </div>

      {/* Cartes de statistiques */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-icon">
            <BookOpen size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Cours en cours</p>
            <h3 className="stat-value">{activeEnrollment ? 1 : 0}</h3>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Jour actuel</p>
            <h3 className="stat-value">{currentDay}/{totalDays}</h3>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Jours restants</p>
            <h3 className="stat-value">{daysRemaining}</h3>
          </div>
        </div>

        <div className="stat-card info">
          <div className="stat-icon">
            <Award size={24} />
          </div>
          <div className="stat-content">
            <p className="stat-label">Cours terminés</p>
            <h3 className="stat-value">{completedCourses}</h3>
          </div>
        </div>
      </div>

      {/* Cours actif */}
      {activeEnrollment ? (
        <div className="active-course-section">
          <h2>Votre formation en cours</h2>
          <div className="active-course-card">
            <div className="course-header">
              <div className="course-info">
                <h3>{activeEnrollment.courses.title}</h3>
                <p>{activeEnrollment.courses.description}</p>
              </div>
              <div className="course-badge">
                <TrendingUp size={20} />
                <span>En cours</span>
              </div>
            </div>

            <div className="progress-section">
              <div className="progress-header">
                <span>Progression</span>
                <span className="progress-percentage">{progress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <div className="progress-info">
                <span>{currentDay} jours complétés</span>
                <span>{daysRemaining} jours restants</span>
              </div>
            </div>

            <div className="course-actions">
              <button 
                className="btn-primary"
                onClick={() => navigate('/dashboard/courses')}
              >
                Continuer la formation
              </button>
              <button 
                className="btn-secondary"
                onClick={() => navigate('/dashboard/course-overview')}
              >
                Voir les détails
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="no-course-section">
          <AlertCircle size={48} />
          <h3>Aucun cours en cours</h3>
          <p>Commencez une nouvelle formation pour débuter votre apprentissage</p>
          <button 
            className="btn-primary"
            onClick={() => navigate('/choose-course')}
          >
            Choisir une formation
          </button>
        </div>
      )}

      {/* Objectifs et rappels */}
      <div className="bottom-section">
        <div className="objectives-card">
          <h3>
            <Target size={20} />
            Objectifs de la semaine
          </h3>
          <ul className="objectives-list">
            <li className="completed">
              <CheckCircle size={18} />
              <span>Compléter 5 modules</span>
            </li>
            <li className="completed">
              <CheckCircle size={18} />
              <span>Réussir le quiz quotidien</span>
            </li>
            <li>
              <div className="checkbox"></div>
              <span>Passer l'évaluation hebdomadaire</span>
            </li>
            <li>
              <div className="checkbox"></div>
              <span>Pratiquer 2 heures par jour</span>
            </li>
          </ul>
        </div>

        <div className="tips-card">
          <h3>💡 Conseil du jour</h3>
          <p>
            La régularité est la clé du succès ! Essayez de consacrer au moins
            2 heures par jour à votre formation pour maximiser votre apprentissage.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
