import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChevronLeft, Printer, Download, Award, ShieldCheck, CheckCircle } from 'lucide-react';
import './Certificate.css';

const Certificate = () => {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCertificate = async () => {
      try {
        const response = await axios.get(`/certificate-system/enrollment/${enrollmentId}`);
        setCertificate(response.data);
      } catch (error) {
        console.error('Erreur chargement certificat:', error);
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

  if (loading) {
    return (
      <div className="certificate-loading">
        <div className="spinner"></div>
        <p style={{ fontWeight: 700, marginTop: '1rem', color: 'var(--accent-primary)' }}>Authentification du certificat...</p>
      </div>
    );
  }

  if (!certificate) return null;

  const issueDate = new Date(certificate.issued_at);
  const formattedDate = issueDate.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="certificate-page">
      {/* Executive Action Bar */}
      <header className="certificate-actions no-print">
        <button onClick={() => navigate('/dashboard')} className="btn-back">
          <ChevronLeft size={18} />
          Retour au portail
        </button>
        <div className="action-buttons">
          <button onClick={handlePrint} className="btn-print">
            <Printer size={18} />
            Imprimer
          </button>
          <button onClick={handlePrint} className="btn-download">
            <Download size={18} />
            Télécharger le titre
          </button>
        </div>
      </header>

      <div className="certificate-wrapper">
        <main className="certificate-container">
          {/* Watermark Branding */}
          <div className="watermark-logo">
            <ShieldCheck size={400} strokeWidth={0.5} />
          </div>

          <div className="outer-border"></div>
          <div className="inner-border"></div>

          <div className="content-layer">
            {/* Header / Institution */}
            <div className="header-section">
              <h1 className="platform-name">Brainet ACADEMY</h1>
              <p className="platform-subtitle">INSTITUT D'EXCELLENCE EN BrainetGENCE ARTIFICIELLE</p>
            </div>

            {/* Main Title */}
            <h2 className="certificate-title">Certificat de Réussite</h2>
            <p className="certificate-subtitle">Attestation Provisoire de Certification élite</p>

            {/* Recipient */}
            <div className="recipient-section">
              <p className="recipient-label">Ce titre est solennellement décerné é </p>
              <div className="recipient-name">{certificate.student_name}</div>
            </div>

            {/* Course & Achievement */}
            <div className="course-section">
              <p className="course-label">Pour la validation intégrale du cursus</p>
              <div className="course-name">{certificate.course_name}</div>
              <div className="grade-display-pill">
                Distinction Spéciale : {certificate.final_grade}% de Maé®trise
              </div>
            </div>

            {/* Legal / Validation Text */}
            <p className="completion-text">
              L'entité Brainet certifie que le titulaire susnommé a parcouru avec succès l'ensemble du cycle de formation intensif, démontrant une rigueur intellectuelle exceptionnelle et une application avancée des concepts théoriques et pratiques requis par les standards de notre académie.
            </p>

            {/* High-Level Signatures */}
            <div className="signature-section">
              <div className="signature-block">
                <div className="signature-line"></div>
                <p className="signature-name">Daven BANKA</p>
                <p className="signature-title">PRéSIDENT FONDATEUR</p>
              </div>
              <div className="signature-block">
                <div className="signature-line"></div>
                <p className="signature-name">Brainet AUTH</p>
                <p className="signature-title">SYSTêME DE VALIDATION IA</p>
              </div>
            </div>

            {/* Footer Validation */}
            <div className="date-section">
              <p>Fait é  Paris, le {formattedDate}</p>
              <p className="certificate-number">Identifiant d'Authenticité : {certificate.certificate_number}</p>
            </div>
          </div>

          {/* Official Gold Seal */}
          <div className="certification-badge">
            <div className="badge-circle">
              <div className="badge-inner-text">
                <Award size={32} style={{ marginBottom: '4px' }} /> <br />
                CERTIFIé <br /> Brainet
              </div>
            </div>
          </div>

          {/* Prestige Ribbon */}
          <div className="decorative-ribbon"></div>
        </main>
      </div>
    </div>
  );
};

export default Certificate;
