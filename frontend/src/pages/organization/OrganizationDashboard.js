import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Copy, RefreshCw, Users, BookOpen, Award, TrendingUp, Check } from 'lucide-react';
import './OrganizationDashboard.css';

const OrganizationDashboard = () => {
  const [organization, setOrganization] = useState(null);
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const orgData = JSON.parse(localStorage.getItem('organization'));
      if (!orgData) {
        navigate('/organization/login');
        return;
      }

      // Charger les infos de l'organisation
      const orgResponse = await axios.get(`/organization/${orgData.id}`);
      setOrganization(orgResponse.data);

      // Charger les statistiques
      const statsResponse = await axios.get(`/organization/${orgData.id}/stats`);
      setStats(statsResponse.data);

      // Charger les étudiants
      const studentsResponse = await axios.get(`/organization/${orgData.id}/students`);
      setStudents(studentsResponse.data.students);

      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/organization/login');
      }
    }
  };

  const copyAccessCode = () => {
    if (organization?.access_code) {
      navigator.clipboard.writeText(organization.access_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const regenerateCode = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir générer un nouveau code ? L\'ancien code ne fonctionnera plus.')) {
      return;
    }

    setRegenerating(true);
    try {
      const response = await axios.post(`/organization/${organization.id}/regenerate-code`);
      setOrganization({ ...organization, access_code: response.data.access_code });
      alert('Nouveau code généré avec succès !');
    } catch (error) {
      alert('Erreur lors de la génération du code');
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="org-dashboard-loading">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  return (
    <div className="org-dashboard">
      {/* Header */}
      <div className="org-header">
        <div className="org-header-content">
          <h1>Bienvenue, {organization?.name}</h1>
          <p>Gérez vos étudiants et suivez leur progression</p>
        </div>
      </div>

      {/* Access Code Section */}
      <div className="access-code-section">
        <div className="access-code-card">
          <div className="access-code-header">
            <h2>Code d'accès pour vos étudiants</h2>
            <p>Partagez ce code à vos étudiants pour qu'ils puissent s'inscrire</p>
          </div>

          <div className="access-code-display">
            <div className="code-value">{organization?.access_code}</div>
            <div className="code-actions">
              <button 
                className="btn-icon" 
                onClick={copyAccessCode}
                title="Copier le code"
              >
                {copied ? <Check size={20} /> : <Copy size={20} />}
                {copied ? 'Copié !' : 'Copier'}
              </button>
              <button 
                className="btn-icon btn-regenerate" 
                onClick={regenerateCode}
                disabled={regenerating}
                title="Générer un nouveau code"
              >
                <RefreshCw size={20} className={regenerating ? 'spinning' : ''} />
                Régénérer
              </button>
            </div>
          </div>

          <div className="code-instructions">
            <p><strong>Comment ça marche ?</strong></p>
            <ol>
              <li>Copiez le code ci-dessus</li>
              <li>Partagez-le à vos étudiants (email, SMS, affiche...)</li>
              <li>Ils l'utilisent lors de leur inscription sur Intelli</li>
              <li>Ils apparaissent automatiquement dans votre liste</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats?.total_students || 0}</div>
            <div className="stat-label">Étudiants inscrits</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats?.active_students || 0}</div>
            <div className="stat-label">Étudiants actifs</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
            <BookOpen size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats?.total_enrollments || 0}</div>
            <div className="stat-label">Cours suivis</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}>
            <Award size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats?.certificates_issued || 0}</div>
            <div className="stat-label">Certificats délivrés</div>
          </div>
        </div>
      </div>

      {/* Students List */}
      <div className="students-section">
        <div className="section-header">
          <h2>Vos étudiants ({students.length})</h2>
        </div>

        {students.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>Aucun étudiant pour le moment</h3>
            <p>Partagez votre code d'accès pour que vos étudiants puissent s'inscrire</p>
          </div>
        ) : (
          <div className="students-table">
            <table>
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Date d'inscription</th>
                  <th>Cours</th>
                  <th>Progression</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td className="student-name">
                      {student.first_name} {student.last_name}
                    </td>
                    <td>{student.email}</td>
                    <td>{new Date(student.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      {student.enrollments?.length > 0 ? (
                        <div className="courses-list">
                          {student.enrollments.map((enrollment) => (
                            <div key={enrollment.id} className="course-badge">
                              {enrollment.courses?.title || 'Cours'}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted">Aucun cours</span>
                      )}
                    </td>
                    <td>
                      {student.enrollments?.length > 0 ? (
                        <div className="progress-info">
                          Jour {student.enrollments[0].current_day}/30
                        </div>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      {student.enrollments?.some(e => e.status === 'active') ? (
                        <span className="status-badge status-active">Actif</span>
                      ) : (
                        <span className="status-badge status-inactive">Inactif</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizationDashboard;
