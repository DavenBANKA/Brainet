import express from 'express';
import { certificationService } from '../services/certificationService.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Calculer la note finale et générer le certificat après l'examen final
router.post('/calculate-and-generate/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const result = await certificationService.calculateFinalGradeAndGenerateCertificate(
      req.params.enrollmentId
    );
    res.json(result);
  } catch (error) {
    console.error('Erreur calcul/génération:', error);
    res.status(500).json({ error: error.message });
  }
});

// Récupérer le certificat d'un étudiant
router.get('/enrollment/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const certificate = await certificationService.getCertificateByEnrollment(
      req.params.enrollmentId
    );
    
    if (!certificate) {
      return res.status(404).json({ error: 'Certificat non trouvé' });
    }
    
    res.json(certificate);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Récupérer un certificat par son numéro (pour vérification)
router.get('/verify/:certificateNumber', async (req, res) => {
  try {
    const certificate = await certificationService.getCertificateByNumber(
      req.params.certificateNumber
    );
    res.json(certificate);
  } catch (error) {
    res.status(404).json({ error: 'Certificat non trouvé' });
  }
});

// Vérifier si un étudiant a un certificat
router.get('/check/:enrollmentId', authenticateToken, async (req, res) => {
  try {
    const hasCertificate = await certificationService.hasCertificate(
      req.params.enrollmentId
    );
    res.json({ hasCertificate });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
