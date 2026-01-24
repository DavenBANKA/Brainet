import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { AlertCircle, Loader } from 'lucide-react';
import './ChooseCourse.css';

const ChooseCourse = () => {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('débutant');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const popularCourses = [
    'JavaScript Moderne',
    'Python pour la Data Science',
    'React et développement web',
    'Marketing Digital',
    'Design UI/UX',
    'Intelligence Artificielle'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axios.post('/auth/choose-course', {
        studentId: user.id,
        subject,
        level
      });

      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la création du cours');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="choose-course-page">
      <div className="choose-course-container">
        <div className="choose-course-box">
          <div className="choose-course-logo" onClick={() => navigate('/')}>
            <img src="/logo.png" alt="Logo" />
          </div>

          <div className="choose-course-content">
            <h1>Choisissez votre formation</h1>
            <p className="welcome-text">Bonjour {user?.firstName}, quelle compétence souhaitez-vous acquérir ?</p>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {loading && (
              <div className="loading-overlay">
                <Loader className="spinner" size={40} />
                <p>Génération de votre cours personnalisé...</p>
                <small>Cela peut prendre 30-60 secondes</small>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label htmlFor="subject">Sujet de formation</label>
                <input
                  id="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex: Python, Marketing Digital, Design..."
                  required
                  disabled={loading}
                />
              </div>

              <div className="popular-suggestions">
                <p>Suggestions populaires</p>
                <div className="suggestion-tags">
                  {popularCourses.map((course) => (
                    <button
                      key={course}
                      type="button"
                      className="suggestion-tag"
                      onClick={() => setSubject(course)}
                      disabled={loading}
                    >
                      {course}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label>Niveau</label>
                <div className="level-options">
                  {['débutant', 'intermédiaire', 'avancé'].map((lvl) => (
                    <label key={lvl} className="level-option">
                      <input
                        type="radio"
                        name="level"
                        value={lvl}
                        checked={level === lvl}
                        onChange={(e) => setLevel(e.target.value)}
                        disabled={loading}
                      />
                      <span>{lvl.charAt(0).toUpperCase() + lvl.slice(1)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn-submit" disabled={loading || !subject}>
                {loading ? 'Génération en cours...' : 'Commencer ma formation'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChooseCourse;
