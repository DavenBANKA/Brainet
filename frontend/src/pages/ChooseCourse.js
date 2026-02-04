import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { AlertCircle, Loader, Target, Zap, Award } from 'lucide-react';
import './ChooseCourse.css';

const ChooseCourse = () => {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('dÉ©butant');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const pref = searchParams.get('pref');
    if (pref) {
      setSubject(pref);
      // Log interest when clicking a suggestion
      axios.post('/courses/log-interest', { userId: user.id, subject: pref })
        .catch(err => console.error("Interest log failed", err));
    }
  }, [searchParams, user.id]);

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

      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de la crÉ©ation du cours');
    } finally {
      setLoading(false);
    }
  };

  const levels = [
    { id: 'dÉ©butant', label: 'DÉ©butant', icon: <Zap size={20} /> },
    { id: 'intermÉ©diaire', label: 'IntermÉ©di.', icon: <Target size={20} /> },
    { id: 'avancÉ©', label: 'AvancÉ©', icon: <Award size={20} /> }
  ];

  return (
    <div className="choose-course-page">
      <div className="choose-course-container">
        <div className="choose-course-box">
          {loading && (
            <div className="loading-overlay">
              <Loader className="spinner" size={48} />
              <h2 style={{ marginBottom: '1rem' }}>GÉ©nÉ©ration de votre parcours...</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Notre IA structure votre programme de 30 jours sur mesure.</p>
              <small style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Cela peut prendre environ 30 secondes.</small>
            </div>
          )}

          <div className="choose-course-logo" onClick={() => navigate('/')}>
            <img src="/logo.png" alt="Logo" />
          </div>

          <div className="choose-course-content">
            <h1>Nouvelle formation</h1>
            <p className="welcome-text">Bonjour {user?.firstName}, quel sujet souhaitez-vous maÉ®triser ?</p>

            {error && (
              <div className="alert-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <div className="form-field">
                <label htmlFor="subject">Sujet d'apprentissage</label>
                <input
                  id="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex: Python pour la Data Science..."
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-field">
                <label>Votre niveau actuel</label>
                <div className="level-options">
                  {levels.map((lvl) => (
                    <label key={lvl.id} className="level-option">
                      <input
                        type="radio"
                        name="level"
                        value={lvl.id}
                        checked={level === lvl.id}
                        onChange={(e) => setLevel(e.target.value)}
                        disabled={loading}
                      />
                      {lvl.icon}
                      <span>{lvl.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="premium-button" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }} disabled={loading || !subject}>
                {loading ? 'GÉ©nÉ©ration...' : 'CrÉ©er ma formation personnalisÉ©e'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChooseCourse;
