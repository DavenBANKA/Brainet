import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Search, Calendar, Trash2 } from 'lucide-react';
import './Dashboard.css';

const Organizations = () => {
  const [organizations, setOrganizations] = useState([]);
  const [filteredOrgs, setFilteredOrgs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState({ show: false, org: null, inputValue: '' });
  const navigate = useNavigate();

  useEffect(() => {
    loadOrganizations();
  }, []);

  useEffect(() => {
    filterOrganizations();
  }, [searchTerm, filter, organizations]);

  const loadOrganizations = async () => {
    try {
      const response = await axios.get('/admin/organizations');
      setOrganizations(response.data.organizations);
      setFilteredOrgs(response.data.organizations);
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    }
  };

  const filterOrganizations = () => {
    let filtered = organizations;

    if (filter !== 'all') {
      filtered = filtered.filter(org => org.status === filter);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(org =>
        org.name.toLowerCase().includes(term) ||
        org.email.toLowerCase().includes(term)
      );
    }

    setFilteredOrgs(filtered);
  };

  const handleDeleteOrganization = async (org) => {
    setDeleteModal({ show: true, org, inputValue: '' });
  };

  const confirmDelete = async () => {
    const { org, inputValue } = deleteModal;
    
    if (inputValue !== org.name) {
      alert('Le nom ne correspond pas. Suppression annulée.');
      return;
    }

    try {
      await axios.delete(`/admin/organizations/${org.id}`);
      setDeleteModal({ show: false, org: null, inputValue: '' });
      alert(`L'entreprise "${org.name}" a été supprimée avec succès.`);
      loadOrganizations();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert('Erreur lors de la suppression de l\'entreprise.');
    }
  };

  const cancelDelete = () => {
    setDeleteModal({ show: false, org: null, inputValue: '' });
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: { label: 'Actif', class: 'status-active' },
      pending: { label: 'En attente', class: 'status-pending' },
      suspended: { label: 'Suspendu', class: 'status-suspended' },
      rejected: { label: 'Rejeté', class: 'status-rejected' }
    };
    return badges[status] || badges.pending;
  };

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
        <h1>Gestion des Entreprises</h1>
        <p>Liste de toutes les entreprises inscrites sur Intelli</p>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Rechercher une entreprise..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-tabs">
          <button
            className={filter === 'all' ? 'filter-tab active' : 'filter-tab'}
            onClick={() => setFilter('all')}
          >
            Toutes ({organizations.length})
          </button>
          <button
            className={filter === 'active' ? 'filter-tab active' : 'filter-tab'}
            onClick={() => setFilter('active')}
          >
            Actives ({organizations.filter(o => o.status === 'active').length})
          </button>
          <button
            className={filter === 'pending' ? 'filter-tab active' : 'filter-tab'}
            onClick={() => setFilter('pending')}
          >
            En attente ({organizations.filter(o => o.status === 'pending').length})
          </button>
        </div>
      </div>

      <div className="organizations-list">
        <div className="list-header">
          <div className="list-col col-name">Entreprise</div>
          <div className="list-col col-contact">Contact</div>
          <div className="list-col col-code">Code d'accès</div>
          <div className="list-col col-status">Statut</div>
          <div className="list-col col-date">Date d'inscription</div>
          <div className="list-col col-actions">Actions</div>
        </div>

        {filteredOrgs.map((org) => (
          <div key={org.id} className="list-row">
            <div className="list-col col-name">
              <div className="org-name-cell">
                <div className="org-icon-small">
                  <Building2 size={20} />
                </div>
                <div>
                  <div className="org-name-text">{org.name}</div>
                  {org.siret && <div className="org-siret">SIRET: {org.siret}</div>}
                </div>
              </div>
            </div>
            
            <div className="list-col col-contact">
              <div className="contact-cell">
                <div className="org-email-text">{org.email}</div>
                {org.phone && <div className="org-phone-text">📞 {org.phone}</div>}
              </div>
            </div>
            
            <div className="list-col col-code">
              <div className="code-badge">{org.access_code}</div>
            </div>
            
            <div className="list-col col-status">
              <span className={`status-badge-list ${getStatusBadge(org.status).class}`}>
                {getStatusBadge(org.status).label}
              </span>
            </div>
            
            <div className="list-col col-date">
              <div className="date-cell">
                <Calendar size={14} />
                <span>{new Date(org.created_at).toLocaleDateString('fr-FR')}</span>
              </div>
            </div>
            
            <div className="list-col col-actions">
              <button 
                className="btn-delete-list"
                onClick={() => handleDeleteOrganization(org)}
                title="Supprimer cette entreprise"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredOrgs.length === 0 && (
        <div className="empty-notifications">
          <Building2 size={48} />
          <h3>Aucune entreprise trouvée</h3>
          <p>Essayez avec un autre terme de recherche</p>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="modal-overlay" onClick={cancelDelete}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚠️ Supprimer l'entreprise</h2>
            </div>
            
            <div className="modal-body">
              <p className="modal-warning">
                <strong>ATTENTION :</strong> Cette action est IRRÉVERSIBLE
              </p>
              
              <div className="modal-info">
                <p>Vous êtes sur le point de supprimer :</p>
                <div className="modal-org-name">{deleteModal.org?.name}</div>
              </div>

              <div className="modal-consequences">
                <p>Cette action supprimera :</p>
                <ul>
                  <li>L'entreprise</li>
                  <li>Tous ses étudiants</li>
                  <li>Toutes les données associées</li>
                </ul>
              </div>

              <div className="modal-input-group">
                <label>
                  Tapez le nom de l'entreprise pour confirmer :
                  <span className="required-name">"{deleteModal.org?.name}"</span>
                </label>
                <input
                  type="text"
                  value={deleteModal.inputValue}
                  onChange={(e) => setDeleteModal({ ...deleteModal, inputValue: e.target.value })}
                  placeholder="Nom de l'entreprise"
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
                disabled={deleteModal.inputValue !== deleteModal.org?.name}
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

export default Organizations;
