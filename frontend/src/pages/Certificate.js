import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './Certificate.css';

const Certificate = () => {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCertificate = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `http://localhost:3000/api/certificate-system/enrollment/${enrollmentId}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          throw new Error('Certificat non trouvé');
        }

        const data = await response.json();
        setCertificate(data);
      } catch (error) {
        console.error('Erreur chargement certificat:', error);
        alert('Certificat non disponible');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchCertificate();
  }, [enrollmentId, navigate]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // En production, générer un PDF
    window.print();
  };

  if (loading) {
    return (
      <div className="certificate-loading">
        <div className="spinner"></div>
        <p>Chargement du certificat...</p>
      </div>
    );
  }

  if (!certificate) {
    return null;
  }

  const issueDate = new Date(certificate.issued_at);
  const formattedDate = issueDate.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="certificate-page">
      <div className="certificate-actions no-print">
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          ← Retour au Dashboard
        </button>
        <div className="action-buttons">
          <button onClick={handlePrint} className="btn-print">
            🖨️ Imprimer
          </button>
          <button onClick={handleDownload} className="btn-download">
            📥 Télécharger PDF
          </button>
        </div>
      </div>

      <div className="certificate-wrapper">
        <div className="certificate-container">
          {/* Filigrane logo */}
          <svg className="watermark-logo" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3" />
            <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3" />
            <path d="M 70 100 L 80 100 L 80 70 L 70 70 Z" fill="currentColor" opacity="0.3" />
            <path d="M 90 100 L 100 100 L 100 60 L 90 60 Z" fill="currentColor" opacity="0.3" />
            <path d="M 110 100 L 120 100 L 120 75 L 110 75 Z" fill="currentColor" opacity="0.3" />
            <path d="M 130 100 L 140 100 L 140 65 L 130 65 Z" fill="currentColor" opacity="0.3" />
            <circle cx="100" cy="120" r="15" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3" />
            <text x="100" y="155" fontFamily="Poppins, sans-serif" fontSize="14" fontWeight="700" textAnchor="middle" fill="currentColor" opacity="0.3">INTELLI</text>
          </svg>

          {/* Bordures */}
          <div className="outer-border"></div>
          <div className="inner-border"></div>

          {/* Décorations coins */}
          <svg className="corner-decoration top-left" viewBox="0 0 40 40">
            <path d="M 0 10 Q 0 0 10 0 L 15 0 M 0 10 L 0 15" stroke="#d4a574" strokeWidth="2" fill="none" />
            <circle cx="10" cy="10" r="2" fill="#d4a574" />
          </svg>
          <svg className="corner-decoration top-right" viewBox="0 0 40 40">
            <path d="M 0 10 Q 0 0 10 0 L 15 0 M 0 10 L 0 15" stroke="#d4a574" strokeWidth="2" fill="none" />
            <circle cx="10" cy="10" r="2" fill="#d4a574" />
          </svg>
          <svg className="corner-decoration bottom-left" viewBox="0 0 40 40">
            <path d="M 0 10 Q 0 0 10 0 L 15 0 M 0 10 L 0 15" stroke="#d4a574" strokeWidth="2" fill="none" />
            <circle cx="10" cy="10" r="2" fill="#d4a574" />
          </svg>
          <svg className="corner-decoration bottom-right" viewBox="0 0 40 40">
            <path d="M 0 10 Q 0 0 10 0 L 15 0 M 0 10 L 0 15" stroke="#d4a574" strokeWidth="2" fill="none" />
            <circle cx="10" cy="10" r="2" fill="#d4a574" />
          </svg>

          <div className="content-layer">
            <div className="header-section">
              <div className="platform-logo">
                <div className="logo-icon">
                  <span className="logo-text">i</span>
                </div>
              </div>
              <h1 className="platform-name">Intelli</h1>
              <p className="platform-subtitle">Plateforme de Formation Professionnelle</p>
            </div>

            <h2 className="certificate-title">Certificat de Réussite</h2>
            <p className="certificate-subtitle">Formation E-Learning Certifiée</p>

            <div className="recipient-section">
              <p className="recipient-label">Ce certificat est fièrement décerné à</p>
              <div className="recipient-name">{certificate.student_name}</div>
            </div>

            <div className="course-section">
              <p className="course-label">Pour avoir complété avec succès</p>
              <div className="course-name">{certificate.course_name}</div>
              <div className="grade-section">
                <p className="grade-label">Note finale obtenue</p>
                <div className="grade-value">{certificate.final_grade}%</div>
                <div className="grade-details">
                  <span>Examen final: {certificate.exam_score}%</span>
                  <span>•</span>
                  <span>Évaluations: {certificate.evaluations_average}%</span>
                </div>
              </div>
            </div>

            <p className="completion-text">
              En reconnaissance de votre dévouement exceptionnel, de votre persévérance et de votre excellence dans l'apprentissage en ligne, ce certificat atteste de l'acquisition de compétences professionnelles avancées et de votre engagement continu envers le développement personnel et professionnel.
            </p>

            <div className="signature-section">
              <div className="signature-block">
                <div className="signature-line"></div>
                <p className="signature-name">Daven BANKA</p>
                <p className="signature-title">Directeur Intelli</p>
              </div>
              <div className="signature-block">
                <div className="signature-line"></div>
                <p className="signature-name">Intelli</p>
                <p className="signature-title">Instructeur Principal</p>
              </div>
            </div>

            <div className="date-section">
              <p>Délivré le {formattedDate}</p>
              <p className="certificate-number">N° {certificate.certificate_number}</p>
            </div>
          </div>

          {/* Badge de certification */}
          <div className="certification-badge">
            <div className="badge-circle">
              <div className="badge-content">
                <div className="badge-icon">⭐</div>
                <div className="badge-text">Certifié<br/>Intelli</div>
              </div>
            </div>
          </div>

          {/* Ruban décoratif */}
          <div className="decorative-ribbon"></div>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
