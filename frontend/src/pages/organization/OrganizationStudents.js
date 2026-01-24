import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, Search, BookOpen, Calendar, Trash2, Mail } from 'lucide-react';
import './OrganizationDashboard.css';

const OrganizationStudents = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState({ show: false, student: null, inputValue: '' });
  const navigate = useNavigate();

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    filterStudents();
  }, [searchTerm, students]);

  const loadStudents = async () => {
    try {
      const orgData = JSON.parse(localStorage.getItem('organization'));
      if (!orgData) {
        navigate('/organization/login');
        return;
      }

      const response = await axios.get(`/organization/${orgData.id}/students`);
      setStudents(response.data.students);
      setFilteredStudents(response.data.students);
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/organization/login');
      }
    }
  };

  const filterStudents = () => {
    if (!searchTerm) {
      setFilteredStudents(students);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = students.filter(student => 
      `${student.first_name} ${student.last_name}`.toLowerCase().includes(term) ||
      student.email.toLowerCase().includes(term)
    );
    setFilteredStudents(filtered);
  };

  const handleDeleteStudent = (student) => {
    setDeleteModal({ show: true, student, inputValue: '' });
  };

  const confirmDelete = async () => {
    const { student, inputValue } = deleteModal;
    const fullName = `${student.first_name} ${student.last_name}`;
    
    if (inputValue !== fullName) {
      alert('Le nom ne correspond pas. Suppression annulée.');
      return;
    }

    try {
      const orgData = JSON.parse(localStorage.getItem('organization'));
      await axios.delete(`/organization/${orgData.id}/students/${student.id}`);
      setDeleteModal({ show: false, student: null, inputValue: '' });
      alert(`L'étudiant "${fullName}" a été supprimé avec succès.`);
      loadStudents();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert('Erreur lors de la suppression de l\'étudiant.');
    }
  };

  const cancelDelete = () => {
    setDeleteModal({ show: false, student: null, inputValue: '' });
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
      <div className="org-header">
        <div className="org-header-content">
          <h1>Gestion des étudiants</h1>
          <p>Suivez la progression de vos étudiants</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Rechercher un étudiant par nom ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="search-results">
          {filteredStudents.length} étudiant{filteredStudents.length > 1 ? 's' : ''} trouvé{filteredStudents.length > 1 ? 's' : ''}
        </div>
      </div>

      {/* Students List */}
      <div className="students-list-section">
        {filteredStudents.length === 0 ? (
          <div className="empty-state">
            <Users size={48} />
            <h3>
              {searchTerm ? 'Aucun étudiant trouvé' : 'Aucun étudiant pour le moment'}
            </h3>
            <p>
              {searchTerm 
                ? 'Essayez avec un autre terme de recherche' 
                : 'Partagez votre code d\'accès pour que vos étudiants puissent s\'inscrire'}
            </p>
          </div>
        ) : (
          <div className="students-list">
            <div className="list-header">
              <div className="list-col col-student">Étudiant</div>
              <div className="list-col col-email">Email</div>
              <div className="list-col col-courses">Cours</div>
              <div className="list-col col-progress">Progression</div>
              <div className="list-col col-date">Inscription</div>
              <div className="list-col col-actions">Actions</div>
            </div>

            {filteredStudents.map((student) => (
              <div key={student.id} className="list-row">
                <div className="list-col col-student">
                  <div className="student-name-cell">
                    <div className="student-avatar-small">
                      {student.first_name[0]}{student.last_name[0]}
                    </div>
                    <div className="student-name-text">
                      {student.first_name} {student.last_name}
                    </div>
                  </div>
                </div>
                
                <div className="list-col col-email">
                  <div className="email-cell">
                    <Mail size={14} />
                    <span>{student.email}</span>
                  </div>
                </div>
                
                <div className="list-col col-courses">
                  <div className="courses-cell">
                    <BookOpen size={14} />
                    <span>{student.enrollments?.length || 0}</span>
                  </div>
                </div>
                
                <div className="list-col col-progress">
                  {student.enrollments && student.enrollments.length > 0 ? (
                    <div className="progress-cell">
                      <span>Jour {student.enrollments[0].current_day}/30</span>
                      <div className="progress-bar-mini">
                        <div 
                          className="progress-fill-mini" 
                          style={{ width: `${(student.enrollments[0].current_day / 30) * 100}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="no-course-text">-</span>
                  )}
                </div>
                
                <div className="list-col col-date">
                  <div className="date-cell">
                    <Calendar size={14} />
                    <span>{new Date(student.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                </div>
                
                <div className="list-col col-actions">
                  <button 
                    className="btn-delete-list"
                    onClick={() => handleDeleteStudent(student)}
                    title="Supprimer cet étudiant"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="modal-overlay" onClick={cancelDelete}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚠️ Supprimer l'étudiant</h2>
            </div>
            
            <div className="modal-body">
              <p className="modal-warning">
                <strong>ATTENTION :</strong> Cette action est IRRÉVERSIBLE
              </p>
              
              <div className="modal-info">
                <p>Vous êtes sur le point de supprimer :</p>
                <div className="modal-org-name">
                  {deleteModal.student?.first_name} {deleteModal.student?.last_name}
                </div>
                <div className="modal-org-email">{deleteModal.student?.email}</div>
              </div>

              <div className="modal-consequences">
                <p>Cette action supprimera :</p>
                <ul>
                  <li>Le compte de l'étudiant</li>
                  <li>Toutes ses inscriptions aux cours</li>
                  <li>Toute sa progression</li>
                  <li>Tous ses certificats</li>
                </ul>
              </div>

              <div className="modal-input-group">
                <label>
                  Tapez le nom complet de l'étudiant pour confirmer :
                  <span className="required-name">"{deleteModal.student?.first_name} {deleteModal.student?.last_name}"</span>
                </label>
                <input
                  type="text"
                  value={deleteModal.inputValue}
                  onChange={(e) => setDeleteModal({ ...deleteModal, inputValue: e.target.value })}
                  placeholder="Nom complet de l'étudiant"
                  autoFocus
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={cancelDelete}>
                Annuler
              </button>
              <button 
                className="btn-modal-delete" 
                onClick={confirmDelete}
                disabled={deleteModal.inputValue !== `${deleteModal.student?.first_name} ${deleteModal.student?.last_name}`}
              >
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationStudents;
